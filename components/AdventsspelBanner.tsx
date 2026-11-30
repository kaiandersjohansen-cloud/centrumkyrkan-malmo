// Puff för adventsspelet "Följ Jesus" högst upp på startsidan. Före starten står
// det när spelet öppnar; därefter blir det en knapp till spelet.
export default function AdventsspelBanner({ startad, id = "adventsspel-puff" }: { startad: boolean; id?: string }) {
  const guld = "#e9c46a";
  return (
    <section id={id} aria-label="Nytt adventsspel: Följ Jesus" className="adventsspel-puff" style={{ maxWidth: 860, margin: "0 auto 40px", padding: "0 28px" }}>
      <style>{`
        .adventsspel-kort { display: flex; }
        .adventsspel-bild { width: 46%; }
        .adventsspel-knapp:hover { filter: brightness(1.06); }
        @media (max-width: 700px) {
          .adventsspel-puff { padding: 0 16px !important; margin-bottom: 20px !important; }
          .adventsspel-kort { flex-direction: column; }
          .adventsspel-bild { width: 100%; aspect-ratio: 16 / 8; }
        }
      `}</style>
      <div className="adventsspel-kort" style={{ background: "#1b1f45", borderRadius: 10, overflow: "hidden", color: "#fbf6ea", textAlign: "left", boxShadow: "0 8px 28px oklch(25% 0.04 290 / 0.2)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/adventsspel-card.jpg"
          alt="Lärjungen följer Jesus genom adventsnatten mot stjärnan"
          width={1200}
          height={675}
          decoding="async"
          className="adventsspel-bild"
          style={{ height: "auto", objectFit: "cover", objectPosition: "40% 50%", display: "block", flexShrink: 0 }}
        />
        <div style={{ padding: "22px 24px", display: "flex", flexDirection: "column", justifyContent: "center", gap: 8 }}>
          <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: guld }}>Nytt adventsspel</p>
          <h2 style={{ margin: 0, fontFamily: "var(--font-lora), serif", fontSize: 30, fontWeight: 500, lineHeight: 1.15 }}>Följ Jesus</h2>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, opacity: 0.92 }}>
            Följ Jesus genom adventsnatten – hoppa över tvivel, ducka för oro och hämta kraft i Bibeln och bönen. Klarar du hela vägen fram till stallet?
          </p>
          {startad ? (
            <a
              href="/adventsspel"
              className="adventsspel-knapp"
              style={{ alignSelf: "flex-start", marginTop: 6, background: guld, color: "#2a2140", padding: "11px 24px", borderRadius: 100, fontWeight: 700, fontSize: 15 }}
            >
              Spela nu →
            </a>
          ) : (
            <span style={{ alignSelf: "flex-start", marginTop: 6, border: `1.5px solid ${guld}`, color: guld, padding: "9px 20px", borderRadius: 100, fontWeight: 700, fontSize: 15 }}>
              Startar 1 december kl 08
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
