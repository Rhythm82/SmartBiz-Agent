import dotenv from "dotenv";
dotenv.config({ override: true });
import express from "express";
import cors from "cors";

import webhookRoutes from "./routes/webhook.routes.js";
import authRoutes from "./routes/auth.routes.js";
import connectDB from "./config/db.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import orderRoutes from "./routes/order.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import voiceRoutes from "./routes/voice.routes.js";
import inventoryRoutes from "./routes/inventory.routes.js";
import customerRoutes from "./routes/customer.routes.js";

// ✅ import ONLY webhook handler here
import { razorpayWebhook } from "./controllers/payment.controller.js";

const app = express();
const PORT = process.env.PORT || 8000;

connectDB();
app.use(cors());

/**
 * ✅ Razorpay webhook MUST use RAW body for signature verification
 * and MUST be registered BEFORE express.json()
 */
app.post("/api/payment/webhook", express.raw({ type: "*/*" }), razorpayWebhook);

// ✅ Normal parsers for all other routes
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/webhook", webhookRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/voice", voiceRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/customers", customerRoutes);

app.get("/api/test", (req, res) => res.json({ message: "API is working fine" }));

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
