import { X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function VoiceOverlay({
  open,
  onClose,
  listening,
  thinking,
  heardText,
  assistantText,
  onTap,
}) {
  const statusText = thinking ? "Processing…" : listening ? "Listening…" : "Ready";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[999] flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/65" onClick={onClose} />

          {/* Minimal Panel */}
          <motion.div
            initial={{ y: 18, scale: 0.98, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 18, scale: 0.98, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="relative w-[92%] max-w-xl rounded-3xl overflow-hidden
                       border border-white/10 bg-[#0b0f19]/88 backdrop-blur-2xl
                       shadow-[0_30px_120px_rgba(0,0,0,0.6)]"
          >
            {/* Glow */}
            <div className="absolute -inset-28 opacity-40 blur-3xl bg-gradient-to-r from-[#E7CF9D]/35 via-sky-300/10 to-rose-300/10" />

            {/* Header */}
            <div className="relative p-5 flex items-center justify-between">
              <div className="text-white/90 font-semibold">Voice Assistant</div>

              <button
                onClick={onClose}
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 flex items-center justify-center"
                title="Close"
              >
                <X className="w-5 h-5 text-white/80" />
              </button>
            </div>

            {/* Center Hologram */}
            <div className="relative px-6 pb-7">
              <div className="flex items-center justify-center py-10">
                <button
                  type="button"
                  onClick={onTap}
                  className="relative focus:outline-none"
                  title="Tap to listen again"
                >
                  <div className="w-36 h-36 rounded-full bg-white/5 border border-white/10" />

                  {/* dotted ring rotate */}
                  <motion.div
                    className="absolute inset-0 rounded-full border border-dashed border-[#E7CF9D]/40"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
                  />

                  {/* pulse ring when listening */}
                  <motion.div
                    className="absolute inset-0 rounded-full border border-sky-200/15"
                    animate={
                      listening
                        ? { scale: [1, 1.12, 1], opacity: [0.35, 0.85, 0.35] }
                        : { scale: 1, opacity: 0.25 }
                    }
                    transition={{
                      duration: 1.15,
                      repeat: listening ? Infinity : 0,
                      ease: "easeInOut",
                    }}
                  />

                  {/* wave bars */}
                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex gap-2">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <motion.div
                        key={i}
                        className="w-2 rounded-full bg-white/35"
                        animate={{
                          height: listening ? [8, 24, 10, 28, 12] : 8,
                          opacity: listening ? [0.25, 0.85, 0.35] : 0.2,
                        }}
                        transition={{
                          duration: 0.9,
                          repeat: listening ? Infinity : 0,
                          delay: i * 0.08,
                          ease: "easeInOut",
                        }}
                      />
                    ))}
                  </div>
                </button>
              </div>

              {/* Small texts */}
              <div className="text-center text-white/80 font-medium">{statusText}</div>

              {!heardText?.trim() ? (
                <div className="mt-3 text-center text-white/45 text-sm px-6">
                  Example: <span className="text-white/70">“send a reminder to Rahul”</span>
                </div>
              ) : (
                <div className="mt-3 text-center text-white/55 text-sm px-6">
                  Heard: <span className="text-white/75">{heardText}</span>
                </div>
              )}

              {assistantText?.trim() ? (
                <div className="mt-3 text-center text-[#E7CF9D] text-sm px-6">
                  {assistantText}
                </div>
              ) : (
                <div className="mt-3 text-center text-white/35 text-xs px-6">
                  Speak Hindi/Hinglish too — I’ll handle it.
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
