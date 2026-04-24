import mongoose from "mongoose";

const customerSchema = new mongoose.Schema(
  {
     ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Owner",
      required: true
    },

    whatsappNumber: {
      type: String,
      required: true,
      unique: true
    },

    name: {
      type: String,
    },

    address: {
      type: String,
    }
  },
  { timestamps: true }
);

const Customer = mongoose.model("Customer", customerSchema);

export default Customer;