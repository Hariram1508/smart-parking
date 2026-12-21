const mongoose = require('mongoose');

const parkingSlotSchema = new mongoose.Schema(
  {
    slotNumber: { type: String, required: true, unique: true, trim: true },
    floor: { type: String, default: 'G' },
    type: { type: String, enum: ['car', 'bike', 'ev'], default: 'car' },
    pricePerHour: { type: Number, required: true, default: 40 },
    status: { type: String, enum: ['available', 'maintenance'], default: 'available' },
    chargerStatus: { type: String, enum: ['available', 'charging', 'out_of_service'], default: 'available' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ParkingSlot', parkingSlotSchema);
