import axios from "axios";
import fs from "fs";
import path from "path";
import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "ffmpeg-static";
import speech from "@google-cloud/speech";

import { translateToEnglish } from "../services/translate.service.js";
import { handleConversationController } from "./conversation.controller.js";
import { sendWhatsAppMessage } from "../services/whatsapp.service.js";

ffmpeg.setFfmpegPath(ffmpegPath);

// ===== GOOGLE SPEECH CLIENT =====
const speechClient = new speech.SpeechClient({
  keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
});

// ===== VERIFY WEBHOOK =====
export const verifyWebhook = (req, res) => {
  if (
    req.query["hub.mode"] === "subscribe" &&
    req.query["hub.verify_token"] === process.env.VERIFY_TOKEN
  ) {
    return res.status(200).send(req.query["hub.challenge"]);
  }
  return res.sendStatus(403);
};

// ===== RECEIVE MESSAGE =====
export const receiveMessage = async (req, res) => {
  res.sendStatus(200); // ACK IMMEDIATELY

  let oggPath = null;
  let wavPath = null;

  try {
    const message = req.body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
    if (!message) return;

    const from = message.from;
    if (!from) return;

    let rawText = "";

    /* ---------------- TEXT ---------------- */
    if (message.type === "text") {
      rawText = message?.text?.body || "";
    }

    /* ---------------- AUDIO ---------------- */
    if (message.type === "audio") {
      const mediaId = message?.audio?.id;
      if (!mediaId) return;

      const mediaInfo = await axios.get(
        `https://graph.facebook.com/v18.0/${mediaId}`,
        {
          headers: { Authorization: `Bearer ${process.env.ACCESS_TOKEN}` },
        }
      );

      const audioRes = await axios.get(mediaInfo.data.url, {
        headers: { Authorization: `Bearer ${process.env.ACCESS_TOKEN}` },
        responseType: "arraybuffer",
      });

      const tempDir = path.join(process.cwd(), "temp");
      if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir);

      oggPath = path.join(tempDir, `${mediaId}.ogg`);
      wavPath = path.join(tempDir, `${mediaId}.wav`);
      fs.writeFileSync(oggPath, audioRes.data);

      await new Promise((resolve, reject) => {
        ffmpeg(oggPath)
          .audioFrequency(16000)
          .audioChannels(1)
          .format("wav")
          .on("end", resolve)
          .on("error", reject)
          .save(wavPath);
      });

      const audioBytes = fs.readFileSync(wavPath).toString("base64");

      const [resp] = await speechClient.recognize({
        audio: { content: audioBytes },
        config: {
          encoding: "LINEAR16",
          sampleRateHertz: 16000,
          languageCode: "en-IN",
          alternativeLanguageCodes: ["hi-IN", "bn-IN"],
          enableAutomaticPunctuation: true,
        },
      });

      if (!resp?.results?.length) return;

      rawText = resp.results
        .map((r) => r?.alternatives?.[0]?.transcript || "")
        .join(" ")
        .trim();
    }

    rawText = String(rawText || "").trim();
    if (!rawText) return;

    /* ---------------- TRANSLATE ---------------- */
    const englishText = await translateToEnglish(rawText);

    console.log("🎤 Raw:", rawText);
    console.log("🌍 English:", englishText);

    const cleaned = String(englishText || "").toLowerCase().trim();
    if (!cleaned) return;

    /* ---------------- MVC HANDOFF ---------------- */
    const result = await handleConversationController({
      ownerId: process.env.DEMO_OWNER_ID,
      whatsappNumber: from,
      messageText: cleaned,
    });

    // ✅ FIX: reply must come from result
    const reply = result?.reply;

    if (reply) {
      await sendWhatsAppMessage(from, reply);
    } else {
      console.log("⚠️ No reply returned for:", from, "text:", cleaned);
    }
  } catch (err) {
    console.error("❌ Webhook error:", err?.message || err);
  } finally {
    try {
      if (oggPath && fs.existsSync(oggPath)) fs.unlinkSync(oggPath);
      if (wavPath && fs.existsSync(wavPath)) fs.unlinkSync(wavPath);
    } catch (e) {
      console.log("⚠️ Temp cleanup failed:", e?.message);
    }
  }
};
