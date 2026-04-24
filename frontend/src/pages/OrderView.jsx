import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/dashboard/Navbar.jsx";
import Sidebar from "../components/dashboard/Sidebar.jsx";
import GlassCard from "../components/dashboard/GlassCard.jsx";
import api from "../lib/api.js";
import { formatINR } from "../lib/format.js";
import "../styles/liquid.css";

function fmtDateTime(ts) {
  try {
    return new Date(ts).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function OrderView() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [ownerName, setOwnerName] = useState("Owner");

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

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
    (async () => {
      try {
        setLoading(true);
        const res = await api.get(`/orders/${id}`);
        setOrder(res.data);
      } catch (e) {
        console.log("OrderView error:", e?.response?.data || e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const downloadInvoice = async () => {
    try {
      setBusy(true);
      const res = await api.get(`/orders/${id}/invoice`, { responseType: "blob" });

      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);

      // download
      const a = document.createElement("a");
      a.href = url;
      a.download = `invoice-${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();

      URL.revokeObjectURL(url);
    } catch (e) {
      alert(e?.response?.data?.message || "Invoice not found for this order.");
    } finally {
      setBusy(false);
    }
  };

  const deleteOrder = async () => {
    const ok = window.confirm("Delete this order permanently?");
    if (!ok) return;

    try {
      setBusy(true);
      await api.delete(`/orders/${id}`);
      navigate("/orders");
    } catch (e) {
      alert(e?.response?.data?.message || "Failed to delete order.");
    } finally {
      setBusy(false);
    }
  };

  const paid = order?.paymentStatus === "paid";
  const hasInvoice = Boolean(order?.invoice?.gridFsId);

  return (
    <div className="min-h-screen liquid-bg liquid-pro">
      <Navbar
        user={ownerName}
        notifCount={0}
        onMenuClick={() => setSidebarOpen(true)}
        onLogout={() => navigate("/")}
      />

      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} onNav={(p) => navigate(p)} />

      <main className="relative z-10 px-4 md:px-8 mt-6 pb-12 space-y-5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate("/orders")}
            className="px-4 py-2 rounded-2xl font-semibold text-zinc-950 bg-white/70 border border-black/10 hover:bg-white/90 transition"
          >
            ← Back to Orders
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy || !hasInvoice}
              onClick={downloadInvoice}
              className={`px-4 py-2 rounded-2xl font-semibold transition ${
                hasInvoice
                  ? "text-zinc-950 bg-[#E7CF9D]/70 border border-[#C9A35C]/45 hover:bg-[#E7CF9D]/85"
                  : "text-zinc-400 bg-white/40 border border-black/10 cursor-not-allowed"
              }`}
            >
              {hasInvoice ? "Download Bill (PDF)" : "No Bill Found"}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={deleteOrder}
              className="px-4 py-2 rounded-2xl font-semibold text-white bg-rose-600 hover:bg-rose-700 transition"
            >
              Delete Order
            </button>
          </div>
        </div>

        {loading ? (
          <GlassCard title="Loading">
            <div className="text-sm text-zinc-800/70">Loading order…</div>
          </GlassCard>
        ) : !order ? (
          <GlassCard title="Not Found">
            <div className="text-sm text-zinc-800/70">Order not found.</div>
          </GlassCard>
        ) : (
          <>
            <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <GlassCard title="Customer Details" className="lg:col-span-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-zinc-800/70">Customer ID</div>
                    <div className="font-semibold text-zinc-950">
                      {order.customer?._id || order.customer || "—"}
                    </div>
                  </div>

                  <div>
                    <div className="text-zinc-800/70">Name</div>
                    <div className="font-semibold text-zinc-950">
                      {order.customer?.name || "—"}
                    </div>
                  </div>

                  <div>
                    <div className="text-zinc-800/70">WhatsApp</div>
                    <div className="font-semibold text-zinc-950">
                      {order.customer?.whatsappNumber || "—"}
                    </div>
                  </div>

                  <div>
                    <div className="text-zinc-800/70">Address</div>
                    <div className="font-semibold text-zinc-950">
                      {order.customer?.address || "—"}
                    </div>
                  </div>
                </div>
              </GlassCard>

              <GlassCard title="Order Summary">
                <div className="text-sm text-zinc-800/70">Order Time</div>
                <div className="font-semibold text-zinc-950">{fmtDateTime(order.createdAt)}</div>

                <div className="mt-3 flex items-center gap-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold border ${
                      paid
                        ? "bg-emerald-100 text-emerald-800 border-emerald-300/40"
                        : "bg-rose-100 text-rose-800 border-rose-300/40"
                    }`}
                  >
                    {paid ? "PAID" : "PAY LATER"}
                  </span>
                  <span className="text-xs text-zinc-800/70">Status: {order.status || "—"}</span>
                </div>

                <div className="mt-4 space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-zinc-800/70">Subtotal</span>
                    <span className="font-semibold text-zinc-950">{formatINR(Math.round(order.subTotal || 0))}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-zinc-800/70">GST</span>
                    <span className="font-semibold text-zinc-950">{formatINR(Math.round(order.gstTotal || 0))}</span>
                  </div>
                  <div className="flex justify-between text-sm pt-2 border-t border-black/10">
                    <span className="text-zinc-800/70">Grand Total</span>
                    <span className="font-extrabold text-zinc-950">{formatINR(Math.round(order.grandTotal || 0))}</span>
                  </div>
                </div>
              </GlassCard>
            </section>

            <GlassCard title="Items">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-zinc-800/70">
                    <tr className="border-b border-black/5">
                      <th className="py-3 pr-4">Item</th>
                      <th className="py-3 pr-4">Qty</th>
                      <th className="py-3 pr-4">Rate</th>
                      <th className="py-3 pr-4">GST</th>
                      <th className="py-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(order.items || []).map((it, idx) => (
                      <tr key={idx} className="border-b border-black/5">
                        <td className="py-4 pr-4 font-semibold text-zinc-950">{it.name}</td>
                        <td className="py-4 pr-4 text-zinc-900">
                          {it.quantity} {it.unit}
                        </td>
                        <td className="py-4 pr-4 text-zinc-900">
                          {formatINR(Math.round(it.price || 0))}
                        </td>
                        <td className="py-4 pr-4 text-zinc-900">{it.gstPercent || 0}%</td>
                        <td className="py-4 text-right font-semibold text-zinc-950">
                          {formatINR(Math.round(it.total || 0))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {!hasInvoice && (
                <div className="text-xs text-zinc-800/60 mt-3">
                  Note: Invoice PDF exists only when invoice is generated (Pay Later flow / billed stage).
                </div>
              )}
            </GlassCard>
          </>
        )}
      </main>
    </div>
  );
}
