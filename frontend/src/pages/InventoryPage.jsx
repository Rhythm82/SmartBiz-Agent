import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Plus, SlidersHorizontal, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/dashboard/Navbar.jsx";
import Sidebar from "../components/dashboard/Sidebar.jsx";
// ✅ change if your API base differs
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8000";

function authHeaders() {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// ---------- Auto category helper (simple + effective) ----------
function autoCategory(nameRaw = "") {
  const name = String(nameRaw).toLowerCase();

  const rules = [
    {
      cat: "Rations",
      keys: [
        "rice",
        "chawal",
        "atta",
        "flour",
        "dal",
        "lentil",
        "oil",
        "ghee",
        "salt",
        "sugar",
        "suji",
        "poha",
        "besan",
      ],
    },
    {
      cat: "Spices",
      keys: [
        "haldi",
        "turmeric",
        "mirch",
        "chilli",
        "jeera",
        "cumin",
        "dhaniya",
        "coriander",
        "garam masala",
        "masala",
        "pepper",
      ],
    },
    {
      cat: "Snacks",
      keys: [
        "chips",
        "kurkure",
        "namkeen",
        "biscuit",
        "cookies",
        "chocolate",
        "noodles",
        "maggie",
      ],
    },
    {
      cat: "Dairy",
      keys: ["milk", "dahi", "curd", "paneer", "butter", "cheese"],
    },
    {
      cat: "Cold Drinks",
      keys: ["coke", "pepsi", "sprite", "soda", "drink", "juice"],
    },
    {
      cat: "Personal Care",
      keys: [
        "soap",
        "shampoo",
        "toothpaste",
        "brush",
        "cream",
        "lotion",
        "deodorant",
      ],
    },
    {
      cat: "Household",
      keys: [
        "detergent",
        "surf",
        "rin",
        "vim",
        "phenyl",
        "broom",
        "mop",
        "cleaner",
      ],
    },
    { cat: "Other", keys: [] },
  ];

  for (const r of rules) {
    if (r.keys.some((k) => name.includes(k))) return r.cat;
  }
  return "Other";
}

function money(n) {
  const v = Number(n || 0);
  return `₹${Math.round(v).toLocaleString("en-IN")}`;
}

export default function Inventory() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // filters
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("NAME_AZ"); // NAME_AZ, PRICE_LOW, PRICE_HIGH, STOCK_LOW, STOCK_HIGH
  const [showFilters, setShowFilters] = useState(false);

  // modal
  const [openAdd, setOpenAdd] = useState(false);
  const [form, setForm] = useState({
    itemName: "",
    unit: "pcs",
    stock: "",
    pricePerUnit: "",
    gstPercent: "0",
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  async function fetchItems() {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/inventory`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Failed to load inventory");
      setItems(Array.isArray(data) ? data : data.items || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchItems();
  }, []);

  const decorated = useMemo(() => {
    return items.map((it) => ({
      ...it,
      _category: it.category || autoCategory(it.itemName),
    }));
  }, [items]);

  const categories = useMemo(() => {
    const set = new Set(decorated.map((x) => x._category));
    return ["All", ...Array.from(set).sort()];
  }, [decorated]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();

    let arr = decorated.filter((x) => {
      const matchesQ =
        !query ||
        String(x.itemName || "")
          .toLowerCase()
          .includes(query);

      const matchesCat = category === "All" || x._category === category;
      return matchesQ && matchesCat;
    });

    switch (sort) {
      case "PRICE_LOW":
        arr.sort((a, b) => (a.pricePerUnit || 0) - (b.pricePerUnit || 0));
        break;
      case "PRICE_HIGH":
        arr.sort((a, b) => (b.pricePerUnit || 0) - (a.pricePerUnit || 0));
        break;
      case "STOCK_LOW":
        arr.sort((a, b) => (a.stock || 0) - (b.stock || 0));
        break;
      case "STOCK_HIGH":
        arr.sort((a, b) => (b.stock || 0) - (a.stock || 0));
        break;
      default:
        arr.sort((a, b) =>
          String(a.itemName || "").localeCompare(String(b.itemName || "")),
        );
        break;
    }

    return arr;
  }, [decorated, q, category, sort]);

  const grouped = useMemo(() => {
    const map = new Map();
    for (const it of filtered) {
      const key = it._category || "Other";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(it);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filtered]);

  async function createItem() {
    setErr("");
    const payload = {
      itemName: form.itemName.trim(),
      unit: form.unit,
      stock: Number(form.stock),
      pricePerUnit: Number(form.pricePerUnit),
      gstPercent: Number(form.gstPercent),
      // optional: category if your backend supports it
      category: autoCategory(form.itemName),
    };

    if (!payload.itemName) return setErr("Item name required");
    if (!Number.isFinite(payload.stock) || payload.stock < 0)
      return setErr("Stock must be 0 or more");
    if (!Number.isFinite(payload.pricePerUnit) || payload.pricePerUnit < 0)
      return setErr("Price must be 0 or more");
    if (!Number.isFinite(payload.gstPercent) || payload.gstPercent < 0)
      return setErr("GST must be 0 or more");

    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/inventory`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Failed to add item");

      setOpenAdd(false);
      setForm({
        itemName: "",
        unit: "pcs",
        stock: "",
        pricePerUnit: "",
        gstPercent: "0",
      });
      await fetchItems();
    } catch (e) {
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  }

  function resetFilters() {
    setQ("");
    setCategory("All");
    setSort("NAME_AZ");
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
        brand="BharatBiz Agent"
        user={ownerName}
        notifCount={notifCount}
        onMenuClick={() => setSidebarOpen(true)}
        onLogout={handleLogout}
      />

      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
        onNav={navigateTo}
      />

      {/* ✅ LIGHT BACKGROUND like your dashboard */}
      <div className="fixed inset-0 -z-10 bg-gradient-to-br from-[#f6f0e6] via-[#efe6d9] to-[#eadfce]" />
      <div className="fixed inset-0 -z-10 opacity-60 bg-[radial-gradient(ellipse_at_top,rgba(201,163,92,0.22),transparent_55%)]" />

      <div className="max-w-7xl mx-auto px-5 md:px-8 py-8">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-[#2a1c0f]">
              Inventory
            </h1>
            <p className="mt-2 text-[#6b4b2a]">
              Category-wise stock, price, and quick item management.
            </p>
          </div>

          <button
            onClick={() => setOpenAdd(true)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-semibold text-zinc-950
            bg-[#E7CF9D]/80 border border-[#C9A35C]/45
            hover:bg-[#E7CF9D] hover:scale-[1.02] transition"
          >
            <Plus className="w-5 h-5" />
            Add new item
          </button>
        </div>

        {/* Filters bar */}
        <div className="mt-7 p-4 md:p-5 rounded-3xl border border-white/40 bg-white/45 backdrop-blur-xl shadow-[0_18px_55px_rgba(0,0,0,0.12)]">
          <div className="grid md:grid-cols-12 gap-3 items-center">
            {/* Search */}
            <div className="md:col-span-5">
              <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-white/70 border border-white/55">
                <Search className="w-5 h-5 text-[#6b4b2a]" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  className="w-full outline-none bg-transparent text-[#2a1c0f] placeholder:text-[#6b4b2a]/60"
                  placeholder="Search item... (e.g. rice)"
                />
              </div>
            </div>

            {/* Category */}
            <div className="md:col-span-3">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-white/70 border border-white/55
                text-[#2a1c0f] outline-none"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c === "All" ? "All categories" : c}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort */}
            <div className="md:col-span-3">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-white/70 border border-white/55
                text-[#2a1c0f] outline-none"
              >
                <option value="NAME_AZ">Name (A-Z)</option>
                <option value="PRICE_LOW">Price (Low → High)</option>
                <option value="PRICE_HIGH">Price (High → Low)</option>
                <option value="STOCK_LOW">Stock (Low → High)</option>
                <option value="STOCK_HIGH">Stock (High → Low)</option>
              </select>
            </div>

            {/* Toggle / Reset */}
            <div className="md:col-span-1 flex justify-end">
              <button
                onClick={() => setShowFilters((s) => !s)}
                className="w-12 h-12 rounded-2xl bg-white/70 border border-white/55
                hover:scale-[1.03] transition grid place-items-center"
                title="Filters"
              >
                <SlidersHorizontal className="w-5 h-5 text-[#6b4b2a]" />
              </button>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between text-sm">
            <span className="text-[#6b4b2a]">
              Showing{" "}
              <span className="font-semibold text-[#2a1c0f]">
                {filtered.length}
              </span>{" "}
              items
            </span>

            <button
              onClick={resetFilters}
              className="text-[#6b4b2a] underline underline-offset-4 hover:text-[#2a1c0f]"
            >
              Reset filters
            </button>
          </div>

          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="mt-4 text-sm text-[#6b4b2a]"
              >
                Tip: use Search + Category + Sort to quickly manage stock.
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* List */}
        <div className="mt-7 space-y-8">
          {loading ? (
            <div className="p-8 rounded-3xl bg-white/40 border border-white/40 backdrop-blur-xl">
              <p className="text-[#6b4b2a]">Loading inventory…</p>
            </div>
          ) : grouped.length === 0 ? (
            <div className="p-8 rounded-3xl bg-white/40 border border-white/40 backdrop-blur-xl">
              <p className="text-[#6b4b2a]">No items found.</p>
            </div>
          ) : (
            grouped.map(([cat, list]) => (
              <section key={cat}>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-xl font-extrabold text-[#2a1c0f]">
                    {cat}
                  </h2>
                  <span className="text-sm text-[#6b4b2a]">
                    {list.length} item(s)
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {list.map((it) => {
                    const low = Number(it.stock || 0) <= 5;
                    return (
                      <motion.button
                        key={it._id}
                        onClick={() => navigate(`/inventory/${it._id}`)}
                        whileHover={{ scale: 1.02 }}
                        className="text-left p-5 rounded-3xl border border-white/45 bg-white/45 backdrop-blur-xl
                        shadow-[0_16px_45px_rgba(0,0,0,0.10)] hover:bg-white/55 transition"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-xl font-extrabold text-[#2a1c0f] capitalize">
                              {it.itemName}
                            </h3>
                            <p className="text-sm text-[#6b4b2a]">
                              {it._category}
                            </p>
                          </div>

                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold border
                            ${
                              low
                                ? "bg-red-100/70 text-red-700 border-red-200"
                                : "bg-emerald-100/70 text-emerald-700 border-emerald-200"
                            }`}
                          >
                            {low ? "LOW" : "OK"}
                          </span>
                        </div>

                        <div className="mt-5 grid grid-cols-3 gap-3">
                          <div>
                            <p className="text-xs text-[#6b4b2a]">Stock</p>
                            <p className="font-extrabold text-[#2a1c0f]">
                              {Number(it.stock || 0)}{" "}
                              <span className="text-sm font-semibold text-[#6b4b2a]">
                                {it.unit}
                              </span>
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-[#6b4b2a]">Price</p>
                            <p className="font-extrabold text-[#2a1c0f]">
                              {money(it.pricePerUnit)}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-[#6b4b2a]">GST</p>
                            <p className="font-extrabold text-[#2a1c0f]">
                              {Number(it.gstPercent || 0)}%
                            </p>
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>
      </div>

      {/* Add modal */}
      <AnimatePresence>
        {openAdd && (
          <motion.div
            className="fixed inset-0 z-[200] flex items-center justify-center px-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="absolute inset-0 bg-black/35"
              onClick={() => !saving && setOpenAdd(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.98 }}
              className="relative w-full max-w-xl rounded-3xl border border-white/25 bg-white/65 backdrop-blur-2xl
              shadow-[0_25px_80px_rgba(0,0,0,0.25)] p-6"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-extrabold text-[#2a1c0f]">
                  Add new item
                </h3>
                <button
                  className="w-10 h-10 rounded-2xl bg-white/60 border border-white/50 hover:scale-[1.03] transition grid place-items-center"
                  onClick={() => !saving && setOpenAdd(false)}
                >
                  <X className="w-5 h-5 text-[#6b4b2a]" />
                </button>
              </div>

              <div className="mt-5 grid md:grid-cols-2 gap-3">
                <div className="md:col-span-2">
                  <label className="text-sm font-semibold text-[#6b4b2a]">
                    Item name
                  </label>
                  <input
                    value={form.itemName}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, itemName: e.target.value }))
                    }
                    className="mt-1 w-full px-4 py-3 rounded-2xl bg-white/70 border border-white/55
                    text-[#2a1c0f] outline-none"
                    placeholder="e.g. chips"
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold text-[#6b4b2a]">
                    Unit
                  </label>
                  <select
                    value={form.unit}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, unit: e.target.value }))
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
                    value={form.stock}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, stock: e.target.value }))
                    }
                    type="number"
                    min="0"
                    className="mt-1 w-full px-4 py-3 rounded-2xl bg-white/70 border border-white/55
                    text-[#2a1c0f] outline-none"
                    placeholder="e.g. 50"
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold text-[#6b4b2a]">
                    Price per unit
                  </label>
                  <input
                    value={form.pricePerUnit}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, pricePerUnit: e.target.value }))
                    }
                    type="number"
                    min="0"
                    className="mt-1 w-full px-4 py-3 rounded-2xl bg-white/70 border border-white/55
                    text-[#2a1c0f] outline-none"
                    placeholder="e.g. 20"
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold text-[#6b4b2a]">
                    GST %
                  </label>
                  <input
                    value={form.gstPercent}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, gstPercent: e.target.value }))
                    }
                    type="number"
                    min="0"
                    className="mt-1 w-full px-4 py-3 rounded-2xl bg-white/70 border border-white/55
                    text-[#2a1c0f] outline-none"
                    placeholder="e.g. 5"
                  />
                </div>
              </div>

              {err && (
                <p className="mt-3 text-sm font-semibold text-red-700 bg-red-100/70 border border-red-200 rounded-2xl px-4 py-3">
                  {err}
                </p>
              )}

              <div className="mt-5 flex justify-end gap-2">
                <button
                  onClick={() => !saving && setOpenAdd(false)}
                  className="px-5 py-3 rounded-2xl font-semibold bg-white/70 border border-white/60
                  hover:bg-white/85 transition text-[#2a1c0f]"
                >
                  Cancel
                </button>

                <button
                  disabled={saving}
                  onClick={createItem}
                  className="px-6 py-3 rounded-2xl font-extrabold text-zinc-950
                  bg-[#E7CF9D]/85 border border-[#C9A35C]/45
                  hover:bg-[#E7CF9D] hover:scale-[1.02] transition disabled:opacity-60"
                >
                  {saving ? "Adding..." : "Add item"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
