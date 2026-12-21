const router = require('express').Router();
const ParkingSlot = require('../models/ParkingSlot');
const Booking = require('../models/Booking');
const { auth } = require('../middleware/auth');

// GET /api/slots?start=...&end=...&type=car
// If start & end are given, each slot gets isFree based on overlapping bookings.
router.get('/', auth, async (req, res) => {
  const { start, end, type, floor } = req.query;
  const query = {};
  if (type) query.type = type;
  if (floor) query.floor = floor;
  const slots = await ParkingSlot.find(query).sort('slotNumber').lean();

  if (!start || !end) {
    return res.json(slots.map((s) => ({ ...s, isFree: s.status === 'available' })));
  }

  const busy = await Booking.find({
    status: 'active',
    startTime: { $lt: new Date(end) },
    endTime: { $gt: new Date(start) },
  }).distinct('slot');
  const busySet = new Set(busy.map(String));

  res.json(slots.map((s) => ({ ...s, isFree: s.status === 'available' && !busySet.has(String(s._id)) })));
});

module.exports = router;
