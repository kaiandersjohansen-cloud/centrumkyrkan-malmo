import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

// Lösenord för testare innan spelet öppnar. Kan bytas med miljövariabeln
// ADVENTSSPEL_LOSEN i Vercel; annars gäller standardlösenordet nedan.
const LOSEN = process.env.ADVENTSSPEL_LOSEN || "stallet";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { losen?: unknown };
  const forsok = typeof body.losen === "string" ? body.losen.trim().toLowerCase() : "";
  const a = Buffer.from(forsok);
  const b = Buffer.from(LOSEN.toLowerCase());
  const ratt = a.length === b.length && timingSafeEqual(a, b);
  return NextResponse.json({ ok: ratt }, { status: ratt ? 200 : 401 });
}
