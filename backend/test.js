import speech from "@google-cloud/speech";
import fs from "fs";

const client = new speech.SpeechClient();

const audio = fs.readFileSync("test.wav").toString("base64");

const [res] = await client.recognize({
  audio: { content: audio },
  config: {
    encoding: "LINEAR16",
    sampleRateHertz: 16000,
    languageCode: "en-IN",
    alternativeLanguageCodes: ["hi-IN", "bn-IN"],
    model: "latest_long",
    useEnhanced: true,
    enableAutomaticPunctuation: true,
  },
});

console.log(res.results.map(r => r.alternatives[0].transcript).join(" "));
