import express from "express";
import authMiddleware from "../middlewares/auth.middlewares.js";

import {
  getSummary,
  getInventoryLow,
  getSales7d,
  getOrderStatus,
  getNotifications,
  getSalesDay,
} from "../controllers/dashboard.controller.js";

const router = express.Router();

// ✅ final endpoints (when mounted at /api/dashboard):
// GET /api/dashboard/summary
// GET /api/dashboard/inventory-low
// GET /api/dashboard/sales-7d
// GET /api/dashboard/order-status
// GET /api/dashboard/notifications
// GET /api/dashboard  (test)

router.get("/", authMiddleware, (req, res) => {
  res.json({ message: "Dashboard OK", owner: req.owner });
});

router.get("/summary", authMiddleware, getSummary);
router.get("/inventory-low", authMiddleware, getInventoryLow);
router.get("/sales-7d", authMiddleware, getSales7d);
router.get("/order-status", authMiddleware, getOrderStatus);
router.get("/notifications", authMiddleware, getNotifications);
router.get("/sales-day", authMiddleware, getSalesDay); // ✅ add


export default router;
