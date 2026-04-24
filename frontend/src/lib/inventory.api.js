import axios from "axios";

/**
 * If you already have axios instance (like api.js), replace this file's `api`
 * with your existing instance.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000",
});

// ✅ attach token (same style as your dashboard/other pages)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token"); // or your key
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export async function listInventory(params = {}) {
  const res = await api.get("/api/inventory", { params });
  return res.data;
}

export async function createInventory(payload) {
  const res = await api.post("/api/inventory", payload);
  return res.data;
}

export async function getInventoryItem(id) {
  const res = await api.get(`/api/inventory/${id}`);
  return res.data;
}

export async function updateInventory(id, payload) {
  const res = await api.patch(`/api/inventory/${id}`, payload);
  return res.data;
}

export async function deleteInventory(id) {
  const res = await api.delete(`/api/inventory/${id}`);
  return res.data;
}

export async function getInventorySales(id, days = 30) {
  const res = await api.get(`/api/inventory/${id}/sales`, { params: { days } });
  return res.data;
}
