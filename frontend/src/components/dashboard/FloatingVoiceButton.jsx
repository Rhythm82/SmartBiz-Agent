import { Mic } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import VoiceAssistantOverlay from "./VoiceAssistantOverlay.jsx";

export default function FloatingVoiceButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="fixed bottom-6 right-6 z-[9999]">
        <div className="relative">
          {/* rotating ring */}
          <motion.div
            className="absolute -inset-2 rounded-full border border-dashed border-[#E7CF9D]/90 pointer-events-none"
            animate={{ rotate: 360 }}
            transition={{ duration: 3.5, repeat: Infinity, ease: "linear" }}
          />
          {/* glow */}
          <div className="absolute -inset-4 rounded-full blur-2xl bg-[#E7CF9D]/25 pointer-events-none" />

          <motion.button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(true);
            }}
            className="w-16 h-16 rounded-full bg-[#E7CF9D] shadow-xl border border-[#C9A35C]/60 flex items-center justify-center"
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            title="Voice Assistant"
          >
            <Mic className="w-7 h-7 text-zinc-950/90" />
          </motion.button>
        </div>
      </div>

      {open && <VoiceAssistantOverlay onClose={() => setOpen(false)} />}
    </>
  );
}
