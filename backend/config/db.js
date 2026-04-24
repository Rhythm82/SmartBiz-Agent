import mongoose from "mongoose";
import dns from "node:dns/promises";

// 🔥 FORCE PUBLIC DNS (FIXES querySrv ECONNREFUSED)
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ MongoDB Connected");
  } catch (err) {
    console.error("❌ MongoDB Error:", err);
    process.exit(1);
  }
};

export default connectDB;
