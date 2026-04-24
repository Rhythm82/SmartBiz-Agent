import { useState } from "react";
import api from "../../lib/api";
import { useAuthModal } from "../../context/AuthModalContext.jsx";
import { useNavigate } from "react-router-dom";

export default function StepLogin() {
  const { login } = useAuthModal();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleLogin = async () => {
    try {
      const res = await api.post("/auth/login", {
        email: form.email,
        password: form.password,
      });

      login(res.data.token, res.data.owner);
      navigate("/dashboard");
    } catch (err) {
      alert(err.response?.data?.message || "Invalid credentials");
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-semibold text-sand mb-4">
        Login to BharatBiz Agent
      </h2>

      <input
        name="email"
        placeholder="Email"
        value={form.email}
        onChange={handleChange}
        className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-sand"
      />

      <input
        type="password"
        name="password"
        placeholder="Password"
        value={form.password}
        onChange={handleChange}
        className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-sand"
      />

      <button
        onClick={handleLogin}
        className="w-full mt-4 py-3 rounded-xl bg-gradient-to-r from-sand to-terracotta text-black font-semibold hover:opacity-90 transition"
      >
        Login
      </button>
    </div>
  );
}
