import mongoose from "mongoose";
import Customer from "../models/Customer.js";
import Order from "../models/Order.js";

/**
 * Aggregation helper: order counts by customer for a given owner
 */
async function getOrderCountsByCustomer(ownerId) {
  const rows = await Order.aggregate([
    { $match: { ownerId: new mongoose.Types.ObjectId(ownerId) } },
    { $group: { _id: "$customer", totalOrders: { $sum: 1 }, lastOrderAt: { $max: "$createdAt" } } },
  ]);

  const map = new Map();
  for (const r of rows) map.set(String(r._id), { totalOrders: r.totalOrders, lastOrderAt: r.lastOrderAt });
  return map;
}

/**
 * GET /api/customers
 * List customers (latest customers at top) with totalOrders in row list
 */
export async function listCustomersForOwner({ ownerId }) {
  const customers = await Customer.find({ ownerId })
    .sort({ createdAt: -1 })
    .lean();

  const countsMap = await getOrderCountsByCustomer(ownerId);

  return customers.map((c) => {
    const stats = countsMap.get(String(c._id)) || { totalOrders: 0, lastOrderAt: null };
    return {
      _id: c._id,
      name: c.name || "Unnamed",
      whatsappNumber: c.whatsappNumber,
      address: c.address || "",
      createdAt: c.createdAt,
      totalOrders: stats.totalOrders,
      lastOrderAt: stats.lastOrderAt,
    };
  });
}

/**
 * GET /api/customers/:id
 * Customer profile + stats + last 15 orders + 30-day chart series
 */
export async function getCustomerDetailsForOwner({ ownerId, customerId }) {
  const customer = await Customer.findOne({ _id: customerId, ownerId }).lean();
  if (!customer) return null;

  // --- order stats ---
  const statsRows = await Order.aggregate([
    {
      $match: {
        ownerId: new mongoose.Types.ObjectId(ownerId),
        customer: new mongoose.Types.ObjectId(customerId),
      },
    },
    {
      $group: {
        _id: "$paymentStatus",
        count: { $sum: 1 },
        amount: { $sum: { $ifNull: ["$grandTotal", 0] } },
      },
    },
  ]);

  let totalOrders = 0;
  let paidOrders = 0;
  let payLaterOrders = 0;
  let paidAmount = 0;
  let dueAmount = 0;

  for (const r of statsRows) {
    totalOrders += r.count;
    if (r._id === "paid") {
      paidOrders = r.count;
      paidAmount = Math.round(r.amount || 0);
    }
    if (r._id === "paylater") {
      payLaterOrders = r.count;
      dueAmount = Math.round(r.amount || 0);
    }
  }

  // --- recent orders list (for "View Order" buttons) ---
  const recentOrders = await Order.find({
    ownerId,
    customer: customerId,
  })
    .sort({ createdAt: -1 })
    .limit(15)
    .select("_id createdAt grandTotal paymentStatus status")
    .lean();

  // --- last 30 days series (bar chart) ---
  const since = new Date();
  since.setDate(since.getDate() - 30);

  const series = await Order.aggregate([
    {
      $match: {
        ownerId: new mongoose.Types.ObjectId(ownerId),
        customer: new mongoose.Types.ObjectId(customerId),
        createdAt: { $gte: since },
      },
    },
    {
      $group: {
        _id: {
          y: { $year: "$createdAt" },
          m: { $month: "$createdAt" },
          d: { $dayOfMonth: "$createdAt" },
        },
        orders: { $sum: 1 },
        amount: { $sum: { $ifNull: ["$grandTotal", 0] } },
      },
    },
    { $sort: { "_id.y": 1, "_id.m": 1, "_id.d": 1 } },
  ]);

  const chart = series.map((s) => {
    const yyyy = s._id.y;
    const mm = String(s._id.m).padStart(2, "0");
    const dd = String(s._id.d).padStart(2, "0");
    return {
      date: `${yyyy}-${mm}-${dd}`,
      orders: s.orders,
      amount: Math.round(s.amount || 0),
    };
  });

  return {
    customer: {
      _id: customer._id,
      name: customer.name || "Unnamed",
      whatsappNumber: customer.whatsappNumber,
      address: customer.address || "",
      createdAt: customer.createdAt,
    },
    stats: {
      totalOrders,
      paidOrders,
      payLaterOrders,
      paidAmount,
      dueAmount,
    },
    recentOrders,
    chart, // last 30 days
  };
}

function toDateOnlyStart(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function toDateOnlyEnd(d) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

function defaultRange30Days() {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 29); // inclusive 30 days
  return { start, end };
}

export async function getCustomerDetails({ ownerId, customerId, from, to }) {
  if (!mongoose.Types.ObjectId.isValid(customerId)) {
    const err = new Error("Invalid customer id");
    err.statusCode = 400;
    throw err;
  }

  const customer = await Customer.findOne({ _id: customerId, ownerId }).lean();
  if (!customer) {
    const err = new Error("Customer not found");
    err.statusCode = 404;
    throw err;
  }

  const range = defaultRange30Days();
  const startDate = from ? toDateOnlyStart(from) : toDateOnlyStart(range.start);
  const endDate = to ? toDateOnlyEnd(to) : toDateOnlyEnd(range.end);

  // --------- STATS (all-time) ----------
  const statsAgg = await Order.aggregate([
    {
      $match: {
        ownerId: new mongoose.Types.ObjectId(ownerId),
        customer: new mongoose.Types.ObjectId(customerId),
      },
    },
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        totalValue: { $sum: { $ifNull: ["$grandTotal", 0] } },

        paidOrders: {
          $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, 1, 0] },
        },
        paidValue: {
          $sum: {
            $cond: [
              { $eq: ["$paymentStatus", "paid"] },
              { $ifNull: ["$grandTotal", 0] },
              0,
            ],
          },
        },

        dueOrders: {
          $sum: { $cond: [{ $eq: ["$paymentStatus", "paylater"] }, 1, 0] },
        },
        dueValue: {
          $sum: {
            $cond: [
              { $eq: ["$paymentStatus", "paylater"] },
              { $ifNull: ["$grandTotal", 0] },
              0,
            ],
          },
        },
      },
    },
  ]);

  const stats = statsAgg?.[0] || {
    totalOrders: 0,
    totalValue: 0,
    paidOrders: 0,
    paidValue: 0,
    dueOrders: 0,
    dueValue: 0,
  };

  // --------- CHART (date range) ----------
  const dailyAgg = await Order.aggregate([
    {
      $match: {
        ownerId: new mongoose.Types.ObjectId(ownerId),
        customer: new mongoose.Types.ObjectId(customerId),
        createdAt: { $gte: startDate, $lte: endDate },
      },
    },
    {
      $group: {
        _id: {
          day: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
        },
        total: { $sum: { $ifNull: ["$grandTotal", 0] } },
        count: { $sum: 1 },
      },
    },
    { $sort: { "_id.day": 1 } },
  ]);

  // Convert to { date, value }
  const chartData = dailyAgg.map((d) => ({
    date: d._id.day,
    value: Math.round(d.total || 0),
    orders: d.count || 0,
  }));

  // --------- ORDERS LIST (recent first) ----------
  const orders = await Order.find({
    ownerId,
    customer: customerId,
  })
    .sort({ createdAt: -1 })
    .select("_id createdAt grandTotal paymentStatus dueDate status")
    .lean();

  return {
    customer,
    stats: {
      totalOrders: stats.totalOrders || 0,
      totalValue: Math.round(stats.totalValue || 0),
      paidOrders: stats.paidOrders || 0,
      paidValue: Math.round(stats.paidValue || 0),
      dueOrders: stats.dueOrders || 0,
      dueValue: Math.round(stats.dueValue || 0),
    },
    range: {
      from: startDate.toISOString().slice(0, 10),
      to: endDate.toISOString().slice(0, 10),
    },
    chartData,
    orders: orders.map((o) => ({
      ...o,
      grandTotal: Math.round(o.grandTotal || 0),
    })),
  };
}