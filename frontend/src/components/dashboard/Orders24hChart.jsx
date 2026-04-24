import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export default function Orders24hChart({ data }) {
  const safe = Array.isArray(data) ? data : [];
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={safe} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
        <XAxis dataKey="hour" tickMargin={8} />
        <YAxis allowDecimals={false} />
        <Tooltip />
        <Area type="monotone" dataKey="orders" strokeWidth={2} fillOpacity={0.25} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
