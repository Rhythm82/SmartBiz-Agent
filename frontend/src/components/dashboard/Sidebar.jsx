import { X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import NavLinkItem from "./NavLinkItem.jsx";

export default function Sidebar({ open, onClose, onLogout, onNav }) {
  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop (soft, doesn’t cover fully) */}
          <motion.div
            className="fixed inset-0 z-[120] bg-black/20"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Panel (25% width desktop, 80% mobile) */}
          <motion.aside
            className="fixed left-0 top-0 bottom-0 z-[130]
              w-[80%] sm:w-[360px] lg:w-[25vw] max-w-[420px]
              sidebar-glass p-4"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
          >
            <div className="flex items-center justify-between mb-5">
              <div className="text-lg font-extrabold text-zinc-950/90">
                BharatBiz Menu
              </div>
              <button
                onClick={onClose}
                className="glass rounded-2xl p-2 hover:scale-105 transition"
              >
                <X className="w-5 h-5 text-zinc-900/80" />
              </button>
            </div>

            <div className="space-y-3 ">
              <NavLinkItem
                label="Dashboard"
                onClick={() => onNav("/")}
              />
              <NavLinkItem label="Orders" onClick={() => onNav("/orders")} />
                <NavLinkItem
                  label="Inventory"
                  onClick={() => onNav("/inventory")}
                />
              <NavLinkItem
                label="Customers"
                onClick={() => onNav("/customers")}
              />
            </div>

            <div className="mt-6 glass gloss rounded-3xl p-4">
              <div className="text-sm text-zinc-900/80 font-semibold">Tip</div>
              <div className="text-sm text-zinc-900/70 mt-1">
                Use the menu to manage orders, customers, and inventory quickly.
              </div>

              <button
                onClick={onLogout}
                className="red mt-4 w-full glass rounded-2xl px-4 py-3
                  font-bold text-zinc-950/90 hover:scale-[1.01] transition"
              >
                Logout
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
