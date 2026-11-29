// Delade typer och innehåll för Bönerummet (/bonerummet och /bonerummet/vaggen).

export type Kategori = "bon" | "tack";

export interface Inlagg {
  id: string;
  kategori: Kategori;
  text: string;
  namn: string;
  ts: number;
  ber: number;
}

export interface Bibelord {
  text: string;
  referens: string;
  copyright: string;
}

export interface FastAmne {
  id: string;
  text: string;
  ber: number;
  // Borttaget av den som hanterar väggen. Visas bara i hanteringsläget.
  dold: boolean;
  // Tillagt av den som hanterar väggen (tas bort helt i stället för att döljas).
  egen?: boolean;
}

// Högst så många egna böneämnen kan läggas till under "Hantera väggen".
export const MAX_EGNA_AMNEN = 20;

export interface VaggData {
  aktiv: boolean;
  inlagg: Inlagg[];
  fasta: FastAmne[];
  // Räknarna för de fasta böneämnena nollställs när perioden byts (varje vecka).
  period: number;
  bibelord: Bibelord | null;
  // Summan av alla som skrivit hur många vänner de ber ska börja tro på Jesus.
  vanner: number;
}

export const MAX_VANNER_PER_PERSON = 50;

// Inläggen raderas automatiskt efter så här lång tid.
export const LIVSLANGD_DAGAR = 14;
export const MAX_TEXT = 240;
export const MAX_NAMN = 40;
export const MAX_FEEDBACK = 2000;

export interface Feedback {
  id: string;
  text: string;
  namn: string;
  ts: number;
}

// Församlingens fasta böneämnen, som alltid visas överst på väggen. Kommande
// händelser i kalendern läggs till automatiskt (se app/api/bonerummet/route.ts).
// Ett ämne med "till" visas bara fram till och med det datumet (svensk tid).
export const FASTA_BONEAMNEN: { text: string; till?: string }[] = [
  { text: "Be för adventsgudstjänsten", till: "2026-11-29" },
  { text: "Be för nyårsfestivalen UNITE Syd i Malmö", till: "2027-01-01" },
  { text: "Be för våra evangelister Nipen och Jibon i Bangladesh" },
  { text: "Be för barn och unga i församlingen" },
];
export const KALENDER_DAGAR = 14;
export const KALENDER_MAX = 4;
// Räknarna för församlingens böneämnen nollställs varje vecka, natten mot måndag.
export const PERIOD_DAGAR = 7;

// Hur kalenderhändelser heter i böneämnena. Nyckeln är namnet i församlingens
// kalender (centrumkyrkanmalmo@gmail.com) i gemener, utan "& söndagsskola".
// Saknas namnet används kalenderns namn som det är.
export const KALENDER_NAMN: Record<string, string> = {
  "alpha kurs": "Alphakursen",
  alpha: "Alphakursen",
  alphakurs: "Alphakursen",
  "together malmö ungdomssamling": "ungdomssamlingen Together Malmö",
  adventsgudstjänst: "adventsgudstjänsten",
  "jul & luciafest": "jul- och luciafesten",
  julbön: "julbönen",
  församlingsmöte: "församlingsmötet",
  församlingshelg: "församlingshelgen",
};

function stada(titel: string): string {
  return titel.replace(/\s*&\s*söndagsskola\s*$/i, "").trim();
}

// Hoppa över den vanliga gudstjänsten (den kommer varje vecka) och uppehåll.
export function skaHoppasOver(titel: string, aterkommande: boolean): boolean {
  const t = stada(titel);
  return /^gudstjänst\b/i.test(t) || (aterkommande && /gudstjänst/i.test(t)) || /^uppehåll|ingen gudstjänst|inställ/i.test(titel);
}

const VECKODAGAR = ["söndagar", "måndagar", "tisdagar", "onsdagar", "torsdagar", "fredagar", "lördagar"];

// "Be för Alphakursen på torsdagar" eller "Be för adventsgudstjänsten".
export function kalenderAmne(titel: string, start: Date, aterkommande: boolean): string {
  const rent = stada(titel);
  const namn = KALENDER_NAMN[rent.toLowerCase()] ?? rent;
  if (!aterkommande) return `Be för ${namn}`;
  const dag = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Stockholm", weekday: "short" }).format(start);
  const index = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(dag);
  return `Be för ${namn} på ${VECKODAGAR[index] ?? "veckorna"}`;
}

// Dagnummer räknat på svenskt datum (byts vid midnatt i Sverige).
export function svenskDag(nu = new Date()): number {
  const datum = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(nu);
  return Math.floor(Date.parse(`${datum}T00:00:00Z`) / 86_400_000);
}

// Dag 0 (1 jan 1970) var en torsdag; +3 gör att varje vecka börjar på en måndag.
export function aktuellPeriod(nu = new Date()): number {
  return Math.floor((svenskDag(nu) + 3) / PERIOD_DAGAR);
}

// Stabilt id för ett fast böneämne, byggt av texten.
export function amneId(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return `f${h.toString(36)}`;
}

// Bibelord om bön som visas på väggen, ett nytt varje dag (nuBibeln).
export const BIBELORD = [
  "PHP.4.6-7",
  "MAT.7.7-8",
  "JAS.5.16",
  "1TH.5.16-18",
  "JER.33.3",
  "1JN.5.14-15",
  "ROM.8.26",
  "MAT.18.19-20",
  "PSA.145.18",
  "ISA.40.31",
  "MAT.11.28",
  "HEB.4.16",
  "EPH.6.18",
  "COL.4.2",
  "LUK.18.1",
  "JHN.14.13-14",
  "2CH.7.14",
  "ROM.12.12",
  "1PE.5.7",
  "LAM.3.22-23",
  "ISA.41.10",
  "JHN.16.24",
  "MRK.11.24",
];
