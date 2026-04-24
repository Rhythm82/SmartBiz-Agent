import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true
});

export async function fetchDashboardData() {
  const { data } = await API.get("/dashboard/overview");
  return data;
}
