import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import Navbar from "../components/dashboard/Navbar.jsx";
import Sidebar from "../components/dashboard/Sidebar.jsx";
import Greeting from "../components/dashboard/Greeting.jsx";
import StatsGrid from "../components/dashboard/StatsGrid.jsx";
import ChartsSection from "../components/dashboard/ChartsSection.jsx";
import FloatingVoiceButton from "../components/dashboard/FloatingVoiceButton.jsx";

import api from "../lib/api.js";
import { useAuth } from "../hooks/useAuth.js";
import "../styles/liquid.css";

export default function Dashboard() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [summary, setSummary] = useState(null);
  const [inventoryLow, setInventoryLow] = useState([]);
  const [sales7d, setSales7d] = useState([]);
  const [statusBreakdown, setStatusBreakdown] = useState([]);
  const [ownerName, setOwnerName] = useState("Owner");
  const [notifCount, setNotifCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      navigate("/"); // ✅ go to landing page
    }
  };

  const navigateTo = (path) => {
    setSidebarOpen(false);
    navigate(path);
  };

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);

        const me = await api.get("/dashboard");
        const nameFromApi = me?.data?.owner?.ownerName;
        if (nameFromApi) setOwnerName(nameFromApi);

        const results = await Promise.allSettled([
          api.get("/dashboard/summary"),
          api.get("/dashboard/inventory-low?threshold=50&limit=6"),
          api.get("/dashboard/sales-7d"),
          api.get("/dashboard/order-status"),
          api.get("/dashboard/notifications"),
        ]);

        const [s, inv, sales, status, notes] = results;

        if (s.status === "fulfilled") setSummary(s.value.data);
        else
          console.log(
            "summary error:",
            s.reason?.response?.data || s.reason?.message,
          );

        if (inv.status === "fulfilled") setInventoryLow(inv.value.data);
        if (sales.status === "fulfilled") setSales7d(sales.value.data);
        if (status.status === "fulfilled")
          setStatusBreakdown(status.value.data);

        if (notes.status === "fulfilled") {
          const notif = Array.isArray(notes.value.data)
            ? notes.value.data.length
            : 0;
          setNotifCount(notif);
        }
      } catch (err) {
        console.log("Dashboard API error:", err?.response?.data || err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="min-h-screen bb-bg">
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

      <main className="relative z-10">
        <Greeting ownerName={ownerName} summary={summary} loading={loading} />
        <StatsGrid
          summary={summary}
          inventoryLow={inventoryLow}
          loading={loading}
          statusBreakdown={statusBreakdown}
        />
        <ChartsSection
          sales7d={sales7d}
          statusBreakdown={statusBreakdown}
          customers={summary?.customers}
          loading={loading}
        />
      </main>

      <FloatingVoiceButton />
    </div>
  );
}
