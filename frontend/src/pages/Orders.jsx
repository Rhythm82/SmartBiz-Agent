import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/dashboard/Navbar.jsx";
import Sidebar from "../components/dashboard/Sidebar.jsx";
import GlassCard from "../components/dashboard/GlassCard.jsx";
import api from "../lib/api.js";
import { formatINR } from "../lib/format.js";
import "../styles/liquid.css";

function fmtDateRange(range) {
  try {
    const d = new Date(range?.start);
    return d.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

function fmtTime(ts) {
  try {
    return new Date(ts).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function Orders() {
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [ownerName, setOwnerName] = useState("Owner");

  const [dayOffset, setDayOffset] = useState(0); // 0 today, -1 yesterday...
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [searchText, setSearchText] = useState("");
  const [querySearch, setQuerySearch] = useState("");

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const inputBase =
    "w-full rounded-2xl px-4 py-3 outline-none border bg-white/80 text-zinc-950 placeholder:text-zinc-500 " +
    "border-black/10 focus:border-[#C9A35C]/70 focus:ring-2 focus:ring-[#E7CF9D]/40";

  const fetchOrders = async (opts = {}) => {
    try {
      setLoading(true);

      const params = {};
      if (opts.useRange) {
        params.from = opts.from || "";
        params.to = opts.to || "";
      } else {
        params.dayOffset = opts.dayOffset ?? 0;
      }
      if (opts.search) params.search = opts.search;

      const res = await api.get("/orders", { params });
      setData(res.data);
    } catch (e) {
      console.log("Orders fetch error:", e?.response?.data || e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const me = await api.get("/dashboard");
        const name = me?.data?.owner?.ownerName;
        if (name) setOwnerName(name);
      } catch {}
    })();
  }, []);

  useEffect(() => {
    // default today view
    fetchOrders({ dayOffset, search: querySearch });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayOffset, querySearch]);

  const totals = data?.totals || {
    totalAmount: 0,
    paidCount: 0,
    paidAmount: 0,
    paylaterCount: 0,
    paylaterAmount: 0,
  };

  const rangeLabel = useMemo(() => fmtDateRange(data?.range), [data]);

  const onSearchSubmit = (e) => {
    e.preventDefault();
    setQuerySearch(searchText.trim());
  };

  const onApplyRange = async () => {
    if (!from || !to) return;
    setDayOffset(0); // reset
    await fetchOrders({ useRange: true, from, to, search: querySearch });
  };

  const onResetRange = async () => {
    setFrom("");
    setTo("");
    setDayOffset(0);
    await fetchOrders({ dayOffset: 0, search: querySearch });
  };

  const canGoRight = dayOffset < 0; // only enable right if user moved to past

  return (
    <div className="min-h-screen liquid-bg liquid-pro">
      <Navbar
        user={ownerName}
        notifCount={0}
        onMenuClick={() => setSidebarOpen(true)}
        onLogout={() => navigate("/")}
      />

      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNav={(p) => navigate(p)}
      />

      <main className="relative z-10 px-4 md:px-8 mt-6 pb-12 space-y-5">
        {/* TOP SUMMARY + FILTER */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <GlassCard title="Orders" className="lg:col-span-2">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
              <div>
                <div className="text-3xl font-extrabold text-zinc-950">
                  {loading ? "…" : formatINR(totals.totalAmount || 0)}
                </div>
                <div className="text-sm text-zinc-800/70 mt-1">
                  Range: {rangeLabel || "Today"}
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="px-3 py-1 rounded-full text-sm bg-emerald-100 text-emerald-800 border border-emerald-300/40">
                    Paid: {totals.paidCount} • {formatINR(totals.paidAmount)}
                  </span>
                  <span className="px-3 py-1 rounded-full text-sm bg-rose-100 text-rose-800 border border-rose-300/40">
                    Pay Later: {totals.paylaterCount} •{" "}
                    {formatINR(totals.paylaterAmount)}
                  </span>
                </div>
              </div>

              {/* day arrows + search */}
              <div className="flex flex-col sm:flex-row items-stretch gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="w-10 h-10 rounded-xl border border-[#C9A35C]/50 bg-[#E7CF9D]/65 text-zinc-950 font-bold hover:bg-[#E7CF9D]/85 transition"
                    onClick={() => setDayOffset((o) => Math.max(-30, o - 1))}
                    title="Previous day"
                  >
                    ←
                  </button>

                  <button
                    type="button"
                    disabled={!canGoRight}
                    className={`w-10 h-10 rounded-xl border font-bold transition ${
                      canGoRight
                        ? "border-[#C9A35C]/50 bg-[#E7CF9D]/65 text-zinc-950 hover:bg-[#E7CF9D]/85"
                        : "border-black/10 bg-white/50 text-zinc-400 cursor-not-allowed"
                    }`}
                    onClick={() => setDayOffset((o) => Math.min(0, o + 1))}
                    title="Next day"
                  >
                    →
                  </button>
                </div>

                <form onSubmit={onSearchSubmit} className="flex gap-2">
                  <input
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    className={inputBase + " min-w-[240px]"}
                    placeholder="Search customer (name / WhatsApp)"
                  />
                  <button
                    type="submit"
                    className="px-5 rounded-2xl font-semibold text-zinc-950 bg-[#E7CF9D]/70 border border-[#C9A35C]/45 hover:bg-[#E7CF9D]/85 transition"
                  >
                    Search
                  </button>
                </form>
              </div>
            </div>
          </GlassCard>

          <GlassCard title="Date Range Filter">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
              <div>
                <div className="text-xs text-zinc-800/70 mb-1">From</div>
                <input
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className={inputBase}
                />
              </div>
              <div>
                <div className="text-xs text-zinc-800/70 mb-1">To</div>
                <input
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className={inputBase}
                />
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={onApplyRange}
                className="flex-1 px-4 py-2 rounded-2xl font-semibold text-zinc-950 bg-[#E7CF9D]/70 border border-[#C9A35C]/45 hover:bg-[#E7CF9D]/85 transition"
              >
                Apply
              </button>
              <button
                type="button"
                onClick={onResetRange}
                className="px-4 py-2 rounded-2xl font-semibold text-zinc-950 bg-white/70 border border-black/10 hover:bg-white/90 transition"
              >
                Reset
              </button>
            </div>

            <div className="text-xs text-zinc-800/60 mt-3">
              Tip: Use arrows for quick daily view, or date range for reports.
            </div>
          </GlassCard>
        </section>

        {/* LIST */}
        <GlassCard title="Orders List">
          {loading ? (
            <div className="text-sm text-zinc-800/70">Loading orders…</div>
          ) : (data?.rows?.length || 0) === 0 ? (
            <div className="text-sm text-zinc-800/70">No orders found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-zinc-800/70">
                  <tr className="border-b border-black/5">
                    <th className="py-3 pr-4">Time</th>
                    <th className="py-3 pr-4">Customer</th>
                    <th className="py-3 pr-4">WhatsApp</th>
                    <th className="py-3 pr-4">Total</th>
                    <th className="py-3 pr-4">Payment</th>
                    <th className="py-3 text-right">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {data.rows.map((o) => {
                    const paid = o.paymentStatus === "paid";
                    return (
                      <tr key={o._id} className="border-b border-black/5">
                        <td className="py-4 pr-4 text-zinc-900">
                          {fmtTime(o.createdAt)}
                        </td>
                        <td className="py-4 pr-4 text-zinc-950 font-semibold">
                          {o.customerName || "Customer"}
                        </td>
                        <td className="py-4 pr-4 text-zinc-900">
                          {o.whatsappNumber || "—"}
                        </td>
                        <td className="py-4 pr-4 text-zinc-950 font-semibold">
                          {formatINR(Math.round(o.grandTotal || 0))}
                        </td>
                        <td className="py-4 pr-4">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold border ${
                              paid
                                ? "bg-emerald-100 text-emerald-800 border-emerald-300/40"
                                : "bg-rose-100 text-rose-800 border-rose-300/40"
                            }`}
                          >
                            {paid ? "PAID" : "PAY LATER"}
                          </span>
                        </td>
                        <td className="py-4 text-right">
                          <button
                            type="button"
                            onClick={() => navigate(`/orders/${o._id}`)}
                            className="px-4 py-2 rounded-2xl font-semibold text-zinc-950 bg-[#E7CF9D]/70 border border-[#C9A35C]/45 hover:bg-[#E7CF9D]/85 transition"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>
      </main>
    </div>
  );
}
