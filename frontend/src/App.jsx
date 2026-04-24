import { Routes, Route, Navigate } from "react-router-dom";
import { useState } from "react";
import Home from "./pages/Home.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import AuthModal from "./components/auth/AuthModal.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Orders from "./pages/Orders.jsx";
import OrderView from "./pages/OrderView.jsx";
import InventoryPage from "./pages/InventoryPage.jsx";
import InventoryItemPage from "./pages/InventoryItemPage.jsx";
import Customers from "./pages/Customers.jsx";
import CustomerInfo from "./pages/CustomerInfo.jsx";

export default function App() {
  const [authOpen, setAuthOpen] = useState(false);

  return (
    <>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />

      <Routes>
        <Route path="/" element={<Home openAuth={() => setAuthOpen(true)} />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route path="/orders" element={<Orders />} />
        <Route path="/orders/:id" element={<OrderView />} />
        <Route path="/" element={<Navigate to="/dashboard" />} />
        {/* ✅ NEW */}
        <Route path="/inventory" element={<InventoryPage />} />
        <Route path="/inventory/:id" element={<InventoryItemPage />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/customers/:id" element={<CustomerInfo />} />

        <Route path="*" element={<Navigate to="/dashboard" />} />
      </Routes>
    </>
  );
}
