import mongoose from "mongoose";

const inventorySchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Owner",
      required: true
    },

    itemName: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },

    unit: {
      type: String,
      enum: ["kg", "g", "l", "ml", "pcs"],
      required: true
    },

    stock: {
      type: Number,
      required: true,
      min: 0
    },

    pricePerUnit: {
      type: Number,
      required: true,
      min: 0
    },

    gstPercent: {
      type: Number,
      required: true,
      min: 0
    }
  },
  { timestamps: true }
);

inventorySchema.index({ ownerId: 1, itemName: 1 }, { unique: true });

export default mongoose.model("Inventory", inventorySchema);
