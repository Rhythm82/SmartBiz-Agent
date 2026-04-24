import express from "express";
import { createPaymentOrder } from "../controllers/payment.controller.js";

const router = express.Router();

// For dashboard/manual create
router.post("/create-order", createPaymentOrder);

// ❌ DO NOT define /webhook here anymore (it’s in server.js as RAW)
export default router;
