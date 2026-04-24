import api from "./api.js";

export async function fetchCustomers() {
  const { data } = await api.get("/customers");
  return data; // { ok, customers }
}
