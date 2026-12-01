"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { startaMusik, type Musik } from "@/components/adventsspel/musik";
import Dela from "@/components/adventsspel/Dela";
import { lasLatt, skicka, sparaLatt, type Spelhandelse } from "@/components/adventsspel/statistik";

// "Följ Jesus" – ett enkelt adventsspel. Lärjungen följer Jesus genom natten mot
// stjärnan. Hoppa över stenar, ducka för moln och hämta ny kraft i Bibeln och bönen.
// All spellogik ligger i en ref som uppdateras i requestAnimationFrame; React-state
// används bara för det som visas runt spelet (start, meddelanden, slut).

const H = 400; // logisk höjd, bredden anpassas efter skärmen
const MARK = H - 138; // markens y-koordinat; under marken visas meddelandena
const MEDD_TOPP = MARK + 36; // där meddelanderutan börjar i spelplanen
const STA = 66; // lärjungens höjd stående
const DUCK = 40; // lärjungens höjd duckande
const HOPP = 790;
const GRAVITATION = 2300;
const BASTA_KEY = "centrumkyrkan-adventsspel-basta";
const MAL = 7777; // steg till stallet
const STEG_PX = 14; // så många pixlar är ett steg
const MAL_DIST = MAL * STEG_PX;
const SABBAT_SEK = 6;
const FASTA_SEK = 6;
const TJANA_SEK = 3.5; // så länge man stannar hos den som behöver hjälp (hinner läsa bibelordet)
const VANTA_SEK = 3; // så länge Jesus väntar in en efteråt

// Extra startpunkt nära slutet (inte ett femte ljus).
const STJARNAN_STEG = 7000;
const STILLA_START_STEG = 100; // inga hinder de första stegen när man börjar från början

const LJUS = [
  { steg: 1500, namn: "Hoppets ljus" },
  { steg: 3000, namn: "Fridens ljus" },
  { steg: 4500, namn: "Glädjens ljus" },
  { steg: 6000, namn: "Kärlekens ljus" },
];

const STENAR = ["Stolthet", "Avund", "Bitterhet", "Lathet", "Scrollande", "Skvaller", "Lögn", "Otålighet", "Missnöje", "Bekvämlighet", "Otro"];
const MOLN = ["Oro", "Stress", "Rädsla", "Girighet", "Skam", "Begär", "Shopping", "Jämförelse", "Ilska", "Hets", "Distraktion"];

const BIBELORD = [
  { text: "Ditt ord är en lykta för min fot och ett ljus på min stig.", ref: "Ps 119:105" },
  { text: "Jag är världens ljus. Den som följer mig ska inte vandra i mörkret.", ref: "Joh 8:12" },
  { text: "Var inte rädda! Jag bär bud till er om en stor glädje.", ref: "Luk 2:10" },
  { text: "Folket som vandrar i mörkret ser ett stort ljus.", ref: "Jes 9:2" },
  { text: "Kom till mig, alla ni som är tyngda av bördor, så ska jag ge er vila.", ref: "Matt 11:28" },
];

const BONER = [
  { text: "Kasta all er oro på honom, för han bryr sig om er.", ref: "1 Pet 5:7" },
  { text: "Be utan uppehåll.", ref: "1 Tess 5:17" },
  { text: "De som hoppas på Herren får ny kraft.", ref: "Jes 40:31" },
  { text: "Herren är nära alla som ropar till honom.", ref: "Ps 145:18" },
];

type Hinder = { typ: "sten" | "moln" | "far"; x: number; w: number; h: number; ord: string; tips?: string };

// Moment längs vägen (steg där de dyker upp).
// Varje moment kommer två gånger, båda gångerna före nästa adventsljus.
const HERDAR_STEG = [750, 1150]; // herdarna och fåren
const MORKER_STEG = [1800, 2350]; // ljus i mörkret (mellan ljus 1 och 2)
const ANGLAR_STEG = [3250, 3800]; // änglarna (mellan ljus 2 och 3)
const VAN_STEG = [5200, 5700]; // bjud med en vän (mellan ljus 3 och 4)
const MORKER_SEK = 11;
const LOVSANG_SEK = 6;
type Figur = { x: number; klar: boolean };
type Gava = { typ: "bibel" | "bon" | "sabbat" | "fasta" | "lykta"; x: number; y: number; forsta?: boolean };

const GAVA_EMOJI: Record<Gava["typ"], string> = { bibel: "📖", bon: "🙏", sabbat: "🛌", fasta: "🍽️", lykta: "🏮" };
type Stjarna = { x: number; y: number; r: number; fas: number };
type Tiggare = { x: number; hjalpt: boolean; forsta?: boolean };
type Kyrka = { x: number; besokt: boolean; missad: boolean };

// Efter fjärde ljuset kommer en kyrka. Missar man den kommer en till.
const KYRKA_STEG = [6450, 7050];
const KYRKA_BREDD = 130;

type Tillstand = {
  W: number;
  px: number;
  basPx: number; // lärjungens vanliga plats; px flyttas bara vid ankomsten till stallet
  ankomst: number; // tidpunkt då man kom fram till stallet (0 = inte än)
  fart: number;
  dist: number;
  kraft: number;
  py: number;
  vy: number;
  duckHall: boolean; // ducka-knappen hålls in (figuren duckar när den är nära marken)
  duckStart: number; // när ducka trycktes, för snabbare fall bara om man duckar efter hoppet
  hoppStart: number;
  handledning: number; // 2 = visa "Hoppa!", 1 = visa "Ducka!", 0 = klart
  stjarnanPasserad: boolean;
  latt: boolean; // "Lätt väg": 80 % fart och halva kraftförlusten
  // Momenten längs vägen: 0 = inte än, 1 = pågår, 2 = klart
  herdar: number;
  herdarNr: number; // hur många gånger momentet har dykt upp
  morkerNr: number;
  anglarNr: number;
  vanNr: number;
  herde: Figur | null;
  farTraffade: number;
  morker: number;
  morkerTill: number;
  morkerNiva: number;
  anglar: number;
  angel: Figur | null;
  lovsangTill: number;
  van: number;
  vanFigur: Figur | null;
  vanner: number; // vänner som följer med (0–2)
  sabbatSedd: boolean; // har sabbat respektive fasta dykt upp förut i den här omgången
  fastaSedd: boolean;
  skadadTill: number;
  sabbatTill: number;
  tjanaTill: number;
  vantaTill: number;
  tiggare: Tiggare[];
  nastaTiggare: number;
  visatTips: boolean;
  stenNr: number; // orden på stenar och moln kommer i tur och ordning
  molnNr: number;
  kyrkor: Kyrka[];
  kyrkaNr: number; // hur många kyrkor som har dykt upp
  naraJesus: boolean; // efter julgudstjänsten går man nära Jesus resten av vägen
  festTill: number; // en lugn stund efter julgudstjänsten
  fastaTill: number;
  lugn: number; // 1 = vanlig fart, lägre under sabbaten
  tid: number;
  hinder: Hinder[];
  gavor: Gava[];
  nastaHinder: number;
  nastaGava: number;
  ljus: number;
  jesusX: number;
  stjarnor: Stjarna[];
  igang: boolean;
};

type Meddelande = { text: string; ref?: string; typ: "ljus" | "kraft" | "aj" | "sabbat" | "fasta" | "tjana" };

function slump<T>(lista: T[]): T {
  return lista[Math.floor(Math.random() * lista.length)];
}

function nyttTillstand(W: number): Tillstand {
  const px = Math.min(W * 0.22, 150);
  return {
    W,
    px,
    basPx: px,
    ankomst: 0,
    fart: 240,
    dist: 0,
    kraft: 100,
    py: 0,
    vy: 0,
    duckHall: false,
    duckStart: 0,
    hoppStart: 0,
    handledning: 0,
    stjarnanPasserad: false,
    latt: false,
    herdar: 0,
    herdarNr: 0,
    morkerNr: 0,
    anglarNr: 0,
    vanNr: 0,
    herde: null,
    farTraffade: 0,
    morker: 0,
    morkerTill: 0,
    morkerNiva: 0,
    anglar: 0,
    angel: null,
    lovsangTill: 0,
    van: 0,
    vanFigur: null,
    vanner: 0,
    sabbatSedd: false,
    fastaSedd: false,
    skadadTill: 0,
    sabbatTill: 0,
    tjanaTill: 0,
    vantaTill: 0,
    tiggare: [],
    nastaTiggare: W + 9000,
    visatTips: false,
    stenNr: 0,
    molnNr: 0,
    kyrkor: [],
    kyrkaNr: 0,
    naraJesus: false,
    festTill: 0,
    fastaTill: 0,
    lugn: 1,
    tid: 0,
    hinder: [],
    gavor: [],
    nastaHinder: W + STILLA_START_STEG * STEG_PX,
    nastaGava: W + 520,
    ljus: 0,
    jesusX: px + 120,
    stjarnor: Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random() * 0.62, r: Math.random() * 1.3 + 0.3, fas: Math.random() * 6.3 })),
    igang: false,
  };
}

const steg = (dist: number) => Math.min(MAL, Math.floor(dist / STEG_PX));

export default function Spel() {
  const ramRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const s = useRef<Tillstand>(nyttTillstand(720));
  const [lage, setLage] = useState<"start" | "spelar" | "paus" | "nedrakning" | "slut" | "framme">("start");
  const [meddelande, setMeddelande] = useState<Meddelande | null>(null);
  const [resultat, setResultat] = useState({ steg: 0, ljus: 0, kontroll: 0 });
  const [nedrakning, setNedrakning] = useState(3);
  const visadHandledning = useRef(false);
  const [latt, setLatt] = useState(false);
  const lattRef = useRef(false);

  useEffect(() => {
    const sparat = lasLatt();
    lattRef.current = sparat;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage finns bara i webbläsaren
    setLatt(sparat);
  }, []);

  function valjLatt(v: boolean) {
    lattRef.current = v;
    setLatt(v);
    sparaLatt(v);
  }
  const [basta, setBasta] = useState(0);
  const meddelandeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const musik = useRef<Musik | null>(null);
  const [rakning, setRakning] = useState<{ spelare: number; framme: number } | null>(null);

  // Hur många som har spelat och kommit fram, för alla att se.
  const hamtaRakning = useCallback(() => {
    fetch("/api/adventsspel/statistik")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { spelare: number; framme: number } | null) => d && setRakning(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
    skicka("oppna");
    hamtaRakning();
  }, [hamtaRakning]);
  const [musikPa, setMusikPa] = useState(false);

  // Musiken startas bara när man själv trycker på knappen.
  function vaxlaMusik() {
    if (musik.current) {
      musik.current.stoppa();
      musik.current = null;
      setMusikPa(false);
    } else {
      musik.current = startaMusik();
      setMusikPa(Boolean(musik.current));
    }
  }

  useEffect(() => {
    function synlighet() {
      if (document.hidden) musik.current?.pausa();
      else musik.current?.fortsatt();
    }
    document.addEventListener("visibilitychange", synlighet);
    return () => {
      document.removeEventListener("visibilitychange", synlighet);
      musik.current?.stoppa();
      musik.current = null;
    };
  }, []);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage finns bara i webbläsaren
      setBasta(Number(localStorage.getItem(BASTA_KEY)) || 0);
    } catch {}
  }, []);

  const aktuelltMeddelande = useRef<{ typ: Meddelande["typ"]; till: number } | null>(null);
  const visa = useCallback((m: Meddelande, ms = 2600) => {
    // Ett vanligt bibelord eller en bön skriver inte över ett viktigare meddelande som visas.
    const nu = Date.now();
    const akt = aktuelltMeddelande.current;
    if (m.typ === "kraft" && akt && akt.typ !== "kraft" && akt.typ !== "aj" && nu < akt.till - 1200) return;
    aktuelltMeddelande.current = { typ: m.typ, till: nu + ms };
    setMeddelande(m);
    if (meddelandeTimer.current) clearTimeout(meddelandeTimer.current);
    meddelandeTimer.current = setTimeout(() => setMeddelande(null), ms);
  }, []);

  // Starta från början, eller från en startpunkt med full kraft:
  // 1–4 = adventsljusen, 5 = "Stjärnan syns" vid 7000 steg.
  const starta = useCallback((kontroll = 0) => {
    const ny = nyttTillstand(s.current.W);
    ny.px = s.current.basPx;
    ny.basPx = s.current.basPx;
    ny.jesusX = ny.px + 120;
    if (kontroll > 0) {
      const stjarnan = kontroll > LJUS.length;
      ny.dist = (stjarnan ? STJARNAN_STEG : LJUS[kontroll - 1].steg) * STEG_PX;
      ny.ljus = Math.min(kontroll, LJUS.length);
      ny.stjarnanPasserad = stjarnan;
      // Från stjärnan återstår bara den andra kyrkan.
      if (stjarnan) ny.kyrkaNr = 1;
      // Moment som ligger före startpunkten räknas som passerade.
      const start = steg(ny.dist);
      ny.herdarNr = HERDAR_STEG.filter((g) => g <= start).length;
      ny.morkerNr = MORKER_STEG.filter((g) => g <= start).length;
      ny.anglarNr = ANGLAR_STEG.filter((g) => g <= start).length;
      ny.vanNr = VAN_STEG.filter((g) => g <= start).length;
      ny.visatTips = true;
      ny.nastaTiggare = ny.W + 2500;
      ny.nastaHinder = ny.W + 120;
    } else if (!visadHandledning.current) {
      // Första gången: en sten med "Hoppa!" och ett moln med "Ducka!".
      visadHandledning.current = true;
      ny.handledning = 2;
    }
    ny.latt = lattRef.current;
    s.current = { ...ny, igang: true };
    setMeddelande(null);
    setLage("spelar");
    skicka("start", lattRef.current);
    if (kontroll === 0) visa({ text: "Hittar du vägen till stallet?", ref: "Följ Jesus – hela vägen, 7777 steg.", typ: "ljus" }, 3200);
  }, [visa]);

  const hoppa = useCallback(() => {
    const t = s.current;
    if (!t.igang) return;
    if (t.py <= 0.5) {
      t.vy = HOPP;
      t.hoppStart = t.tid;
    }
  }, []);

  // Ett hopp nollställer inte ducka-knappen: landar man med knappen intryckt duckar man direkt.
  const satDucka = useCallback((pa: boolean) => {
    const t = s.current;
    if (pa && !t.duckHall) t.duckStart = t.tid;
    t.duckHall = pa;
  }, []);

  // Fortsätt efter paus med nedräkning 3-2-1.
  const fortsatt = useCallback(() => {
    setNedrakning(3);
    setLage("nedrakning");
  }, []);

  useEffect(() => {
    if (lage !== "nedrakning") return;
    const timer = setTimeout(() => {
      if (nedrakning > 1) setNedrakning((n) => n - 1);
      else setLage("spelar");
    }, 700);
    return () => clearTimeout(timer);
  }, [lage, nedrakning]);

  // Tangentbord: mellanslag/pil upp för att hoppa, pil ner för att ducka.
  useEffect(() => {
    function ned(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        if (lage === "slut") starta(resultat.kontroll);
        else if (lage === "start" || lage === "framme") starta();
        else if (lage === "paus") fortsatt();
        else if (lage === "spelar") hoppa();
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        e.preventDefault();
        satDucka(true);
      } else if (e.code === "Escape" || e.code === "KeyP") {
        if (lage === "spelar") setLage("paus");
        else if (lage === "paus" && e.code === "KeyP") fortsatt();
      }
    }
    function upp(e: KeyboardEvent) {
      if (e.code === "ArrowDown" || e.code === "KeyS") satDucka(false);
    }
    window.addEventListener("keydown", ned);
    window.addEventListener("keyup", upp);
    return () => {
      window.removeEventListener("keydown", ned);
      window.removeEventListener("keyup", upp);
    };
  }, [lage, resultat.kontroll, starta, hoppa, satDucka, fortsatt]);

  // Pausa när fliken göms.
  useEffect(() => {
    function synlighet() {
      if (document.hidden) setLage((l) => (l === "spelar" || l === "nedrakning" ? "paus" : l));
    }
    document.addEventListener("visibilitychange", synlighet);
    return () => document.removeEventListener("visibilitychange", synlighet);
  }, []);

  // Spelslingan och ritandet.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ram = ramRef.current;
    if (!canvas || !ram) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let skala = 1;
    function storlek() {
      if (!canvas || !ram || !ctx) return;
      const cssW = ram.clientWidth;
      // I mobilen visas en bredare bit av vägen så att man hinner se hindren.
      // Spelplanen är lite högre än himlen så att meddelandena får plats på vägen nedanför figurerna.
      const cssH = cssW < 640 ? Math.round(cssW * 0.72 * (H / 320)) : Math.round(Math.min(cssW * 0.46, 440) * (H / 320));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.height = `${cssH}px`;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      skala = cssH / H;
      ctx.setTransform(skala * dpr, 0, 0, skala * dpr, 0, 0);
      const W = cssW / skala;
      const t = s.current;
      t.W = W;
      t.basPx = Math.min(W * (cssW < 640 ? 0.16 : 0.22), 150);
      if (!t.ankomst) t.px = t.basPx;
    }
    storlek();
    const ro = new ResizeObserver(storlek);
    ro.observe(ram);

    let raf = 0;
    let forra = performance.now();

    function uppdatera(dt: number) {
      const t = s.current;
      t.tid += dt;
      if (!t.igang) return;

      const avsluta = (framme: boolean) => {
        t.igang = false;
        const resultatSteg = steg(t.dist);
        setResultat({ steg: resultatSteg, ljus: t.ljus, kontroll: t.stjarnanPasserad ? LJUS.length + 1 : t.ljus });
        setBasta((b) => {
          const ny = Math.max(b, resultatSteg);
          try {
            localStorage.setItem(BASTA_KEY, String(ny));
          } catch {}
          return ny;
        });
        setMeddelande(null);
        setLage(framme ? "framme" : "slut");
      };

      // Framme vid stallet: allt stannar, lärjungen går fram till krubban och Jesus
      // väntar där. Efter en stund visas texten.
      if (t.ankomst > 0) {
        const stall = t.basPx + 40;
        t.fart = 0;
        t.px = Math.min(stall + 30, t.px + 50 * dt);
        t.jesusX += (stall + 120 - t.jesusX) * Math.min(1, dt * 2);
        if (t.tid - t.ankomst > 4.5) avsluta(true);
        return;
      }

      // Svårigheten ökar ju längre man kommer (0 i början, 1 vid stallet).
      const p = Math.min(1, t.dist / MAL_DIST);
      const kvar = MAL_DIST - t.dist;
      const narMalet = kvar < t.W + 260;

      // Under sabbaten lugnar spelet ner sig en stund. När man hjälper någon stannar allt.
      const tjanar = t.tid < t.tjanaTill;
      // Vid kyrkan saktar allt in så att man hinner se skylten, och efter
      // julgudstjänsten blir det en lugn stund när man kommer nära Jesus.
      const kyrkaSyns = t.kyrkor.some((k) => !k.besokt && !k.missad && k.x < t.W - 20);
      const fest = t.tid < t.festTill;
      const lovsang = t.tid < t.lovsangTill;
      // Första gången man möter ett moment saktar spelet in, så att man hinner se vad det är.
      const forstaMote =
        (t.herdar === 1 && t.herdarNr === 1) ||
        (t.angel !== null && !t.angel.klar && t.anglarNr === 1 && t.angel.x < t.W - 20) ||
        (t.vanFigur !== null && !t.vanFigur.klar && t.vanNr === 1 && t.vanFigur.x < t.W - 20) ||
        t.tiggare.some((tg) => tg.forsta && !tg.hjalpt && tg.x < t.W - 20 && tg.x > t.px - 40) ||
        t.gavor.some((g) => g.forsta && g.x < t.W - 20 && g.x > t.px - 30);
      const morkerLugn = t.morker === 1 ? (t.morkerNr === 1 ? 0.65 : 0.85) : 1;
      const lugnMal = tjanar
        ? 0
        : fest
          ? 0.3
          : kyrkaSyns
            ? 0.45
            : forstaMote
              ? 0.5
              : t.tid < t.sabbatTill
                ? 0.55
                : lovsang
                  ? 0.7
                  : morkerLugn;
      t.lugn += (lugnMal - t.lugn) * Math.min(1, dt * (tjanar ? 7 : 2.5));
      t.fart = (215 + 225 * Math.pow(p, 0.8)) * t.lugn * (t.latt ? 0.8 : 1);
      const dx = t.fart * dt;
      t.dist += dx;

      // Lärjungen: hopp, gravitation och snabbare fall om man duckar i luften.
      // Snabbare fall bara om man trycker ducka efter att hoppet har börjat.
      const snabbFall = t.duckHall && t.py > 0 && t.duckStart > t.hoppStart;
      t.vy -= (GRAVITATION + (snabbFall ? 2600 : 0)) * dt;
      t.py = Math.max(0, t.py + t.vy * dt);
      if (t.py === 0) t.vy = 0;

      // Kraften tar långsamt slut, och fortare ju längre man kommer.
      if (t.tid > t.sabbatTill && !tjanar && !fest) t.kraft = Math.max(0, t.kraft - (1.8 + 1.0 * p) * (t.latt ? 0.5 : 1) * Math.pow(0.8, t.vanner) * dt);

      // Nya hinder och gåvor.
      for (const h of t.hinder) h.x -= dx;
      if (t.herde) t.herde.x -= dx;
      if (t.angel) t.angel.x -= dx;
      if (t.vanFigur) t.vanFigur.x -= dx;
      if (t.herde && t.herde.x < -120) t.herde = null;
      if (t.angel && t.angel.x < -60) t.angel = null;
      if (t.vanFigur && t.vanFigur.x < -60) t.vanFigur = null;
      for (const g of t.gavor) g.x -= dx;
      t.hinder = t.hinder.filter((h) => h.x + h.w > -40);
      t.gavor = t.gavor.filter((g) => g.x > -40);
      t.nastaHinder -= dx;
      t.nastaGava -= dx;
      for (const tg of t.tiggare) tg.x -= dx;
      t.tiggare = t.tiggare.filter((tg) => tg.x > -60);
      t.nastaTiggare -= dx;
      for (const k of t.kyrkor) k.x -= dx;
      t.kyrkor = t.kyrkor.filter((k) => k.x + KYRKA_BREDD > -60);

      // Ibland sitter någon vid vägen som behöver hjälp. Vägen hålls fri runt omkring.
      // Sabbat, fasta och att stanna och hjälpa ska aldrig överlappa: inget nytt
      // av dem dyker upp medan något av dem pågår eller redan syns på vägen.
      const specialPagar =
        t.tid < t.sabbatTill ||
        t.tid < t.fastaTill ||
        t.tid < t.vantaTill ||
        t.tiggare.some((tg) => !tg.hjalpt) ||
        t.kyrkor.some((k) => !k.besokt && !k.missad) ||
        t.gavor.some((g) => g.typ === "sabbat" || g.typ === "fasta" || g.typ === "lykta") ||
        t.herdar === 1 ||
        t.morker === 1 ||
        t.anglar === 1 ||
        t.van === 1 ||
        t.tid < t.lovsangTill;
      if (t.nastaTiggare <= t.W && !narMalet && specialPagar) t.nastaTiggare += 80;
      // Personen vid vägen dyker upp först efter första ljuset.
      // ... och inte på sista etappen efter fjärde ljuset, så att det inte blir för mycket mot slutet.
      if (t.nastaTiggare <= t.W && !narMalet && (steg(t.dist) < LJUS[0].steg || steg(t.dist) >= LJUS[3].steg)) t.nastaTiggare += 80;
      if (t.nastaTiggare <= t.W && !narMalet) {
        if (t.hinder.every((h) => h.x < t.W - 200) && t.gavor.every((g) => g.x < t.W - 120)) {
          t.tiggare.push({ x: t.W + 30, hjalpt: false, forsta: !t.visatTips });
          t.nastaHinder = Math.max(t.nastaHinder, t.W + 260);
          t.nastaGava = Math.max(t.nastaGava, t.W + 260);
          t.nastaTiggare = t.W + (16 + Math.random() * 12) * t.fart;
        } else t.nastaTiggare += 80;
      }
      // Momenten längs vägen dyker upp när vägen är fri och inget annat pågår.
      const vagFri = () =>
        t.hinder.every((h) => h.x < t.W - 220) &&
        t.gavor.every((g) => g.x < t.W - 140) &&
        t.tiggare.every((tg) => tg.hjalpt || tg.x < t.W - 260) &&
        t.kyrkor.every((k) => k.besokt || k.missad) &&
        t.tid > t.sabbatTill &&
        t.tid > t.fastaTill &&
        t.tid > t.vantaTill;
      const sg0 = steg(t.dist);
      if (!narMalet) {
        if (t.herdar !== 1 && t.herdarNr < HERDAR_STEG.length && sg0 >= HERDAR_STEG[t.herdarNr] && vagFri()) {
          // Herden står vid vägen och tre får springer över den.
          t.herdar = 1;
          t.herdarNr += 1;
          t.farTraffade = 0;
          t.herde = { x: t.W + 30, klar: false };
          for (let i = 0; i < 3; i++) t.hinder.push({ typ: "far", x: t.W + 150 + i * (0.85 * t.fart + 40), w: 34, h: 26, ord: "Får" });
          t.nastaHinder = t.W + 150 + 3 * (0.85 * t.fart + 40) + 200;
          t.nastaGava = Math.max(t.nastaGava, t.nastaHinder);
          visa({ text: "Herdarna är ute med sina får.", ref: "Hoppa över fåren!", typ: "kraft" }, 2600);
        } else if (t.morker !== 1 && t.morkerNr < MORKER_STEG.length && sg0 >= MORKER_STEG[t.morkerNr] && vagFri()) {
          // Det blir mörkt en stund – en lykta lyser upp vägen igen.
          t.morker = 1;
          t.morkerNr += 1;
          t.morkerTill = t.tid + MORKER_SEK;
          t.gavor.push({ typ: "lykta", x: t.W + 0.9 * t.fart + 120, y: MARK - 28 });
          t.nastaGava = Math.max(t.nastaGava, t.W + 3 * t.fart);
          visa({ text: "Det blir mörkt på vägen …", ref: "Leta efter lyktan 🏮", typ: "kraft" }, 2600);
        } else if (t.anglar !== 1 && t.anglarNr < ANGLAR_STEG.length && sg0 >= ANGLAR_STEG[t.anglarNr] && vagFri()) {
          t.anglar = 1;
          t.anglarNr += 1;
          t.angel = { x: t.W + 60, klar: false };
          t.nastaHinder = Math.max(t.nastaHinder, t.W + 60 + 260);
          t.nastaGava = Math.max(t.nastaGava, t.W + 60 + 260);
        } else if (t.van !== 1 && t.vanNr < VAN_STEG.length && sg0 >= VAN_STEG[t.vanNr] && vagFri()) {
          t.van = 1;
          t.vanNr += 1;
          t.vanFigur = { x: t.W + 40, klar: false };
          t.nastaHinder = Math.max(t.nastaHinder, t.W + 40 + 240);
          t.nastaGava = Math.max(t.nastaGava, t.W + 40 + 240);
        }
      }
      // Mörkret tonar in och ut.
      if (t.morker === 1 && t.tid > t.morkerTill) {
        t.morker = 2;
        t.gavor = t.gavor.filter((g) => g.typ !== "lykta");
      }
      t.morkerNiva += ((t.morker === 1 ? 0.8 : 0) - t.morkerNiva) * Math.min(1, dt * 2);

      // Kyrkan efter fjärde ljuset: vägen hålls fri runt omkring.
      if (!t.naraJesus && t.kyrkaNr < KYRKA_STEG.length && steg(t.dist) >= KYRKA_STEG[t.kyrkaNr] && !narMalet) {
        const fritt = t.hinder.every((h) => h.x < t.W - 220) && t.gavor.every((g) => g.x < t.W - 140) && t.tiggare.every((tg) => tg.hjalpt || tg.x < t.W - 260);
        if (fritt) {
          t.kyrkor.push({ x: t.W + 40, besokt: false, missad: false });
          t.kyrkaNr += 1;
          t.nastaHinder = Math.max(t.nastaHinder, t.W + 40 + KYRKA_BREDD + 220);
          t.nastaGava = Math.max(t.nastaGava, t.W + 40 + KYRKA_BREDD + 220);
          t.nastaTiggare = Math.max(t.nastaTiggare, t.W + 1200);
        }
      }

      const forstaTiggare = t.tiggare.find((tg) => !tg.hjalpt && tg.x < t.W - 40);
      if (forstaTiggare && !t.visatTips) {
        t.visatTips = true;
        visa({ text: "Någon vid vägen behöver hjälp.", ref: "Du måste ducka när du är framme för att stanna och hjälpa.", typ: "tjana" }, 4200);
      }

      if (t.nastaHinder <= t.W && t.gavor.some((g) => Math.abs(g.x - (t.W + 20)) < 110)) t.nastaHinder += 120;
      // Inga hinder eller gåvor precis vid de stora adventsljusen vid vägen.
      const ljusNara = [...LJUS.map((l) => l.steg), STJARNAN_STEG].some((g) => Math.abs(t.basPx + g * STEG_PX - t.dist - (t.W + 40)) < 110);
      if (t.nastaHinder <= t.W && ljusNara) t.nastaHinder += 120;
      if (t.nastaGava <= t.W && ljusNara) t.nastaGava += 120;
      if (t.nastaHinder <= t.W) {
        if (!narMalet && t.tid > t.sabbatTill) {
          const moln = t.handledning === 1 || (t.handledning === 0 && steg(t.dist) > 150 && Math.random() < 0.25 + 0.25 * p);
          if (moln) t.hinder.push({ typ: "moln", x: t.W + 20, w: 80, h: 36, ord: t.handledning === 1 ? "Molnet" : MOLN[t.molnNr++ % MOLN.length], tips: t.handledning === 1 ? "▼ Ducka!" : undefined });
          else if (t.handledning === 2) t.hinder.push({ typ: "sten", x: t.W + 20, w: 38, h: 30, ord: "Stenen", tips: "▲ Hoppa!" });
          else {
            // Längre fram kommer stora stenar som kräver ett välplanerat hopp.
            const stor = p > 0.3 && Math.random() < 0.35 * p;
            const w = stor ? 66 + Math.random() * 20 : 30 + Math.random() * 18;
            t.hinder.push({ typ: "sten", x: t.W + 20, w, h: (stor ? 30 : 24) + Math.random() * 16, ord: STENAR[t.stenNr++ % STENAR.length] });
          }
        }
        t.nastaHinder = t.handledning > 0 ? t.W + 200 + 2 * t.fart : t.W + 150 + (0.95 - 0.25 * p + Math.random() * (0.9 - 0.3 * p)) * t.fart;
        if (t.handledning > 0) t.handledning -= 1;
      }
      if (t.nastaGava <= t.W) {
        const nara = t.hinder.some((h) => Math.abs(h.x - (t.W + 20)) < 110);
        if (!nara && !narMalet) {
          const r = Math.random();
          const sg = steg(t.dist);
          // Fasta kommer efter andra ljuset och sabbat efter tredje (ungefär 12 % var,
          // hälften så ofta efter fjärde ljuset), resten är Bibeln och bönen.
          const typ: Gava["typ"] =
            !specialPagar && sg >= LJUS[2].steg && r < (sg >= LJUS[3].steg ? 0.06 : 0.12)
              ? "sabbat"
              : !specialPagar && sg >= LJUS[1].steg && r >= 0.12 && r < (sg >= LJUS[3].steg ? 0.18 : 0.24)
                ? "fasta"
                : r < 0.62
                  ? "bibel"
                  : "bon";
          // Första sabbaten och första fastan kommer lågt (lätta att ta) och spelet saktar in.
          const forsta = (typ === "sabbat" && !t.sabbatSedd) || (typ === "fasta" && !t.fastaSedd);
          if (typ === "sabbat") t.sabbatSedd = true;
          if (typ === "fasta") t.fastaSedd = true;
          t.gavor.push({ typ, x: t.W + 20, y: forsta || Math.random() >= 0.45 ? MARK - 28 : MARK - 118, forsta });
        }
        t.nastaGava = t.W + (2.8 + Math.random() * 2.4) * t.fart;
      }

      // Hoppa när man är vid kyrkan för att gå på julgudstjänst.
      for (const k of t.kyrkor) {
        if (k.besokt || k.missad) continue;
        const mitt = k.x + KYRKA_BREDD / 2;
        if (t.py > 30 && Math.abs(mitt - t.px) < KYRKA_BREDD / 2 + 10) {
          k.besokt = true;
          t.naraJesus = true;
          t.festTill = t.tid + 4;
          t.kraft = 100;
          visa({ text: "Julgudstjänst! All kraft är tillbaka – och nu går du nära Jesus.", ref: "”Ära åt Gud i höjden, och på jorden frid åt människor som han har glädje i.” Luk 2:14", typ: "ljus" }, 5000);
        } else if (mitt < t.px - KYRKA_BREDD / 2 - 10) {
          k.missad = true;
          visa(
            t.kyrkaNr < KYRKA_STEG.length
              ? { text: "Du missade julgudstjänsten.", ref: "Ingen fara – det kommer en kyrka till längre fram!", typ: "aj" }
              : { text: "Du missade julgudstjänsten.", ref: "Fortsätt följa Jesus – stallet är nära!", typ: "aj" },
            3200,
          );
        }
      }

      // Stanna hos den som behöver hjälp genom att ducka.
      for (const tg of t.tiggare) {
        if (!tg.hjalpt && t.duckHall && t.py < 12 && Math.abs(tg.x - t.px) < 70) {
          tg.hjalpt = true;
          t.tjanaTill = t.tid + TJANA_SEK;
          t.vantaTill = t.tid + TJANA_SEK + VANTA_SEK;
          t.kraft = Math.min(100, t.kraft + 30);
          visa({ text: "Du stannade och hjälpte!", ref: "”Det ni har gjort för en av dessa mina minsta, det har ni gjort för mig.” Matt 25:40", typ: "tjana" }, 5500);
        }
      }

      // Krockar. Under fastan är man immun.
      // Den duckade kroppen gäller även precis efter landning.
      const hojd = t.duckHall && t.py < 12 ? DUCK : STA;
      const botten = MARK - t.py;
      const topp = botten - hojd;
      const vanster = t.px - 12;
      const hoger = t.px + 12;
      if (t.tid > t.skadadTill && t.tid > t.fastaTill) {
        for (const h of t.hinder) {
          const pamark = h.typ !== "moln";
          const hTopp = pamark ? MARK - h.h : MARK - 50 - h.h;
          const hBotten = pamark ? MARK : MARK - 50;
          // Molnen har större marginal i sidled, så att en sen duckning ändå klarar sig.
          const marg = h.typ === "moln" ? 14 : 4;
          if (hoger > h.x + marg && vanster < h.x + h.w - marg && botten > hTopp + 3 && topp < hBotten - 3) {
            if (h.typ === "far") {
              // Fåren tar ingen kraft – det blir bara ett "Bää!".
              t.farTraffade += 1;
              t.skadadTill = t.tid + 0.5;
              visa({ text: "Bää! Du knuffade till ett får.", ref: "Hoppa över fåren!", typ: "kraft" }, 1600);
              break;
            }
            t.kraft = Math.max(0, t.kraft - (26 + 6 * p));
            t.skadadTill = t.tid + 1.2;
            visa({ text: h.typ === "sten" ? `Du snubblade på ${h.ord.toLowerCase()}.` : `${h.ord} tog kraft.`, ref: "Hämta ny kraft i Bibeln och bönen!", typ: "aj" }, 2200);
            break;
          }
        }
      }
      t.gavor = t.gavor.filter((g) => {
        if (Math.abs(g.x - t.px) < 26 && g.y > topp - 22 && g.y < botten + 10) {
          if (g.typ === "sabbat") {
            t.kraft = Math.min(100, t.kraft + 48);
            t.sabbatTill = t.tid + SABBAT_SEK;
            visa({ text: "Sabbat – dubbel kraft och en stunds vila.", ref: "”Var stilla och besinna att jag är Gud.” Ps 46:11", typ: "sabbat" }, 3600);
          } else if (g.typ === "lykta") {
            t.morkerTill = Math.min(t.morkerTill, t.tid + 0.3);
            t.kraft = Math.min(100, t.kraft + 15);
            visa({ text: "Lyktan lyser upp vägen!", ref: "”Ditt ord är en lykta för min fot och ett ljus på min stig.” Ps 119:105", typ: "ljus" }, 3600);
          } else if (g.typ === "fasta") {
            t.fastaTill = t.tid + FASTA_SEK;
            visa({ text: "Fasta – inget kan stoppa dig en stund!", ref: "”Människan ska inte leva bara av bröd.” Matt 4:4", typ: "fasta" }, 3600);
          } else {
            t.kraft = Math.min(100, t.kraft + 24);
            const ord = g.typ === "bibel" ? slump(BIBELORD) : slump(BONER);
            visa({ text: ord.text, ref: ord.ref, typ: "kraft" }, 3200);
          }
          return false;
        }
        return true;
      });

      // Herdarna: när alla får har passerat.
      if (t.herdar === 1 && !t.hinder.some((h) => h.typ === "far")) {
        t.herdar = 2;
        if (t.farTraffade === 0) {
          t.kraft = Math.min(100, t.kraft + 20);
          visa({ text: "Snyggt hoppat! Herdarna skyndar till Betlehem.", ref: "”Kom, så går vi till Betlehem och ser det som har hänt.” Luk 2:15", typ: "ljus" }, 3600);
        } else {
          visa({ text: "Herdarna skyndar vidare till Betlehem.", ref: "”Kom, så går vi till Betlehem och ser det som har hänt.” Luk 2:15", typ: "kraft" }, 3200);
        }
      }
      // Änglarna: hoppa upp till ängeln.
      if (t.angel && !t.angel.klar) {
        const ay = MARK - 130;
        if (Math.abs(t.angel.x - t.px) < 30 && topp < ay + 26) {
          t.angel.klar = true;
          t.anglar = 2;
          t.lovsangTill = t.tid + LOVSANG_SEK;
          t.kraft = Math.min(100, t.kraft + 40);
          visa({ text: "Änglarna sjunger – lovsång och ny kraft!", ref: "”Och plötsligt var ängeln omgiven av en stor himmelsk här som prisade Gud.” Luk 2:13", typ: "sabbat" }, 4200);
        } else if (t.angel.x < t.px - 40) {
          t.angel.klar = true;
          t.anglar = 2;
        }
      }
      // Bjud med en vän: hoppa vid vännen.
      if (t.vanFigur && !t.vanFigur.klar) {
        if (Math.abs(t.vanFigur.x - t.px) < 40 && t.py > 30) {
          t.vanFigur.klar = true;
          t.vanFigur = null;
          t.van = 2;
          t.vanner = Math.min(2, t.vanner + 1);
          visa(
            t.vanner > 1
              ? { text: "Ännu en vän följer med! Nu räcker kraften ännu längre.", ref: "”Kom och se!” Joh 1:46", typ: "tjana" }
              : { text: "Din vän följer med! Tillsammans räcker kraften längre.", ref: "”Kom och se!” Joh 1:46", typ: "tjana" },
            3800,
          );
        } else if (t.vanFigur.x < t.px - 50) {
          t.vanFigur.klar = true;
          t.van = 2;
          visa({ text: "Din vän stod kvar vid vägen.", ref: "Bjud gärna med någon nästa gång!", typ: "kraft" }, 2600);
        }
      }

      // Adventsljusen tänds längs vägen.
      const nu = steg(t.dist);
      if (!t.stjarnanPasserad && nu >= STJARNAN_STEG) {
        t.stjarnanPasserad = true;
        visa({ text: "Stjärnan syns – stallet är nära!", ref: "Ny startpunkt: härifrån kan du fortsätta om kraften tar slut.", typ: "ljus" }, 3200);
      }
      if (t.ljus < LJUS.length && nu >= LJUS[t.ljus].steg) {
        t.ljus += 1;
        skicka(`ljus${t.ljus}` as Spelhandelse, t.latt);
        const sista = t.ljus === LJUS.length;
        visa({ text: sista ? "Kärlekens ljus är tänt – stallet är inte långt borta!" : `${LJUS[t.ljus - 1].namn} är tänt!`, ref: `${t.ljus} av 4 adventsljus`, typ: "ljus" }, 3200);
      }

      // Jesus går före. Med lite kraft halkar lärjungen efter. Vid stallet stannar han vid dörren.
      const stallX = t.basPx + kvar + 40;
      // När man har hjälpt någon stannar Jesus en stund så att man kommer i kapp.
      const vantar = t.tid < t.vantaTill;
      let mal = vantar ? t.px + 95 : t.naraJesus ? t.px + 85 + (1 - t.kraft / 100) * t.W * 0.15 : t.px + 120 + (1 - t.kraft / 100) * t.W * 0.5;
      if (stallX < t.W + 100) mal = Math.min(mal, stallX + 75);
      t.jesusX += (mal - t.jesusX) * Math.min(1, dt * (vantar ? 2.6 : 1.6));

      if (t.dist >= MAL_DIST) {
        t.dist = MAL_DIST;
        t.ankomst = t.tid;
        skicka("framme", t.latt);
        setTimeout(hamtaRakning, 1500);
        t.py = 0;
        t.vy = 0;
        t.duckHall = false;
        visa({ text: "Ni är framme vid stallet! ⭐", typ: "ljus" }, 4300);
      } else if (t.kraft <= 0) avsluta(false);
    }

    function rita() {
      const t = s.current;
      const W = t.W;
      ctx!.clearRect(0, 0, W, H);

      // Natthimmel i adventslila.
      const himmel = ctx!.createLinearGradient(0, 0, 0, MARK);
      himmel.addColorStop(0, "#121735");
      himmel.addColorStop(0.65, "#2c2a5c");
      himmel.addColorStop(1, "#4a3a6e");
      ctx!.fillStyle = himmel;
      ctx!.fillRect(0, 0, W, MARK);
      // Himlen skiftar färg under sabbat och fasta.
      if (t.tid < t.fastaTill) {
        ctx!.fillStyle = "rgba(240, 180, 70, 0.2)";
        ctx!.fillRect(0, 0, W, MARK);
      } else if (t.tid < t.sabbatTill) {
        ctx!.fillStyle = "rgba(70, 170, 180, 0.22)";
        ctx!.fillRect(0, 0, W, MARK);
      }

      for (const st of t.stjarnor) {
        ctx!.globalAlpha = 0.45 + 0.4 * Math.sin(t.tid * 1.6 + st.fas);
        ctx!.fillStyle = "#fffbe8";
        ctx!.beginPath();
        ctx!.arc(st.x * W, st.y * H, st.r, 0, Math.PI * 2);
        ctx!.fill();
      }
      ctx!.globalAlpha = 1;

      // Betlehemsstjärnan. När stallet syns stannar den över stallet.
      const stallX = t.basPx + (MAL_DIST - t.dist) + 40;
      const sx = Math.min(W - 70, stallX + 75);
      const sy = 54;
      // Från 7000 steg ("Stjärnan syns") växer stjärnan, lyser starkare och får
      // ett ljussken som pekar ner mot vägen där stallet ligger.
      const stjarnSteg = steg(t.dist) - STJARNAN_STEG;
      const vaxt = stjarnSteg <= 0 ? 0 : Math.min(1, stjarnSteg / 350);
      const storlek = 1 + 0.6 * vaxt;
      const glodR = 60 + 70 * vaxt;
      if (vaxt > 0) {
        const kon = ctx!.createLinearGradient(sx, sy, sx, MARK);
        kon.addColorStop(0, `rgba(255,240,190,${(0.28 * vaxt).toFixed(3)})`);
        kon.addColorStop(1, "rgba(255,240,190,0)");
        ctx!.fillStyle = kon;
        ctx!.beginPath();
        ctx!.moveTo(sx - 8, sy);
        ctx!.lineTo(sx + 8, sy);
        ctx!.lineTo(sx + 70, MARK);
        ctx!.lineTo(sx - 70, MARK);
        ctx!.closePath();
        ctx!.fill();
        // Tunna strålar som långsamt roterar.
        ctx!.strokeStyle = `rgba(255,246,214,${(0.35 * vaxt).toFixed(3)})`;
        ctx!.lineWidth = 1.5;
        for (let i = 0; i < 12; i++) {
          const v = (i * Math.PI) / 6 + t.tid * 0.15;
          ctx!.beginPath();
          ctx!.moveTo(sx + Math.cos(v) * 28 * storlek, sy + Math.sin(v) * 28 * storlek);
          ctx!.lineTo(sx + Math.cos(v) * (48 + 10 * Math.sin(t.tid * 2 + i)) * storlek, sy + Math.sin(v) * (48 + 10 * Math.sin(t.tid * 2 + i)) * storlek);
          ctx!.stroke();
        }
      }
      const glod = ctx!.createRadialGradient(sx, sy, 0, sx, sy, glodR);
      glod.addColorStop(0, `rgba(255,240,190,${(0.55 + 0.25 * vaxt).toFixed(3)})`);
      glod.addColorStop(1, "rgba(255,240,190,0)");
      ctx!.fillStyle = glod;
      ctx!.fillRect(sx - glodR, sy - glodR, glodR * 2, glodR * 2);
      ctx!.fillStyle = "#fff6d6";
      ctx!.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = (i % 2 === 0 ? (i % 4 === 0 ? 22 : 14) : 3.5) * storlek;
        const v = (i * Math.PI) / 4 - Math.PI / 2;
        ctx!.lineTo(sx + Math.cos(v) * r, sy + Math.sin(v) * r);
      }
      ctx!.closePath();
      ctx!.fill();

      // Kullar i två lager som rör sig olika fort.
      const kulle = (fart: number, bas: number, amp: number, farg: string) => {
        ctx!.fillStyle = farg;
        ctx!.beginPath();
        ctx!.moveTo(0, MARK);
        for (let x = 0; x <= W + 10; x += 10) {
          const v = (x + t.dist * fart) / 140;
          ctx!.lineTo(x, bas - Math.sin(v) * amp - Math.sin(v * 0.37 + 1) * amp * 0.8);
        }
        ctx!.lineTo(W, MARK);
        ctx!.closePath();
        ctx!.fill();
      };
      kulle(0.12, MARK - 60, 14, "#2a2550");
      kulle(0.3, MARK - 26, 10, "#221d40");

      // Vägen.
      ctx!.fillStyle = "#b8955f";
      ctx!.fillRect(0, MARK, W, H - MARK);
      ctx!.fillStyle = "#9d7d4c";
      ctx!.fillRect(0, MARK, W, 4);
      ctx!.fillStyle = "#a88a58";
      for (let x = -((t.dist * 1) % 60); x < W; x += 60) ctx!.fillRect(x, MARK + 22, 22, 3);
      for (let x = -((t.dist * 1 + 30) % 90); x < W; x += 90) ctx!.fillRect(x, MARK + 40, 14, 3);

      // Stallet vid målet.
      if (stallX < W + 160) {
        const x0 = stallX;
        const varm = ctx!.createRadialGradient(x0 + 75, MARK - 40, 5, x0 + 75, MARK - 40, 110);
        varm.addColorStop(0, "rgba(255,214,140,0.45)");
        varm.addColorStop(1, "rgba(255,214,140,0)");
        ctx!.fillStyle = varm;
        ctx!.fillRect(x0 - 40, MARK - 150, 230, 160);
        ctx!.fillStyle = "#6b4528";
        ctx!.fillRect(x0, MARK - 92, 150, 92);
        ctx!.fillStyle = "#3a2414";
        ctx!.beginPath();
        ctx!.moveTo(x0 - 14, MARK - 88);
        ctx!.lineTo(x0 + 75, MARK - 140);
        ctx!.lineTo(x0 + 164, MARK - 88);
        ctx!.closePath();
        ctx!.fill();
        ctx!.fillStyle = "#2a1a0e";
        ctx!.fillRect(x0 + 32, MARK - 70, 86, 70);
        ctx!.fillStyle = "rgba(255,206,120,0.55)";
        ctx!.fillRect(x0 + 36, MARK - 66, 78, 66);
        ctx!.fillStyle = "#8a6034";
        ctx!.fillRect(x0 + 55, MARK - 22, 40, 14);
        ctx!.fillStyle = "#e3c26a";
        ctx!.fillRect(x0 + 52, MARK - 26, 46, 5);
        ctx!.strokeStyle = "#4d3018";
        ctx!.lineWidth = 2;
        for (let i = 1; i < 6; i++) {
          ctx!.beginPath();
          ctx!.moveTo(x0 + i * 25, MARK - 92);
          ctx!.lineTo(x0 + i * 25, MARK - 72);
          ctx!.stroke();
        }
      }

      // Tydliga etiketter på hindren.
      const etikett = (text: string, cx: number, cy: number) => {
        ctx!.font = "700 13px system-ui, sans-serif";
        const b = ctx!.measureText(text).width + 14;
        ctx!.fillStyle = "rgba(20, 16, 40, 0.82)";
        ctx!.beginPath();
        if ("roundRect" in ctx!) ctx!.roundRect(cx - b / 2, cy - 10, b, 20, 10);
        else ctx!.rect(cx - b / 2, cy - 10, b, 20);
        ctx!.fill();
        ctx!.fillStyle = "#ffffff";
        ctx!.fillText(text, cx, cy + 0.5);
      };

      // Blinkande guldskylt för första stenen och första molnet ("Hoppa!", "Ducka!").
      const tipsEtikett = (text: string, cx: number, cy: number) => {
        ctx!.globalAlpha = 0.55 + 0.45 * Math.sin(t.tid * 9);
        ctx!.font = "800 14px system-ui, sans-serif";
        const b = ctx!.measureText(text).width + 18;
        ctx!.fillStyle = "#e9c46a";
        ctx!.beginPath();
        if ("roundRect" in ctx!) ctx!.roundRect(cx - b / 2, cy - 11, b, 22, 11);
        else ctx!.rect(cx - b / 2, cy - 11, b, 22);
        ctx!.fill();
        ctx!.fillStyle = "#2a2140";
        ctx!.fillText(text, cx, cy + 0.5);
        ctx!.globalAlpha = 1;
      };

      // Vägvisaren "Stjärnan syns" vid 7000 steg (startpunkt).
      {
        const x = t.basPx + STJARNAN_STEG * STEG_PX - t.dist;
        if (x > -100 && x < W + 100) {
          const passerad = t.stjarnanPasserad;
          ctx!.fillStyle = "#6b4528";
          ctx!.fillRect(x - 3, MARK - 92, 6, 92);
          ctx!.fillStyle = "#8a5d36";
          ctx!.beginPath();
          if ("roundRect" in ctx!) ctx!.roundRect(x - 52, MARK - 92, 104, 30, 6);
          else ctx!.rect(x - 52, MARK - 92, 104, 30);
          ctx!.fill();
          ctx!.strokeStyle = "#4d3018";
          ctx!.lineWidth = 2;
          ctx!.stroke();
          ctx!.font = "700 12px system-ui, sans-serif";
          ctx!.fillStyle = "#fbf1d8";
          ctx!.textAlign = "center";
          ctx!.textBaseline = "middle";
          ctx!.fillText("Stjärnan syns", x, MARK - 77);
          // En liten stjärna på stolpen som börjar lysa när man har passerat.
          if (passerad) {
            const sk = ctx!.createRadialGradient(x, MARK - 106, 2, x, MARK - 106, 34);
            sk.addColorStop(0, "rgba(255,240,190,0.75)");
            sk.addColorStop(1, "rgba(255,240,190,0)");
            ctx!.fillStyle = sk;
            ctx!.fillRect(x - 34, MARK - 140, 68, 68);
          }
          ctx!.fillStyle = passerad ? "#fff6d6" : "#c9b98a";
          ctx!.beginPath();
          for (let i = 0; i < 10; i++) {
            const r = i % 2 === 0 ? 11 : 4.5;
            const v = (i * Math.PI) / 5 - Math.PI / 2;
            ctx!.lineTo(x + Math.cos(v) * r, MARK - 106 + Math.sin(v) * r);
          }
          ctx!.closePath();
          ctx!.fill();
        }
      }

      // De stora adventsljusen vid vägen. Ljuset tänds när man går förbi det.
      LJUS.forEach((l, i) => {
        const x = t.basPx + l.steg * STEG_PX - t.dist;
        if (x < -80 || x > W + 80) return;
        const tant = t.ljus > i;
        if (tant) {
          const sken = ctx!.createRadialGradient(x, MARK - 128, 4, x, MARK - 128, 110);
          sken.addColorStop(0, "rgba(255,214,120,0.55)");
          sken.addColorStop(1, "rgba(255,214,120,0)");
          ctx!.fillStyle = sken;
          ctx!.fillRect(x - 110, MARK - 238, 220, 230);
        }
        // Ljusstake
        ctx!.fillStyle = "#b08a3c";
        ctx!.beginPath();
        ctx!.ellipse(x, MARK - 3, 26, 6, 0, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.fillRect(x - 5, MARK - 14, 10, 12);
        ctx!.beginPath();
        ctx!.ellipse(x, MARK - 15, 20, 5, 0, 0, Math.PI * 2);
        ctx!.fill();
        // Ljuset
        ctx!.fillStyle = "#7b4f9e";
        ctx!.fillRect(x - 12, MARK - 112, 24, 98);
        ctx!.fillStyle = "rgba(255,255,255,0.18)";
        ctx!.fillRect(x - 8, MARK - 110, 5, 94);
        ctx!.strokeStyle = "#2b2116";
        ctx!.lineWidth = 2;
        ctx!.beginPath();
        ctx!.moveTo(x, MARK - 112);
        ctx!.lineTo(x, MARK - 120);
        ctx!.stroke();
        if (tant) {
          const fladder = Math.sin(t.tid * 11 + i) * 1.2;
          ctx!.fillStyle = "#ffcf5a";
          ctx!.beginPath();
          ctx!.ellipse(x + fladder * 0.4, MARK - 130, 7 + fladder * 0.3, 14, 0, 0, Math.PI * 2);
          ctx!.fill();
          ctx!.fillStyle = "#fff4c8";
          ctx!.beginPath();
          ctx!.ellipse(x, MARK - 126, 3, 7, 0, 0, Math.PI * 2);
          ctx!.fill();
        }
        ctx!.textAlign = "center";
        ctx!.textBaseline = "middle";
        etikett(tant ? `🕯️ ${l.namn}` : l.namn, x, MARK - 162);
      });

      // Kyrkan vid vägen.
      for (const k of t.kyrkor) {
        const x = k.x;
        const b = MARK;
        if (k.besokt) {
          const ljus = ctx!.createRadialGradient(x + 65, b - 60, 5, x + 65, b - 60, 130);
          ljus.addColorStop(0, "rgba(255,220,150,0.5)");
          ljus.addColorStop(1, "rgba(255,220,150,0)");
          ctx!.fillStyle = ljus;
          ctx!.fillRect(x - 70, b - 190, 270, 200);
        }
        // Tornet
        ctx!.fillStyle = "#e8e0d0";
        ctx!.fillRect(x + 92, b - 120, 28, 120);
        ctx!.fillStyle = "#7a2e2a";
        ctx!.beginPath();
        ctx!.moveTo(x + 88, b - 120);
        ctx!.lineTo(x + 106, b - 152);
        ctx!.lineTo(x + 124, b - 120);
        ctx!.closePath();
        ctx!.fill();
        ctx!.fillStyle = "#e9c46a";
        ctx!.fillRect(x + 104.5, b - 172, 3, 20);
        ctx!.fillRect(x + 99, b - 166, 14, 3);
        // Kyrkans hus
        ctx!.fillStyle = "#efe8da";
        ctx!.fillRect(x, b - 70, 96, 70);
        ctx!.fillStyle = "#8a3530";
        ctx!.beginPath();
        ctx!.moveTo(x - 8, b - 68);
        ctx!.lineTo(x + 48, b - 104);
        ctx!.lineTo(x + 104, b - 68);
        ctx!.closePath();
        ctx!.fill();
        // Dörr och fönster med varmt ljus
        ctx!.fillStyle = "#ffd98a";
        ctx!.beginPath();
        ctx!.moveTo(x + 38, b);
        ctx!.lineTo(x + 38, b - 26);
        ctx!.quadraticCurveTo(x + 48, b - 38, x + 58, b - 26);
        ctx!.lineTo(x + 58, b);
        ctx!.closePath();
        ctx!.fill();
        for (const fx of [x + 12, x + 72]) {
          ctx!.beginPath();
          ctx!.moveTo(fx, b - 30);
          ctx!.lineTo(fx, b - 48);
          ctx!.quadraticCurveTo(fx + 6, b - 56, fx + 12, b - 48);
          ctx!.lineTo(fx + 12, b - 30);
          ctx!.closePath();
          ctx!.fill();
        }
        ctx!.fillStyle = "#ffd98a";
        ctx!.fillRect(x + 100, b - 100, 12, 16);
        ctx!.textAlign = "center";
        ctx!.textBaseline = "middle";
        etikett(k.besokt ? "🎶 God jul!" : "⛪ Hoppa för julgudstjänst", x + 60, b - 192);
      }

      // Herden med sin stav.
      if (t.herde) {
        const x = t.herde.x;
        ctx!.fillStyle = "#7d6a4f";
        ctx!.beginPath();
        ctx!.moveTo(x - 11, MARK - 54);
        ctx!.lineTo(x + 11, MARK - 54);
        ctx!.lineTo(x + 15, MARK - 2);
        ctx!.lineTo(x - 15, MARK - 2);
        ctx!.closePath();
        ctx!.fill();
        ctx!.fillStyle = "#c9935f";
        ctx!.beginPath();
        ctx!.arc(x, MARK - 62, 8, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.fillStyle = "#d8cfa8";
        ctx!.beginPath();
        ctx!.arc(x, MARK - 64, 9, Math.PI, Math.PI * 2);
        ctx!.fill();
        ctx!.fillRect(x - 9, MARK - 64, 4, 14);
        ctx!.strokeStyle = "#5b4630";
        ctx!.lineWidth = 3;
        ctx!.beginPath();
        ctx!.moveTo(x + 20, MARK);
        ctx!.lineTo(x + 20, MARK - 78);
        ctx!.arc(x + 14, MARK - 78, 6, 0, Math.PI, true);
        ctx!.stroke();
        ctx!.textAlign = "center";
        ctx!.textBaseline = "middle";
        etikett("🐑 Herdarna", x, MARK - 98);
      }

      // Ängeln på himlen.
      if (t.angel && !t.angel.klar) {
        const x = t.angel.x;
        const y = MARK - 130 + Math.sin(t.tid * 3) * 4;
        const sken = ctx!.createRadialGradient(x, y, 2, x, y, 46);
        sken.addColorStop(0, "rgba(255,248,215,0.8)");
        sken.addColorStop(1, "rgba(255,248,215,0)");
        ctx!.fillStyle = sken;
        ctx!.fillRect(x - 46, y - 46, 92, 92);
        ctx!.font = "30px system-ui, sans-serif";
        ctx!.textAlign = "center";
        ctx!.textBaseline = "middle";
        ctx!.fillText("👼", x, y);
        etikett("Hoppa till ängeln", x, y - 34);
      }

      // Vännen som står vid vägen.
      if (t.vanFigur && !t.vanFigur.klar) {
        const x = t.vanFigur.x;
        ctx!.fillStyle = "#3f7a5a";
        ctx!.beginPath();
        ctx!.moveTo(x - 9, MARK - 52);
        ctx!.lineTo(x + 9, MARK - 52);
        ctx!.lineTo(x + 13, MARK - 4);
        ctx!.lineTo(x - 13, MARK - 4);
        ctx!.closePath();
        ctx!.fill();
        ctx!.fillStyle = "#b9845a";
        ctx!.beginPath();
        ctx!.arc(x, MARK - 60, 8, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.fillStyle = "#6b3f22";
        ctx!.beginPath();
        ctx!.arc(x, MARK - 62, 8.3, Math.PI, Math.PI * 2);
        ctx!.fill();
        ctx!.strokeStyle = "#b9845a";
        ctx!.lineWidth = 3;
        ctx!.beginPath();
        ctx!.moveTo(x + 8, MARK - 46);
        ctx!.lineTo(x + 18, MARK - 62 + Math.sin(t.tid * 8) * 4);
        ctx!.stroke();
        ctx!.textAlign = "center";
        ctx!.textBaseline = "middle";
        etikett("👋 Hoppa för att bjuda med", x, MARK - 92);
      }

      // Den som behöver hjälp sitter vid vägkanten.
      for (const tg of t.tiggare) {
        const x = tg.x;
        ctx!.fillStyle = "#5d6b73";
        ctx!.beginPath();
        ctx!.moveTo(x - 16, MARK);
        ctx!.lineTo(x - 10, MARK - 30);
        ctx!.lineTo(x + 8, MARK - 30);
        ctx!.lineTo(x + 18, MARK);
        ctx!.closePath();
        ctx!.fill();
        ctx!.fillStyle = "#c69a6d";
        ctx!.beginPath();
        ctx!.arc(x - 1, MARK - 37, 7, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.fillStyle = "#3f4a52";
        ctx!.beginPath();
        ctx!.arc(x - 1, MARK - 39, 7.5, Math.PI, Math.PI * 2);
        ctx!.fill();
        ctx!.fillStyle = "#8a6a45";
        ctx!.beginPath();
        ctx!.ellipse(x + 24, MARK - 3, 9, 4, 0, 0, Math.PI * 2);
        ctx!.fill();
        if (tg.hjalpt) {
          ctx!.font = "18px system-ui, sans-serif";
          ctx!.textAlign = "center";
          ctx!.textBaseline = "middle";
          ctx!.fillText("❤️", x, MARK - 60 - Math.min(14, (t.tid % 2) * 8));
        } else {
          ctx!.textAlign = "center";
          ctx!.textBaseline = "middle";
          // Första gången: blinkande guldskylt som säger att man måste ducka.
          if (tg.forsta) tipsEtikett("▼ Ducka för att stanna!", x + 4, MARK - 62);
          else etikett("🤲 Stanna och hjälp", x + 4, MARK - 62);
        }
      }

      // Gåvor: Bibeln, bönen, sabbaten och fastan.
      ctx!.textAlign = "center";
      ctx!.textBaseline = "middle";
      for (const g of t.gavor) {
        const gy = g.y + Math.sin(t.tid * 4 + g.x / 40) * 3;
        const ljus = ctx!.createRadialGradient(g.x, gy, 0, g.x, gy, 26);
        ljus.addColorStop(0, "rgba(255,236,170,0.6)");
        ljus.addColorStop(1, "rgba(255,236,170,0)");
        ctx!.fillStyle = ljus;
        ctx!.fillRect(g.x - 26, gy - 26, 52, 52);
        if (g.typ === "bibel") {
          // En tydlig bok med "BIBEL" på omslaget i stället för en emoji.
          const bx = g.x - 15;
          const by = gy - 19;
          ctx!.fillStyle = "#f3ead2";
          ctx!.fillRect(bx + 4, by + 3, 27, 35);
          ctx!.fillStyle = "#6e1f22";
          ctx!.beginPath();
          if ("roundRect" in ctx!) ctx!.roundRect(bx, by, 28, 38, 3);
          else ctx!.rect(bx, by, 28, 38);
          ctx!.fill();
          ctx!.fillStyle = "#4e1416";
          ctx!.fillRect(bx, by, 5, 38);
          ctx!.fillStyle = "#e9c46a";
          ctx!.fillRect(bx + 15.5, by + 6, 2.5, 13);
          ctx!.fillRect(bx + 11.5, by + 10, 10.5, 2.5);
          ctx!.font = "800 7.5px system-ui, sans-serif";
          ctx!.fillText("BIBEL", bx + 17, by + 29);
        } else {
          ctx!.font = "24px system-ui, sans-serif";
          ctx!.fillText(GAVA_EMOJI[g.typ], g.x, gy);
          // Sabbat och fasta får en förklarande skylt (längre första gången).
          if (g.typ === "sabbat" || g.typ === "fasta") {
            const text =
              g.typ === "sabbat" ? (g.forsta ? "🛌 Sabbat – vila och dubbel kraft" : "Sabbat") : g.forsta ? "🍽️ Fasta – inget kan stoppa dig" : "Fasta";
            etikett(text, g.x, gy - 30);
            ctx!.textAlign = "center";
            ctx!.textBaseline = "middle";
          }
        }
      }

      // Hinder.
      for (const h of t.hinder) {
        if (h.typ === "far") {
          const x = h.x;
          const hopp = Math.abs(Math.sin(t.tid * 9 + x / 30)) * 3;
          ctx!.fillStyle = "#2b2b2b";
          ctx!.fillRect(x + 6, MARK - 10, 3, 10);
          ctx!.fillRect(x + 24, MARK - 10, 3, 10);
          ctx!.fillStyle = "#f3f0e8";
          for (const [ox, oy, rr] of [
            [8, -18, 9],
            [17, -21, 10],
            [26, -18, 9],
            [17, -14, 9],
          ] as const) {
            ctx!.beginPath();
            ctx!.arc(x + ox, MARK + oy - hopp, rr, 0, Math.PI * 2);
            ctx!.fill();
          }
          ctx!.fillStyle = "#2b2b2b";
          ctx!.beginPath();
          ctx!.ellipse(x + 2, MARK - 20 - hopp, 6, 5, 0, 0, Math.PI * 2);
          ctx!.fill();
          continue;
        }
        if (h.typ === "sten") {
          ctx!.fillStyle = "#6f6a66";
          ctx!.beginPath();
          ctx!.moveTo(h.x, MARK);
          ctx!.quadraticCurveTo(h.x - 2, MARK - h.h, h.x + h.w * 0.45, MARK - h.h);
          ctx!.quadraticCurveTo(h.x + h.w + 2, MARK - h.h + 2, h.x + h.w, MARK);
          ctx!.closePath();
          ctx!.fill();
          ctx!.fillStyle = "#8a847e";
          ctx!.fillRect(h.x + h.w * 0.3, MARK - h.h + 6, h.w * 0.25, 3);
          // Första stenen visar bara "Hoppa!" i stället för ett ord.
          if (h.tips) tipsEtikett(h.tips, h.x + h.w / 2, MARK - h.h - 14);
          else etikett(h.ord, h.x + h.w / 2, MARK - h.h - 14);
        } else {
          const cy = MARK - 50 - h.h / 2;
          ctx!.fillStyle = "#5a5670";
          for (const [ox, oy, r] of [
            [12, 4, 13],
            [30, -4, 17],
            [50, 2, 14],
            [64, 6, 10],
          ] as const) {
            ctx!.beginPath();
            ctx!.arc(h.x + ox, cy + oy, r, 0, Math.PI * 2);
            ctx!.fill();
          }
          ctx!.fillRect(h.x + 6, cy + 4, 62, 13);
          if (h.tips) tipsEtikett(h.tips, h.x + h.w / 2, cy + 2);
          else etikett(h.ord, h.x + h.w / 2, cy + 2);
        }
      }

      // Jesus går före med ett varmt ljus omkring sig.
      const jx = t.jesusX;
      if (jx < W + 40) {
        const gang = t.igang ? Math.sin(t.tid * 7) : 0;
        const aura = ctx!.createRadialGradient(jx, MARK - 40, 4, jx, MARK - 40, 70);
        aura.addColorStop(0, "rgba(255,238,190,0.45)");
        aura.addColorStop(1, "rgba(255,238,190,0)");
        ctx!.fillStyle = aura;
        ctx!.fillRect(jx - 70, MARK - 110, 140, 140);
        // fötter
        ctx!.fillStyle = "#6b4a2f";
        ctx!.fillRect(jx - 9 + gang * 4, MARK - 4, 9, 4);
        ctx!.fillRect(jx + 1 - gang * 4, MARK - 4, 9, 4);
        // klädnad
        ctx!.fillStyle = "#f2ede2";
        ctx!.beginPath();
        ctx!.moveTo(jx - 10, MARK - 56);
        ctx!.lineTo(jx + 10, MARK - 56);
        ctx!.lineTo(jx + 15, MARK - 4);
        ctx!.lineTo(jx - 15, MARK - 4);
        ctx!.closePath();
        ctx!.fill();
        ctx!.strokeStyle = "#a33a32";
        ctx!.lineWidth = 5;
        ctx!.beginPath();
        ctx!.moveTo(jx - 9, MARK - 54);
        ctx!.lineTo(jx + 11, MARK - 22);
        ctx!.stroke();
        // huvud, hår och skägg
        ctx!.fillStyle = "#c99567";
        ctx!.beginPath();
        ctx!.arc(jx + 1, MARK - 64, 8.5, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.fillStyle = "#4a2f1c";
        ctx!.beginPath();
        ctx!.arc(jx, MARK - 67, 9, Math.PI, Math.PI * 2);
        ctx!.fill();
        ctx!.fillRect(jx - 9, MARK - 67, 5, 13);
        ctx!.beginPath();
        ctx!.arc(jx + 2, MARK - 59.5, 5.5, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx!.fill();
        ctx!.fillStyle = "#2b1a10";
        ctx!.fillRect(jx + 4, MARK - 66, 2, 2);
      }

      // Vännerna som följer med går bakom lärjungen.
      for (let v = 0; v < t.vanner; v++) {
        const x = t.px - 36 - v * 30;
        const drakt = v === 0 ? "#3f7a5a" : "#3d5a8a";
        const steg2 = t.igang ? Math.sin(t.tid * 16 + 1 + v) : 0.4;
        ctx!.strokeStyle = "#2f5a42";
        ctx!.lineWidth = 4;
        ctx!.lineCap = "round";
        ctx!.beginPath();
        ctx!.moveTo(x - 3, MARK - 12);
        ctx!.lineTo(x - 3 + steg2 * 7, MARK - 1);
        ctx!.moveTo(x + 3, MARK - 12);
        ctx!.lineTo(x + 3 - steg2 * 7, MARK - 1);
        ctx!.stroke();
        ctx!.fillStyle = drakt;
        ctx!.beginPath();
        ctx!.moveTo(x - 8, MARK - 50);
        ctx!.lineTo(x + 8, MARK - 50);
        ctx!.lineTo(x + 12, MARK - 8);
        ctx!.lineTo(x - 12, MARK - 8);
        ctx!.closePath();
        ctx!.fill();
        ctx!.fillStyle = "#b9845a";
        ctx!.beginPath();
        ctx!.arc(x + 1, MARK - 58, 7.5, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.fillStyle = "#6b3f22";
        ctx!.beginPath();
        ctx!.arc(x, MARK - 60, 7.8, Math.PI, Math.PI * 2);
        ctx!.fill();
      }

      // Lärjungen. Under fastan lyser och blinkar lärjungen.
      const fastar = t.tid < t.fastaTill;
      if (fastar) {
        const g = ctx!.createRadialGradient(t.px, MARK - t.py - 34, 4, t.px, MARK - t.py - 34, 52);
        g.addColorStop(0, "rgba(255,230,140,0.75)");
        g.addColorStop(1, "rgba(255,230,140,0)");
        ctx!.fillStyle = g;
        ctx!.fillRect(t.px - 52, MARK - t.py - 86, 104, 104);
      }
      const blinka = (t.tid < t.skadadTill && Math.floor(t.tid * 12) % 2 === 0) || (fastar && Math.floor(t.tid * 8) % 2 === 0);
      ctx!.globalAlpha = blinka && fastar ? 0.45 : 1;
      if (!blinka || fastar) {
        const x = t.px;
        const b = MARK - t.py;
        const duckar = (t.duckHall && t.py < 12) || t.tid < t.tjanaTill;
        const kropp = duckar ? 26 : 44;
        const gang = t.igang && t.py === 0 && t.lugn > 0.2 ? Math.sin(t.tid * 16) : 0.4;
        ctx!.strokeStyle = "#5b3b25";
        ctx!.lineWidth = 4;
        ctx!.lineCap = "round";
        ctx!.beginPath();
        ctx!.moveTo(x - 3, b - 12);
        ctx!.lineTo(x - 3 + gang * 8, b - 1);
        ctx!.moveTo(x + 3, b - 12);
        ctx!.lineTo(x + 3 - gang * 8, b - 1);
        ctx!.stroke();
        ctx!.fillStyle = "#8a5a35";
        ctx!.beginPath();
        ctx!.moveTo(x - 9, b - 10 - kropp);
        ctx!.lineTo(x + 9, b - 10 - kropp);
        ctx!.lineTo(x + 13, b - 8);
        ctx!.lineTo(x - 13, b - 8);
        ctx!.closePath();
        ctx!.fill();
        ctx!.fillStyle = "#c48b4c";
        ctx!.fillRect(x - 11, b - 10 - kropp * 0.45, 22, 4);
        const hy = b - 18 - kropp;
        ctx!.fillStyle = "#d4a274";
        ctx!.beginPath();
        ctx!.arc(x + 1, hy, 8, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.fillStyle = "#2f2219";
        ctx!.beginPath();
        ctx!.arc(x, hy - 2, 8.3, Math.PI, Math.PI * 2);
        ctx!.fill();
        ctx!.fillRect(x + 4, hy - 1, 2, 2);
      }
      ctx!.globalAlpha = 1;

      // Lovsång: noter svävar runt lärjungen.
      if (t.tid < t.lovsangTill) {
        ctx!.font = "18px system-ui, sans-serif";
        ctx!.textAlign = "center";
        ctx!.textBaseline = "middle";
        ctx!.fillStyle = "#fff3c4";
        for (let i = 0; i < 5; i++) {
          const v = t.tid * 2 + i * 1.3;
          ctx!.globalAlpha = 0.5 + 0.5 * Math.sin(v * 2);
          ctx!.fillText(i % 2 ? "♪" : "♫", t.px + Math.cos(v) * 44, MARK - t.py - 60 + Math.sin(v * 1.4) * 26);
        }
        ctx!.globalAlpha = 1;
      }

      // Mörker: bara ett sken runt lärjungen och framåt syns.
      if (t.morkerNiva > 0.02) {
        const cx = t.px + 90;
        const cy = MARK - 40;
        const morkt = ctx!.createRadialGradient(cx, cy, 70, cx, cy, 260);
        morkt.addColorStop(0, "rgba(4,5,18,0)");
        morkt.addColorStop(1, `rgba(4,5,18,${t.morkerNiva.toFixed(3)})`);
        ctx!.fillStyle = morkt;
        ctx!.fillRect(0, 0, W, H);
      }

      // Kraftmätare och adventsljus.
      ctx!.textAlign = "left";
      ctx!.font = "600 12px system-ui, sans-serif";
      ctx!.fillStyle = "#f4ead8";
      ctx!.fillText("Kraft", 14, 20);
      if (t.latt) {
        ctx!.font = "600 11px system-ui, sans-serif";
        ctx!.fillStyle = "#9fd8a8";
        ctx!.fillText("Lätt väg", 176, 20);
        ctx!.font = "600 12px system-ui, sans-serif";
        ctx!.fillStyle = "#f4ead8";
      }
      ctx!.fillStyle = "rgba(255,255,255,0.18)";
      ctx!.fillRect(56, 13, 110, 12);
      ctx!.fillStyle = t.kraft > 35 ? "#e9c46a" : "#e76f51";
      ctx!.fillRect(56, 13, (110 * t.kraft) / 100, 12);
      for (let i = 0; i < 4; i++) {
        const lx = 20 + i * 18;
        ctx!.fillStyle = "#7b4f9e";
        ctx!.fillRect(lx - 4, 38, 8, 18);
        if (i < t.ljus) {
          ctx!.fillStyle = "#ffd36b";
          ctx!.beginPath();
          ctx!.ellipse(lx, 32 + Math.sin(t.tid * 9 + i) * 0.6, 3, 5, 0, 0, Math.PI * 2);
          ctx!.fill();
        }
      }
      // Hur långt det är kvar till stallet.
      const bx = 100;
      const bw = Math.max(60, W - 230);
      ctx!.fillStyle = "rgba(255,255,255,0.18)";
      ctx!.fillRect(bx, 44, bw, 6);
      ctx!.fillStyle = "#e9c46a";
      ctx!.fillRect(bx, 44, (bw * steg(t.dist)) / MAL, 6);
      ctx!.textAlign = "left";
      ctx!.font = "600 12px system-ui, sans-serif";
      ctx!.fillStyle = "#f4ead8";
      ctx!.fillText(`${steg(t.dist)} / ${MAL} steg till stallet`, bx, 62);
      // Tydlig skylt på vägen medan sabbat, fasta eller väntan pågår.
      const status =
        t.tid < t.fastaTill
          ? { text: `🍽️ Fasta – inget kan stoppa dig · ${Math.ceil(t.fastaTill - t.tid)}`, farg: "rgba(150, 105, 20, 0.95)" }
          : t.tid < t.sabbatTill
            ? { text: `🛌 Sabbat – vila och ny kraft · ${Math.ceil(t.sabbatTill - t.tid)}`, farg: "rgba(40, 110, 125, 0.95)" }
            : t.tid < t.vantaTill
              ? { text: "❤️ Jesus väntar in dig", farg: "rgba(150, 50, 70, 0.95)" }
              : t.tid < t.lovsangTill
                ? { text: `🎶 Lovsång – ny kraft · ${Math.ceil(t.lovsangTill - t.tid)}`, farg: "rgba(90, 55, 130, 0.95)" }
                : t.morker === 1
                  ? { text: "🏮 Leta efter lyktan", farg: "rgba(60, 50, 30, 0.95)" }
                  : null;
      if (status) {
        ctx!.font = "700 15px system-ui, sans-serif";
        ctx!.textAlign = "center";
        ctx!.textBaseline = "middle";
        const bredd = ctx!.measureText(status.text).width + 28;
        const cy = MARK + 20;
        ctx!.fillStyle = status.farg;
        ctx!.beginPath();
        if ("roundRect" in ctx!) ctx!.roundRect(W / 2 - bredd / 2, cy - 15, bredd, 30, 15);
        else ctx!.rect(W / 2 - bredd / 2, cy - 15, bredd, 30);
        ctx!.fill();
        ctx!.fillStyle = "#ffffff";
        ctx!.fillText(status.text, W / 2, cy + 1);
      }
    }

    function slinga(nu: number) {
      const dt = Math.min(0.05, (nu - forra) / 1000);
      forra = nu;
      uppdatera(dt);
      rita();
      raf = requestAnimationFrame(slinga);
    }
    raf = requestAnimationFrame(slinga);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [visa, hamtaRakning]);

  // Pausläget stoppar spelet utan att nollställa det.
  useEffect(() => {
    s.current.igang = lage === "spelar";
  }, [lage]);

  useEffect(
    () => () => {
      if (meddelandeTimer.current) clearTimeout(meddelandeTimer.current);
    },
    [],
  );

  const knapp: CSSProperties = {
    flex: 1,
    padding: "16px 10px",
    borderRadius: 14,
    border: "none",
    fontSize: 17,
    fontWeight: 600,
    fontFamily: "var(--font-public-sans), sans-serif",
    cursor: "pointer",
    touchAction: "none",
    userSelect: "none",
    WebkitUserSelect: "none",
  };

  const overlagg: CSSProperties = {
    position: "absolute",
    inset: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    padding: 20,
    overflowY: "auto",
    background: "rgba(18, 23, 53, 0.72)",
    color: "#fbf6ea",
  };

  const storKnapp: CSSProperties = {
    marginTop: 14,
    background: "#e9c46a",
    color: "#2a2140",
    border: "none",
    borderRadius: 100,
    padding: "13px 30px",
    fontSize: 16,
    fontWeight: 700,
    fontFamily: "var(--font-public-sans), sans-serif",
    cursor: "pointer",
  };

  return (
    <div>
      <style>{`
        .spel-medd { font-size: 16px; }
        @media (max-width: 639px) { .spel-medd { font-size: 12.5px; } }
        @media (max-width: 360px) { .spel-medd { font-size: 11px; padding: 3px 9px !important; line-height: 1.25 !important; } }
        .spel-overlagg > :first-child { margin-top: auto !important; }
        .spel-overlagg > :last-child { margin-bottom: auto !important; }
        @media (max-width: 639px) {
          .spel-overlagg { padding: 12px !important; justify-content: flex-start !important; }
          .spel-overlagg h2 { font-size: 21px !important; margin-bottom: 4px !important; }
          .spel-overlagg p { font-size: 13.5px !important; }
          .spel-stor { margin-top: 8px !important; padding: 10px 24px !important; font-size: 15px !important; }
          .spel-dolj-mobil { display: none !important; }
          .spel-overlagg > .spel-dolj-mobil:first-child + * { margin-top: auto !important; }
        }
      `}</style>
      {rakning && rakning.spelare > 0 && (
        <p style={{ margin: "0 0 12px", textAlign: "center", fontSize: 15, color: "oklch(35% 0.02 290)" }}>
          🎮 <strong>{rakning.spelare}</strong> har testat spelet · ⭐ <strong>{rakning.framme}</strong> har kommit fram till stallet
        </p>
      )}
      <div ref={ramRef} style={{ position: "relative", borderRadius: 16, overflow: "hidden", background: "#121735", boxShadow: "0 10px 34px oklch(25% 0.04 290 / 0.25)" }}>
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            if (lage === "spelar") {
              e.preventDefault();
              hoppa();
            }
          }}
          style={{ display: "block", width: "100%", touchAction: "manipulation" }}
          aria-label="Spelplan: lärjungen följer Jesus mot stjärnan"
          role="img"
        />

        {lage === "spelar" && (
          <button
            type="button"
            onClick={() => setLage("paus")}
            aria-label="Pausa (Esc eller P)"
            style={{ position: "absolute", top: 8, right: 8, width: 38, height: 38, borderRadius: "50%", border: "1.5px solid rgba(255,255,255,0.45)", background: "rgba(18,23,53,0.55)", color: "#fbf6ea", fontSize: 15, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
          >
            ❚❚
          </button>
        )}

        {/* Meddelanden visas på vägen nedanför Jesus och lärjungen, så att fingrarna inte täcker dem. */}
        {meddelande && (lage === "spelar" || lage === "paus" || lage === "nedrakning") && (
          <div
            aria-live="polite"
            style={{ position: "absolute", left: "3%", right: "3%", top: `${(MEDD_TOPP / H) * 100}%`, bottom: "1.5%", display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}
          >
            <div
              className="spel-medd"
              style={{
                maxWidth: 640,
                maxHeight: "100%",
                overflow: "hidden",
                background:
                  meddelande.typ === "aj"
                    ? "rgba(120, 40, 40, 0.94)"
                    : meddelande.typ === "ljus"
                      ? "rgba(90, 55, 130, 0.95)"
                      : meddelande.typ === "tjana"
                        ? "rgba(150, 50, 70, 0.95)"
                        : meddelande.typ === "sabbat"
                          ? "rgba(40, 90, 110, 0.95)"
                          : meddelande.typ === "fasta"
                            ? "rgba(150, 105, 20, 0.95)"
                            : "rgba(255, 246, 220, 0.96)",
                color: meddelande.typ === "kraft" ? "#2a2140" : "#fbf6ea",
                borderRadius: 10,
                padding: "5px 12px",
                textAlign: "center",
                lineHeight: 1.3,
                boxShadow: "0 2px 10px rgba(0,0,0,0.25)",
              }}
            >
              <div style={{ fontWeight: 600 }}>{meddelande.text}</div>
              {meddelande.ref && <div style={{ fontSize: "0.86em", opacity: 0.85, marginTop: 1 }}>{meddelande.ref}</div>}
            </div>
          </div>
        )}

        {lage === "nedrakning" && (
          <div className="spel-overlagg" style={{ ...overlagg, background: "rgba(18, 23, 53, 0.35)" }}>
            <p aria-live="assertive" style={{ margin: 0, fontFamily: "var(--font-lora), serif", fontSize: 72, fontWeight: 500, textShadow: "0 2px 16px rgba(0,0,0,0.4)" }}>
              {nedrakning}
            </p>
          </div>
        )}

        {lage === "start" && (
          <div className="spel-overlagg" style={overlagg}>
            <p className="spel-dolj-mobil" style={{ margin: 0, fontSize: 12, letterSpacing: ".14em", textTransform: "uppercase", color: "#e9c46a", fontWeight: 600 }}>Ett adventsspel</p>
            <h2 style={{ fontFamily: "var(--font-lora), serif", fontSize: 30, fontWeight: 500, margin: "6px 0 8px" }}>Följ Jesus</h2>
            <p className="spel-dolj-mobil" style={{ margin: 0, maxWidth: 420, fontSize: 14.5, lineHeight: 1.5, opacity: 0.92 }}>
              Gå efter Jesus genom natten mot stjärnan och stallet, {MAL} steg bort. Hoppa över stenarna, ducka för molnen och hämta ny kraft i Bibeln 📖 och bönen 🙏.
            </p>
            <div role="group" aria-label="Välj väg" style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap", justifyContent: "center" }}>
              {[
                { v: false, text: "Vanlig väg" },
                { v: true, text: "Lätt väg 🧒" },
              ].map((o) => (
                <button
                  key={o.text}
                  type="button"
                  aria-pressed={latt === o.v}
                  onClick={() => valjLatt(o.v)}
                  style={{
                    background: latt === o.v ? "#fbf6ea" : "transparent",
                    color: latt === o.v ? "#2a2140" : "#fbf6ea",
                    border: "1.5px solid rgba(251,246,234,0.6)",
                    borderRadius: 100,
                    padding: "7px 16px",
                    fontSize: 14,
                    fontWeight: 600,
                    fontFamily: "var(--font-public-sans), sans-serif",
                    cursor: "pointer",
                  }}
                >
                  {o.text}
                </button>
              ))}
            </div>
            <p style={{ margin: "6px 0 0", fontSize: 12.5, opacity: 0.8 }}>{latt ? "Lugnare tempo och kraften räcker längre – bra för barn." : "Vägen blir svårare ju längre du går."}</p>
            <button type="button" onClick={() => starta()} className="spel-stor" style={storKnapp}>
              Börja gå
            </button>
          </div>
        )}

        {lage === "paus" && (
          <div className="spel-overlagg" style={overlagg}>
            <h2 style={{ fontFamily: "var(--font-lora), serif", fontSize: 26, fontWeight: 500, margin: "0 0 4px" }}>Paus</h2>
            <button type="button" onClick={fortsatt} className="spel-stor" style={storKnapp}>
              Fortsätt
            </button>
            <p style={{ margin: "10px 0 0", fontSize: 13, opacity: 0.75 }}>Pausa när som helst med ❚❚, Esc eller P</p>
          </div>
        )}

        {lage === "framme" && (
          <div className="spel-overlagg" style={{ ...overlagg, background: "linear-gradient(rgba(40, 26, 60, 0.88), rgba(40, 26, 60, 0.62) 65%, rgba(40, 26, 60, 0.25))" }}>
            <p style={{ margin: 0, fontSize: 30 }}>⭐</p>
            <h2 style={{ fontFamily: "var(--font-lora), serif", fontSize: 28, fontWeight: 500, margin: "4px 0 8px" }}>Du har kommit fram till stallet!</h2>
            <p style={{ margin: 0, maxWidth: 440, fontSize: 15, lineHeight: 1.5, opacity: 0.95 }}>
              ”I dag har en Frälsare fötts åt er i Davids stad. Han är Messias, Herren.” <span style={{ opacity: 0.75 }}>Luk 2:11</span>
            </p>
            <p style={{ margin: "10px 0 0", fontSize: 15 }}>
              <strong>{resultat.steg} steg</strong> · {resultat.ljus} av 4 adventsljus tända · God jul!
            </p>
            <button type="button" onClick={() => starta()} className="spel-stor" style={storKnapp}>
              Gå vägen igen
            </button>
            <div style={{ marginTop: 12 }}>
              <Dela ljus knappText="Dela att du kom fram" bild={{ steg: resultat.steg, framme: true }} text={`Jag följde Jesus hela vägen fram till stallet – ${resultat.steg} steg! ⭐ Klarar du det också?`} />
            </div>
          </div>
        )}

        {lage === "slut" && (
          <div className="spel-overlagg" style={overlagg}>
            <h2 style={{ fontFamily: "var(--font-lora), serif", fontSize: 26, fontWeight: 500, margin: "0 0 8px" }}>Kraften tog slut</h2>
            <p style={{ margin: "0 0 4px", fontSize: 15, opacity: 0.92 }}>Men Jesus väntar alltid på dig. Res dig och följ honom igen!</p>
            <p style={{ margin: "8px 0 0", fontSize: 15 }}>
              <strong>{resultat.steg} steg</strong> · {resultat.ljus} av 4 adventsljus tända
            </p>
            {basta > 0 && <p style={{ margin: "4px 0 0", fontSize: 13, opacity: 0.75 }}>Ditt bästa: {basta} steg</p>}
            {resultat.kontroll > 0 ? (
              <>
                <button type="button" onClick={() => starta(resultat.kontroll)} className="spel-stor" style={storKnapp}>
                  Fortsätt från {resultat.kontroll > LJUS.length ? "stjärnan" : LJUS[resultat.kontroll - 1].namn.toLowerCase()}
                </button>
                <button
                  type="button"
                  onClick={() => starta()}
                  style={{ marginTop: 10, background: "none", border: "none", color: "#fbf6ea", fontSize: 14, fontFamily: "var(--font-public-sans), sans-serif", textDecoration: "underline", cursor: "pointer", opacity: 0.85 }}
                >
                  Börja om från början
                </button>
              </>
            ) : (
              <button type="button" onClick={() => starta()} className="spel-stor" style={storKnapp}>
                Försök igen
              </button>
            )}
            <div style={{ marginTop: 12 }}>
              <Dela
                ljus
                knappText="Dela ditt resultat"
                bild={{ steg: resultat.steg, ljus: resultat.ljus }}
                text={`Jag följde Jesus ${resultat.steg} steg och tände ${resultat.ljus} av 4 adventsljus i adventsspelet Följ Jesus! 🌟 Klarar du hela vägen till stallet?`}
              />
            </div>
            <button
              type="button"
              onClick={() => valjLatt(!latt)}
              style={{ marginTop: 10, background: "none", border: "none", color: "#fbf6ea", fontSize: 13, fontFamily: "var(--font-public-sans), sans-serif", textDecoration: "underline", cursor: "pointer", opacity: 0.8 }}
            >
              {latt ? "Byt till vanlig väg" : "Byt till lätt väg 🧒"}
            </button>
          </div>
        )}
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            if (lage === "spelar") hoppa();
          }}
          onContextMenu={(e) => e.preventDefault()}
          disabled={lage !== "spelar"}
          style={{ ...knapp, background: "#2c2a5c", color: "#fbf6ea", opacity: lage === "spelar" ? 1 : 0.5 }}
        >
          ▲ Hoppa
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            // Fånga pekaren så att en tumme som glider utanför knappen inte släpper duckningen.
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {}
            satDucka(true);
          }}
          onPointerUp={() => satDucka(false)}
          onPointerCancel={() => satDucka(false)}
          onLostPointerCapture={() => satDucka(false)}
          onContextMenu={(e) => e.preventDefault()}
          disabled={lage !== "spelar"}
          style={{ ...knapp, background: "#e9e1f2", color: "#2c2a5c", opacity: lage === "spelar" ? 1 : 0.5 }}
        >
          ▼ Ducka
        </button>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
        <button
          type="button"
          onClick={vaxlaMusik}
          aria-pressed={musikPa}
          style={{
            background: musikPa ? "#2c2a5c" : "white",
            color: musikPa ? "#fbf6ea" : "#2c2a5c",
            border: "1.5px solid #cfc6dc",
            borderRadius: 100,
            padding: "8px 18px",
            fontSize: 14,
            fontWeight: 600,
            fontFamily: "var(--font-public-sans), sans-serif",
            cursor: "pointer",
          }}
        >
          {musikPa ? "🔊 Stäng av musiken" : "🎵 Spela musik"}
        </button>
        <span style={{ fontSize: 12.5, color: "oklch(45% 0.015 50)" }}>Stilla natt (Franz Gruber, 1818)</span>
      </div>
      <div style={{ marginTop: 14 }}>
        <Dela knappText="Dela spelet" text="Testa adventsspelet Följ Jesus från Centrumkyrkan Malmö! 🌟 Klarar du hela vägen fram till stallet?" />
      </div>
    </div>
  );
}
