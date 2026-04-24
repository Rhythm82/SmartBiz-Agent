import { motion } from "framer-motion";
import Typed from "typed.js";
import { useEffect, useRef } from "react";
import { useAuthModal } from "../context/AuthModalContext.jsx";

export default function HeroSection() {
  const el = useRef(null);
  const { openAuth } = useAuthModal(); // ✅ CONNECT CONTEXT

  useEffect(() => {
    const typed = new Typed(el.current, {
      strings: ["orders", "billing", "customers", "inventory"],
      typeSpeed: 60,
      backSpeed: 40,
      loop: true,
    });

    return () => typed.destroy();
  }, []);

  return (
    <section
      className="
        relative min-h-screen flex flex-col
        items-center justify-center text-center
        px-6 overflow-hidden bg-duneDark
      "
    >
      {/* Background glows */}
      <div className="absolute inset-0">
        <div className="absolute top-20 left-20 w-72 h-72 bg-terracotta/20 blur-3xl rounded-full" />
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-techGreen/10 blur-3xl rounded-full" />
      </div>

      <motion.h1
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-5xl md:text-7xl font-bold leading-tight z-10"
      >
        AI that runs your{" "}
        <span className="bg-gradient-to-r from-sand to-terracotta bg-clip-text text-transparent">
          business
        </span>{" "}
        automatically
      </motion.h1>

      <p className="mt-6 text-lg text-gray-400 z-10">
        Handles{" "}
        <span ref={el} className="text-techGreen font-medium" />{" "}
        by voice or chat
      </p>

      {/* CTA */}
      <motion.button
        whileHover={{ scale: 1.08 }}
        onClick={openAuth} // ✅ SAME MODAL AS NAVBAR
        className="
          mt-12 px-10 py-4 rounded-full font-semibold
          bg-gradient-to-r from-sand to-terracotta
          text-black shadow-glow relative overflow-hidden
        "
      >
        <span className="relative z-10">
          Create Business Account
        </span>

        <span className="absolute inset-0 bg-white/20 opacity-0 hover:opacity-100 transition" />
      </motion.button>
    </section>
  );
}
