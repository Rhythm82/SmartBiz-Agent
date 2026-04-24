import { Translate } from "@google-cloud/translate/build/src/v2/index.js";

const translate = new Translate({
  keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS
});
console.log("GOOGLE PATH:", process.env.GOOGLE_APPLICATION_CREDENTIALS);
export function detectLangSimple(text = "") {
  return /[\u0900-\u097F]/.test(String(text)) ? "hi" : "en";
}

export async function translateToEnglish(text) {
  if (!text) return text;

  try {
    const [translated] = await translate.translate(text, "en");
    return translated;
  } catch (err) {
    console.error("❌ Translate error:", err.message);
    return text; // fallback (never block flow)
  }
}