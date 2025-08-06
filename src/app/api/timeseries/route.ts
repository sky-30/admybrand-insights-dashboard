import { NextResponse } from "next/server";

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function makeSeries() {
  // deterministic-ish 60-day series so ranges work well
  return Array.from({ length: 60 }, (_, i) => ({
    date: daysAgo(59 - i),
    users: Math.round(300 + (i % 7) * 15 + Math.random() * 40),
    revenue: Math.round(20000 + (i % 5) * 1800 + Math.random() * 3000),
    conversions: Math.round(40 + (i % 6) * 4 + Math.random() * 10),
  }));
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from"); // 'YYYY-MM-DD'
  const to = searchParams.get("to");     // 'YYYY-MM-DD'

  let data = makeSeries();

  if (from || to) {
    data = data.filter((p) => {
      const d = p.date;
      if (from && d < from) return false;
      if (to && d > to) return false;
      return true;
    });
  }

  return NextResponse.json(data);
}
