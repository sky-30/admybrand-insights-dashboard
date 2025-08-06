"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";

/* ---------- helpers ---------- */
const compact = (n: number) =>
  new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);

const rupee = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

// Matches the shape you pass from page.tsx (date is a Date object there)
type Campaign = {
  name: string;
  channel: "Search" | "Social" | "Display" | "Email";
  impressions: number;
  clicks: number;
  conversions: number;
  cpa: number;
  date: Date; // IMPORTANT: Date, not string
};

/* ---------- local helpers ---------- */
function toISODate(d: Date) {
  return new Date(d).toISOString().slice(0, 10);
}

// Build daily aggregated series from campaign rows
function makeDailySeries(rows: Campaign[]) {
  const map = new Map<string, { date: string; users: number; revenue: number; conversions: number }>();
  for (const r of rows) {
    const key = toISODate(r.date);
    const cur = map.get(key) ?? { date: key, users: 0, revenue: 0, conversions: 0 };
    cur.users += r.clicks;                       // clicks as users proxy
    cur.conversions += r.conversions;
    cur.revenue += Math.max(0, r.conversions * 1800 - r.cpa * r.conversions); // mock profit-like revenue
    map.set(key, cur);
  }
  return Array.from(map.values()).sort((a, b) => (a.date < b.date ? -1 : 1));
}

// Sum conversions by channel
function makeChannelShare(rows: Campaign[]) {
  const map = new Map<string, { channel: string; conversions: number }>();
  for (const r of rows) {
    const cur = map.get(r.channel) ?? { channel: r.channel, conversions: 0 };
    cur.conversions += r.conversions;
    map.set(r.channel, cur);
  }
  return Array.from(map.values());
}

// Simple skeleton while data changes
function ChartSkeleton() {
  return (
    <Card className="p-4 h-[320px] animate-pulse">
      <div className="h-5 w-40 bg-gray-200 dark:bg-gray-800 rounded mb-3" />
      <div className="h-[260px] rounded bg-gray-100 dark:bg-gray-800/60" />
    </Card>
  );
}

// Nicer tooltip content
function TooltipContent({ payload, label }: any) {
  if (!payload?.length) return null;
  return (
    <div className="rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-2 text-xs shadow">
      <div className="font-medium mb-1">{label}</div>
      {payload.map((p: any, i: number) => {
        const val = typeof p.value === "number" ? p.value : Number(p.value || 0);
        const formatted = p.dataKey === "revenue" ? rupee(val) : compact(val);
        return (
          <div key={i} className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full" style={{ background: p.color }} />
            <span className="text-muted-foreground">{p.name}:</span>
            <span className="font-medium">{formatted}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Charts (data-driven) ---------- */

export function UsersLineChart({ data }: { data: Campaign[] }) {
  const [loading, setLoading] = useState(true);
  const series = useMemo(() => makeDailySeries(data), [data]);

  useEffect(() => {
    setLoading(true);
    const id = setTimeout(() => setLoading(false), 250); // small delay for nice skeleton
    return () => clearTimeout(id);
  }, [data]);

  if (loading) return <ChartSkeleton />;

  return (
    <Card className="p-4 h-[320px] transition-all duration-300">
      <div className="mb-2 text-sm text-muted-foreground">Users (clicks) over time</div>
      <div className="h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={series}>
            <XAxis dataKey="date" hide />
            <YAxis tickFormatter={(v) => compact(v as number)} />
            <Tooltip content={<TooltipContent />} />
            <Legend />
            <Line type="monotone" dataKey="users" name="Users" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

export function RevenueBarChart({ data }: { data: Campaign[] }) {
  const [loading, setLoading] = useState(true);
  const series = useMemo(() => makeDailySeries(data), [data]);

  useEffect(() => {
    setLoading(true);
    const id = setTimeout(() => setLoading(false), 250);
    return () => clearTimeout(id);
  }, [data]);

  if (loading) return <ChartSkeleton />;

  return (
    <Card className="p-4 h-[320px] transition-all duration-300">
      <div className="mb-2 text-sm text-muted-foreground">Revenue per day</div>
      <div className="h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={series}>
            <XAxis dataKey="date" hide />
            <YAxis tickFormatter={(v) => rupee(v as number).replace("₹", "")} />
            <Tooltip content={<TooltipContent />} />
            <Legend />
            <Bar dataKey="revenue" name="Revenue" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

export function ChannelDonut({ data }: { data: Campaign[] }) {
  const [loading, setLoading] = useState(true);
  const chartData = useMemo(() => makeChannelShare(data), [data]);
  const total = chartData.reduce((a, b) => a + (b?.conversions || 0), 0);

  useEffect(() => {
    setLoading(true);
    const id = setTimeout(() => setLoading(false), 250);
    return () => clearTimeout(id);
  }, [data]);

  if (loading) return <ChartSkeleton />;

  return (
    <Card className="p-4 h-[320px] relative transition-all duration-300">
      <div className="mb-2 text-sm text-muted-foreground">Conversion share by channel</div>
      <div className="h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={chartData} dataKey="conversions" nameKey="channel" innerRadius={60} outerRadius={100}>
              {chartData.map((_, i) => <Cell key={i} />)}
            </Pie>
            <Tooltip content={<TooltipContent />} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="text-center">
          <div className="text-xs text-muted-foreground">Total</div>
          <div className="text-xl font-semibold">{compact(total)}</div>
        </div>
      </div>
    </Card>
  );
}
