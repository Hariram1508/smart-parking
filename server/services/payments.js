const crypto = require('crypto');
const Razorpay = require('razorpay');

const isConfigured = () => Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

const client = () => {
  if (!isConfigured()) {
    const error = new Error('Razorpay is not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to server/.env.');
    error.status = 503;
    throw error;
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
};

const createOrder = (amount, notes) => client().orders.create({
  amount: Math.round(amount * 100),
  currency: 'INR',
  receipt: `sp_${crypto.randomBytes(8).toString('hex')}`,
  notes,
});

const verifySignature = (orderId, paymentId, signature) => {
  if (!isConfigured() || !orderId || !paymentId || !signature) return false;
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest();
  let actual;
  try {
    actual = Buffer.from(signature, 'hex');
  } catch {
    return false;
  }
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
};

module.exports = { client, createOrder, isConfigured, verifySignature };
