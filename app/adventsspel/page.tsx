import type { Metadata } from "next";
import Link from "next/link";
import { OG_BILDER, sidMetadata } from "@/lib/metadata";
import Spel from "@/components/adventsspel/Spel";
import Forhandsvisning from "@/components/adventsspel/Forhandsvisning";
import { ADVENTSSPEL_START, isExpired } from "@/lib/dates";

// Sidan byggs om varje minut så att spelet öppnar av sig självt 1 december kl 08.
export const revalidate = 60;

export const metadata: Metadata = sidMetadata({
  title: "Följ Jesus – ett adventsspel – Centrumkyrkan Malmö",
  description: "Följ Jesus genom natten mot stjärnan. Hoppa över stenarna, ducka för molnen och hämta ny kraft i Bibeln och bönen.",
  path: "/adventsspel",
  image: OG_BILDER.adventsspel,
  index: false,
});

const text = "oklch(22% 0.015 50)";
const dampad = "oklch(45% 0.015 50)";
const lila = "oklch(45% 0.1 300)";

export default function AdventsspelPage() {
  const oppet = isExpired(ADVENTSSPEL_START);
  return (
    <main style={{ minHeight: "100vh", background: "oklch(96.5% 0.01 95)", color: text, fontFamily: "var(--font-public-sans), sans-serif", padding: "24px 16px 48px" }}>
      <div style={{ maxWidth: 980, margin: "0 auto" }}>
        <Link href="/" style={{ fontSize: 13.5, fontWeight: 500, color: dampad }}>
          ← Till hemsidan
        </Link>

        <header style={{ textAlign: "center", margin: "18px 0 22px" }}>
          <p style={{ fontSize: 12, fontWeight: 600, letterSpacing: ".14em", textTransform: "uppercase", color: lila, margin: "0 0 6px" }}>Centrumkyrkan Malmö · Advent</p>
          <h1 style={{ fontFamily: "var(--font-lora), serif", fontSize: "clamp(32px, 6vw, 46px)", fontWeight: 500, margin: "0 0 8px" }}>Följ Jesus</h1>
          <p style={{ fontSize: 15.5, color: dampad, margin: "0 auto", maxWidth: 560, lineHeight: 1.55 }}>
            Följ Jesus genom adventsnatten mot stjärnan. Klarar du hela vägen fram till stallet – 7777 steg bort?
          </p>
        </header>

        {oppet ? <Spel /> : <Forhandsvisning />}

        <section style={{ maxWidth: 620, margin: "28px auto 0", fontSize: 15, lineHeight: 1.6, color: dampad }}>
          <h2 style={{ fontFamily: "var(--font-lora), serif", fontSize: 20, fontWeight: 500, color: text, margin: "0 0 8px" }}>Så spelar du</h2>
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            <li>
              <strong style={{ color: text }}>Hoppa</strong> över stenar som otro och stolthet: tryck på spelet, ▲ Hoppa eller mellanslag.
            </li>
            <li>
              <strong style={{ color: text }}>Ducka</strong> för moln som oro och stress: håll in ▼ Ducka eller pil ner.
            </li>
            <li>
              <strong style={{ color: text }}>Hämta ny kraft</strong> i Bibeln 📖 och bönen 🙏. Med lite kraft halkar du efter Jesus.
            </li>
            <li>
              <strong style={{ color: text }}>Sabbat</strong> 🛌 ger dubbel kraft, och allt lugnar ner sig en stund.
            </li>
            <li>
              <strong style={{ color: text }}>Fasta</strong> 🍽️ gör att du lyser och blinkar – en stund kan inget stoppa dig.
            </li>
            <li>
              <strong style={{ color: text }}>Stanna och hjälp</strong> 🤲 den som sitter vid vägen genom att ducka. Då väntar Jesus in dig, så att du kommer i kapp.
            </li>
            <li>
              <strong style={{ color: text }}>Längs vägen</strong> möter du herdarna 🐑 (hoppa över fåren), ett mörkt stycke där en lykta 🏮 lyser upp vägen, änglarna 👼 (hoppa upp till ängeln för lovsång och ny kraft) och en vän 👋 som du kan bjuda med genom att hoppa – då räcker kraften längre.
            </li>
            <li>
              <strong style={{ color: text }}>Julgudstjänst</strong> ⛪ – efter fjärde ljuset kommer en kyrka. Hoppa när du är där, så fylls all kraft på och du går nära Jesus resten av vägen. Missar du den kommer en till.
            </li>
            <li>
              Ju längre du går, desto svårare blir vägen. De fyra adventsljusen tänds längs vägen, och vid 7000 steg syns stjärnan. Där kan du fortsätta från om kraften tar slut. Efter 7777 steg kommer du fram till stallet.
            </li>
            <li>Pausa när som helst med ❚❚ uppe till höger, Esc eller P.</li>
            <li>
              <strong style={{ color: text }}>Lätt väg</strong> 🧒 – välj den på startskärmen för lugnare tempo och kraft som räcker längre. Bra för barn!
            </li>
          </ul>
          <p style={{ margin: "18px 0 0", fontSize: 13 }}>
            <Link href="/#verktyg" style={{ color: dampad, borderBottom: "1px solid oklch(89% 0.008 80)" }}>
              Andra digitala verktyg
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
