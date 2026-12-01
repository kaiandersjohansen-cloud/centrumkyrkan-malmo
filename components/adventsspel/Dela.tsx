"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { skapaStorybild } from "@/components/adventsspel/storybild";
import { skicka } from "@/components/adventsspel/statistik";

// Dela adventsspelet. På mobilen öppnas telefonens egen delningsmeny (Messenger,
// sms m.m.); på datorn visas knappar för WhatsApp, e-post och att kopiera länken.
// Facebook har en egen knapp: Facebook-appen tar inte emot förifylld text via
// telefonens delningsmeny och slänger då ofta länken också, så inlägget blir tomt.
// Facebooks egen delningssida tar bara emot länken och visar förhandsbilden.
export default function Dela({
  text,
  knappText = "Dela",
  ljus = false,
  bild = {},
}: {
  text: string;
  knappText?: string;
  ljus?: boolean;
  bild?: { steg?: number; ljus?: number; framme?: boolean };
}) {
  const [meny, setMeny] = useState(false);
  const [kopierat, setKopierat] = useState(false);
  const [bildInfo, setBildInfo] = useState("");
  const [fardigBild, setFardigBild] = useState<Blob | null>(null);
  const { steg, ljus: antalLjus, framme } = bild;

  // Bilden skapas i förväg, så att delningen kan starta direkt när man trycker
  // (Safari på iPhone kräver det).
  useEffect(() => {
    let aktiv = true;
    skapaStorybild({ steg, ljus: antalLjus, framme })
      .then((b) => aktiv && setFardigBild(b))
      .catch(() => {});
    return () => {
      aktiv = false;
    };
  }, [steg, antalLjus, framme]);

  // Instagram-storyn tar bara emot bilder, så vi delar en bild av resultatet.
  // Länken kopieras samtidigt så att den kan klistras in i en länkdekal.
  async function delaBild() {
    setBildInfo("");
    skicka("dela");
    navigator.clipboard?.writeText(url()).catch(() => {});
    try {
      const blob = fardigBild ?? (await skapaStorybild({ steg, ljus: antalLjus, framme }));
      const fil = new File([blob], "folj-jesus.png", { type: "image/png" });
      if (typeof navigator.canShare === "function" && navigator.canShare({ files: [fil] })) {
        try {
          await navigator.share({ files: [fil] });
          setBildInfo("Tips: länken är kopierad – lägg till den i storyn med en länkdekal.");
        } catch (e) {
          if (!(e instanceof DOMException && e.name === "AbortError")) throw e;
        }
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "folj-jesus.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      setBildInfo("Bilden är sparad. Länken är kopierad – lägg till den med en länkdekal.");
    } catch {
      setBildInfo("Det gick inte att skapa bilden.");
    }
  }

  const url = () => `${window.location.origin}/adventsspel`;

  async function dela() {
    skicka("dela");
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Följ Jesus – ett adventsspel", text, url: url() });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    setMeny((m) => !m);
  }

  async function kopiera() {
    try {
      await navigator.clipboard.writeText(`${text} ${url()}`);
      setKopierat(true);
      setTimeout(() => setKopierat(false), 2000);
    } catch {}
  }

  const knapp: CSSProperties = {
    background: ljus ? "rgba(255,255,255,0.14)" : "white",
    color: ljus ? "#fbf6ea" : "#2c2a5c",
    border: ljus ? "1.5px solid rgba(255,255,255,0.45)" : "1.5px solid #cfc6dc",
    borderRadius: 100,
    padding: "8px 18px",
    fontSize: 14,
    fontWeight: 600,
    fontFamily: "var(--font-public-sans), sans-serif",
    cursor: "pointer",
    textDecoration: "none",
    display: "inline-block",
  };
  const liten: CSSProperties = { ...knapp, padding: "6px 13px", fontSize: 13 };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
        <button type="button" onClick={dela} style={knapp} aria-expanded={meny}>
          📣 {knappText}
        </button>
        <a
          href="https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fwww.centrumkyrkanmalmo.se%2Fadventsspel"
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => skicka("dela")}
          style={knapp}
        >
          Facebook
        </a>
        <button type="button" onClick={delaBild} style={knapp}>
          📸 Dela som bild
        </button>
      </div>
      {bildInfo && <p style={{ margin: 0, fontSize: 12.5, maxWidth: 320, textAlign: "center", color: ljus ? "#fbf6ea" : "oklch(45% 0.015 50)" }}>{bildInfo}</p>}
      {meny && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center" }}>
          <a href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url()}`)}`} target="_blank" rel="noopener noreferrer" style={liten}>
            WhatsApp
          </a>
          <a href={`mailto:?subject=${encodeURIComponent("Följ Jesus – ett adventsspel")}&body=${encodeURIComponent(`${text} ${url()}`)}`} style={liten}>
            E-post
          </a>
          <button type="button" onClick={kopiera} style={liten}>
            {kopierat ? "Kopierat!" : "Kopiera länk"}
          </button>
        </div>
      )}
    </div>
  );
}
