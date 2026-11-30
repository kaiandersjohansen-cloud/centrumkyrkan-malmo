import { NextResponse } from "next/server";
import { fullStatistik, nollstall, publikStatistik } from "@/lib/adventsspel-store";
import { ratKod } from "@/lib/bonerummet-store";
import { redisConfigured } from "@/lib/redis";

export const dynamic = "force-dynamic";

// Öppet: hur många som har spelat och hur många som kommit fram till stallet.
export async function GET() {
  if (!redisConfigured()) return NextResponse.json({ spelare: 0, framme: 0 });
  try {
    return NextResponse.json(await publikStatistik(), { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" } });
  } catch {
    return NextResponse.json({ spelare: 0, framme: 0 });
  }
}

// Full statistik kräver samma kod som för att hantera bönerummet.
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { kod?: unknown; atgard?: unknown };
  if (!ratKod(body.kod)) return NextResponse.json({ error: "fel_kod" }, { status: 401 });
  if (!redisConfigured()) return NextResponse.json({ error: "inte_aktiv" }, { status: 503 });
  try {
    if (body.atgard === "nollstall") await nollstall();
    return NextResponse.json(await fullStatistik(), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "lagring" }, { status: 502 });
  }
}
