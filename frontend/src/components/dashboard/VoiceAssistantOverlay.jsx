import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import VoiceOverlay from "./VoiceOverlay.jsx";
import { sendVoiceTranscript } from "../../lib/voiceApi.js"; // adjust path if needed

function detectLangSimple(text) {
  return /[\u0900-\u097F]/.test(text) ? "hi" : "en";
}

function speakAsync(text, lang = "en") {
  return new Promise((resolve) => {
    try {
      const t = String(text || "").trim();
      if (!t) return resolve();

      const u = new SpeechSynthesisUtterance(t);
      u.lang = lang === "hi" ? "hi-IN" : "en-IN";
      u.rate = 1;

      window.speechSynthesis.cancel();
      u.onend = () => resolve();
      u.onerror = () => resolve();
      window.speechSynthesis.speak(u);
    } catch {
      resolve();
    }
  });
}

export default function VoiceAssistantOverlay({ onClose }) {
  const SpeechRecognition = useMemo(
    () => window.SpeechRecognition || window.webkitSpeechRecognition,
    []
  );

  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [heardText, setHeardText] = useState("");
  const [assistantText, setAssistantText] = useState("");

  const recRef = useRef(null);
  const lastTranscriptRef = useRef("");
  const closedRef = useRef(false);

  // guards to prevent glitch loops
  const isStartingRef = useRef(false);
  const isProcessingRef = useRef(false);
  const isSpeakingRef = useRef(false);

  const stopRecognition = useCallback(() => {
    try {
      recRef.current?.stop();
    } catch {}
    try {
      recRef.current?.abort();
    } catch {}
    recRef.current = null;
    isStartingRef.current = false;
  }, []);

  const cleanupOnly = useCallback(() => {
    closedRef.current = true;
    stopRecognition();
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }, [stopRecognition]);

  const closeFromUser = useCallback(() => {
    cleanupOnly();
    onClose?.();
  }, [cleanupOnly, onClose]);

  const submit = useCallback(
    async (text) => {
      if (closedRef.current) return;
      if (isProcessingRef.current) return;

      isProcessingRef.current = true;
      setThinking(true);
      setListening(false);

      // ensure mic stops while processing
      stopRecognition();

      const inputLang = detectLangSimple(text);

      try {
        const data = await sendVoiceTranscript(text);

        if (!data?.ok) {
          const msg =
            inputLang === "hi"
              ? "कमांड प्रोसेस नहीं हो पाई।"
              : "Something went wrong while processing your command.";
          setAssistantText(msg);
          setThinking(false);
          isProcessingRef.current = false;
          return;
        }

        const reply = data.replyText || "Done";
        const replyLang = data.replyLang || inputLang;

        setAssistantText(reply);

        // speak only once, after result
        if (!isSpeakingRef.current) {
          isSpeakingRef.current = true;
          await speakAsync(reply, replyLang);
          isSpeakingRef.current = false;
        }

        setThinking(false);
        isProcessingRef.current = false;

        // ✅ IMPORTANT: do NOT auto-start listening again
        // stays "Ready" until user taps hologram
      } catch {
        const msg =
          inputLang === "hi"
            ? "सर्वर से कनेक्ट नहीं हो पा रहा।"
            : "Could not connect to the server.";
        setAssistantText(msg);
        setThinking(false);
        isProcessingRef.current = false;
      }
    },
    [stopRecognition]
  );

  const startListening = useCallback(() => {
    if (closedRef.current) return;
    if (!SpeechRecognition) {
      setAssistantText("SpeechRecognition is not supported in this browser.");
      setListening(false);
      return;
    }
    if (isProcessingRef.current || isSpeakingRef.current) return;
    if (isStartingRef.current || listening) return;

    isStartingRef.current = true;
    lastTranscriptRef.current = "";
    setHeardText("");
    setAssistantText(""); // optional: clear previous reply when starting new listen
    setListening(true);
    setThinking(false);

    const rec = new SpeechRecognition();
    recRef.current = rec;

    rec.lang = "en-IN";
    rec.interimResults = true;
    rec.continuous = false;

    rec.onresult = (e) => {
      let combined = "";
      for (let i = 0; i < e.results.length; i++) {
        combined += (e.results[i][0]?.transcript || "") + " ";
      }
      combined = combined.trim();
      lastTranscriptRef.current = combined;
      setHeardText(combined);
    };

    rec.onerror = (err) => {
      if (closedRef.current) return;

      setListening(false);
      isStartingRef.current = false;

      const msg =
        err?.error === "not-allowed" || err?.error === "service-not-allowed"
          ? "Microphone permission denied. Please allow mic access and try again."
          : "Mic error. Please try again.";

      setAssistantText(msg);
    };

    rec.onend = () => {
      if (closedRef.current) return;

      setListening(false);
      isStartingRef.current = false;

      const finalText = String(lastTranscriptRef.current || "").trim();

      // ✅ IMPORTANT: no auto-restart. If empty, just show a gentle line.
      if (!finalText) {
        setAssistantText("I couldn’t hear anything. Tap the circle and try again.");
        return;
      }

      submit(finalText);
    };

    try {
      rec.start();
    } catch {
      setListening(false);
      isStartingRef.current = false;
      setAssistantText("Could not start microphone. Please try again.");
    }
  }, [SpeechRecognition, listening, submit]);

  useEffect(() => {
    closedRef.current = false;
    // start once when open
    startListening();

    const onKeyDown = (e) => {
      if (e.key === "Escape") closeFromUser();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      cleanupOnly();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <VoiceOverlay
      open={true}
      onClose={closeFromUser}
      listening={listening}
      thinking={thinking}
      heardText={heardText}
      assistantText={assistantText}
      onTap={() => {
        // Tap hologram to listen again
        if (closedRef.current) return;
        stopRecognition();
        startListening();
      }}
    />
  );
}
