"use client";

import { useState, type CSSProperties } from "react";

// Dela adventsspelet. På mobilen öppnas telefonens egen delningsmeny (Messenger,
// Facebook, sms m.m.); på datorn visas knappar för Facebook, WhatsApp, e-post
// och att kopiera länken.
export default function Dela({ text, knappText = "Dela", ljus = false }: { text: string; knappText?: string; ljus?: boolean }) {
  const [meny, setMeny] = useState(false);
  const [kopierat, setKopierat] = useState(false);

  const url = () => `${window.location.origin}/adventsspel`;

  async function dela() {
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
      <button type="button" onClick={dela} style={knapp} aria-expanded={meny}>
        📣 {knappText}
      </button>
      {meny && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center" }}>
          <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url())}`} target="_blank" rel="noopener noreferrer" style={liten}>
            Facebook
          </a>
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
