import axios from "axios";
import FormData from "form-data";

const GRAPH_VERSION = process.env.WHATSAPP_GRAPH_VERSION || "v18.0";

// ✅ IMPORTANT: use the SAME token you use in webhook.controller.js
// your webhook uses process.env.ACCESS_TOKEN, so we’ll use that too
const ACCESS_TOKEN = process.env.ACCESS_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;

function requireEnv() {
  if (!ACCESS_TOKEN) throw new Error("Missing env ACCESS_TOKEN (WhatsApp token)");
  if (!PHONE_NUMBER_ID) throw new Error("Missing env PHONE_NUMBER_ID (WhatsApp sender phone_number_id)");
}

export function normalizeWhatsAppNumber(raw) {
  let n = String(raw || "").trim();
  if (!n) return "";

  // remove spaces, +, -, ()
  n = n.replace(/[^\d]/g, "");

  // if user stored 10-digit Indian number, prefix 91
  if (n.length === 10) n = "91" + n;

  return n;
}

function graphUrl(path) {
  return `https://graph.facebook.com/${GRAPH_VERSION}${path}`;
}

function metaHeaders() {
  requireEnv();
  return {
    Authorization: `Bearer ${ACCESS_TOKEN}`,
  };
}

// ✅ Throws on failure
function throwMetaError(err, label = "WhatsApp API error") {
  const status = err?.response?.status;
  const data = err?.response?.data;
  const msg = data?.error?.message || err?.message || String(err);

  const details = {
    label,
    status,
    metaError: data?.error,
  };

  console.error("❌", label, details);
  const e = new Error(`${label}: ${msg}`);
  e.details = details;
  throw e;
}

export async function sendWhatsAppMessage(toRaw, text) {
  requireEnv();

  const to = normalizeWhatsAppNumber(toRaw);
  if (!to) throw new Error("sendWhatsAppMessage: invalid 'to' number");

  try {
    const res = await axios.post(
      graphUrl(`/${PHONE_NUMBER_ID}/messages`),
      {
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body: String(text || "") },
      },
      { headers: { ...metaHeaders(), "Content-Type": "application/json" } }
    );

    const msgId = res?.data?.messages?.[0]?.id;
    if (!msgId) {
      throw new Error("WhatsApp message sent but no message id returned.");
    }
    return { ok: true, messageId: msgId };
  } catch (err) {
    throwMetaError(err, "sendWhatsAppMessage failed");
  }
}

async function uploadPdfToWhatsApp({ pdfBuffer, filename }) {
  requireEnv();

  if (!pdfBuffer || !Buffer.isBuffer(pdfBuffer)) {
    throw new Error("uploadPdfToWhatsApp: pdfBuffer must be a Buffer");
  }

  try {
    const form = new FormData();
    form.append("messaging_product", "whatsapp");
    form.append("file", pdfBuffer, {
      filename: filename || "invoice.pdf",
      contentType: "application/pdf",
    });

    const res = await axios.post(graphUrl(`/${PHONE_NUMBER_ID}/media`), form, {
      headers: {
        ...metaHeaders(),
        ...form.getHeaders(),
      },
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
    });

    const mediaId = res?.data?.id;
    if (!mediaId) throw new Error("Media upload succeeded but no media id returned.");
    return mediaId;
  } catch (err) {
    throwMetaError(err, "uploadPdfToWhatsApp failed");
  }
}

export async function sendWhatsAppPdf({ to: toRaw, pdfBuffer, filename, caption }) {
  requireEnv();

  const to = normalizeWhatsAppNumber(toRaw);
  if (!to) throw new Error("sendWhatsAppPdf: invalid 'to' number");

  try {
    const mediaId = await uploadPdfToWhatsApp({ pdfBuffer, filename });

    const res = await axios.post(
      graphUrl(`/${PHONE_NUMBER_ID}/messages`),
      {
        messaging_product: "whatsapp",
        to,
        type: "document",
        document: {
          id: mediaId,
          filename: filename || "invoice.pdf",
          caption: caption || "",
        },
      },
      { headers: { ...metaHeaders(), "Content-Type": "application/json" } }
    );

    const msgId = res?.data?.messages?.[0]?.id;
    if (!msgId) throw new Error("WhatsApp document sent but no message id returned.");
    return { ok: true, messageId: msgId, mediaId };
  } catch (err) {
    throwMetaError(err, "sendWhatsAppPdf failed");
  }
}
