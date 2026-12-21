const router = require('express').Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const sign = (user) => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

router.post('/register', async (req, res) => {
  const { name, email, password, vehicleNumber } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
  if (await User.exists({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email already registered' });
  const user = await User.create({ name, email, password, vehicleNumber });
  res.status(201).json({ token: sign(user), user });
});

router.post('/login', async (req, res) => {
  const user = await User.findOne({ email: (req.body.email || '').toLowerCase() });
  if (!user || !(await user.comparePassword(req.body.password || '')))
    return res.status(401).json({ message: 'Invalid email or password' });
  res.json({ token: sign(user), user });
});

router.get('/me', auth, (req, res) => res.json(req.user));

router.patch('/vehicles', auth, async (req, res) => {
  const vehicles = Array.isArray(req.body.vehicles) ? req.body.vehicles
    .filter((v) => v.vehicleNumber)
    .slice(0, 10)
    .map((v) => ({
      label: (v.label || 'My vehicle').trim(),
      vehicleNumber: v.vehicleNumber.trim().toUpperCase(),
      type: ['car', 'bike', 'ev'].includes(v.type) ? v.type : 'car',
    })) : [];

  req.user.vehicles = vehicles;
  req.user.vehicleNumber = vehicles[0]?.vehicleNumber || '';
  await req.user.save();
  res.json(req.user);
});

module.exports = router;
