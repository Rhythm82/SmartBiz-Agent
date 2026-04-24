import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ArrowLeft, CalendarDays, IndianRupee, User } from "lucide-react";
import api from "../lib/api.js";

// recharts
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

function money(n) {
  const x = Number(n || 0);
  return `₹${Math.round(x)}`;
}

function fmtDateTime(d) {
  try {
    return new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return String(d || "");
  }
}

export default function CustomerInfo() {
  const { id } = useParams();
  const nav = useNavigate();

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [customer, setCustomer] = useState(null);
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [chartData, setChartData] = useState([]);

  const [from, setFrom] = useState(""); // YYYY-MM-DD
  const [to, setTo] = useState("");     // YYYY-MM-DD

  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    const s = p.toString();
    return s ? `?${s}` : "";
  }, [from, to]);

  async function load() {
    setLoading(true);
    setErr("");

    try {
      const { data } = await api.get(`/customers/${id}/details${query}`);
      if (!data?.ok) throw new Error(data?.message || "Failed to load"); 

      setCustomer(data.customer);
      setStats(data.stats);
      setOrders(data.orders || []);
      setChartData(data.chartData || []);

      // set defaults if empty
      if (!from && data.range?.from) setFrom(data.range.from);
      if (!to && data.range?.to) setTo(data.range.to);
    } catch (e) {
      setErr(e?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, query]);

  return (
    <div className="min-h-screen bg-[#efe6da] text-zinc-900 px-6 py-7">
      {/* top bar */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <button
          onClick={() => nav(-1)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/70 border border-black/10 hover:bg-white transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="text-sm text-zinc-600">
          Customer details • analytics • orders
        </div>
      </div>

      {loading && (
        <div className="rounded-3xl bg-white/70 border border-black/10 p-6">
          Loading…
        </div>
      )}

      {!loading && err && (
        <div className="rounded-3xl bg-white/70 border border-black/10 p-6 text-red-700">
          {err}
        </div>
      )}

      {!loading && !err && customer && stats && (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* LEFT: profile + stats */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-white/70 border border-black/10 p-6 shadow-[0_20px_70px_rgba(0,0,0,0.08)]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-zinc-700">
                    <User className="w-5 h-5" />
                    <h1 className="text-2xl font-bold">
                      {customer.name || "Unnamed customer"}
                    </h1>
                  </div>

                  <div className="mt-2 text-zinc-600">
                    WhatsApp: <span className="font-semibold text-zinc-900">{customer.whatsappNumber}</span>
                  </div>

                  <div className="mt-1 text-zinc-600">
                    Address: <span className="text-zinc-900">{customer.address || "—"}</span>
                  </div>

                  <div className="mt-3 text-sm text-zinc-500">
                    Joined: {fmtDateTime(customer.createdAt)}
                  </div>
                </div>

                <div className="rounded-2xl px-3 py-2 bg-[#E7CF9D]/70 border border-[#C9A35C]/40 text-sm font-semibold">
                  ID: {String(customer._id).slice(-6)}
                </div>
              </div>

              {/* stats cards */}
              <div className="mt-6 grid sm:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-white/60 border border-black/10 p-4">
                  <div className="text-sm text-zinc-600">Total Orders</div>
                  <div className="text-3xl font-bold mt-1">{stats.totalOrders}</div>
                  <div className="text-sm text-zinc-600 mt-1">
                    Total Value: <span className="font-semibold">{money(stats.totalValue)}</span>
                  </div>
                </div>

                <div className="rounded-2xl bg-white/60 border border-black/10 p-4">
                  <div className="text-sm text-zinc-600">Due (Pay Later)</div>
                  <div className="text-3xl font-bold mt-1">{stats.dueOrders}</div>
                  <div className="text-sm text-zinc-600 mt-1">
                    Due Amount: <span className="font-semibold">{money(stats.dueValue)}</span>
                  </div>
                </div>

                <div className="rounded-2xl bg-white/60 border border-black/10 p-4">
                  <div className="text-sm text-zinc-600">Paid</div>
                  <div className="text-3xl font-bold mt-1">{stats.paidOrders}</div>
                  <div className="text-sm text-zinc-600 mt-1">
                    Received: <span className="font-semibold">{money(stats.paidValue)}</span>
                  </div>
                </div>

                <div className="rounded-2xl bg-white/60 border border-black/10 p-4">
                  <div className="text-sm text-zinc-600">Net Activity</div>
                  <div className="text-sm text-zinc-700 mt-2">
                    This view shows daily totals for selected dates (chart).
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: chart + filters + orders */}
          <div className="lg:col-span-7 space-y-6">
            {/* chart card */}
            <div className="rounded-3xl bg-white/70 border border-black/10 p-6 shadow-[0_20px_70px_rgba(0,0,0,0.08)]">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <div className="flex items-center gap-2 text-zinc-800">
                    <IndianRupee className="w-5 h-5" />
                    <h2 className="text-xl font-bold">Order Value Timeline</h2>
                  </div>
                  <div className="text-sm text-zinc-600 mt-1">
                    Daily total order amount (bar height = value)
                  </div>
                </div>

                {/* date range */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-white/60 border border-black/10">
                    <CalendarDays className="w-4 h-4 text-zinc-700" />
                    <input
                      type="date"
                      value={from}
                      onChange={(e) => setFrom(e.target.value)}
                      className="bg-transparent outline-none text-sm"
                    />
                  </div>

                  <div className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-white/60 border border-black/10">
                    <input
                      type="date"
                      value={to}
                      onChange={(e) => setTo(e.target.value)}
                      className="bg-transparent outline-none text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip
                      formatter={(v) => money(v)}
                      labelFormatter={(l) => `Date: ${l}`}
                    />
                    <Bar dataKey="value" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="text-xs text-zinc-500 mt-2">
                Tip: If chart looks empty, it means no orders exist in that date range.
              </div>
            </div>

            {/* orders list */}
            <div className="rounded-3xl bg-white/70 border border-black/10 p-6 shadow-[0_20px_70px_rgba(0,0,0,0.08)]">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold">Orders</h2>
                <div className="text-sm text-zinc-600">{orders.length} orders</div>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="text-xs uppercase text-zinc-600">
                    <tr className="border-b border-black/10">
                      <th className="py-3 pr-4">Date</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 pr-4">Total</th>
                      <th className="py-3 pr-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o._id} className="border-b border-black/5">
                        <td className="py-4 pr-4 text-zinc-800">{fmtDateTime(o.createdAt)}</td>

                        <td className="py-4 pr-4">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                              o.paymentStatus === "paylater"
                                ? "bg-rose-50 border-rose-200 text-rose-700"
                                : "bg-emerald-50 border-emerald-200 text-emerald-700"
                            }`}
                          >
                            {o.paymentStatus === "paylater" ? "PAY LATER" : "PAID"}
                          </span>
                        </td>

                        <td className="py-4 pr-4 font-semibold">{money(o.grandTotal)}</td>

                        <td className="py-4 pr-4 text-right">
                          <Link
                            to={`/orders/${o._id}`}
                            className="inline-flex items-center justify-center px-4 py-2 rounded-2xl bg-[#E7CF9D] text-zinc-950 font-semibold hover:bg-[#f1ddb0] transition"
                          >
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                    
                    {!orders.length && (
                      <tr>
                        <td colSpan={4} className="py-6 text-zinc-600">
                          No orders for this customer yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="text-xs text-zinc-500 mt-3">
                Order detail links stay: <span className="font-mono">/orders/:orderId</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}