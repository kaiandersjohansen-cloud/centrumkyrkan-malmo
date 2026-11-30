"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";

// Statistik för adventsspelet. Kräver samma kod som för att hantera bönerummet.

type Svar = {
  totalt: Record<string, number>;
  unika: Record<string, number>;
  lattUnika?: Record<string, number>;
  perDag: { dag: string; antal: Record<string, number>; unika: Record<string, number> }[];
};

const RADER: { nyckel: string; namn: string }[] = [
  { nyckel: "oppna", namn: "Öppnat spelet" },
  { nyckel: "start", namn: "Börjat spela" },
  { nyckel: "ljus1", namn: "Tänt hoppets ljus (1500 steg)" },
  { nyckel: "ljus2", namn: "Tänt fridens ljus (3000 steg)" },
  { nyckel: "ljus3", namn: "Tänt glädjens ljus (4500 steg)" },
  { nyckel: "ljus4", namn: "Tänt kärlekens ljus (6000 steg)" },
  { nyckel: "framme", namn: "Kommit fram till stallet" },
  { nyckel: "dela", namn: "Delat spelet" },
];

const text = "oklch(22% 0.015 50)";
const dampad = "oklch(45% 0.015 50)";
const linje = "oklch(88% 0.006 80)";
const cell: CSSProperties = { padding: "9px 14px", borderBottom: `1px solid ${linje}`, textAlign: "left", fontSize: 14 };
const tal: CSSProperties = { ...cell, textAlign: "right", fontVariantNumeric: "tabular-nums" };
const rubrikCell: CSSProperties = { ...cell, background: "oklch(95% 0.006 80)", fontWeight: 600, fontSize: 13 };

export default function Statistik() {
  const [kod, setKod] = useState("");
  const [data, setData] = useState<Svar | null>(null);
  const [fel, setFel] = useState("");
  const [laddar, setLaddar] = useState(false);
  const [nollRedo, setNollRedo] = useState(false);
  const [nollstalld, setNollstalld] = useState(false);

  async function hamta(e?: React.FormEvent, atgard?: "nollstall") {
    e?.preventDefault();
    setLaddar(true);
    setFel("");
    const res = await fetch("/api/adventsspel/statistik", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kod, atgard }) }).catch(() => null);
    if (atgard === "nollstall" && res?.ok) setNollstalld(true);
    setLaddar(false);
    if (res?.ok) setData(await res.json());
    else setFel(res?.status === 401 ? "Fel kod." : "Det gick inte att hämta statistiken.");
  }

  const tabell: CSSProperties = { width: "100%", borderCollapse: "collapse", border: `1px solid ${linje}`, background: "white" };

  return (
    <main style={{ minHeight: "100vh", background: "oklch(97.5% 0.006 90)", color: text, fontFamily: "Arial, var(--font-public-sans), sans-serif", lineHeight: 1.15, padding: "28px 16px 56px" }}>
      <div style={{ maxWidth: 760, margin: "0 auto" }}>
        <Link href="/adventsspel" style={{ fontSize: 13.5, color: dampad }}>
          ← Till spelet
        </Link>
        <h1 style={{ fontSize: 24, fontWeight: 600, margin: "18px 0 8px" }}>Statistik för adventsspelet</h1>
        <p style={{ fontSize: 14, color: dampad, margin: "0 0 20px", lineHeight: 1.5 }}>
          Räknas anonymt: varje telefon eller dator har ett slumpat id, och inga namn sparas. ”Olika enheter” är ett ungefärligt antal.
        </p>

        {!data ? (
          <form onSubmit={hamta} style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <label htmlFor="kod" style={{ fontSize: 14 }}>
              Kod (samma som för bönerummet)
            </label>
            <input id="kod" type="password" value={kod} onChange={(e) => setKod(e.target.value)} style={{ border: `1px solid ${linje}`, borderRadius: 8, padding: "9px 12px", fontSize: 15 }} />
            <button type="submit" disabled={laddar} style={{ border: "none", background: "oklch(50% 0.06 145)", color: "white", borderRadius: 100, padding: "9px 20px", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
              {laddar ? "Hämtar …" : "Visa statistik"}
            </button>
            {fel && <p style={{ flexBasis: "100%", margin: "4px 0 0", color: "oklch(50% 0.13 30)", fontSize: 14 }}>{fel}</p>}
          </form>
        ) : (
          <>
            <h2 style={{ fontSize: 17, fontWeight: 600, margin: "8px 0 10px" }}>Totalt</h2>
            <table style={tabell}>
              <thead>
                <tr>
                  <th style={rubrikCell}>Händelse</th>
                  <th style={{ ...rubrikCell, textAlign: "right" }}>Olika enheter</th>
                  <th style={{ ...rubrikCell, textAlign: "right" }}>Varav lätt väg</th>
                  <th style={{ ...rubrikCell, textAlign: "right" }}>Antal gånger</th>
                </tr>
              </thead>
              <tbody>
                {RADER.map((r) => (
                  <tr key={r.nyckel}>
                    <td style={cell}>{r.namn}</td>
                    <td style={tal}>{data.unika[r.nyckel] ?? 0}</td>
                    <td style={tal}>{r.nyckel === "oppna" || r.nyckel === "dela" ? "–" : (data.lattUnika?.[r.nyckel] ?? 0)}</td>
                    <td style={tal}>{data.totalt[r.nyckel] ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h2 style={{ fontSize: 17, fontWeight: 600, margin: "30px 0 10px" }}>Per dag</h2>
            {data.perDag.length === 0 ? (
              <p style={{ fontSize: 14, color: dampad }}>Inga spel än.</p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={tabell}>
                  <thead>
                    <tr>
                      <th style={rubrikCell}>Dag</th>
                      <th style={{ ...rubrikCell, textAlign: "right" }}>Öppnat</th>
                      <th style={{ ...rubrikCell, textAlign: "right" }}>Spelare</th>
                      <th style={{ ...rubrikCell, textAlign: "right" }}>Spel startade</th>
                      <th style={{ ...rubrikCell, textAlign: "right" }}>Framme</th>
                      <th style={{ ...rubrikCell, textAlign: "right" }}>Delat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.perDag.map((d) => (
                      <tr key={d.dag}>
                        <td style={cell}>{d.dag}</td>
                        <td style={tal}>{d.unika.oppna ?? 0}</td>
                        <td style={tal}>{d.unika.start ?? 0}</td>
                        <td style={tal}>{d.antal.start ?? 0}</td>
                        <td style={tal}>{d.unika.framme ?? 0}</td>
                        <td style={tal}>{d.antal.dela ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div style={{ marginTop: 18, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <button type="button" onClick={() => hamta()} style={{ border: `1px solid ${linje}`, background: "white", borderRadius: 100, padding: "8px 18px", fontSize: 14, cursor: "pointer" }}>
                Uppdatera
              </button>
              {nollRedo ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setNollRedo(false);
                      hamta(undefined, "nollstall");
                    }}
                    style={{ border: "1px solid oklch(50% 0.13 30)", background: "oklch(96% 0.02 30)", color: "oklch(45% 0.13 30)", borderRadius: 100, padding: "8px 18px", fontSize: 14, fontWeight: 600, cursor: "pointer" }}
                  >
                    Ja, nollställ all statistik
                  </button>
                  <button type="button" onClick={() => setNollRedo(false)} style={{ border: `1px solid ${linje}`, background: "white", borderRadius: 100, padding: "8px 18px", fontSize: 14, cursor: "pointer" }}>
                    Avbryt
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => setNollRedo(true)} style={{ border: `1px solid ${linje}`, background: "white", color: "oklch(45% 0.13 30)", borderRadius: 100, padding: "8px 18px", fontSize: 14, cursor: "pointer" }}>
                  Nollställ statistiken
                </button>
              )}
            </div>
            {nollstalld && <p style={{ fontSize: 14, color: dampad, marginTop: 10 }}>Statistiken är nollställd och räknas från och med nu.</p>}
          </>
        )}
      </div>
    </main>
  );
}
