import mongoose from "mongoose";
import Inventory from "../models/Inventory.js";
import Order from "../models/Order.js";

/* ---------------- helpers ---------------- */

function escapeRegex(str = "") {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Auto category based on itemName keywords.
 * (No DB field needed)
 */
export function autoCategory(itemName = "") {
  const n = String(itemName || "").toLowerCase();

  const rules = [
    {
      name: "Rations & Staples",
      keys: [
        "rice", "chawal", "atta", "flour", "maida", "suji", "rava",
        "dal", "lentil", "chana", "rajma", "moong", "masoor",
        "salt", "namak", "sugar", "chini", "oil", "mustard", "soy",
        "tea", "coffee", "poha", "soya", "besan"
      ],
    },
    {
      name: "Spices",
      keys: [
        "masala", "spice", "haldi", "turmeric", "jeera", "cumin",
        "dhaniya", "coriander", "mirch", "chilli", "garam",
        "pepper", "elaichi", "cardamom"
      ],
    },
    {
      name: "Snacks",
      keys: ["chips", "kurkure", "namkeen", "biscuit", "cookies", "chocolate", "wafer", "snack"],
    },
    {
      name: "Cold Drinks",
      keys: ["coke", "cola", "pepsi", "sprite", "fanta", "soda", "soft drink", "cold drink"],
    },
    {
      name: "Dairy",
      keys: ["milk", "dahi", "curd", "paneer", "butter", "cheese", "ghee", "lassi"],
    },
    {
      name: "Personal Care",
      keys: ["soap", "shampoo", "toothpaste", "brush", "cream", "deodorant", "facewash"],
    },
    {
      name: "Household",
      keys: ["detergent", "surf", "vim", "phenyl", "cleaner", "mop", "broom", "harpic"],
    },
  ];

  for (const r of rules) {
    if (r.keys.some((k) => n.includes(k))) return r.name;
  }
  return "Other";
}

function parseSort(sort = "") {
  // allowed: price_asc, price_desc, stock_asc, stock_desc, name_asc, name_desc, newest
  switch (sort) {
    case "price_asc":
      return { pricePerUnit: 1 };
    case "price_desc":
      return { pricePerUnit: -1 };
    case "stock_asc":
      return { stock: 1 };
    case "stock_desc":
      return { stock: -1 };
    case "name_desc":
      return { itemName: -1 };
    case "newest":
      return { createdAt: -1 };
    case "name_asc":
    default:
      return { itemName: 1 };
  }
}

/* ---------------- CRUD ---------------- */

export async function createInventoryItem({ ownerId, payload }) {
  const doc = await Inventory.create({
    ownerId,
    itemName: payload.itemName,
    unit: payload.unit,
    stock: payload.stock,
    pricePerUnit: payload.pricePerUnit,
    gstPercent: payload.gstPercent,
  });

  return {
    ...doc.toObject(),
    category: autoCategory(doc.itemName),
  };
}

export async function listInventoryItems({ ownerId, query }) {
  const {
    search = "",
    category = "",
    sort = "name_asc",
    page = 1,
    limit = 50,
    lowStockOnly = "false",
  } = query;

  const p = Math.max(1, Number(page) || 1);
  const lim = Math.min(200, Math.max(1, Number(limit) || 50));
  const skip = (p - 1) * lim;

  const filter = { ownerId: new mongoose.Types.ObjectId(ownerId) };

  if (search) {
    const rx = new RegExp(escapeRegex(search.trim()), "i");
    filter.itemName = rx;
  }

  if (lowStockOnly === "true") {
    // low stock threshold can be improved later; for now <=5
    filter.stock = { $lte: 5 };
  }

  const sortObj = parseSort(sort);

  const [items, total] = await Promise.all([
    Inventory.find(filter).sort(sortObj).skip(skip).limit(lim).lean(),
    Inventory.countDocuments(filter),
  ]);

  // attach computed categories
  const enriched = items.map((x) => ({
    ...x,
    category: autoCategory(x.itemName),
  }));

  // optional: filter by category after compute (since category not stored)
  const finalItems = category
    ? enriched.filter((x) => x.category.toLowerCase() === String(category).toLowerCase())
    : enriched;

  return {
    items: finalItems,
    page: p,
    limit: lim,
    total,
  };
}

export async function getInventoryItemById({ ownerId, itemId }) {
  const item = await Inventory.findOne({
    _id: itemId,
    ownerId,
  }).lean();

  if (!item) return null;

  return {
    ...item,
    category: autoCategory(item.itemName),
  };
}

export async function updateInventoryItem({ ownerId, itemId, payload }) {
  const allowed = ["itemName", "unit", "stock", "pricePerUnit", "gstPercent"];
  const updates = {};

  for (const k of allowed) {
    if (payload[k] !== undefined) updates[k] = payload[k];
  }

  const updated = await Inventory.findOneAndUpdate(
    { _id: itemId, ownerId },
    { $set: updates },
    { new: true, runValidators: true }
  ).lean();

  if (!updated) return null;

  return {
    ...updated,
    category: autoCategory(updated.itemName),
  };
}

export async function deleteInventoryItem({ ownerId, itemId }) {
  const out = await Inventory.findOneAndDelete({ _id: itemId, ownerId }).lean();
  return out || null;
}

/* ---------------- Sales Chart (per item) ----------------
   Reads from Order.items
   Assumptions:
   - Order schema has: ownerId, createdAt, items:[{ name, quantity, total, ... }]
   - Inventory.itemName is lowercase; your billing service also uses lower-case names
---------------------------------------------------------- */

export async function getItemSalesSeries({ ownerId, itemId, days = 14 }) {
  const item = await Inventory.findOne({ _id: itemId, ownerId }).lean();
  if (!item) return null;

  const d = Math.min(120, Math.max(1, Number(days) || 14));
  const end = new Date();
  const start = new Date(Date.now() - (d - 1) * 24 * 60 * 60 * 1000);
  start.setHours(0, 0, 0, 0);

  const itemName = String(item.itemName || "").toLowerCase().trim();

  const rows = await Order.aggregate([
    {
      $match: {
        ownerId: new mongoose.Types.ObjectId(ownerId),
        createdAt: { $gte: start, $lte: end },
        "items.name": itemName,
      },
    },
    { $unwind: "$items" },
    { $match: { "items.name": itemName } },
    {
      $group: {
        _id: {
          day: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
        },
        qty: { $sum: { $ifNull: ["$items.quantity", 0] } },
        revenue: { $sum: { $ifNull: ["$items.total", 0] } },
        orders: { $sum: 1 },
      },
    },
    { $sort: { "_id.day": 1 } },
  ]);

  // fill missing days
  const map = new Map(rows.map((r) => [r._id.day, r]));
  const series = [];

  for (let i = 0; i < d; i++) {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    const key = day.toISOString().slice(0, 10);

    const found = map.get(key);
    series.push({
      day: key, // frontend can show nicely
      qty: Math.round(found?.qty || 0),
      revenue: Math.round(found?.revenue || 0),
      orders: found?.orders || 0,
    });
  }

  return {
    item: {
      _id: item._id,
      itemName: item.itemName,
      unit: item.unit,
      category: autoCategory(item.itemName),
    },
    days: d,
    series,
  };
}
