import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { useAuthModal } from "../context/AuthModalContext.jsx";

export default function Navbar() {
  const { openSignup, openLogin } = useAuthModal();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      {/* ================= NAVBAR ================= */}
      <motion.nav
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="
          fixed top-6 inset-x-0 z-50
          mx-auto
          w-[92%] max-w-7xl
          px-6 py-4
          rounded-full
          bg-white/5 backdrop-blur-xl
          border border-white/10
          shadow-[0_0_40px_rgba(210,170,120,0.15)]
        "
      >
        <div className="flex items-center justify-between">
          {/* LEFT */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMenuOpen(true)}
              className="md:hidden text-2xl text-sand"
            >
              ☰
            </button>

            <span className="text-lg md:text-xl font-semibold text-sand">
              BharatBiz AI
            </span>
          </div>

          <div className="hidden md:block flex-1" />

          {/* RIGHT (DESKTOP) */}
          <div className="hidden md:flex items-center gap-8">
            {/* HELP */}
            <button className="relative group text-gray-300">
              <span className="group-hover:text-sand transition">Help</span>
            </button>

            {/* LOGIN */}
            <button
              onClick={openLogin}
              className="relative group text-gray-300"
            >
              <span className="group-hover:text-sand transition">Login</span>
            </button>

            {/* CTA */}
            <button
              onClick={openSignup} // ✅ FIXED
              className="
                px-6 py-2 rounded-full
                bg-gradient-to-r from-sand to-terracotta
                text-black font-medium
                shadow-[0_0_25px_rgba(210,170,120,0.4)]
                hover:scale-105 transition
              "
            >
              Create Business
            </button>
          </div>
        </div>
      </motion.nav>

      {/* ================= MOBILE MENU ================= */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ duration: 0.35 }}
            className="
              fixed inset-0 z-[60]
              bg-[#120d08]/95
              backdrop-blur-xl
              p-8
            "
          >
            <button
              onClick={() => setMenuOpen(false)}
              className="text-2xl text-sand mb-10"
            >
              ✕
            </button>

            <div className="flex flex-col gap-6 text-lg">
              <button className="text-gray-200">Help</button>
              <button onClick={openLogin} className="text-gray-200">
                Login
              </button>

              <button
                onClick={() => {
                  setMenuOpen(false);
                  openSignup(); // ✅ FIXED
                }}
                className="text-sand font-semibold"
              >
                Create Business
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}