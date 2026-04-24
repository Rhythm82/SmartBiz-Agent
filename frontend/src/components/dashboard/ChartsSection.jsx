import GlassCard from "./GlassCard.jsx";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

export default function ChartsSection({ sales7d, statusBreakdown, loading }) {
  const lineData = Array.isArray(sales7d) ? sales7d : [];

  const pieData = Array.isArray(statusBreakdown)
    ? statusBreakdown
    : [
        { name: "Paid", value: 0 },
        { name: "Pay Later", value: 0 },
      ];

  const pieColors = ["#2f7d4a", "#b07a55"]; // paid green, paylater brown/red

  return (
    <section className="px-4 md:px-8 mt-6 pb-10 grid grid-cols-1 lg:grid-cols-3 gap-5">
      <GlassCard title="Sales & Orders (7 days)" className="lg:col-span-2">
        <div className="h-64">
          {loading ? (
            <div className="text-sm text-zinc-900/70">Loading chart…</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData}>
                <XAxis dataKey="day" />
                <YAxis yAxisId="left" domain={["auto", "auto"]} />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0, "auto"]}
                />
                <Tooltip />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="revenue"
                  strokeWidth={3}
                  dot
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="orders"
                  strokeWidth={3}
                  dot
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </GlassCard>

      <GlassCard
        title="Payment Status"
        right={
          <span className="text-xs text-zinc-900/60">Paid vs Pay Later</span>
        }
      >
        <div className="h-64">
          {loading ? (
            <div className="text-sm text-zinc-900/70">Loading status…</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={85}
                >
                  {pieData.map((_, idx) => (
                    <Cell key={idx} fill={pieColors[idx % pieColors.length]} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </GlassCard>
    </section>
  );
}
