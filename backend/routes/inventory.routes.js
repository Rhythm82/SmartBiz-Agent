import express from "express";
import authMiddleware from "../middlewares/auth.middlewares.js";

import {
  createItem,
  listItems,
  getItem,
  updateItem,
  deleteItem,
  getItemSales,
} from "../controllers/inventory.controller.js";

const router = express.Router();

// Mounted at: /api/inventory
router.get("/", authMiddleware, listItems);
router.post("/", authMiddleware, createItem);

router.get("/:id", authMiddleware, getItem);
router.patch("/:id", authMiddleware, updateItem);
router.delete("/:id", authMiddleware, deleteItem);

router.get("/:id/sales", authMiddleware, getItemSales);

export default router;
