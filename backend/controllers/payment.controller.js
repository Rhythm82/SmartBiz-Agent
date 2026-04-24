import crypto from "crypto";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Owner from "../models/Owner.js";
import { createPaymentLink } from "../services/payment.service.js";
import { sendWhatsAppMessage, sendWhatsAppPdf } from "../services/whatsapp.service.js";
import { generateInvoicePdfBuffer, makeInvoiceNumber } from "../services/invoice.service.js";
import { saveInvoiceToGridFS } from "../services/invoice.storage.js";

/* ---------------- helpers ---------------- */

function extractObjectId(maybeId) {
  if (!maybeId) return null;
  const s = String(maybeId);
  const m = s.match(/^[0-9a-fA-F]{24}/); // first 24 hex chars
  return m ? m[0] : null;
}

function safeRawBody(req) {
  // If you configured express.raw({type:"application/json"}) -> req.body is Buffer
  if (Buffer.isBuffer(req.body)) return req.body.toString("utf8");

  // If body already parsed by express.json() -> stringify back
  if (req.body && typeof req.body === "object") return JSON.stringify(req.body);

  // fallback
  return "";
}

/* ---------------- CREATE PAYMENT LINK (optional dashboard use) ---------------- */
export const createPaymentOrder = async (req, res) => {
  try {
    const { orderId } = req.body;

    const cleanId = extractObjectId(orderId);
    if (!cleanId || !mongoose.Types.ObjectId.isValid(cleanId)) {
      return res.status(400).json({ message: "Invalid orderId" });
    }

    const order = await Order.findById(cleanId);
    if (!order) return res.status(404).json({ message: "Order not found" });

    const link = await createPaymentLink({
      amount: order.grandTotal,
      description: `Order #${order._id}`,
      orderId: order._id.toString(), // reference_id
    });

    order.razorpayOrderId = link.id; // plink_...
    await order.save();

    res.json({
      paymentLink: link.short_url,
      amount: link.amount,
      currency: link.currency,
    });
  } catch (err) {
    console.error("Create payment link error:", err?.response?.data || err.message);
    res.status(500).json({ message: err.message });
  }
};

/* ---------------- RAZORPAY WEBHOOK ---------------- */
export const razorpayWebhook = async (req, res) => {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.headers["x-razorpay-signature"];

    if (!secret) {
      console.log("❌ Missing RAZORPAY_WEBHOOK_SECRET");
      return res.status(500).send("Server misconfigured");
    }
    if (!signature) {
      console.log("❌ Missing x-razorpay-signature");
      return res.status(400).send("Missing signature");
    }

    const rawBody = safeRawBody(req);

    const expected = crypto
      .createHmac("sha256", secret)
      .update(rawBody)
      .digest("hex");

    if (expected !== signature) {
      console.log("❌ Invalid webhook signature");
      return res.status(400).send("Invalid signature");
    }

    const data = JSON.parse(rawBody);
    console.log("✅ Webhook verified. Event:", data.event);

    /* ✅ Payment Links success event */
    if (data.event === "payment_link.paid") {
      const plink = data.payload?.payment_link?.entity;
      const payment = data.payload?.payment?.entity;

      const referenceId = plink?.reference_id; // may be "orderId" OR "orderId-timestamp"
      const plinkId = plink?.id; // plink_...

      const cleanOrderId = extractObjectId(referenceId);

      console.log("🔎 payment_link.paid reference_id:", referenceId);
      console.log("🔎 parsed orderId:", cleanOrderId, "plinkId:", plinkId);

      let order = null;

      // 1) Try by reference_id (ObjectId)
      if (cleanOrderId && mongoose.Types.ObjectId.isValid(cleanOrderId)) {
        order = await Order.findById(cleanOrderId).populate("customer");
      }

      // 2) Fallback: try by stored plink id
      if (!order && plinkId) {
        order = await Order.findOne({ razorpayOrderId: plinkId }).populate("customer");
      }

      if (!order) {
        console.log("⚠️ Order not found for payment_link.paid", {
          referenceId,
          cleanOrderId,
          plinkId,
        });
        return res.json({ status: "ok" });
      }

      // ✅ idempotent payment update
      if (order.paymentStatus !== "paid") {
        order.paymentStatus = "paid";
        order.razorpayPaymentId = payment?.id || null;
        await order.save();

        await sendWhatsAppMessage(
          order.customer.whatsappNumber,
          `✅ Payment received!\n\nOrder: ${order._id}\nAmount: ₹${Math.round(order.grandTotal)}\nThank you 🙏`
        );
      }

      // ✅ Generate + send invoice only once
      if (!order.invoice?.gridFsId) {
        const owner = (await Owner.findById(order.ownerId).lean()) || {
          ownerName: "My Store",
          address: "",
          phone: "",
        };

        const invoiceNumber = order.invoice?.number || makeInvoiceNumber(order._id);
        const fileName = `${invoiceNumber}.pdf`;

        const pdfBuffer = await generateInvoicePdfBuffer({
          owner,
          customer: order.customer,
          order,
          invoiceNumber,
          paymentStatus: "paid",
          dueDate: null,
          paymentRef: order.razorpayPaymentId || payment?.id || null,
        });

        const gridFsId = await saveInvoiceToGridFS({
          buffer: pdfBuffer,
          filename: fileName,
          metadata: {
            orderId: order._id.toString(),
            ownerId: String(order.ownerId),
            customerId: order.customer._id.toString(),
            paymentStatus: "paid",
            invoiceNumber,
            paymentRef: order.razorpayPaymentId || null,
          },
        });

        order.invoice = {
          number: invoiceNumber,
          fileName,
          gridFsId,
          generatedAt: new Date(),
        };

        await order.save();

        await sendWhatsAppPdf({
          to: order.customer.whatsappNumber,
          pdfBuffer,
          filename: fileName,
          caption: `Invoice ${invoiceNumber}\nPaid ✅`,
        });
      }
    }

    return res.json({ status: "ok" });
  } catch (err) {
    console.error("Webhook error:", err?.response?.data || err.message);
    return res.status(500).send("Webhook failed");
  }
};
