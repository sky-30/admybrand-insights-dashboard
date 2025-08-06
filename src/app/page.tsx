"use client";

import { useRef, useState, useEffect, useMemo } from "react";
import { addDays } from "date-fns";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { MetricCard } from "@/components/metric-card";
import { UsersLineChart, RevenueBarChart, ChannelDonut } from "@/components/charts";
import { DateRangePicker } from "@/components/date-range-picker";
import { DataTable } from "@/components/data-table";
import type { ColumnDef } from "@tanstack/react-table";

import { exportSectionToPDF } from "@/lib/export-pdf";
import { exportCSV } from "@/lib/export";

/* -------------------- helpers -------------------- */
function rupee(n: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
}
function compact(n: number) {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}
function pct(n: number) {
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toFixed(1)}%`;
}
function toISODate(d?: Date) {
  return d ? new Date(d).toISOString().slice(0, 10) : undefined;
}
function daysAgoISO(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

/* -------------------- types -------------------- */
type Campaign = {
  name: string;
  channel: "Search" | "Social" | "Display" | "Email";
  impressions: number;
  clicks: number;
  conversions: number;
  cpa: number;
  date: string; // ISO string for table; charts map to Date
};

/* -------------------- table columns -------------------- */
const columns: ColumnDef<Campaign>[] = [
  { accessorKey: "name", header: "Campaign" },
  { accessorKey: "channel", header: "Channel" },
  {
    accessorKey: "date",
    header: "Date",
    cell: ({ getValue }) =>
      new Date(getValue<string>()).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
  },
  { accessorKey: "impressions", header: "Impressions", cell: ({ getValue }) => compact(getValue<number>()) },
  { accessorKey: "clicks", header: "Clicks", cell: ({ getValue }) => compact(getValue<number>()) },
  { accessorKey: "conversions", header: "Conversions", cell: ({ getValue }) => compact(getValue<number>()) },
  { accessorKey: "cpa", header: "CPA (₹)", cell: ({ getValue }) => rupee(getValue<number>()).replace("₹", "") },
];

/* -------------------- initial mock data -------------------- */
const initialCampaigns: Campaign[] = [
  { name: "Summer Sale",  channel: "Search",  impressions: 25000, clicks: 1200, conversions:  90, cpa: 465, date: daysAgoISO(42) },
  { name: "Winter Offer", channel: "Social",  impressions: 18000, clicks:  800, conversions:  60, cpa: 520, date: daysAgoISO(28) },
  { name: "Diwali Blast", channel: "Display", impressions: 30000, clicks: 1500, conversions: 110, cpa: 430, date: daysAgoISO(14) },
  { name: "Festive Mail", channel: "Email",   impressions:  9000, clicks:  700, conversions:  55, cpa: 210, date: daysAgoISO(3)  },
];

export default function Page() {
  /* ---------- data + “realtime” drift ---------- */
  const [campaigns, setCampaigns] = useState<Campaign[]>(initialCampaigns);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setInitialLoading(false), 700);
    return () => clearTimeout(t);
  }, []);

  // simulate live drift every 10s
  useEffect(() => {
    const id = setInterval(() => {
      setCampaigns(prev =>
        prev.map(c => ({
          ...c,
          impressions: Math.max(0, c.impressions + Math.floor(Math.random() * 240 - 120)),
          clicks:      Math.max(0, c.clicks + Math.floor(Math.random() * 22 - 11)),
          conversions: Math.max(0, c.conversions + Math.floor(Math.random() * 6 - 3)),
        }))
      );
    }, 10_000);
    return () => clearInterval(id);
  }, []);

  /* ---------- filters (SSR-safe, then hydrate from localStorage) ---------- */
  // Start with safe defaults
  const [range, setRange] = useState<{ from: Date | undefined; to: Date | undefined }>({
    from: addDays(new Date(), -29),
    to: new Date(),
  });
  const [channelFilter, setChannelFilter] = useState<string>("All");

  // Load saved values after mount (browser only)
  useEffect(() => {
    if (typeof window === "undefined") return;

    const savedRange = localStorage.getItem("dashboardRange");
    if (savedRange) {
      try {
        const p = JSON.parse(savedRange);
        setRange({
          from: p.from ? new Date(p.from) : undefined,
          to: p.to ? new Date(p.to) : undefined,
        });
      } catch {
        // ignore parse errors
      }
    }

    const savedFilter = localStorage.getItem("channelFilter");
    if (savedFilter) setChannelFilter(savedFilter);
  }, []);

  // Persist on change (browser only)
  useEffect(() => {
    if (typeof window === "undefined") return;
    localStorage.setItem(
      "dashboardRange",
      JSON.stringify({ from: range.from?.toISOString(), to: range.to?.toISOString() })
    );
  }, [range]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    localStorage.setItem("channelFilter", channelFilter);
  }, [channelFilter]);

  /* ---------- derived data ---------- */
  const fromISO = toISODate(range.from);
  const toISO = toISODate(range.to);

  // filter table rows (keep ISO dates)
  const campaignsFiltered = useMemo(() => {
    return campaigns.filter(row => {
      if (channelFilter !== "All" && row.channel !== channelFilter) return false;
      if (fromISO && row.date < fromISO) return false;
      if (toISO && row.date > toISO) return false;
      return true;
    });
  }, [campaigns, channelFilter, fromISO, toISO]);

  // map to Date for charts
  const chartCampaigns = useMemo(
    () =>
      campaignsFiltered.map(c => ({
        ...c,
        date: new Date(c.date) as unknown as Date,
      })),
    [campaignsFiltered]
  );

  // dynamic metrics
  const totalRevenue = campaignsFiltered.reduce((sum, c) => sum + c.conversions * c.cpa, 0);
  const totalUsers = campaignsFiltered.reduce((sum, c) => sum + c.clicks, 0);
  const totalConversions = campaignsFiltered.reduce((sum, c) => sum + c.conversions, 0);
  const growthPctVal = Number((Math.random() * 4 - 2).toFixed(1));

  /* ---------- export handlers ---------- */
  const exportRef = useRef<HTMLDivElement | null>(null);
  const [exporting, setExporting] = useState(false);

  const handleExportPDF = async () => {
    if (!exportRef.current) return;
    try {
      setExporting(true);
      await exportSectionToPDF(exportRef.current, "ADmyBRAND-Insights.pdf");
      toast.success("PDF exported successfully!");
    } catch {
      toast.error("Failed to export PDF. Try again.");
    } finally {
      setExporting(false);
    }
  };

  const handleExportCSV = () => {
    if (!campaignsFiltered.length) {
      toast.info("No rows to export for the current filters.");
      return;
    }
    exportCSV("campaigns", campaignsFiltered);
    toast.success("CSV exported.");
  };

  const resetFilters = () => {
    setChannelFilter("All");
    setRange({ from: addDays(new Date(), -29), to: new Date() });
  };

  const isEmpty = !campaignsFiltered.length;

  /* -------------------- UI -------------------- */
  return (
    <section
      ref={exportRef}
      className="p-6 space-y-6 bg-white text-gray-900 dark:bg-gray-900 dark:text-gray-100 transition-colors"
    >
      {/* Header */}
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h1 className="text-2xl font-semibold">ADmyBRAND Insights</h1>

        <div className="flex flex-wrap gap-2">
          <DateRangePicker value={range} onChange={setRange} />

          <Select value={channelFilter} onValueChange={setChannelFilter}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Filter Channel" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All</SelectItem>
              <SelectItem value="Search">Search</SelectItem>
              <SelectItem value="Social">Social</SelectItem>
              <SelectItem value="Display">Display</SelectItem>
              <SelectItem value="Email">Email</SelectItem>
            </SelectContent>
          </Select>

          <Button variant="outline" onClick={handleExportCSV}>Export CSV</Button>
          <Button variant="outline" onClick={handleExportPDF} disabled={exporting}>
            {exporting ? "Exporting…" : "Export PDF"}
          </Button>
          <Button variant="outline" onClick={resetFilters}>Reset</Button>
          <Button>New Report</Button>
        </div>
      </header>

      {/* Metrics */}
      <TooltipProvider>
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
          {/* Revenue */}
          <AnimatePresence mode="wait">
            {initialLoading ? (
              <Skeleton className="h-24 rounded-lg" />
            ) : (
              <motion.div
                key={`rev-${totalRevenue}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
              >
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div>
                      <MetricCard title="Revenue" value={rupee(totalRevenue)} delta={pct(6.4)} hint="Filtered range" />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>Total revenue approx. (conversions × CPA)</TooltipContent>
                </Tooltip>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Users */}
          <AnimatePresence mode="wait">
            {initialLoading ? (
              <Skeleton className="h-24 rounded-lg" />
            ) : (
              <motion.div
                key={`usr-${totalUsers}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
              >
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div>
                      <MetricCard title="Users" value={compact(totalUsers)} delta={pct(2.1)} hint="Filtered range" />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>Using clicks as a proxy for users.</TooltipContent>
                </Tooltip>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Conversions */}
          <AnimatePresence mode="wait">
            {initialLoading ? (
              <Skeleton className="h-24 rounded-lg" />
            ) : (
              <motion.div
                key={`conv-${totalConversions}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
              >
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div>
                      <MetricCard title="Conversions" value={compact(totalConversions)} delta={pct(-1.2)} hint="Filtered range" />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>Completed actions attributed to campaigns.</TooltipContent>
                </Tooltip>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Growth */}
          <AnimatePresence mode="wait">
            {initialLoading ? (
              <Skeleton className="h-24 rounded-lg" />
            ) : (
              <motion.div
                key={`growth-${growthPctVal}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
              >
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div>
                      <MetricCard title="Growth" value={pct(growthPctVal)} hint="vs previous period (simulated)" />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>Synthetic trend for demo purposes.</TooltipContent>
                </Tooltip>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </TooltipProvider>

      {/* Charts + Table / Empty State */}
      <AnimatePresence mode="wait">
        {!campaignsFiltered.length ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 p-12 text-center"
          >
            <div className="text-xl font-medium mb-2">No data for this selection</div>
            <div className="text-sm text-muted-foreground mb-4">Try changing the date range or channel filter.</div>
            <Button variant="outline" onClick={resetFilters}>Reset Filters</Button>
          </motion.div>
        ) : (
          <motion.div
            key="content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            {/* Charts */}
            <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                <UsersLineChart data={chartCampaigns as any} />
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: 0.05 }}>
                <RevenueBarChart data={chartCampaigns as any} />
              </motion.div>
            </div>

            <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                <ChannelDonut data={chartCampaigns as any} />
              </motion.div>

              {/* Table */}
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: 0.05 }}
                className="lg:col-span-2 rounded-lg border border-gray-200 dark:border-gray-800 p-4"
              >
                <DataTable columns={columns} data={campaignsFiltered} />
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
