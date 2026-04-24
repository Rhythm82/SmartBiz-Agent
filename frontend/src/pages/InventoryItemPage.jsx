import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Trash2, Save, Plus, Minus } from "lucide-react";
import Navbar from "../components/dashboard/Navbar.jsx";
import Sidebar from "../components/dashboard/Sidebar.jsx";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8000";

function authHeaders() {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function money(n) {
  const v = Number(n || 0);
  return `₹${Math.round(v).toLocaleString("en-IN")}`;
}

export default function InventoryItem() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);

  const [edit, setEdit] = useState({
    itemName: "",
    unit: "pcs",
    stock: 0,
    pricePerUnit: 0,
    gstPercent: 0,
  });

  const [deltaStock, setDeltaStock] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [err, setErr] = useState("");

  async function fetchItem() {
    setLoading(true);
    setErr("");
    try {
      const res = await fetch(`${API_BASE}/api/inventory/${id}`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Failed to load item");
      setItem(data);
      setEdit({
        itemName: data.itemName || "",
        unit: data.unit || "pcs",
        stock: Number(data.stock || 0),
        pricePerUnit: Number(data.pricePerUnit || 0),
        gstPercent: Number(data.gstPercent || 0),
      });
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchItem();
  }, [id]);

  const isLow = useMemo(() => Number(edit.stock || 0) <= 5, [edit.stock]);

  async function saveChanges() {
    setSaving(true);
    setErr("");
    try {
      const res = await fetch(`${API_BASE}/api/inventory/${id}`, {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify({
          itemName: String(edit.itemName).trim(),
          unit: edit.unit,
          stock: Number(edit.stock),
          pricePerUnit: Number(edit.pricePerUnit),
          gstPercent: Number(edit.gstPercent),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Update failed");
      setItem(data);
    } catch (e) {
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function applyStockChange(sign) {
    const amt = Number(deltaStock);
    if (!Number.isFinite(amt) || amt <= 0) return;

    const next =
      sign === "ADD"
        ? Number(edit.stock) + amt
        : Math.max(0, Number(edit.stock) - amt);
    setEdit((p) => ({ ...p, stock: next }));
    setDeltaStock("");
  }

  async function deleteItem() {
    if (!confirm("Delete this item?")) return;
    setDeleting(true);
    setErr("");
    try {
      const res = await fetch(`${API_BASE}/api/inventory/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Delete failed");
      navigate("/inventory");
    } catch (e) {
      setErr(e.message);
    } finally {
      setDeleting(false);
    }
  }

  const [ownerName, setOwnerName] = useState("Owner");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifCount, setNotifCount] = useState(0);

  const navigateTo = (path) => {
    setSidebarOpen(false);
    navigate(path);
  };

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      navigate("/"); // ✅ go to landing page
    }
  };

  return (
    <div className="min-h-screen">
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
      {/* ✅ same LIGHT background */}
      <div className="fixed inset-0 -z-10 bg-gradient-to-br from-[#f6f0e6] via-[#efe6d9] to-[#eadfce]" />
      <div className="fixed inset-0 -z-10 opacity-60 bg-[radial-gradient(ellipse_at_top,rgba(201,163,92,0.22),transparent_55%)]" />

      <div className="max-w-5xl mx-auto px-5 md:px-8 py-8">
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={() => navigate("/inventory")}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/60 border border-white/55
            hover:bg-white/80 transition text-[#2a1c0f] font-semibold"
          >
            <ArrowLeft className="w-5 h-5 text-[#6b4b2a]" />
            Back
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={deleteItem}
              disabled={deleting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl font-semibold
              bg-red-100/70 border border-red-200 text-red-800
              hover:bg-red-100 transition disabled:opacity-60"
            >
              <Trash2 className="w-5 h-5" />
              {deleting ? "Deleting..." : "Delete"}
            </button>

            <button
              onClick={saveChanges}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-2xl font-extrabold text-zinc-950
              bg-[#E7CF9D]/85 border border-[#C9A35C]/45
              hover:bg-[#E7CF9D] hover:scale-[1.02] transition disabled:opacity-60"
            >
              <Save className="w-5 h-5" />
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>

        <div className="mt-6 p-6 rounded-3xl border border-white/40 bg-white/45 backdrop-blur-xl shadow-[0_18px_55px_rgba(0,0,0,0.12)]">
          {loading ? (
            <p className="text-[#6b4b2a]">Loading item…</p>
          ) : err ? (
            <p className="text-red-700 font-semibold">{err}</p>
          ) : !item ? (
            <p className="text-[#6b4b2a]">Item not found.</p>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h1 className="text-3xl font-extrabold text-[#2a1c0f] capitalize">
                    {edit.itemName}
                  </h1>
                  <p className="mt-1 text-[#6b4b2a]">
                    Manage item details, stock, and pricing.
                  </p>
                </div>

                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold border
                  ${
                    isLow
                      ? "bg-red-100/70 text-red-700 border-red-200"
                      : "bg-emerald-100/70 text-emerald-700 border-emerald-200"
                  }`}
                >
                  {isLow ? "LOW STOCK" : "OK"}
                </span>
              </div>

              {/* Quick stats */}
              <div className="mt-6 grid sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl bg-white/55 border border-white/55">
                  <p className="text-xs text-[#6b4b2a]">Current Stock</p>
                  <p className="text-2xl font-extrabold text-[#2a1c0f]">
                    {Number(edit.stock || 0)}{" "}
                    <span className="text-base font-semibold text-[#6b4b2a]">
                      {edit.unit}
                    </span>
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-white/55 border border-white/55">
                  <p className="text-xs text-[#6b4b2a]">Price</p>
                  <p className="text-2xl font-extrabold text-[#2a1c0f]">
                    {money(edit.pricePerUnit)}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-white/55 border border-white/55">
                  <p className="text-xs text-[#6b4b2a]">GST</p>
                  <p className="text-2xl font-extrabold text-[#2a1c0f]">
                    {Number(edit.gstPercent || 0)}%
                  </p>
                </div>
              </div>

              {/* Edit form */}
              <div className="mt-6 grid md:grid-cols-2 gap-3">
                <div className="md:col-span-2">
                  <label className="text-sm font-semibold text-[#6b4b2a]">
                    Item name
                  </label>
                  <input
                    value={edit.itemName}
                    onChange={(e) =>
                      setEdit((p) => ({ ...p, itemName: e.target.value }))
                    }
                    className="mt-1 w-full px-4 py-3 rounded-2xl bg-white/70 border border-white/55
                    text-[#2a1c0f] outline-none"
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold text-[#6b4b2a]">
                    Unit
                  </label>
                  <select
                    value={edit.unit}
                    onChange={(e) =>
                      setEdit((p) => ({ ...p, unit: e.target.value }))
                    }
                    className="mt-1 w-full px-4 py-3 rounded-2xl bg-white/70 border border-white/55
                    text-[#2a1c0f] outline-none"
                  >
                    <option value="kg">kg</option>
                    <option value="g">g</option>
                    <option value="l">l</option>
                    <option value="ml">ml</option>
                    <option value="pcs">pcs</option>
                  </select>
                </div>

                <div>
                  <label className="text-sm font-semibold text-[#6b4b2a]">
                    Stock
                  </label>
                  <input
                    value={edit.stock}
                    onChange={(e) =>
                      setEdit((p) => ({ ...p, stock: e.target.value }))
                    }
                    type="number"
                    min="0"
                    className="mt-1 w-full px-4 py-3 rounded-2xl bg-white/70 border border-white/55
                    text-[#2a1c0f] outline-none"
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold text-[#6b4b2a]">
                    Price per unit
                  </label>
                  <input
                    value={edit.pricePerUnit}
                    onChange={(e) =>
                      setEdit((p) => ({ ...p, pricePerUnit: e.target.value }))
                    }
                    type="number"
                    min="0"
                    className="mt-1 w-full px-4 py-3 rounded-2xl bg-white/70 border border-white/55
                    text-[#2a1c0f] outline-none"
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold text-[#6b4b2a]">
                    GST %
                  </label>
                  <input
                    value={edit.gstPercent}
                    onChange={(e) =>
                      setEdit((p) => ({ ...p, gstPercent: e.target.value }))
                    }
                    type="number"
                    min="0"
                    className="mt-1 w-full px-4 py-3 rounded-2xl bg-white/70 border border-white/55
                    text-[#2a1c0f] outline-none"
                  />
                </div>
              </div>

              {/* Stock quick adjust */}
              <div className="mt-6 p-4 rounded-2xl bg-white/55 border border-white/55">
                <p className="font-extrabold text-[#2a1c0f]">
                  Quick stock update
                </p>
                <p className="text-sm text-[#6b4b2a] mt-1">
                  Add or reduce stock quickly.
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <input
                    value={deltaStock}
                    onChange={(e) => setDeltaStock(e.target.value)}
                    type="number"
                    min="1"
                    className="w-40 px-4 py-2 rounded-2xl bg-white/70 border border-white/55
                    text-[#2a1c0f] outline-none"
                    placeholder="e.g. 10"
                  />

                  <button
                    onClick={() => applyStockChange("ADD")}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl font-semibold
                    bg-emerald-100/70 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 transition"
                  >
                    <Plus className="w-4 h-4" /> Add
                  </button>

                  <button
                    onClick={() => applyStockChange("SUB")}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl font-semibold
                    bg-red-100/70 border border-red-200 text-red-800 hover:bg-red-100 transition"
                  >
                    <Minus className="w-4 h-4" /> Reduce
                  </button>

                  <span className="ml-auto text-sm text-[#6b4b2a]">
                    Tip: press{" "}
                    <span className="font-semibold text-[#2a1c0f]">Save</span>{" "}
                    after changes.
                  </span>
                </div>
              </div>
            </>
          )}
        </div>

        <AnimatePresence>
          {err && !loading && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="mt-4 px-4 py-3 rounded-2xl bg-red-100/70 border border-red-200 text-red-800 font-semibold"
            >
              {err}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
