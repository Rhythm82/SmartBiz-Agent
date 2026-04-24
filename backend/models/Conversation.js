import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Owner",
      required: true
    },

    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true
    },

    stage: {
      type: String,
      enum: ["ASK_NAME", "ASK_ADDRESS", "READY", "ASK_PAYMENT"],
      default: "ASK_NAME"
    }
  },
  { timestamps: true }
);

export default mongoose.model("Conversation", conversationSchema);
