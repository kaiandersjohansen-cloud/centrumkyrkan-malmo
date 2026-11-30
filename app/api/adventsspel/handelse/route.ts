import { NextResponse } from "next/server";
import { HANDELSER, registrera, type Handelse } from "@/lib/adventsspel-store";
import { inomGrans } from "@/lib/bonerummet-store";
import { redisConfigured } from "@/lib/redis";

// Tar emot en anonym händelse från adventsspelet (öppnat, startat, ljus tänt, framme, delat).
export async function POST(request: Request) {
  if (!redisConfigured()) return NextResponse.json({ ok: false }, { status: 503 });
  const body = (await request.json().catch(() => ({}))) as { typ?: unknown; enhet?: unknown; latt?: unknown };
  const typ = body.typ as Handelse;
  const enhet = typeof body.enhet === "string" ? body.enhet : "";
  if (!HANDELSER.includes(typ) || !/^[a-z0-9]{16,40}$/.test(enhet)) return NextResponse.json({ error: "fel_format" }, { status: 400 });
  try {
    // Skydd mot att någon fyller på räknarna: högst 10 per tio minuter och enhet och typ.
    if (!(await inomGrans(`adventsspel:${typ}:${enhet}`))) return NextResponse.json({ ok: true });
    await registrera(typ, enhet, body.latt === true);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "lagring" }, { status: 502 });
  }
}
