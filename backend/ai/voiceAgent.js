import { callLLM } from "./llmClient.js";

/**
 * Extract ONLY voice dashboard intents:
 * REMINDER / COLLECT / UNKNOWN
 */
export async function runVoiceAgent(englishText) {
  const prompt = `
You are a strict JSON command extractor for a shop owner's voice assistant.

Input text (already in English):
"${englishText}"

Return ONLY JSON in one of these shapes:

1) Reminder:
{"intent":"REMINDER","name":"<customer name>"}

2) Collect amount reminder:
{"intent":"COLLECT","name":"<customer name>","amount":500}

3) Unknown / not a valid command:
{"intent":"UNKNOWN"}

Rules:
- If the text is casual ("hi", "how are you", "i am mad"), return UNKNOWN.
- If name is unclear, return UNKNOWN.
- Do not add extra keys. Do not add extra text.
`;

  const raw = await callLLM(prompt);
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.intent) return { intent: "UNKNOWN" };
    return parsed;
  } catch {
    return { intent: "UNKNOWN" };
  }
}
