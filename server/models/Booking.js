const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    slot: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingSlot', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    vehicleNumber: { type: String, trim: true, uppercase: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    amount: { type: Number, required: true },
    status: { type: String, enum: ['active', 'cancelled', 'completed'], default: 'active' },
    paymentStatus: { type: String, enum: ['paid', 'refunded', 'unpaid'], default: 'paid' },
    paymentMethod: { type: String, enum: ['UPI', 'Card', 'Cash'], default: 'UPI' },
    passCode: { type: String, index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);
