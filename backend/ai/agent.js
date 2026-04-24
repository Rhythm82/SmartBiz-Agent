import { callLLM, callLLMVoice } from "./llmClient.js";
import { buildAgentPrompt, buildVoicePrompt } from "./prompts.js";

// ✅ Existing (for grocery order extraction) — DO NOT CHANGE LOGIC
export async function runAgent(userText, inventoryItems) {
  const prompt = buildAgentPrompt(userText, inventoryItems);
  const raw = await callLLM(prompt);

  try {
    return JSON.parse(raw);
  } catch {
    return { intent: "UNKNOWN", items: [], unavailable: [] };
  }
}

// ✅ NEW (for owner voice commands like reminders/payment links)
export async function runVoiceAgent(userText) {
  const prompt = buildVoicePrompt(userText);
  const raw = await callLLMVoice(prompt);

  try {
    return JSON.parse(raw);
  } catch {
    return { intent: "UNKNOWN" };
  }
}
