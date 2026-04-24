import express from "express";
import authMiddleware from "../middlewares/auth.middlewares.js";
import {
  listCustomers,
  getCustomerDetailsController,
} from "../controllers/customer.controller.js";

const router = express.Router();

// GET /api/customers
router.get("/", authMiddleware, listCustomers);

// GET /api/customers/:id/details?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get("/:id/details", authMiddleware, getCustomerDetailsController);

export default router;
