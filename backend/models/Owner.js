import mongoose from "mongoose";

const ownerSchema = new mongoose.Schema(
  {
    ownerName: {
      type: String,
      required: true,
      trim: true,
    },

    businessCategory: {
      type: String,
      required: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },

    phone: {
      type: String,
      required: true,
    },

    address: {
      type: String,
      required: true,
    },

    password: {
      type: String,
      required: true,
      select: false, // 🔐 VERY IMPORTANT
    },
  },
  { timestamps: true },
);

export default mongoose.model("Owner", ownerSchema);
