const nodemailer = require('nodemailer');

const isConfigured = () => Boolean(
  process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.SMTP_FROM
);

const sendBookingEmail = async (booking, user, slot, subject, intro) => {
  if (!isConfigured()) return false;
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to: user.email,
    subject,
    text: `${intro}\n\nSlot: ${slot.slotNumber} (${slot.floor})\nVehicle: ${booking.vehicleNumber}\nStart: ${booking.startTime.toLocaleString()}\nEnd: ${booking.endTime.toLocaleString()}\nEntry pass: ${booking.passCode}\nAmount: ₹${booking.amount}`,
  });
  return true;
};

module.exports = { isConfigured, sendBookingEmail };
