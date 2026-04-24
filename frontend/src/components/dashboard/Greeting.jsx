import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import api from "../../lib/api.js";
import { formatINR } from "../../lib/format.js";
import { Link } from "react-router-dom";

export default function Greeting({ ownerName = "Owner", summary }) {
  const features = useMemo(
    () => [
      "WhatsApp orders → structured JSON automatically.",
      "Low-stock alerts and inventory tracking.",
      "Revenue, profit, and customer insights in one place.",
      "Fast billing and payment tracking for your shop.",
    ],
    [],
  );

  const [idx, setIdx] = useState(0);

  // rotating text (fade/slide)
  useEffect(() => {
    const t = setInterval(() => setIdx((p) => (p + 1) % features.length), 2200);
    return () => clearInterval(t);
  }, [features.length]);

  // Sales card with arrows (offset 0 = today, -1 = yesterday)
  const [offset, setOffset] = useState(0);
  const [daySales, setDaySales] = useState(null);
  const [dayLoading, setDayLoading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        setDayLoading(true);
        const { data } = await api.get(`/dashboard/sales-day?offset=${offset}`);
        setDaySales(data);
      } catch (e) {
        console.log("sales-day error:", e?.response?.data || e.message);
      } finally {
        setDayLoading(false);
      }
    })();
  }, [offset]);

  const fmt = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
  });

  const baseIST = new Date(
    new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }),
  );
  const shownDate = new Date(baseIST);
  shownDate.setDate(baseIST.getDate() + offset);

  const dateText = fmt.format(shownDate); // e.g. "Mon, 10 Feb"

  const label =
    offset === 0
      ? `Today • ${dateText}`
      : offset === -1
        ? `Yesterday • ${dateText}`
        : dateText;

  return (
    <section className="px-4 md:px-8 mt-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Main greeting */}
        <div className="glass gloss rounded-3xl p-6 md:p-8 lg:col-span-2">
          <h1 className="text-3xl md:text-4xl font-extrabold text-zinc-950 tracking-tight">
            Hello {ownerName}
          </h1>

          <div className="mt-3 text-zinc-900/70 text-base md:text-lg min-h-[28px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.35 }}
              >
                {features[idx]}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {/* ACTIVE */}
            <Link
              to="/orders"
              className="px-5 py-2 rounded-full font-semibold text-zinc-950
    bg-[#E7CF9D]/70 border border-[#C9A35C]/45
    hover:bg-[#E7CF9D]/85 hover:scale-[1.02] transition"
            >
              Live Orders
            </Link>


            {/* DISABLED: Billing */}
            <button
              type="button"
              disabled
              className="group relative px-5 py-2 rounded-full font-semibold
  bg-[#E7CF9D]/25 border border-[#C9A35C]/25 text-zinc-950/45
  cursor-not-allowed select-none"
            >
              Billing
              {/* Tooltip */}
              <span
                className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2
    whitespace-nowrap rounded-xl border border-white/10 bg-zinc-950/90
    px-3 py-1.5 text-xs text-white/85 opacity-0 scale-95
    group-hover:opacity-100 group-hover:scale-100 transition"
              >
                Coming soon
              </span>
            </button>

            {/* DISABLED: Payment Tracking */}
            <button
              type="button"
              disabled
              className="group relative px-5 py-2 rounded-full font-semibold
  bg-[#E7CF9D]/25 border border-[#C9A35C]/25 text-zinc-950/45
  cursor-not-allowed select-none"
            >
              Payment Tracking
              {/* Tooltip */}
              <span
                className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2
    whitespace-nowrap rounded-xl border border-white/10 bg-zinc-950/90
    px-3 py-1.5 text-xs text-white/85 opacity-0 scale-95
    group-hover:opacity-100 group-hover:scale-100 transition"
              >
                Coming soon
              </span>
            </button>
          </div>
        </div>

        {/* Right sales summary card */}
        <div className="glass gloss rounded-3xl p-6 md:p-8">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-sm font-semibold text-zinc-900/70">
                Total Sales ({label})
              </div>
              <div className="text-xs text-zinc-900/60 mt-1">
                Paid + Pay Later combined
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Previous (always visible) */}
              <button
                className="w-9 h-9 rounded-xl border border-[#C9A35C]/50
    bg-[#d1784f]/70 text-zinc-950 shadow-sm
    hover:bg-[#b3623d]/90 hover:scale-[1.03] transition"
                onClick={() => setOffset((o) => Math.max(-30, o - 1))}
                title="Previous day"
              >
                ←
              </button>

              {/* Next (only show when NOT today) */}
              {offset < 0 && (
                <button
                  className="w-9 h-9 rounded-xl border border-emerald-200/70
      bg-emerald-50/80 text-emerald-950 shadow-sm
      hover:bg-emerald-50 hover:scale-[1.03] transition"
                  onClick={() => setOffset((o) => Math.min(0, o + 1))}
                  title="Next day"
                >
                  →
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 text-4xl font-extrabold text-zinc-950">
            {dayLoading ? "…" : formatINR(daySales?.totalSales || 0)}
          </div>

          <div className="mt-4 text-xs text-zinc-900/60">
            Tip: collect pay-later dues to increase cashflow.
          </div>
        </div>
      </div>
    </section>
  );
}
