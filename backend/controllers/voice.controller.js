import { executeVoiceCommand } from "../services/voice.service.js";

export const handleVoiceCommand = async (req, res) => {
  try {
    const ownerId = req.owner?._id;
    if (!ownerId) return res.status(401).json({ ok: false, message: "Unauthorized" });

    const { transcript } = req.body || {};
    if (!transcript || !String(transcript).trim()) {
      return res.status(400).json({ ok: false, message: "Missing transcript" });
    }

    const result = await executeVoiceCommand({
      ownerId,
      transcript: String(transcript).trim(),
    });

    return res.json({ ok: true, ...result });
  } catch (err) {
    console.error("handleVoiceCommand error:", err);
    return res.status(500).json({
      ok: false,
      message: "Something went wrong while processing your command.",
    });
  }
};

