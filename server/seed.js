require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const ParkingSlot = require('./models/ParkingSlot');

(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smart_parking');
  if (!(await User.exists({ role: 'admin' }))) {
    await User.create({ name: 'Admin', email: 'admin@parking.com', password: 'admin123', role: 'admin' });
    console.log('Admin created: admin@parking.com / admin123');
  }
  if (!(await ParkingSlot.exists({}))) {
    const slots = [];
    for (let i = 1; i <= 20; i++) {
      const type = i % 5 === 0 ? 'ev' : i % 4 === 0 ? 'bike' : 'car';
      const pricePerHour = type === 'ev' ? 60 : type === 'bike' ? 20 : 40;
      slots.push({ slotNumber: `A${String(i).padStart(2, '0')}`, floor: 'G', type, pricePerHour });
    }
    await ParkingSlot.insertMany(slots);
    console.log('20 parking slots created');
  }
  await mongoose.disconnect();
  process.exit(0);
})();
