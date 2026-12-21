const router = require('express').Router();
const crypto = require('crypto');
const ParkingSlot = require('../models/ParkingSlot');
const Booking = require('../models/Booking');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { client, createOrder, isConfigured, verifySignature } = require('../services/payments');
const { sendBookingEmail } = require('../services/notifications');

router.get('/payment-config', auth, (req, res) => {
  res.json({ configured: isConfigured(), keyId: isConfigured() ? process.env.RAZORPAY_KEY_ID : null });
});

router.post('/payment/order', auth, async (req, res) => {
  const { slotId, startTime, endTime, vehicleNumber } = req.body;
  const start = new Date(startTime);
  const end = new Date(endTime);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start)
    return res.status(400).json({ message: 'Invalid time range' });
  if (start < new Date(Date.now() - 60 * 1000))
    return res.status(400).json({ message: 'Start time cannot be in the past' });
  if (!vehicleNumber?.trim())
    return res.status(400).json({ message: 'Vehicle number is required' });

  const slot = await ParkingSlot.findById(slotId);
  if (!slot || slot.status !== 'available' || (slot.type === 'ev' && slot.chargerStatus !== 'available'))
    return res.status(400).json({ message: 'Slot or charger is not available' });

  const clash = await Booking.exists({
    slot: slot._id,
    status: 'active',
    paymentStatus: 'paid',
    startTime: { $lt: end },
    endTime: { $gt: start },
  });
  if (clash) return res.status(409).json({ message: 'Slot already booked for this time' });

  const hours = Math.max(1, Math.ceil((end - start) / 3600000));
  const amount = hours * slot.pricePerHour;
  const order = await createOrder(amount, {
    operation: 'new_booking',
    userId: String(req.user._id),
    slotId: String(slot._id),
    startTime: start.toISOString(),
    endTime: end.toISOString(),
    vehicleNumber: vehicleNumber.trim().toUpperCase(),
  });
  res.status(201).json({ order, keyId: process.env.RAZORPAY_KEY_ID, amount });
});

router.post('/payment/verify', auth, async (req, res) => {
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body;
  if (!verifySignature(orderId, paymentId, signature))
    return res.status(400).json({ message: 'Payment signature verification failed' });

  const razorpay = client();
  const order = await razorpay.orders.fetch(orderId);
  const payment = await razorpay.payments.fetch(paymentId);
  if (String(order.notes.userId) !== String(req.user._id))
    return res.status(403).json({ message: 'This payment does not belong to your account' });
  if (order.status !== 'paid' || payment.status !== 'captured' || String(payment.order_id) !== String(orderId))
    return res.status(400).json({ message: 'Payment has not been captured' });
  if (await Booking.exists({ paymentOrderIds: orderId })) {
    const existing = await Booking.findOne({ paymentOrderIds: orderId });
    return res.json(existing);
  }

  const slot = await ParkingSlot.findById(order.notes.slotId);
  const start = new Date(order.notes.startTime);
  const end = new Date(order.notes.endTime);
  if (!slot || slot.status !== 'available' || (slot.type === 'ev' && slot.chargerStatus !== 'available'))
    return res.status(409).json({ message: 'Slot or charger is no longer available. Contact support for a refund.' });
  const clash = await Booking.exists({
    slot: slot._id,
    status: 'active',
    paymentStatus: 'paid',
    startTime: { $lt: end },
    endTime: { $gt: start },
  });
  if (clash) return res.status(409).json({ message: 'Slot was booked during payment. Contact support for a refund.' });

  const booking = await Booking.create({
    slot: slot._id,
    user: req.user._id,
    vehicleNumber: order.notes.vehicleNumber,
    startTime: start,
    endTime: end,
    amount: order.amount / 100,
    paymentStatus: 'paid',
    paymentMethod: 'Razorpay',
    passCode: `SP-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    paymentOrderId: orderId,
    paymentId,
    paymentOrderIds: [orderId],
    payments: [{ paymentId, amount: order.amount / 100 }],
  });
  await sendBookingEmail(booking, req.user, slot, 'SmartPark booking confirmed', 'Your parking booking is confirmed.');
  res.status(201).json(booking);
});

router.get('/my', auth, async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate('slot', 'slotNumber floor type chargerStatus')
    .sort('-createdAt');
  res.json(bookings);
});

router.post('/:id/extension/order', auth, async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate('slot');
  if (!booking) return res.status(404).json({ message: 'Booking not found' });
  if (String(booking.user) !== String(req.user._id))
    return res.status(403).json({ message: 'Not allowed' });
  if (booking.status !== 'active' || booking.paymentStatus !== 'paid')
    return res.status(400).json({ message: 'Only paid active bookings can be extended' });

  const newEnd = new Date(req.body.endTime);
  if (!Number.isFinite(newEnd.getTime()) || newEnd <= booking.endTime)
    return res.status(400).json({ message: 'Choose an end time after the current booking end' });
  const clash = await Booking.exists({
    _id: { $ne: booking._id },
    slot: booking.slot._id,
    status: 'active',
    paymentStatus: 'paid',
    startTime: { $lt: newEnd },
    endTime: { $gt: booking.endTime },
  });
  if (clash) return res.status(409).json({ message: 'Slot is booked after your current end time' });

  const extraHours = Math.ceil((newEnd - booking.endTime) / 3600000);
  const amount = extraHours * booking.slot.pricePerHour;
  const order = await createOrder(amount, {
    operation: 'booking_extension',
    userId: String(req.user._id),
    bookingId: String(booking._id),
    newEnd: newEnd.toISOString(),
  });
  res.status(201).json({ order, keyId: process.env.RAZORPAY_KEY_ID, amount });
});

router.post('/:id/extension/verify', auth, async (req, res) => {
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body;
  if (!verifySignature(orderId, paymentId, signature))
    return res.status(400).json({ message: 'Payment signature verification failed' });
  const razorpay = client();
  const [order, payment] = await Promise.all([
    razorpay.orders.fetch(orderId),
    razorpay.payments.fetch(paymentId),
  ]);
  if (order.notes.operation !== 'booking_extension' || String(order.notes.userId) !== String(req.user._id) ||
      String(order.notes.bookingId) !== String(req.params.id))
    return res.status(403).json({ message: 'This extension payment does not match your booking' });
  if (order.status !== 'paid' || payment.status !== 'captured' || String(payment.order_id) !== String(orderId))
    return res.status(400).json({ message: 'Payment has not been captured' });

  const booking = await Booking.findById(req.params.id).populate('slot');
  if (!booking || booking.status !== 'active')
    return res.status(404).json({ message: 'Active booking not found' });
  const newEnd = new Date(order.notes.newEnd);
  if (newEnd <= booking.endTime)
    return res.status(409).json({ message: 'Booking was already extended' });
  if (booking.paymentOrderIds.includes(orderId))
    return res.json(booking);
  const clash = await Booking.exists({
    _id: { $ne: booking._id },
    slot: booking.slot._id,
    status: 'active',
    paymentStatus: 'paid',
    startTime: { $lt: newEnd },
    endTime: { $gt: booking.endTime },
  });
  if (clash) return res.status(409).json({ message: 'Slot is no longer available for that extension' });

  booking.endTime = newEnd;
  booking.amount += order.amount / 100;
  booking.paymentOrderId = orderId;
  booking.paymentOrderIds.push(orderId);
  booking.payments.push({ paymentId, amount: order.amount / 100 });
  await booking.save();
  res.json(booking);
});

router.patch('/:id/cancel', auth, async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) return res.status(404).json({ message: 'Booking not found' });
  if (String(booking.user) !== String(req.user._id) && req.user.role !== 'admin')
    return res.status(403).json({ message: 'Not allowed' });
  if (booking.status !== 'active') return res.status(400).json({ message: 'Booking is not active' });

  const paymentIds = booking.payments.length
    ? booking.payments
    : (booking.paymentId ? [{ paymentId: booking.paymentId, amount: booking.amount }] : []);
  if (paymentIds.length && booking.paymentStatus === 'paid') {
    for (const payment of paymentIds) {
      await client().payments.refund(payment.paymentId, { amount: Math.round(payment.amount * 100) });
    }
    booking.paymentStatus = 'refunded';
  } else if (booking.paymentStatus === 'pending') {
    booking.paymentStatus = 'unpaid';
  }
  booking.status = 'cancelled';
  await booking.save();
  res.json(booking);
});

module.exports = router;
