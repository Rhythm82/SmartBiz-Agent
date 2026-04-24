import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "Owner", required: true },

    customer: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true },

    items: [
      {
        name: String,
        quantity: Number,
        unit: String,
        price: Number,
        gstPercent: Number,
        gstAmount: Number,
        total: Number,
      },
    ],

    subTotal: Number,
    gstTotal: Number,
    grandTotal: Number,

    status: {
      type: String,
      enum: ["placed", "processing", "billed"],
      default: "placed",
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "paylater"],
      default: "pending",
    },

    // ✅ for paylater window (3-4 days etc)
    dueDate: { type: Date, default: null },

    // Razorpay Payment Link fields
    razorpayOrderId: String,   // plink_...
    razorpayPaymentId: String, // pay_...

    // ✅ Invoice stored in Mongo (GridFS id)
    invoice: {
      number: { type: String, default: null },
      fileName: { type: String, default: null },
      gridFsId: { type: mongoose.Schema.Types.ObjectId, default: null },
      generatedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

export default mongoose.model("Order", orderSchema);
