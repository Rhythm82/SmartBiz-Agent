import { useState } from "react";
import api from "../../lib/api";

import { useAuthModal } from "../../context/AuthModalContext";
import { useNavigate } from "react-router-dom";

export default function StepPassword({ data, onBack }) {
  const { login } = useAuthModal();
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const validate = () => {
    if (password.length < 8) return "Password must be at least 8 characters";
    if (!/[A-Z]/.test(password))
      return "Password must contain one uppercase letter";
    if (!/[0-9]/.test(password)) return "Password must contain one number";
    if (password !== confirm) return "Passwords do not match";
    return null;
  };

  const handleSubmit = async () => {
    if (password !== confirm) {
      alert("Passwords do not match");
      return;
    }

    try {
      setLoading(true);

      const res = await api.post("/auth/signup", {
        ...data,
        password,
      });

      login(res.data.token, res.data.owner);
      navigate("/dashboard");
    } catch (err) {
      alert(err.response?.data?.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-semibold text-sand">Create Password</h2>

      <input
        type="password"
        placeholder="Create Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="input"
      />

      <input
        type="password"
        placeholder="Confirm Password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        className="input"
      />

      {error && <p className="text-red-400 text-sm">{error}</p>}

      <div className="flex gap-3 pt-3">
        <button
          onClick={onBack}
          className="
            w-1/2 py-3 rounded-xl
            border border-white/30
            text-white
            hover:bg-white/10
          "
        >
          Back
        </button>

        <button
          onClick={handleSubmit}
          className="
            w-1/2 py-3 rounded-xl
            bg-gradient-to-r from-sand to-terracotta
            text-black font-semibold
            hover:opacity-90
          "
        >
          {loading ? "Creating..." : "Create Account"}
        </button>
      </div>
    </div>
  );
}
