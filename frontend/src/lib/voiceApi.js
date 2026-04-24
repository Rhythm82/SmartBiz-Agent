import api from "./api.js";

export async function sendVoiceTranscript(transcript) {
  const { data } = await api.post("/voice/command", { transcript });
  return data; // { raw, english, assistant }
}
