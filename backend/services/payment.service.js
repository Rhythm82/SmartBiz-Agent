import dotenv from "dotenv";
dotenv.config();

import Razorpay from "razorpay";

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

export async function createPaymentLink({ amount, description, orderId, referenceId }) {
  const ref = referenceId || `${orderId}-${Date.now()}`; // ✅ unique

  // Razorpay expects paise
  const amountInPaise = Math.round(Number(amount || 0) * 100);

  const link = await razorpay.paymentLink.create({
    amount: amountInPaise,
    currency: "INR",
    description: description || `Order ${orderId}`,
    reference_id: ref, // ✅ no collision now
    notes: {
      orderId: String(orderId),
    },
  });

  return link;
}
