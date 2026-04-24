import express from "express";
import authMiddleware from "../middlewares/auth.middlewares.js";
import {
  getMyOrders,
  listOrders,
  getOrderById,
  deleteOrderById,
  downloadOrderInvoicePdf,
} from "../controllers/order.controller.js";

const router = express.Router();

/**
 * Mounted at: /api/orders
 *
 * GET  /api/orders             -> listOrders (filters + totals + pagination)
 * GET  /api/orders/recent       -> getMyOrders (your old one, unchanged)
 * GET  /api/orders/:id          -> getOrderById (for view order page later)
 */

router.get("/", authMiddleware, listOrders);
router.get("/recent", authMiddleware, getMyOrders);
router.get("/:id", authMiddleware, getOrderById);
router.get("/:id/invoice", authMiddleware, downloadOrderInvoicePdf);
router.delete("/:id", authMiddleware, deleteOrderById);
export default router;
