const router = require('express').Router();
const ParkingSlot = require('../models/ParkingSlot');
const Booking = require('../models/Booking');
const { auth } = require('../middleware/auth');
const crypto = require('crypto');

// Create booking
router.post('/', auth, async (req, res) => {
  const { slotId, startTime, endTime, vehicleNumber, paymentMethod } = req.body;
  const start = new Date(startTime);
  const end = new Date(endTime);

  if (isNaN(start) || isNaN(end) || end <= start)
    return res.status(400).json({ message: 'Invalid time range' });
  if (start < new Date(Date.now() - 60 * 1000))
    return res.status(400).json({ message: 'Start time cannot be in the past' });

  const slot = await ParkingSlot.findById(slotId);
  if (!slot || slot.status !== 'available') return res.status(400).json({ message: 'Slot not available' });

  const clash = await Booking.exists({
    slot: slot._id,
    status: 'active',
    startTime: { $lt: end },
    endTime: { $gt: start },
  });
  if (clash) return res.status(409).json({ message: 'Slot already booked for this time' });

  const hours = Math.max(1, Math.ceil((end - start) / 3600000));
  const booking = await Booking.create({
    slot: slot._id,
    user: req.user._id,
    vehicleNumber: vehicleNumber || req.user.vehicleNumber,
    startTime: start,
    endTime: end,
    amount: hours * slot.pricePerHour,
    paymentStatus: 'paid',
    paymentMethod: ['UPI', 'Card', 'Cash'].includes(paymentMethod) ? paymentMethod : 'UPI',
    passCode: `SP-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
  });
  res.status(201).json(booking);
});

// Logged-in user's bookings
router.get('/my', auth, async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate('slot', 'slotNumber floor type')
    .sort('-createdAt');
  res.json(bookings);
});

// Cancel booking (owner or admin)
router.patch('/:id/cancel', auth, async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) return res.status(404).json({ message: 'Booking not found' });
  if (String(booking.user) !== String(req.user._id) && req.user.role !== 'admin')
    return res.status(403).json({ message: 'Not allowed' });
  if (booking.status !== 'active') return res.status(400).json({ message: 'Booking is not active' });

  booking.status = 'cancelled';
  booking.paymentStatus = 'refunded';
  await booking.save();
  res.json(booking);
});

module.exports = router;
