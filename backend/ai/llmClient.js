import axios from "axios";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

// ✅ Existing: used by grocery ordering pipeline
export async function callLLM(userText) {
  try {
    const response = await axios.post(
      GROQ_URL,
      {
        model: "llama-3.1-8b-instant",
        messages: [
          {
            role: "system",
            content:
              "You are a business assistant for a small shop. Understand orders, greetings, and questions. Reply briefly and clearly.",
          },
          { role: "user", content: userText },
        ],
        temperature: 0.2,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
      },
    );

    return response.data.choices[0].message.content;
  } catch (err) {
    console.error("❌ GROQ ERROR:", err);
    return "AI error";
  }
}

// ✅ NEW: used ONLY by voice assistant pipeline (stricter + action JSON)
export async function callLLMVoice(userText) {
  try {
    const response = await axios.post(
      GROQ_URL,
      {
        model: "llama-3.1-8b-instant",
        messages: [
          {
            role: "system",
            content:
              "You are a Voice Assistant for a shop owner. The input may be Hindi/Hinglish/English. Your job is to return ONLY valid JSON for actions. No extra text, no markdown.",
          },
          { role: "user", content: userText },
        ],
        temperature: 0.1,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
      },
    );

    return response.data.choices[0].message.content;
  } catch (err) {
    console.error("❌ GROQ ERROR:", err);
    return "AI error";
  }
}
