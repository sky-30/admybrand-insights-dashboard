import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    revenue: 1250000,
    users: 48230,
    conversions: 2912,
    growthPct: 6.4,
  });
}
