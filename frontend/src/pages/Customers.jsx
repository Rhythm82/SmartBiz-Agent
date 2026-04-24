import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { fetchCustomers } from "../lib/customersApi.js";

function fmtDate(d) {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return "—";
  }
}

export default function Customers() {
  const [loading, setLoading] = useState(true);
  const [customers, setCustomers] = useState([]);
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setErr("");
        const data = await fetchCustomers();
        if (!mounted) return;
        if (!data?.ok) throw new Error(data?.message || "Failed");
        setCustomers(data.customers || []);
      } catch (e) {
        if (!mounted) return;
        setErr(e?.message || "Failed to load customers.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return customers;
    return customers.filter((c) => {
      const name = String(c.name || "").toLowerCase();
      const num = String(c.whatsappNumber || "").toLowerCase();
      return name.includes(s) || num.includes(s);
    });
  }, [q, customers]);

  return (
    <div className="px-6 py-8 min-h-screen bg-[#efe6da] text-zinc-900 px-6 py-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-zinc-900">Customers</h1>
          <p className="text-zinc-600 mt-1">
            Latest customers on top. Click Details to view profile + orders + stats.
          </p>
        </div>

        <div className="w-[min(420px,60vw)]">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name / WhatsApp number…"
            className="w-full rounded-2xl border border-black/10 bg-white/70 px-4 py-3 outline-none focus:ring-2 focus:ring-[#E7CF9D]/70"
          />
        </div>
      </div>

      <div className="mt-6 rounded-3xl border border-black/10 bg-white/55 backdrop-blur-xl overflow-hidden">
        <div className="px-5 py-4 flex items-center justify-between">
          <div className="text-sm text-zinc-700">
            {loading ? "Loading…" : `${filtered.length} customers`}
          </div>
          {err ? <div className="text-sm text-red-600">{err}</div> : null}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-black/5 text-zinc-700">
              <tr>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider">Name</th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider">WhatsApp</th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider">Total Orders</th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider">Joined</th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-right">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-black/10">
              {!loading && filtered.length === 0 ? (
                <tr>
                  <td className="px-5 py-10 text-zinc-600" colSpan={5}>
                    No customers found.
                  </td>
                </tr>
              ) : null}

              {filtered.map((c) => (
                <tr key={c._id} className="hover:bg-black/5 transition">
                  <td className="px-5 py-4">
                    <div className="font-semibold text-zinc-900">{c.name || "Unnamed"}</div>
                    {c.address ? (
                      <div className="text-xs text-zinc-600 mt-1 line-clamp-1">{c.address}</div>
                    ) : null}
                  </td>

                  <td className="px-5 py-4 text-zinc-800">{c.whatsappNumber}</td>

                  <td className="px-5 py-4">
                    <span className="inline-flex items-center rounded-full bg-black/5 px-3 py-1 text-sm font-semibold text-zinc-900">
                      {c.totalOrders || 0}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-zinc-700">{fmtDate(c.createdAt)}</td>

                  <td className="px-5 py-4 text-right">
                    <Link
                      to={`/customers/${c._id}`}
                      className="inline-flex items-center justify-center rounded-2xl bg-[#E7CF9D] px-4 py-2 font-semibold text-zinc-950 hover:bg-[#f1ddb0] transition"
                    >
                      Details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* small note for linking orders */}
      <div className="mt-4 text-xs text-zinc-600">
        Order detail links will stay as: <span className="font-mono">/orders/&lt;orderId&gt;</span>
      </div>
    </div>
  );
}
