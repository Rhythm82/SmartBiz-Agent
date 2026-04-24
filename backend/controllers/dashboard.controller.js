import mongoose from "mongoose";
import Order from "../models/Order.js";
import Customer from "../models/Customer.js";
import Inventory from "../models/Inventory.js";

/**
 * Returns IST day range, with optional day offset:
 * offset=0 -> today
 * offset=-1 -> yesterday
 * offset=+1 -> tomorrow (not used)
 */
function getDayRangeIST(offsetDays = 0) {
  const now = new Date();
  const ist = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));

  ist.setDate(ist.getDate() + Number(offsetDays || 0));

  const start = new Date(ist);
  start.setHours(0, 0, 0, 0);

  const end = new Date(ist);
  end.setHours(23, 59, 59, 999);

  return { start: new Date(start.toISOString()), end: new Date(end.toISOString()) };
}

function getLast7DaysRangeIST() {
  const now = new Date();
  const ist = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));

  const end = new Date(ist);
  end.setHours(23, 59, 59, 999);

  const start = new Date(ist);
  start.setDate(start.getDate() - 6);
  start.setHours(0, 0, 0, 0);

  return { start: new Date(start.toISOString()), end: new Date(end.toISOString()) };
}

/**
 * ✅ Helper: normalize paymentStatus values
 * You use: "paid", "paylater"
 */
function normalizePayStatus(x) {
  const s = String(x || "").toLowerCase();
  if (s === "paid") return "paid";
  if (s === "paylater") return "paylater";
  // default bucket = pending/unset
  return "pending";
}

/**
 * ✅ /api/dashboard/summary
 * Returns:
 * - todayOrders
 * - totalSalesToday (paid + paylater amount)
 * - split counts + amounts: paid / paylater
 * - customers stats
 */
export const getSummary = async (req, res) => {
  try {
    const ownerId = req.owner?._id;
    if (!ownerId) return res.status(401).json({ message: "Unauthorized" });

    const { start, end } = getDayRangeIST(0);

    // Aggregate today: counts + amounts split by paymentStatus
    const rows = await Order.aggregate([
      {
        $match: {
          ownerId: new mongoose.Types.ObjectId(ownerId),
          createdAt: { $gte: start, $lte: end },
        },
      },
      {
        $project: {
          grandTotal: { $ifNull: ["$grandTotal", 0] },
          paymentStatus: 1,
        },
      },
      {
        $addFields: {
          payKey: {
            $switch: {
              branches: [
                { case: { $eq: ["$paymentStatus", "paid"] }, then: "paid" },
                { case: { $eq: ["$paymentStatus", "paylater"] }, then: "paylater" },
              ],
              default: "pending",
            },
          },
        },
      },
      {
        $group: {
          _id: "$payKey",
          orders: { $sum: 1 },
          amount: { $sum: "$grandTotal" },
        },
      },
    ]);

    const map = { paid: { orders: 0, amount: 0 }, paylater: { orders: 0, amount: 0 }, pending: { orders: 0, amount: 0 } };
    rows.forEach((r) => {
      const k = normalizePayStatus(r._id);
      map[k] = { orders: r.orders || 0, amount: r.amount || 0 };
    });

    const todayOrders = map.paid.orders + map.paylater.orders + map.pending.orders;
    const totalSalesToday = Math.round(map.paid.amount + map.paylater.amount); // ✅ paid+paylater only

    // Customers: total + new today
    const totalCustomers = await Customer.countDocuments({ ownerId });
    const newCustomersToday = await Customer.countDocuments({
      ownerId,
      createdAt: { $gte: start, $lte: end },
    });

    // Repeat customers = customers with >= 2 orders
    const repeatAgg = await Order.aggregate([
      { $match: { ownerId: new mongoose.Types.ObjectId(ownerId) } },
      { $group: { _id: "$customer", orders: { $sum: 1 } } },
      { $match: { orders: { $gte: 2 } } },
      { $count: "repeatCustomers" },
    ]);
    const repeatCustomers = repeatAgg[0]?.repeatCustomers || 0;

    return res.json({
      todayOrders,
      totalSalesToday,

      // ✅ payment split (COUNTS + AMOUNTS)
      paid: {
        orders: map.paid.orders,
        amount: Math.round(map.paid.amount),
      },
      paylater: {
        orders: map.paylater.orders,
        amount: Math.round(map.paylater.amount),
      },

      customers: {
        total: totalCustomers,
        new: newCustomersToday,
        repeat: repeatCustomers,
      },
    });
  } catch (err) {
    console.error("getSummary error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ✅ /api/dashboard/sales-day?offset=0
 * For Greeting arrows (prev/next day totals)
 */
export const getSalesDay = async (req, res) => {
  try {
    const ownerId = req.owner?._id;
    if (!ownerId) return res.status(401).json({ message: "Unauthorized" });

    const offset = Number(req.query.offset || 0);
    const { start, end } = getDayRangeIST(offset);

    const rows = await Order.aggregate([
      {
        $match: {
          ownerId: new mongoose.Types.ObjectId(ownerId),
          createdAt: { $gte: start, $lte: end },
        },
      },
      {
        $project: {
          grandTotal: { $ifNull: ["$grandTotal", 0] },
          paymentStatus: 1,
        },
      },
      {
        $addFields: {
          payKey: {
            $switch: {
              branches: [
                { case: { $eq: ["$paymentStatus", "paid"] }, then: "paid" },
                { case: { $eq: ["$paymentStatus", "paylater"] }, then: "paylater" },
              ],
              default: "pending",
            },
          },
        },
      },
      {
        $group: {
          _id: "$payKey",
          orders: { $sum: 1 },
          amount: { $sum: "$grandTotal" },
        },
      },
    ]);

    const map = { paid: { orders: 0, amount: 0 }, paylater: { orders: 0, amount: 0 }, pending: { orders: 0, amount: 0 } };
    rows.forEach((r) => {
      const k = normalizePayStatus(r._id);
      map[k] = { orders: r.orders || 0, amount: r.amount || 0 };
    });

    const totalOrders = map.paid.orders + map.paylater.orders + map.pending.orders;
    const totalSales = Math.round(map.paid.amount + map.paylater.amount);

    return res.json({
      offset,
      start,
      end,
      totalOrders,
      totalSales,
      paid: { orders: map.paid.orders, amount: Math.round(map.paid.amount) },
      paylater: { orders: map.paylater.orders, amount: Math.round(map.paylater.amount) },
    });
  } catch (err) {
    console.error("getSalesDay error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ✅ /api/dashboard/inventory-low?threshold=5&limit=5
export const getInventoryLow = async (req, res) => {
  try {
    const ownerId = req.owner?._id;
    if (!ownerId) return res.status(401).json({ message: "Unauthorized" });

    const threshold = Number(req.query.threshold || 5);
    const limit = Number(req.query.limit || 5);

    const lowItems = await Inventory.find({
      ownerId,
      stock: { $lte: threshold },
    })
      .sort({ stock: 1 })
      .limit(limit)
      .select("itemName stock unit");

    return res.json(
      lowItems.map((x) => ({
        name: x.itemName,
        qty: x.stock,
        unit: x.unit,
      }))
    );
  } catch (err) {
    console.error("getInventoryLow error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ✅ /api/dashboard/sales-7d
export const getSales7d = async (req, res) => {
  try {
    const ownerId = req.owner?._id;
    if (!ownerId) return res.status(401).json({ message: "Unauthorized" });

    const { start, end } = getLast7DaysRangeIST();

    const rows = await Order.aggregate([
      {
        $match: {
          ownerId: new mongoose.Types.ObjectId(ownerId),
          createdAt: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: {
            day: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
            },
          },
          revenue: { $sum: { $ifNull: ["$grandTotal", 0] } },
          orders: { $sum: 1 },
        },
      },
      { $sort: { "_id.day": 1 } },
    ]);

    const map = new Map(rows.map((r) => [r._id.day, r]));
    const result = [];

    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);

      const key = d.toISOString().slice(0, 10);
      const dayLabel = d.toLocaleDateString("en-US", { weekday: "short" });

      const found = map.get(key);
      result.push({
        day: dayLabel,
        revenue: Math.round(found?.revenue || 0),
        orders: found?.orders || 0,
      });
    }

    return res.json(result);
  } catch (err) {
    console.error("getSales7d error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ✅ /api/dashboard/order-status
 * NOW returns paid vs paylater COUNTS (not %)
 * This fixes donut chart.
 */
export const getOrderStatus = async (req, res) => {
  try {
    const ownerId = req.owner?._id;
    if (!ownerId) return res.status(401).json({ message: "Unauthorized" });

    const rows = await Order.aggregate([
      { $match: { ownerId: new mongoose.Types.ObjectId(ownerId) } },
      {
        $group: {
          _id: "$paymentStatus",
          count: { $sum: 1 },
        },
      },
    ]);

    let paid = 0;
    let paylater = 0;

    rows.forEach((r) => {
      const k = normalizePayStatus(r._id);
      if (k === "paid") paid += r.count || 0;
      if (k === "paylater") paylater += r.count || 0;
    });

    return res.json([
      { name: "Paid", value: paid },
      { name: "Pay Later", value: paylater },
    ]);
  } catch (err) {
    console.error("getOrderStatus error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ✅ /api/dashboard/notifications
export const getNotifications = async (req, res) => {
  try {
    const ownerId = req.owner?._id;
    if (!ownerId) return res.status(401).json({ message: "Unauthorized" });

    const recentOrders = await Order.find({ ownerId })
      .sort({ createdAt: -1 })
      .limit(2)
      .populate("customer", "name whatsappNumber");

    const lowItems = await Inventory.find({ ownerId, stock: { $lte: 5 } })
      .sort({ stock: 1 })
      .limit(1);

    const notes = [];

    recentOrders.forEach((o) => {
      const cname = o.customer?.name || o.customer?.whatsappNumber || "Customer";
      notes.push({
        id: String(o._id),
        text: `New order from ${cname} • ₹${o.grandTotal || 0}`,
        time: o.createdAt,
      });
    });

    if (lowItems[0]) {
      notes.push({
        id: String(lowItems[0]._id),
        text: `Low stock: ${lowItems[0].itemName} (${lowItems[0].stock} ${lowItems[0].unit} left)`,
        time: lowItems[0].updatedAt,
      });
    }

    return res.json(notes.slice(0, 3));
  } catch (err) {
    console.error("getNotifications error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
