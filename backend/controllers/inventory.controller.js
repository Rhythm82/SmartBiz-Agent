import mongoose from "mongoose";
import {
  createInventoryItem,
  listInventoryItems,
  getInventoryItemById,
  updateInventoryItem,
  deleteInventoryItem,
  getItemSalesSeries,
} from "../services/inventory.service.js";

export const createItem = async (req, res) => {
  try {
    const ownerId = req.owner?._id;
    if (!ownerId) return res.status(401).json({ message: "Unauthorized" });

    const payload = req.body || {};
    const item = await createInventoryItem({ ownerId, payload });

    return res.status(201).json(item);
  } catch (err) {
    // duplicate itemName per owner (unique index)
    if (err?.code === 11000) {
      return res.status(409).json({ message: "Item already exists in your inventory." });
    }
    console.error("createItem error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

export const listItems = async (req, res) => {
  try {
    const ownerId = req.owner?._id;
    if (!ownerId) return res.status(401).json({ message: "Unauthorized" });

    const data = await listInventoryItems({ ownerId, query: req.query || {} });
    return res.json(data);
  } catch (err) {
    console.error("listItems error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

export const getItem = async (req, res) => {
  try {
    const ownerId = req.owner?._id;
    if (!ownerId) return res.status(401).json({ message: "Unauthorized" });

    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid item id" });
    }

    const item = await getInventoryItemById({ ownerId, itemId: id });
    if (!item) return res.status(404).json({ message: "Item not found" });

    return res.json(item);
  } catch (err) {
    console.error("getItem error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

export const updateItem = async (req, res) => {
  try {
    const ownerId = req.owner?._id;
    if (!ownerId) return res.status(401).json({ message: "Unauthorized" });

    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid item id" });
    }

    const updated = await updateInventoryItem({
      ownerId,
      itemId: id,
      payload: req.body || {},
    });

    if (!updated) return res.status(404).json({ message: "Item not found" });
    return res.json(updated);
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ message: "Another item with this name already exists." });
    }
    console.error("updateItem error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

export const deleteItem = async (req, res) => {
  try {
    const ownerId = req.owner?._id;
    if (!ownerId) return res.status(401).json({ message: "Unauthorized" });

    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid item id" });
    }

    const deleted = await deleteInventoryItem({ ownerId, itemId: id });
    if (!deleted) return res.status(404).json({ message: "Item not found" });

    return res.json({ ok: true });
  } catch (err) {
    console.error("deleteItem error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

// GET /api/inventory/:id/sales?days=14
export const getItemSales = async (req, res) => {
  try {
    const ownerId = req.owner?._id;
    if (!ownerId) return res.status(401).json({ message: "Unauthorized" });

    const { id } = req.params;
    const days = req.query.days;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid item id" });
    }

    const data = await getItemSalesSeries({ ownerId, itemId: id, days });
    if (!data) return res.status(404).json({ message: "Item not found" });

    return res.json(data);
  } catch (err) {
    console.error("getItemSales error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};
