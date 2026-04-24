import { AnimatePresence, motion } from "framer-motion";
import { useAuthModal } from "../../context/AuthModalContext.jsx";
import { useState } from "react";
import StepBusiness from "./StepBusiness.jsx";
import StepPassword from "./StepPassword.jsx";
import StepLogin from "./StepLogin.jsx";

export default function AuthModal() {
  // ✅ CORRECT CONTEXT VALUES
  const { isAuthOpen, closeAuth, authMode } = useAuthModal();

  const [step, setStep] = useState(1);
  const [data, setData] = useState({});

  const next = (values) => {
    setData((prev) => ({ ...prev, ...values }));
    setStep((s) => s + 1);
  };

  return (
    <AnimatePresence>
      {isAuthOpen && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* BACKDROP */}
          <div
            onClick={closeAuth}
            className="absolute inset-0 bg-black/60 backdrop-blur-xl"
          />

          {/* MODAL BOX */}
          <motion.div
            initial={{ y: 40, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 20, scale: 0.96, opacity: 0 }}
            transition={{ type: "spring", stiffness: 140 }}
            className="
              relative
              w-[92%] max-w-lg
              rounded-3xl
              bg-white/10 backdrop-blur-xl
              border border-white/20
              shadow-[0_0_60px_rgba(201,106,75,0.35)]
              p-8
            "
          >
            {authMode === "login" && <StepLogin />}

            {authMode === "signup" && step === 1 && (
              <StepBusiness onNext={next} />
            )}

            {authMode === "signup" && step === 2 && (
              <StepPassword data={data} onBack={() => setStep(1)} />
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
