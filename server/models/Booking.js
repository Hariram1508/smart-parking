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
    paymentStatus: { type: String, enum: ['pending', 'paid', 'refunded', 'unpaid'], default: 'pending' },
    paymentMethod: { type: String, default: 'Razorpay' },
    passCode: { type: String, index: true },
    paymentOrderId: String,
    paymentId: String,
    paymentOrderIds: [String],
    payments: [{
      paymentId: { type: String, required: true },
      amount: { type: Number, required: true },
    }],
    checkedInAt: Date,
    checkedOutAt: Date,
    reminderSentAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);
