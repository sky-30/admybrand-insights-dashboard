import { NextResponse } from "next/server";

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

// generate per-day by channel, then we'll sum for the requested range
function makeChannelDaily() {
  const channels = ["Search", "Social", "Display", "Email"] as const;
  const rows: { date: string; channel: string; conversions: number; spend: number }[] = [];
  for (let i = 0; i < 60; i++) {
    const date = daysAgo(59 - i);
    channels.forEach((ch, idx) => {
      const base = 100 - idx * 15;
      rows.push({
        date,
        channel: ch,
        conversions: Math.max(5, Math.round(base + (i % 5) * 3 + Math.random() * 10)),
        spend: Math.max(1000, Math.round(5000 + (idx + 1) * 1200 + (i % 6) * 400 + Math.random() * 800)),
      });
    });
  }
  return rows;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const daily = makeChannelDaily().filter((r) => {
    if (from && r.date < from) return false;
    if (to && r.date > to) return false;
    return true;
  });

  // aggregate over the filtered range
  const byChannel = new Map<string, { channel: string; conversions: number; spend: number }>();
  for (const r of daily) {
    const cur = byChannel.get(r.channel) ?? { channel: r.channel, conversions: 0, spend: 0 };
    cur.conversions += r.conversions;
    cur.spend += r.spend;
    byChannel.set(r.channel, cur);
  }

  return NextResponse.json(Array.from(byChannel.values()));
}
