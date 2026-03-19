/** Recharts bar chart — INR feature contribution breakdown */
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from "recharts";

interface ChartEntry { name: string; value: number; }
interface Props { data: ChartEntry[]; }

const GRADIENT_IDS = ["b0","b1","b2","b3","b4","b5","b6"];

function formatINRShort(v: number) {
  if (v >= 1_00_00_000) return `₹${(v / 1_00_00_000).toFixed(1)}Cr`;
  if (v >= 1_00_000)    return `₹${(v / 1_00_000).toFixed(0)}L`;
  if (v >= 1_000)       return `₹${(v / 1_000).toFixed(0)}K`;
  return `₹${v}`;
}

export default function ContributionChart({ data }: Props) {
  return (
    <div className="w-full h-52">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 4 }} barCategoryGap="30%">
          <defs>
            {GRADIENT_IDS.map((id, i) => (
              <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"   stopColor={`hsl(${186 - i * 4} 85% ${50 - i * 2}%)`} stopOpacity={0.95} />
                <stop offset="100%" stopColor={`hsl(${172 - i * 3} 65% ${42 - i * 2}%)`} stopOpacity={0.85} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))", fontFamily: "inherit" }}
            axisLine={false} tickLine={false}
          />
          <YAxis
            tickFormatter={formatINRShort}
            tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))", fontFamily: "var(--font-mono, monospace)" }}
            axisLine={false} tickLine={false} width={52}
          />
          <Tooltip
            formatter={(v: number) => [
              new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(v),
              "Contribution"
            ]}
            contentStyle={{
              background: "hsl(var(--surface))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "0.75rem",
              fontSize: 12,
              fontFamily: "inherit",
              boxShadow: "var(--shadow-card)",
            }}
            labelStyle={{ color: "hsl(var(--foreground))", fontWeight: 600 }}
            itemStyle={{ color: "hsl(var(--primary))" }}
            cursor={{ fill: "hsl(var(--muted)/0.5)" }}
          />
          <Bar dataKey="value" radius={[6, 6, 0, 0]}>
            {data.map((_, i) => (
              <Cell key={i} fill={`url(#${GRADIENT_IDS[i % GRADIENT_IDS.length]})`} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
