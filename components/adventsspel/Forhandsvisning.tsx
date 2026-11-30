"use client";

import { useEffect, useState } from "react";
import Spel from "@/components/adventsspel/Spel";

// Visas innan spelet öppnar. Testare kan öppna spelet med ett lösenord;
// det kommer ihåg att man har låst upp på den här telefonen/datorn.
const NYCKEL = "centrumkyrkan-adventsspel-testare";

export default function Forhandsvisning() {
  const [upplast, setUpplast] = useState(false);
  const [visaFalt, setVisaFalt] = useState(false);
  const [losen, setLosen] = useState("");
  const [fel, setFel] = useState("");

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage finns bara i webbläsaren
      if (localStorage.getItem(NYCKEL) === "1") setUpplast(true);
    } catch {}
  }, []);

  async function las(e: React.FormEvent) {
    e.preventDefault();
    setFel("");
    const res = await fetch("/api/adventsspel/losen", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ losen }) }).catch(() => null);
    if (res?.ok) {
      try {
        localStorage.setItem(NYCKEL, "1");
      } catch {}
      setUpplast(true);
    } else setFel("Fel lösenord.");
  }

  if (upplast) return <Spel />;

  return (
    <div style={{ background: "#1b1f45", color: "#fbf6ea", borderRadius: 16, overflow: "hidden", boxShadow: "0 10px 34px oklch(25% 0.04 290 / 0.25)", textAlign: "center" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/adventsspel-card.jpg" alt="Lärjungen följer Jesus genom adventsnatten mot stjärnan" width={1200} height={675} style={{ width: "100%", height: "auto", display: "block" }} />
      <div style={{ padding: "26px 22px 26px" }}>
        <p style={{ margin: 0, fontSize: 30 }}>⭐</p>
        <h2 style={{ fontFamily: "var(--font-lora), serif", fontSize: 28, fontWeight: 500, margin: "6px 0 10px" }}>Spelet öppnar tisdag 1 december kl 08</h2>
        <p style={{ margin: "0 auto", maxWidth: 480, fontSize: 15.5, lineHeight: 1.55, opacity: 0.92 }}>
          Vi tänder första ljuset i spelet på tisdag morgon. Välkommen tillbaka då – och bjud gärna med en vän!
        </p>
        {visaFalt ? (
          <form onSubmit={las} style={{ marginTop: 18, display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
            <label htmlFor="losen" style={{ position: "absolute", left: -9999 }}>
              Lösenord
            </label>
            <input
              id="losen"
              type="password"
              value={losen}
              onChange={(e) => setLosen(e.target.value)}
              placeholder="Lösenord"
              autoFocus
              style={{ border: "1.5px solid rgba(255,255,255,0.4)", background: "rgba(255,255,255,0.1)", color: "#fbf6ea", borderRadius: 100, padding: "9px 16px", fontSize: 15, width: 180 }}
            />
            <button type="submit" style={{ background: "#e9c46a", color: "#2a2140", border: "none", borderRadius: 100, padding: "9px 20px", fontSize: 15, fontWeight: 700, cursor: "pointer" }}>
              Öppna
            </button>
            {fel && <p style={{ flexBasis: "100%", margin: "4px 0 0", fontSize: 14, color: "#ffb4a8" }}>{fel}</p>}
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setVisaFalt(true)}
            style={{ marginTop: 16, background: "none", border: "none", color: "#fbf6ea", opacity: 0.75, fontSize: 13.5, textDecoration: "underline", cursor: "pointer", fontFamily: "var(--font-public-sans), sans-serif" }}
          >
            Jag har lösenord
          </button>
        )}
      </div>
    </div>
  );
}
