import mongoose from "mongoose";
import Order from "../models/Order.js";

/* ---------------- IST HELPERS ---------------- */

function getDayRangeIST(offsetDays = 0) {
  const now = new Date();
  const ist = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));

  const start = new Date(ist);
  start.setDate(start.getDate() + offsetDays);
  start.setHours(0, 0, 0, 0);

  const end = new Date(ist);
  end.setDate(end.getDate() + offsetDays);
  end.setHours(23, 59, 59, 999);

  return { start: new Date(start.toISOString()), end: new Date(end.toISOString()) };
}

function parseRangeFromTo(from, to) {
  // from/to expected YYYY-MM-DD
  if (!from || !to) return getDayRangeIST(0);

  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T23:59:59.999`);

  return { start: new Date(start.toISOString()), end: new Date(end.toISOString()) };
}

/* ---------------- EXISTING (KEEP) ---------------- */

export const getMyOrders = async (req, res) => {
  const orders = await Order.find({ ownerId: req.owner._id })
    .populate("customer", "name whatsappNumber")
    .sort({ createdAt: -1 })
    .limit(10);

  res.json(orders);
};

/* ---------------- LIST ORDERS (Orders Page) ---------------- */
/**
 * GET /api/orders
 * Query:
 * - dayOffset=0/-1/-2  OR  from=YYYY-MM-DD&to=YYYY-MM-DD
 * - search=rahul/9174...
 * - page, limit
 */
export const listOrders = async (req, res) => {
  try {
    const ownerId = req.owner?._id;
    if (!ownerId) return res.status(401).json({ message: "Unauthorized" });

    const { search = "", page = 1, limit = 20, dayOffset, from, to } = req.query;

    const p = Math.max(1, Number(page));
    const l = Math.min(50, Math.max(5, Number(limit)));
    const skip = (p - 1) * l;

    const range =
      dayOffset != null ? getDayRangeIST(Number(dayOffset)) : parseRangeFromTo(from, to);

    const ownerObjId = new mongoose.Types.ObjectId(ownerId);
    const searchText = String(search).trim();

    const pipeline = [
      {
        $match: {
          ownerId: ownerObjId,
          createdAt: { $gte: range.start, $lte: range.end },
        },
      },
      {
        $lookup: {
          from: "customers",
          localField: "customer",
          foreignField: "_id",
          as: "customerDoc",
        },
      },
      { $unwind: { path: "$customerDoc", preserveNullAndEmptyArrays: true } },
    ];

    if (searchText) {
      pipeline.push({
        $match: {
          $or: [
            { "customerDoc.name": { $regex: searchText, $options: "i" } },
            { "customerDoc.whatsappNumber": { $regex: searchText, $options: "i" } },
          ],
        },
      });
    }

    const facet = await Order.aggregate([
      ...pipeline,
      {
        $facet: {
          meta: [{ $count: "total" }],
          totals: [
            {
              $group: {
                _id: null,
                totalAmount: { $sum: { $ifNull: ["$grandTotal", 0] } },

                paidCount: {
                  $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, 1, 0] },
                },
                paidAmount: {
                  $sum: {
                    $cond: [
                      { $eq: ["$paymentStatus", "paid"] },
                      { $ifNull: ["$grandTotal", 0] },
                      0,
                    ],
                  },
                },

                paylaterCount: {
                  $sum: { $cond: [{ $eq: ["$paymentStatus", "paylater"] }, 1, 0] },
                },
                paylaterAmount: {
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
          ],
          rows: [
            { $sort: { createdAt: -1 } },
            { $skip: skip },
            { $limit: l },
            {
              $project: {
                _id: 1,
                createdAt: 1,
                grandTotal: 1,
                paymentStatus: 1,
                status: 1,
                customerName: "$customerDoc.name",
                whatsappNumber: "$customerDoc.whatsappNumber",
              },
            },
          ],
        },
      },
    ]);

    const total = facet?.[0]?.meta?.[0]?.total || 0;
    const totals = facet?.[0]?.totals?.[0] || {
      totalAmount: 0,
      paidCount: 0,
      paidAmount: 0,
      paylaterCount: 0,
      paylaterAmount: 0,
    };

    return res.json({
      range,
      meta: { total, page: p, limit: l },
      totals: {
        totalAmount: Math.round(totals.totalAmount || 0),
        paidCount: totals.paidCount || 0,
        paidAmount: Math.round(totals.paidAmount || 0),
        paylaterCount: totals.paylaterCount || 0,
        paylaterAmount: Math.round(totals.paylaterAmount || 0),
      },
      rows: facet?.[0]?.rows || [],
    });
  } catch (err) {
    console.error("listOrders error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/* ---------------- VIEW SINGLE ORDER ---------------- */

export const getOrderById = async (req, res) => {
  try {
    const ownerId = req.owner?._id;
    if (!ownerId) return res.status(401).json({ message: "Unauthorized" });

    const order = await Order.findOne({ _id: req.params.id, ownerId }).populate(
      "customer",
      "name whatsappNumber address"
    );

    if (!order) return res.status(404).json({ message: "Order not found" });

    return res.json(order);
  } catch (err) {
    console.error("getOrderById error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/* ---------------- DOWNLOAD INVOICE PDF (GridFS) ---------------- */

export const downloadOrderInvoicePdf = async (req, res) => {
  try {
    const ownerId = req.owner?._id;
    if (!ownerId) return res.status(401).json({ message: "Unauthorized" });

    const order = await Order.findOne({ _id: req.params.id, ownerId }).select("invoice");
    if (!order) return res.status(404).json({ message: "Order not found" });

    const gridFsId = order?.invoice?.gridFsId;
    const filename = order?.invoice?.fileName || `invoice-${req.params.id}.pdf`;

    if (!gridFsId) {
      return res.status(404).json({ message: "Invoice not found for this order" });
    }

    const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
      bucketName: "invoices",
    });

    let fileId;
    try {
      fileId = typeof gridFsId === "string" ? new mongoose.Types.ObjectId(gridFsId) : gridFsId;
    } catch {
      return res.status(400).json({ message: "Invalid invoice file id" });
    }

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    const stream = bucket.openDownloadStream(fileId);
    stream.on("error", (e) => {
      console.error("GridFS download error:", e);
      res.status(500).end("Failed to download invoice");
    });

    stream.pipe(res);
  } catch (err) {
    console.error("downloadOrderInvoicePdf error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/* ---------------- DELETE ORDER ---------------- */

export const deleteOrderById = async (req, res) => {
  try {
    const ownerId = req.owner?._id;
    if (!ownerId) return res.status(401).json({ message: "Unauthorized" });

    const order = await Order.findOne({ _id: req.params.id, ownerId }).select("_id");
    if (!order) return res.status(404).json({ message: "Order not found" });

    await Order.deleteOne({ _id: order._id });

    return res.json({ ok: true, message: "Order deleted" });
  } catch (err) {
    console.error("deleteOrderById error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};
