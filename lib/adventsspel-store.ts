import { pipeline, redis } from "@/lib/redis";

// Anonym statistik för adventsspelet "Följ Jesus". Varje telefon/dator har ett
// slumpat id; inga namn eller personuppgifter sparas. Unika enheter räknas med
// HyperLogLog (PFADD/PFCOUNT), som bara sparar ett ungefärligt antal.

const P = "adventsspel:";

export const HANDELSER = ["oppna", "start", "ljus1", "ljus2", "ljus3", "ljus4", "framme", "dela"] as const;
export type Handelse = (typeof HANDELSER)[number];

// Händelser där vi också räknar hur många olika enheter som gjort dem.
const UNIKA: Handelse[] = ["oppna", "start", "ljus1", "ljus2", "ljus3", "ljus4", "framme", "dela"];

const idag = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(new Date());

export async function registrera(typ: Handelse, enhet: string, latt = false): Promise<void> {
  const dag = `${P}dag:${idag()}`;
  const kommandon: (string | number)[][] = [
    ["INCR", `${P}antal:${typ}`],
    ["HINCRBY", dag, typ, 1],
    ["EXPIRE", dag, 120 * 86_400],
  ];
  if (UNIKA.includes(typ)) {
    kommandon.push(["PFADD", `${P}unika:${typ}`, enhet]);
    kommandon.push(["PFADD", `${dag}:unika:${typ}`, enhet], ["EXPIRE", `${dag}:unika:${typ}`, 120 * 86_400]);
  }
  // Lätt väg räknas också för sig, så att resultaten går att skilja åt.
  if (latt) {
    kommandon.push(["INCR", `${P}latt:antal:${typ}`], ["PFADD", `${P}latt:unika:${typ}`, enhet]);
  }
  await pipeline(kommandon);
}

// Nollställer all statistik för spelet (alla nycklar som börjar med "adventsspel:").
export async function nollstall(): Promise<number> {
  let markor = "0";
  let raderade = 0;
  do {
    const [nasta, nycklar] = await redis<[string, string[]]>("SCAN", markor, "MATCH", `${P}*`, "COUNT", 200);
    if (nycklar.length) raderade += await redis<number>("DEL", ...nycklar);
    markor = String(nasta);
  } while (markor !== "0");
  return raderade;
}

// Det som visas för alla: hur många som spelat och hur många som kommit fram.
export async function publikStatistik(): Promise<{ spelare: number; framme: number }> {
  const [spelare, framme] = (await pipeline([
    ["PFCOUNT", `${P}unika:start`],
    ["PFCOUNT", `${P}unika:framme`],
  ])) as [number, number];
  return { spelare: Number(spelare) || 0, framme: Number(framme) || 0 };
}

export type DagStatistik = { dag: string; antal: Record<string, number>; unika: Record<string, number> };

export async function fullStatistik(
  dagar = 21,
): Promise<{ totalt: Record<string, number>; unika: Record<string, number>; lattUnika: Record<string, number>; perDag: DagStatistik[] }> {
  const totalSvar = (await pipeline([
    ...HANDELSER.map((h) => ["GET", `${P}antal:${h}`]),
    ...HANDELSER.map((h) => ["PFCOUNT", `${P}unika:${h}`]),
    ...HANDELSER.map((h) => ["PFCOUNT", `${P}latt:unika:${h}`]),
  ])) as (string | number | null)[];
  const totalt: Record<string, number> = {};
  const unika: Record<string, number> = {};
  const lattUnika: Record<string, number> = {};
  HANDELSER.forEach((h, i) => {
    totalt[h] = Number(totalSvar[i] ?? 0);
    unika[h] = Number(totalSvar[HANDELSER.length + i] ?? 0);
    lattUnika[h] = Number(totalSvar[2 * HANDELSER.length + i] ?? 0);
  });

  const datum: string[] = [];
  const nu = Date.now();
  for (let i = 0; i < dagar; i++) datum.push(new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(new Date(nu - i * 86_400_000)));
  const kommandon: (string | number)[][] = [];
  for (const d of datum) {
    kommandon.push(["HGETALL", `${P}dag:${d}`]);
    kommandon.push(["PFCOUNT", `${P}dag:${d}:unika:oppna`], ["PFCOUNT", `${P}dag:${d}:unika:start`], ["PFCOUNT", `${P}dag:${d}:unika:framme`]);
  }
  const svar = await pipeline(kommandon);
  const perDag: DagStatistik[] = [];
  datum.forEach((d, i) => {
    const hash = svar[i * 4] as string[] | Record<string, string> | null;
    const antal: Record<string, number> = {};
    if (Array.isArray(hash)) for (let j = 0; j < hash.length; j += 2) antal[hash[j]] = Number(hash[j + 1]);
    else if (hash) for (const [k, v] of Object.entries(hash)) antal[k] = Number(v);
    const u = { oppna: Number(svar[i * 4 + 1] ?? 0), start: Number(svar[i * 4 + 2] ?? 0), framme: Number(svar[i * 4 + 3] ?? 0) };
    if (Object.keys(antal).length) perDag.push({ dag: d, antal, unika: u });
  });
  return { totalt, unika, lattUnika, perDag };
}
