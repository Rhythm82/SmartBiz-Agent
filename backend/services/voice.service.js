import Customer from "../models/Customer.js";
import Order from "../models/Order.js";
import Owner from "../models/Owner.js";

import { runVoiceAgent } from "../ai/voiceAgent.js";
import { translateToEnglish, detectLangSimple } from "./translate.service.js";
import { createPaymentLink } from "./payment.service.js";

import {
  sendWhatsAppMessage,
  sendWhatsAppPdf,
  normalizeWhatsAppNumber, // ✅ add this export in whatsapp.service.js
} from "./whatsapp.service.js";

import { generateInvoicePdfBuffer, makeInvoiceNumber } from "./invoice.service.js";
import { saveInvoiceToGridFS, readInvoiceFromGridFS } from "./invoice.storage.js";

/**
 * Find customer by name (case-insensitive, trims extra spaces)
*/
async function findCustomerByName(ownerId, nameRaw) {
  const name = String(nameRaw || "").trim().replace(/\s+/g, " ");
  if (!name) return null;

  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const rx = new RegExp(`^\\s*${escaped}\\s*$`, "i");

  let c = await Customer.findOne({ ownerId, name: rx });
  if (c) return c;

  const rx2 = new RegExp(escaped, "i");
  c = await Customer.findOne({ ownerId, name: rx2 });
  return c;
}

async function getLatestPaylaterOrders(ownerId, customerId) {
  return Order.find({
    ownerId,
    customer: customerId,
    paymentStatus: "paylater",
  })
    .sort({ createdAt: -1 })
    .limit(3);
}

async function getOrBuildInvoicePdf({ ownerId, order, customer }) {
  if (order.invoice?.gridFsId) {
    const buf = await readInvoiceFromGridFS(order.invoice.gridFsId);
    if (buf) {
      return {
        pdfBuffer: buf,
        filename: order.invoice.fileName || `${order.invoice.number || "invoice"}.pdf`,
        invoiceNumber: order.invoice.number || makeInvoiceNumber(order._id),
      };
    }
  }

  const owner =
    (await Owner.findById(ownerId).lean()) || { ownerName: "My Store", address: "", phone: "" };

  const invoiceNumber = order.invoice?.number || makeInvoiceNumber(order._id);
  const fileName = `${invoiceNumber}.pdf`;

  const pdfBuffer = await generateInvoicePdfBuffer({
    owner,
    customer,
    order,
    invoiceNumber,
    paymentStatus: order.paymentStatus || "paylater",
    dueDate: order.dueDate || null,
    paymentRef: null,
  });

  const gridFsId = await saveInvoiceToGridFS({
    buffer: pdfBuffer,
    filename: fileName,
    metadata: {
      orderId: order._id.toString(),
      ownerId: String(ownerId),
      customerId: customer._id.toString(),
      paymentStatus: order.paymentStatus || "paylater",
      dueDate: order.dueDate ? order.dueDate.toISOString() : null,
      invoiceNumber,
    },
  });

  order.invoice = {
    number: invoiceNumber,
    fileName,
    gridFsId,
    generatedAt: new Date(),
  };
  await order.save();

  return { pdfBuffer, filename: fileName, invoiceNumber };
}

// ✅ strict helper: ensures we never fake "sent"
function assertSendResult(result, label = "send") {
  // Our new whatsapp.service returns {ok:true, messageId: "..."}
  if (!result || result.ok !== true) {
    const e = new Error(`${label} failed (no ok:true returned)`);
    e.details = result;
    throw e;
  }
  if (!result.messageId) {
    const e = new Error(`${label} failed (no messageId returned)`);
    e.details = result;
    throw e;
  }
  return result;
}

export async function executeVoiceCommand({ ownerId, transcript }) {
  const inputLang = detectLangSimple(transcript); // "en" | "hi"
  const englishText = inputLang === "en" ? transcript : await translateToEnglish(transcript);

  const ai = await runVoiceAgent(englishText);

  if (!ai || ai.intent === "UNKNOWN") {
    const msg =
      inputLang === "hi"
        ? "माफ़ कीजिए, मैं यह कमांड समझ नहीं पाया। उदाहरण: customer ko yaad dilao paisa baki hai”"
        : "Sorry, I couldn’t understand that command. Example: “send a reminder to customer”.";
    return { replyText: msg, replyLang: inputLang, normalizedText: englishText };
  }

  const name = String(ai.name || "").trim();
  if (!name) {
    const msg =
      inputLang === "hi" ? "किस ग्राहक को? कृपया नाम बोलिए।" : "Which customer? Please say the customer name.";
    return { replyText: msg, replyLang: inputLang, normalizedText: englishText };
  }

  const customer = await findCustomerByName(ownerId, name);
  if (!customer) {
    const msg =
      inputLang === "hi" ? `मुझे "${name}" नाम का ग्राहक नहीं मिला।` : `I couldn't find "${name}" in your customers.`;
    return { replyText: msg, replyLang: inputLang, normalizedText: englishText };
  }

  const dueOrders = await getLatestPaylaterOrders(ownerId, customer._id);
  if (!dueOrders.length) {
    const msg =
      inputLang === "hi"
        ? `✅ ${customer.name || name} का कोई बकाया नहीं है।`
        : `✅ ${customer.name || name} has no due payments.`;
    return { replyText: msg, replyLang: inputLang, normalizedText: englishText };
  }

  // ✅ normalize number once
  const to = normalizeWhatsAppNumber(customer.whatsappNumber);
  if (!to) {
    const msg =
      inputLang === "hi"
        ? "इस ग्राहक का WhatsApp नंबर सही नहीं है। कृपया नंबर अपडेट करें।"
        : "This customer's WhatsApp number looks invalid. Please update the number.";
    return { replyText: msg, replyLang: inputLang, normalizedText: englishText };
  }

  // 6) execute intent
  if (ai.intent === "REMINDER") {
    const order = dueOrders[0];

    const dueAmt = Math.round(order.grandTotal || 0);
    const dueDate = order.dueDate ? order.dueDate.toLocaleDateString("en-IN") : "soon";

    const reminderText =
      `Hi ${customer.name || ""} 👋\n` +
      `This is a friendly reminder: your payment of ₹${dueAmt} is pending (Pay Later).\n` +
      `Due date: ${dueDate}.\n` +
      `Please clear it at your earliest convenience. धन्यवाद 🙏`;

    // ✅ HARD LOGS (so you can SEE the truth in terminal)
    console.log("📤 [VOICE REMINDER] customer:", customer.name, "to:", to, "order:", String(order._id));

    // ✅ send text (MUST succeed)
    const r1 = await sendWhatsAppMessage(to, reminderText);
    assertSendResult(r1, "Reminder text");
    console.log("✅ [VOICE REMINDER] text msgId:", r1.messageId);

    // ✅ invoice pdf (MUST succeed)
    const { pdfBuffer, filename, invoiceNumber } = await getOrBuildInvoicePdf({
      ownerId,
      order,
      customer,
    });

    const r2 = await sendWhatsAppPdf({
      to,
      pdfBuffer,
      filename,
      caption: `Invoice ${invoiceNumber} • Amount ₹${dueAmt}`,
    });
    assertSendResult(r2, "Invoice PDF");
    console.log("[VOICE REMINDER] pdf msgId:", r2.messageId);

    // ✅ payment link (MUST succeed)
    const link = await createPaymentLink({
      amount: order.grandTotal,
      description: `Due payment • Order #${order._id}`,
      orderId: order._id.toString(),
    });

    if (!link?.short_url) throw new Error("Payment link not created (short_url missing)");

    const r3 = await sendWhatsAppMessage(
      to,
      `💳 Pay now: ${link.short_url}\n(If already paid, please ignore.)`
    );
    assertSendResult(r3, "Payment link text");
    console.log("[VOICE REMINDER] paylink msgId:", r3.messageId);

    const msg =
      inputLang === "hi"
        ? `रिमाइंडर भेज दिया गया। (Invoice + payment link भी भेजा गया)`
        : `Reminder sent successfully (Invoice + payment link sent).`;

    return { replyText: msg, replyLang: inputLang, normalizedText: englishText };
  }

  if (ai.intent === "COLLECT") {
    const amount = Number(ai.amount || 0);
    if (!Number.isFinite(amount) || amount <= 0) {
      const msg =
        inputLang === "hi"
          ? "कितनी रकम? उदाहरण: “customer से 500 रुपये मांगो”"
          : "How much amount? Example: “collect 500 from customer.";
      return { replyText: msg, replyLang: inputLang, normalizedText: englishText };
    }

    const text =
      `Hi ${customer.name || ""} 👋\n` +
      `Please pay ₹${Math.round(amount)}.\n` +
      `धन्यवाद 🙏`;

    console.log("📤 [VOICE COLLECT] customer:", customer.name, "to:", to, "amount:", amount);

    const r = await sendWhatsAppMessage(to, text);
    assertSendResult(r, "Collect message");
    console.log("[VOICE COLLECT] msgId:", r.messageId);

    const msg = inputLang === "hi" ? "मैसेज भेज दिया गया।" : "Message sent successfully.";

    return { replyText: msg, replyLang: inputLang, normalizedText: englishText };
  }

  const msg =
    inputLang === "hi" ? "माफ़ कीजिए, यह कमांड सपोर्टेड नहीं है।" : "Sorry, that command is not supported.";
  return { replyText: msg, replyLang: inputLang, normalizedText: englishText };
}
