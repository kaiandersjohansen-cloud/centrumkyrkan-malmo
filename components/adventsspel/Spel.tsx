"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

// "Följ Jesus" – ett enkelt adventsspel. Lärjungen följer Jesus genom natten mot
// stjärnan. Hoppa över stenar, ducka för moln och hämta ny kraft i Bibeln och bönen.
// All spellogik ligger i en ref som uppdateras i requestAnimationFrame; React-state
// används bara för det som visas runt spelet (start, meddelanden, slut).

const H = 320; // logisk höjd, bredden anpassas efter skärmen
const MARK = H - 58; // markens y-koordinat
const STA = 66; // lärjungens höjd stående
const DUCK = 40; // lärjungens höjd duckande
const HOPP = 790;
const GRAVITATION = 2300;
const BASTA_KEY = "centrumkyrkan-adventsspel-basta";

const LJUS = [
  { steg: 200, namn: "Hoppets ljus" },
  { steg: 450, namn: "Fridens ljus" },
  { steg: 750, namn: "Glädjens ljus" },
  { steg: 1100, namn: "Kärlekens ljus" },
];

const STENAR = ["Tvivel", "Stolthet", "Avund", "Bitterhet", "Lathet"];
const MOLN = ["Oro", "Stress", "Rädsla", "Ensamhet", "Skam"];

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

type Hinder = { typ: "sten" | "moln"; x: number; w: number; h: number; ord: string };
type Gava = { typ: "bibel" | "bon"; x: number; y: number };
type Stjarna = { x: number; y: number; r: number; fas: number };

type Tillstand = {
  W: number;
  px: number;
  fart: number;
  dist: number;
  kraft: number;
  py: number;
  vy: number;
  ducka: boolean;
  skadadTill: number;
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

type Meddelande = { text: string; ref?: string; typ: "ljus" | "kraft" | "aj" };

function slump<T>(lista: T[]): T {
  return lista[Math.floor(Math.random() * lista.length)];
}

function nyttTillstand(W: number): Tillstand {
  const px = Math.min(W * 0.22, 150);
  return {
    W,
    px,
    fart: 240,
    dist: 0,
    kraft: 100,
    py: 0,
    vy: 0,
    ducka: false,
    skadadTill: 0,
    tid: 0,
    hinder: [],
    gavor: [],
    nastaHinder: W + 120,
    nastaGava: W + 520,
    ljus: 0,
    jesusX: px + 120,
    stjarnor: Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random() * 0.62, r: Math.random() * 1.3 + 0.3, fas: Math.random() * 6.3 })),
    igang: false,
  };
}

const steg = (dist: number) => Math.floor(dist / 20);

export default function Spel() {
  const ramRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const s = useRef<Tillstand>(nyttTillstand(720));
  const [lage, setLage] = useState<"start" | "spelar" | "paus" | "slut">("start");
  const [meddelande, setMeddelande] = useState<Meddelande | null>(null);
  const [resultat, setResultat] = useState({ steg: 0, ljus: 0 });
  const [basta, setBasta] = useState(0);
  const meddelandeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage finns bara i webbläsaren
      setBasta(Number(localStorage.getItem(BASTA_KEY)) || 0);
    } catch {}
  }, []);

  const visa = useCallback((m: Meddelande, ms = 2600) => {
    setMeddelande(m);
    if (meddelandeTimer.current) clearTimeout(meddelandeTimer.current);
    meddelandeTimer.current = setTimeout(() => setMeddelande(null), ms);
  }, []);

  const starta = useCallback(() => {
    s.current = { ...nyttTillstand(s.current.W), igang: true };
    setMeddelande(null);
    setLage("spelar");
  }, []);

  const hoppa = useCallback(() => {
    const t = s.current;
    if (!t.igang) return;
    if (t.py <= 0.5) {
      t.vy = HOPP;
      t.ducka = false;
    }
  }, []);

  const satDucka = useCallback((pa: boolean) => {
    s.current.ducka = pa;
  }, []);

  // Tangentbord: mellanslag/pil upp för att hoppa, pil ner för att ducka.
  useEffect(() => {
    function ned(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        if (lage === "start" || lage === "slut") starta();
        else if (lage === "paus") setLage("spelar");
        else hoppa();
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        e.preventDefault();
        satDucka(true);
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
  }, [lage, starta, hoppa, satDucka]);

  // Pausa när fliken göms.
  useEffect(() => {
    function synlighet() {
      if (document.hidden) setLage((l) => (l === "spelar" ? "paus" : l));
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
      const cssH = cssW < 640 ? Math.round(cssW * 0.9) : Math.round(Math.min(cssW * 0.46, 440));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.height = `${cssH}px`;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      skala = cssH / H;
      ctx.setTransform(skala * dpr, 0, 0, skala * dpr, 0, 0);
      const W = cssW / skala;
      const t = s.current;
      t.W = W;
      t.px = Math.min(W * 0.22, 150);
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

      t.fart = Math.min(240 + t.dist * 0.011, 560);
      const dx = t.fart * dt;
      t.dist += dx;

      // Lärjungen: hopp, gravitation och snabbare fall om man duckar i luften.
      t.vy -= (GRAVITATION + (t.ducka && t.py > 0 ? 2600 : 0)) * dt;
      t.py = Math.max(0, t.py + t.vy * dt);
      if (t.py === 0) t.vy = 0;

      // Kraften tar långsamt slut, så man behöver hämta ny.
      t.kraft = Math.max(0, t.kraft - (2.4 + t.fart / 400) * dt);

      // Nya hinder och gåvor.
      for (const h of t.hinder) h.x -= dx;
      for (const g of t.gavor) g.x -= dx;
      t.hinder = t.hinder.filter((h) => h.x + h.w > -40);
      t.gavor = t.gavor.filter((g) => g.x > -40);
      t.nastaHinder -= dx;
      t.nastaGava -= dx;

      if (t.nastaHinder <= t.W && t.gavor.some((g) => Math.abs(g.x - (t.W + 20)) < 110)) t.nastaHinder += 120;
      if (t.nastaHinder <= t.W) {
        const moln = t.dist > 2400 && Math.random() < 0.38;
        if (moln) t.hinder.push({ typ: "moln", x: t.W + 20, w: 74, h: 36, ord: slump(MOLN) });
        else {
          const w = 30 + Math.random() * 18;
          t.hinder.push({ typ: "sten", x: t.W + 20, w, h: 24 + Math.random() * 18, ord: slump(STENAR) });
        }
        t.nastaHinder = t.W + 170 + (0.9 + Math.random() * 0.9) * t.fart;
      }
      if (t.nastaGava <= t.W) {
        const nara = t.hinder.some((h) => Math.abs(h.x - (t.W + 20)) < 110);
        if (!nara) t.gavor.push({ typ: Math.random() < 0.5 ? "bibel" : "bon", x: t.W + 20, y: Math.random() < 0.45 ? MARK - 118 : MARK - 28 });
        t.nastaGava = t.W + (3.2 + Math.random() * 2.6) * t.fart;
      }

      // Krockar.
      const hojd = t.ducka && t.py === 0 ? DUCK : STA;
      const botten = MARK - t.py;
      const topp = botten - hojd;
      const vanster = t.px - 12;
      const hoger = t.px + 12;
      if (t.tid > t.skadadTill) {
        for (const h of t.hinder) {
          const hTopp = h.typ === "sten" ? MARK - h.h : MARK - 50 - h.h;
          const hBotten = h.typ === "sten" ? MARK : MARK - 50;
          if (hoger > h.x + 4 && vanster < h.x + h.w - 4 && botten > hTopp + 3 && topp < hBotten - 3) {
            t.kraft = Math.max(0, t.kraft - 28);
            t.skadadTill = t.tid + 1.2;
            visa({ text: h.typ === "sten" ? `Du snubblade på ${h.ord.toLowerCase()}.` : `${h.ord} tog kraft.`, ref: "Hämta ny kraft i Bibeln och bönen!", typ: "aj" }, 2200);
            break;
          }
        }
      }
      t.gavor = t.gavor.filter((g) => {
        if (Math.abs(g.x - t.px) < 26 && g.y > topp - 22 && g.y < botten + 10) {
          t.kraft = Math.min(100, t.kraft + 24);
          const ord = g.typ === "bibel" ? slump(BIBELORD) : slump(BONER);
          visa({ text: ord.text, ref: ord.ref, typ: "kraft" }, 3200);
          return false;
        }
        return true;
      });

      // Adventsljusen tänds längs vägen.
      const nu = steg(t.dist);
      if (t.ljus < LJUS.length && nu >= LJUS[t.ljus].steg) {
        t.ljus += 1;
        const sista = t.ljus === LJUS.length;
        visa({ text: sista ? "Alla fyra ljusen brinner – julen är nära!" : `${LJUS[t.ljus - 1].namn} är tänt!`, ref: `${t.ljus} av 4 adventsljus`, typ: "ljus" }, 3200);
      }

      // Jesus går före. Med lite kraft halkar lärjungen efter.
      const mal = t.px + 120 + (1 - t.kraft / 100) * t.W * 0.5;
      t.jesusX += (mal - t.jesusX) * Math.min(1, dt * 1.6);

      if (t.kraft <= 0) {
        t.igang = false;
        const resultatSteg = steg(t.dist);
        setResultat({ steg: resultatSteg, ljus: t.ljus });
        setBasta((b) => {
          const ny = Math.max(b, resultatSteg);
          try {
            localStorage.setItem(BASTA_KEY, String(ny));
          } catch {}
          return ny;
        });
        setMeddelande(null);
        setLage("slut");
      }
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

      for (const st of t.stjarnor) {
        ctx!.globalAlpha = 0.45 + 0.4 * Math.sin(t.tid * 1.6 + st.fas);
        ctx!.fillStyle = "#fffbe8";
        ctx!.beginPath();
        ctx!.arc(st.x * W, st.y * H, st.r, 0, Math.PI * 2);
        ctx!.fill();
      }
      ctx!.globalAlpha = 1;

      // Betlehemsstjärnan.
      const sx = W - 70;
      const sy = 54;
      const glod = ctx!.createRadialGradient(sx, sy, 0, sx, sy, 60);
      glod.addColorStop(0, "rgba(255,240,190,0.55)");
      glod.addColorStop(1, "rgba(255,240,190,0)");
      ctx!.fillStyle = glod;
      ctx!.fillRect(sx - 60, sy - 60, 120, 120);
      ctx!.fillStyle = "#fff6d6";
      ctx!.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? (i % 4 === 0 ? 22 : 14) : 3.5;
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

      // Gåvor: Bibeln och bönen.
      ctx!.textAlign = "center";
      ctx!.textBaseline = "middle";
      for (const g of t.gavor) {
        const gy = g.y + Math.sin(t.tid * 4 + g.x / 40) * 3;
        const ljus = ctx!.createRadialGradient(g.x, gy, 0, g.x, gy, 26);
        ljus.addColorStop(0, "rgba(255,236,170,0.6)");
        ljus.addColorStop(1, "rgba(255,236,170,0)");
        ctx!.fillStyle = ljus;
        ctx!.fillRect(g.x - 26, gy - 26, 52, 52);
        ctx!.font = "24px system-ui, sans-serif";
        ctx!.fillText(g.typ === "bibel" ? "📖" : "🙏", g.x, gy);
      }

      // Hinder.
      for (const h of t.hinder) {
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
          ctx!.font = "600 11px system-ui, sans-serif";
          ctx!.fillStyle = "#f4ead8";
          ctx!.fillText(h.ord, h.x + h.w / 2, MARK - h.h - 10);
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
          ctx!.font = "600 11px system-ui, sans-serif";
          ctx!.fillStyle = "#f4ead8";
          ctx!.fillText(h.ord, h.x + h.w / 2, cy + 4);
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

      // Lärjungen.
      const blinka = t.tid < t.skadadTill && Math.floor(t.tid * 12) % 2 === 0;
      if (!blinka) {
        const x = t.px;
        const b = MARK - t.py;
        const duckar = t.ducka && t.py === 0;
        const kropp = duckar ? 26 : 44;
        const gang = t.igang && t.py === 0 ? Math.sin(t.tid * 16) : 0.4;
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

      // Kraftmätare och adventsljus.
      ctx!.textAlign = "left";
      ctx!.font = "600 12px system-ui, sans-serif";
      ctx!.fillStyle = "#f4ead8";
      ctx!.fillText("Kraft", 14, 20);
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
      ctx!.textAlign = "right";
      ctx!.fillStyle = "#f4ead8";
      ctx!.font = "600 13px system-ui, sans-serif";
      ctx!.fillText(`${steg(t.dist)} steg`, W - 108, 20);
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
  }, [visa]);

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

        {meddelande && lage === "spelar" && (
          <div
            aria-live="polite"
            style={{
              position: "absolute",
              left: "50%",
              top: 64,
              transform: "translateX(-50%)",
              width: "min(88%, 460px)",
              background: meddelande.typ === "aj" ? "rgba(120, 40, 40, 0.88)" : meddelande.typ === "ljus" ? "rgba(90, 55, 130, 0.92)" : "rgba(255, 248, 228, 0.94)",
              color: meddelande.typ === "kraft" ? "#2a2140" : "#fbf6ea",
              borderRadius: 12,
              padding: "9px 14px",
              textAlign: "center",
              fontSize: 14,
              lineHeight: 1.4,
              pointerEvents: "none",
            }}
          >
            <div style={{ fontWeight: 600 }}>{meddelande.text}</div>
            {meddelande.ref && <div style={{ fontSize: 12, opacity: 0.8, marginTop: 2 }}>{meddelande.ref}</div>}
          </div>
        )}

        {lage === "start" && (
          <div style={overlagg}>
            <p style={{ margin: 0, fontSize: 12, letterSpacing: ".14em", textTransform: "uppercase", color: "#e9c46a", fontWeight: 600 }}>Ett adventsspel</p>
            <h2 style={{ fontFamily: "var(--font-lora), serif", fontSize: 30, fontWeight: 500, margin: "6px 0 8px" }}>Följ Jesus</h2>
            <p style={{ margin: 0, maxWidth: 420, fontSize: 14.5, lineHeight: 1.5, opacity: 0.92 }}>
              Gå efter Jesus genom natten mot stjärnan. Hoppa över stenarna, ducka för molnen och hämta ny kraft i Bibeln 📖 och bönen 🙏.
            </p>
            <button type="button" onClick={starta} style={storKnapp}>
              Börja gå
            </button>
          </div>
        )}

        {lage === "paus" && (
          <div style={overlagg}>
            <h2 style={{ fontFamily: "var(--font-lora), serif", fontSize: 26, fontWeight: 500, margin: "0 0 4px" }}>Paus</h2>
            <button type="button" onClick={() => setLage("spelar")} style={storKnapp}>
              Fortsätt
            </button>
          </div>
        )}

        {lage === "slut" && (
          <div style={overlagg}>
            <h2 style={{ fontFamily: "var(--font-lora), serif", fontSize: 26, fontWeight: 500, margin: "0 0 8px" }}>Kraften tog slut</h2>
            <p style={{ margin: "0 0 4px", fontSize: 15, opacity: 0.92 }}>Men Jesus väntar alltid på dig. Res dig och följ honom igen!</p>
            <p style={{ margin: "8px 0 0", fontSize: 15 }}>
              <strong>{resultat.steg} steg</strong> · {resultat.ljus} av 4 adventsljus tända
            </p>
            {basta > 0 && <p style={{ margin: "4px 0 0", fontSize: 13, opacity: 0.75 }}>Ditt bästa: {basta} steg</p>}
            <button type="button" onClick={starta} style={storKnapp}>
              Försök igen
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
            satDucka(true);
          }}
          onPointerUp={() => satDucka(false)}
          onPointerLeave={() => satDucka(false)}
          onPointerCancel={() => satDucka(false)}
          onContextMenu={(e) => e.preventDefault()}
          disabled={lage !== "spelar"}
          style={{ ...knapp, background: "#e9e1f2", color: "#2c2a5c", opacity: lage === "spelar" ? 1 : 0.5 }}
        >
          ▼ Ducka
        </button>
      </div>
    </div>
  );
}
