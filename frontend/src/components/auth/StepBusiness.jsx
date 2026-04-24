import { useState } from "react";

export default function StepBusiness({ onNext }) {
  const [form, setForm] = useState({
    ownerName: "",
    businessCategory: "",
    phone: "",
    email: "",
    address: "",
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-semibold text-sand mb-4">
        Create Business Agent
      </h2>

      {/* OWNER NAME */}
      <input
        name="ownerName"
        placeholder="Owner Name"
        value={form.ownerName}
        onChange={handleChange}
        className="
          w-full px-4 py-3 rounded-xl
          bg-white/10
          border border-white/20
          text-white placeholder-gray-400
          focus:outline-none focus:ring-2 focus:ring-sand
        "
      />

      {/* BUSINESS CATEGORY */}
      <select
        name="businessCategory"
        value={form.businessCategory}
        onChange={handleChange}
        className="
          w-full px-4 py-3 rounded-xl
          bg-white/10
          border border-white/20
          text-white
          focus:outline-none focus:ring-2 focus:ring-sand
        "
      >
        <option value="" disabled className=" bg-[#391801] text-gray-400">
          Business Category
        </option>

        <option value="retail" className="bg-[#391801] text-white">
          Retail
        </option>

        <option value="restaurant" className="bg-[#391801] text-white">
          Restaurant
        </option>

        <option value="service" className="bg-[#391801] text-white">
          Service
        </option>
      </select>
      <input
        name="phone"
        placeholder="Phone Number"
        value={form.phone || ""}
        onChange={handleChange}
        className="input"
      />

      <input
        name="email"
        placeholder="Email"
        value={form.email || ""}
        onChange={handleChange}
        className="input"
      />

      {/* ADDRESS */}
      <textarea
        name="address"
        placeholder="Business Address"
        value={form.address}
        onChange={handleChange}
        rows={3}
        className="
          w-full px-4 py-3 rounded-xl
          bg-white/10
          border border-white/20
          text-white placeholder-gray-400
          focus:outline-none focus:ring-2 focus:ring-sand
          resize-none
        "
      />

      {/* NEXT BUTTON */}
      <button
        onClick={() => onNext(form)}
        className="
          w-full mt-4 py-3 rounded-xl
          bg-gradient-to-r from-sand to-terracotta
          text-black font-semibold
          hover:opacity-90 transition
        "
      >
        Next
      </button>
    </div>
  );
}
