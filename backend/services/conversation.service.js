import Customer from "../models/Customer.js";
import Conversation from "../models/Conversation.js";
import Inventory from "../models/Inventory.js";
import Order from "../models/Order.js";
import Owner from "../models/Owner.js";

import { runAgent } from "../ai/agent.js";
import { placeOrderFromAI } from "./order.service.js";
import { createPaymentLink } from "./payment.service.js";

import { sendWhatsAppPdf } from "./whatsapp.service.js";
import {
  generateInvoicePdfBuffer,
  makeInvoiceNumber,
} from "./invoice.service.js";
import { saveInvoiceToGridFS } from "./invoice.storage.js";

/* ---------------- helpers ---------------- */

function uniq(arr = []) {
  return Array.from(
    new Set(arr.filter(Boolean).map((x) => String(x).trim())),
  ).filter(Boolean);
}

function shortList(arr = [], n = 8) {
  return arr.slice(0, n).join(", ");
}

function formatInsufficient(insufficient = []) {
  return insufficient
    .slice(0, 5)
    .map((x) => `${x.name} (available ${x.available}${x.unit})`)
    .join(", ");
}

/* ===================================================== */

export async function processConversation({
  ownerId,
  whatsappNumber,
  messageText,
}) {
  try {
    let customer = await Customer.findOne({ whatsappNumber });

    /* ---------------- NEW CUSTOMER ---------------- */
    if (!customer) {
      customer = await Customer.create({ ownerId, whatsappNumber });

      await Conversation.create({
        ownerId,
        customer: customer._id,
        stage: "ASK_NAME",
      });

      return { reply: "Hi 👋 Welcome! What is your name?", done: true };
    }

    /* ---------------- FIND CONVERSATION ---------------- */
    let convo = await Conversation.findOne({ customer: customer._id });

    if (!convo) {
      convo = await Conversation.create({
        ownerId,
        customer: customer._id,
        stage: "ASK_NAME",
      });

      return { reply: "Hi 👋 Welcome! What is your name?", done: true };
    }

    /* ---------------- ASK NAME ---------------- */
    if (convo.stage === "ASK_NAME") {
      customer.name = messageText;
      await customer.save();

      convo.stage = "ASK_ADDRESS";
      await convo.save();

      return {
        reply: "Thanks 😊 Please share your delivery address 📍",
        done: true,
      };
    }

    /* ---------------- ASK ADDRESS ---------------- */
    if (convo.stage === "ASK_ADDRESS") {
      customer.address = messageText;
      await customer.save();

      convo.stage = "READY";
      await convo.save();

      return {
        reply: `Hi ${customer.name} 👋 How can I help you today?`,
        done: true,
      };
    }

    /* ===================================================== */
    /* ---------------- PAYMENT STAGE ---------------- */
    if (convo.stage === "ASK_PAYMENT") {
      const text = String(messageText || "").toLowerCase();

      const lastOrder = await Order.findOne({ customer: customer._id }).sort({
        createdAt: -1,
      });

      if (!lastOrder) {
        convo.stage = "READY";
        await convo.save();
        return {
          reply:
            "I couldn't find your last order. Please place your order again 😊",
          done: true,
        };
      }

      if (lastOrder.paymentStatus === "paid") {
        convo.stage = "READY";
        await convo.save();
        return {
          reply:
            "✅ Payment already received. Anything else you want to order?",
          done: true,
        };
      }

      /* ---------- PAY LATER ---------- */
      if (text.includes("later") || text.includes("cash")) {
        const due =
          lastOrder.dueDate || new Date(Date.now() + 4 * 24 * 60 * 60 * 1000);

        lastOrder.paymentStatus = "paylater";
        lastOrder.dueDate = due;

        const owner = (await Owner.findById(ownerId).lean()) || {
          ownerName: "My Store",
          address: "",
          phone: "",
        };

        const invoiceNumber =
          lastOrder.invoice?.number || makeInvoiceNumber(lastOrder._id);

        const fileName = `${invoiceNumber}.pdf`;

        const pdfBuffer = await generateInvoicePdfBuffer({
          owner,
          customer,
          order: lastOrder,
          invoiceNumber,
          paymentStatus: "paylater",
          dueDate: due,
          paymentRef: null,
        });

        const gridFsId = await saveInvoiceToGridFS({
          buffer: pdfBuffer,
          filename: fileName,
          metadata: {
            orderId: lastOrder._id.toString(),
            ownerId: String(ownerId),
            customerId: customer._id.toString(),
            paymentStatus: "paylater",
            dueDate: due.toISOString(),
            invoiceNumber,
          },
        });

        lastOrder.invoice = {
          number: invoiceNumber,
          fileName,
          gridFsId,
          generatedAt: new Date(),
        };

        lastOrder.status = "billed";
        await lastOrder.save();

        await sendWhatsAppPdf({
          to: customer.whatsappNumber,
          pdfBuffer,
          filename: fileName,
          caption: `Invoice ${invoiceNumber}\nDue: ${due.toLocaleDateString(
            "en-IN",
          )}`,
        });

        convo.stage = "READY";
        await convo.save();

        return {
          reply:
            `✅ Order placed with Pay Later.\n` +
            `🗓 Due date: ${due.toLocaleDateString("en-IN")}\n` +
            `📄 Invoice sent as PDF.`,
          done: true,
        };
      }

      /* ---------- PAY NOW ---------- */
      if (
        text.includes("pay") ||
        text.includes("now") ||
        text.includes("upi")
      ) {
        const link = await createPaymentLink({
          amount: lastOrder.grandTotal,
          description: `Order #${lastOrder._id}`,
          orderId: lastOrder._id.toString(),
        });

        lastOrder.razorpayOrderId = link.id;
        await lastOrder.save();

        return {
          reply:
            `💳 Please complete payment:\n\n${link.short_url}\n\n` +
            "After payment, you will receive confirmation automatically.",
          done: true,
        };
      }

      return { reply: "Please type *Pay Now* or *Pay Later*.", done: true };
    }

    /* ===================================================== */
    /* ---------------- READY → CREATE ORDER ---------------- */

    const inventoryItems = await Inventory.find(
      { ownerId },
      { itemName: 1, _id: 0 },
    );
    const allowedItemNames = inventoryItems.map((i) => i.itemName);

    const ai = await runAgent(messageText, allowedItemNames);

    /* ---------- NEW: UNAVAILABLE ITEMS ---------- */
    if (ai.intent === "UNAVAILABLE_ITEMS") {
      const unavailable = uniq(ai.unavailable || []);
      const examples = shortList(allowedItemNames, 8);

      return {
        reply:
          unavailable.length > 0
            ? `Sorry 😔 We don’t have *${unavailable.join(
                ", ",
              )}* right now.\n\nYou can order grocery items like: ${examples}, etc. \n\nPlease tell me what you'd like 😊`
            : `Sorry 😔 That item is not available right now.\n\nYou can order items like: ${examples}`,
        done: true,
      };
    }

    /* ---------- NOT AN ORDER ---------- */
    if (ai.intent !== "PLACE_ORDER" || !ai.items?.length) {
      return { reply: "I can help you place a grocery order 😊", done: true };
    }

    const orderResult = await placeOrderFromAI({
      ownerId,
      customerId: customer._id,
      aiItems: ai.items,
    });

    /* ---------- FAILED ORDER ---------- */
    if (!orderResult.ok) {
      const missing = uniq(orderResult.missing || []);
      const insufficient = orderResult.insufficient || [];

      let msg = "Sorry 😔 I couldn't place this order.\n";

      if (missing.length) msg += `• Not available: ${missing.join(", ")}\n`;

      if (insufficient.length)
        msg += `• Low stock: ${formatInsufficient(insufficient)}\n`;

      msg += "\nPlease try ordering something else 😊";

      return { reply: msg, done: true };
    }

    /* ---------- SUCCESS ORDER ---------- */
    const lines = orderResult.order.items.map(
      (i) => `• ${i.name} – ${i.quantity} ${i.unit} = ₹${Math.round(i.total)}`,
    );

    const missing = uniq(orderResult.missing || []);
    const insufficient = orderResult.insufficient || [];

    let note = "";
    if (missing.length) note += `\n⚠️ Not available: ${missing.join(", ")}`;
    if (insufficient.length)
      note += `\n⚠️ Low stock: ${formatInsufficient(insufficient)}`;

    const replyMessage = `
✅ Order received, ${customer.name}!

${lines.join("\n")}

Subtotal: ₹${Math.round(orderResult.order.subTotal)}
GST: ₹${Math.round(orderResult.order.gstTotal)}
Total: ₹${Math.round(orderResult.order.grandTotal)}
`.trim();

    convo.stage = "ASK_PAYMENT";
    await convo.save();

    return {
      reply: replyMessage + note + "\n\n💳 Pay Now or Pay Later?",
      done: true,
    };
  } catch (err) {
    console.error("❌ processConversation error:", err.message);
    return { reply: "⚠️ Something went wrong. Please try again.", done: true };
  }
}
