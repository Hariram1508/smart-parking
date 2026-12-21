const router = require('express').Router();
const ParkingSlot = require('../models/ParkingSlot');
const Booking = require('../models/Booking');
const User = require('../models/User');
const { auth, adminOnly } = require('../middleware/auth');

router.use(auth, adminOnly);

router.get('/stats', async (req, res) => {
  const [totalSlots, activeBookings, totalUsers, revenueAgg] = await Promise.all([
    ParkingSlot.countDocuments(),
    Booking.countDocuments({ status: 'active', endTime: { $gt: new Date() } }),
    User.countDocuments({ role: 'user' }),
    Booking.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);
  res.json({ totalSlots, activeBookings, totalUsers, revenue: revenueAgg[0]?.total || 0 });
});

router.get('/analytics', async (req, res) => {
  const from = new Date();
  from.setDate(from.getDate() - 6);
  from.setHours(0, 0, 0, 0);

  const [daily, byType, cancellations] = await Promise.all([
    Booking.aggregate([
      { $match: { createdAt: { $gte: from }, status: { $ne: 'cancelled' } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, bookings: { $sum: 1 }, revenue: { $sum: '$amount' } } },
      { $sort: { _id: 1 } },
    ]),
    Booking.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $lookup: { from: 'parkingslots', localField: 'slot', foreignField: '_id', as: 'slotInfo' } },
      { $unwind: '$slotInfo' },
      { $group: { _id: '$slotInfo.type', count: { $sum: 1 } } },
    ]),
    Booking.countDocuments({ status: 'cancelled', createdAt: { $gte: from } }),
  ]);
  res.json({ daily, byType, cancellations });
});

router.get('/bookings', async (req, res) => {
  const bookings = await Booking.find()
    .populate('user', 'name email')
    .populate('slot', 'slotNumber')
    .sort('-createdAt')
    .limit(100);
  res.json(bookings);
});

router.post('/slots', async (req, res) => {
  const slot = await ParkingSlot.create(req.body);
  res.status(201).json(slot);
});

router.patch('/slots/:id', async (req, res) => {
  const { status, pricePerHour } = req.body;
  const update = {};
  if (status) update.status = status;
  if (pricePerHour) update.pricePerHour = pricePerHour;
  const slot = await ParkingSlot.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!slot) return res.status(404).json({ message: 'Slot not found' });
  res.json(slot);
});

router.delete('/slots/:id', async (req, res) => {
  await ParkingSlot.findByIdAndDelete(req.params.id);
  res.json({ message: 'Slot deleted' });
});

module.exports = router;
