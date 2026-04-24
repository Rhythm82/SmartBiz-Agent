import GlassCard from "./GlassCard.jsx";
import { IndianRupee, Package, ShoppingBag, Users } from "lucide-react";
import { formatINR } from "../../lib/format.js";
import { Link } from "react-router-dom";

function pct(n, d) {
  if (!d) return 0;
  return Math.round((n / d) * 100);
}

export default function StatsGrid({ summary, inventoryLow, loading }) {
  const s = summary || {
    todayOrders: 0,
    totalSalesToday: 0,
    paid: { orders: 0, amount: 0 },
    paylater: { orders: 0, amount: 0 },
    customers: { total: 0, new: 0, repeat: 0 },
  };

  const low = Array.isArray(inventoryLow) ? inventoryLow : [];

  const total = Math.max(s.customers.total || 0, 1);
  const newPct = Math.round(((s.customers.new || 0) / total) * 100);
  const repPct = Math.round(((s.customers.repeat || 0) / total) * 100);

  return (
    <>
      {/* Top row: Orders + Inventory */}
      <section className="px-4 md:px-8 mt-6 grid grid-cols-1 lg:grid-cols-3 gap-5">
        <GlassCard
          title="Today's Orders"
          right={<ShoppingBag className="w-5 h-5 text-zinc-900/60" />}
          className="lg:col-span-2"
        >
          <div className="text-sm text-zinc-900/60">
            Total orders + payment split
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-white/70 border border-black/5 p-4">
              <div className="text-sm text-zinc-900/70">Total Orders</div>
              <div className="text-4xl font-extrabold text-zinc-950 mt-2">
                {loading ? "…" : s.todayOrders}
              </div>
              <div className="text-sm text-zinc-900/60 mt-2">
                Orders received today
              </div>
            </div>

            <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/60 p-4">
              <div className="text-sm text-emerald-900/70 flex items-center justify-between">
                <span>Instant Paid</span>
                <span className="text-xs px-2 py-1 rounded-full bg-emerald-100 text-emerald-800">
                  paid
                </span>
              </div>
              <div className="text-4xl font-extrabold text-emerald-950 mt-2">
                {loading ? "…" : s.paid?.orders || 0}
              </div>
              <div className="text-sm text-emerald-900/70 mt-2">
                Amount: {loading ? "…" : formatINR(s.paid?.amount || 0)}
              </div>
            </div>

            <div className="rounded-2xl bg-rose-50/70 border border-rose-200/60 p-4">
              <div className="text-sm text-rose-900/70 flex items-center justify-between">
                <span>Pay Later</span>
                <span className="text-xs px-2 py-1 rounded-full bg-rose-100 text-rose-800">
                  due
                </span>
              </div>
              <div className="text-4xl font-extrabold text-rose-950 mt-2">
                {loading ? "…" : s.paylater?.orders || 0}
              </div>
              <div className="text-sm text-rose-900/70 mt-2">
                Amount: {loading ? "…" : formatINR(s.paylater?.amount || 0)}
              </div>
            </div>
          </div>

          <div className="mt-4 text-xs text-zinc-900/60">
            Tip: Collect pay-later dues to improve cashflow.
          </div>
        </GlassCard>

        <GlassCard
          title="Inventory Low Stock"
          right={<Package className="w-5 h-5 text-zinc-900/60" />}
          className="lg:col-span-1"
        >
          <div className="text-sm text-zinc-900/60">Items below threshold</div>

          {loading ? (
            <div className="text-sm text-zinc-900/70 mt-3">
              Loading inventory…
            </div>
          ) : low.length === 0 ? (
            <div className="text-sm text-zinc-900/70 mt-3">
              No low-stock items 🎉
            </div>
          ) : (
            <ul className="space-y-2 mt-3">
              {low.slice(0, 6).map((x) => (
                <li key={x.name} className="flex items-center justify-between">
                  <span className="text-zinc-950 font-semibold capitalize">
                    {x.name}
                  </span>
                  <span className="text-sm text-zinc-900/80">
                    {x.qty} {x.unit} left
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4">
            <Link
              to="/inventory"
              className="px-5 py-2 rounded-full font-semibold text-zinc-950
    bg-[#E7CF9D]/70 border border-[#C9A35C]/45
    hover:bg-[#E7CF9D]/85 hover:scale-[1.02] transition"
            >
              View Inventory
            </Link>
          </div>
        </GlassCard>
      </section>

      {/* Customers full-width (your preferred style, bigger) */}
      <section className="px-4 md:px-8 mt-6">
        <GlassCard
          title="Customers"
          right={<Users className="w-5 h-5 text-zinc-900/60" />}
          className="p-6"
        >
          <div className="text-sm text-zinc-900/60">
            New vs repeat ratio + retention insights
          </div>

          <div className="mt-5 grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="rounded-2xl bg-white/70 border border-black/5 p-5">
              <div className="text-sm text-zinc-900/70">Total Customers</div>
              <div className="text-5xl font-extrabold text-zinc-950 mt-2">
                {loading ? "…" : s.customers.total}
              </div>
              <div className="text-sm text-zinc-900/60 mt-3">
                Goal: increase repeat customers with reminders + pay-later
                follow-ups.
              </div>
            </div>

            <div className="rounded-2xl bg-white/70 border border-black/5 p-5">
              <div className="flex items-center justify-between">
                <div className="text-sm text-zinc-900/70">New Customers</div>
                <div className="text-sm text-zinc-900/60">
                  {loading ? "…" : `${newPct}%`}
                </div>
              </div>
              <div className="h-3 rounded-full bg-black/10 mt-3 overflow-hidden">
                <div
                  className="h-full rounded-full bg-black/25"
                  style={{ width: `${newPct}%` }}
                />
              </div>

              <div className="text-4xl font-extrabold text-zinc-950 mt-4">
                {loading ? "…" : s.customers.new}
              </div>
              <div className="text-sm text-zinc-900/60 mt-1">
                First-time buyers (today)
              </div>
            </div>

            <div className="rounded-2xl bg-white/70 border border-black/5 p-5">
              <div className="flex items-center justify-between">
                <div className="text-sm text-zinc-900/70">Repeat Customers</div>
                <div className="text-sm text-zinc-900/60">
                  {loading ? "…" : `${repPct}%`}
                </div>
              </div>
              <div className="h-3 rounded-full bg-black/10 mt-3 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#B07A55]"
                  style={{ width: `${repPct}%` }}
                />
              </div>

              <div className="text-4xl font-extrabold text-zinc-950 mt-4">
                {loading ? "…" : s.customers.repeat}
              </div>
              <div className="text-sm text-zinc-900/60 mt-1">
                Returning buyers (overall)
              </div>
            </div>
          </div>
        </GlassCard>
      </section>
    </>
  );
}
