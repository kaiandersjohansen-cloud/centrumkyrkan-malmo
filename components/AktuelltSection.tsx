import type { ReactNode } from "react";
import { isExpired } from "@/lib/dates";

interface Card {
  key: string;
  image: string;
  alt: string;
  imageFit?: "cover" | "contain";
  imageBg?: string;
  title: string;
  description: ReactNode;
  cta?: { label: string; href: string; external?: boolean } | { badge: string; muted?: boolean };
  starts?: Date;
  expires?: Date;
  hidden?: boolean;
}

const SKRIFTEN_DATES = [
  { date: "Sön 4 okt", title: "Läsa & meditera" },
  { date: "Sön 11 okt", title: "Varför är Bibeln Guds ord? Gäst: Joel MacInnes" },
  { date: "Sön 18 okt", title: "Studera & förstå" },
  { date: "Sön 25 okt", title: "Memorera & bevara" },
];

const CARDS: Card[] = [
  {
    key: "god-jul",
    image: "/images/god-jul-card.jpg",
    alt: "Jul- och luciafest med församlingen: långbord med röda dukar, levande ljus och fika",
    title: "God jul och tack för december!",
    description: (
      <>
        Tack för advent, julfest och gemenskap i december. Nu tar vi uppehåll till söndag 10 januari kl. 15.30 i Betaniakyrkan.
        <span style={{ display: "block", marginTop: 12 }}>God jul och gott nytt år!</span>
        <span style={{ display: "block", marginTop: 12, fontStyle: "italic" }}>”Det folk som vandrar i mörkret ska se ett stort ljus.” (Jes 9:2)</span>
        <span style={{ display: "block", marginTop: 12 }}>
          Lyssna på adventspredikan på Spotify eller i{" "}
          <a
            href="https://podcasts.apple.com/se/podcast/centrumkyrkan-malm%C3%B6/id1620946879?i=1000804810087"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "oklch(42% 0.06 145)", textDecoration: "underline", textUnderlineOffset: 3 }}
          >
            Apple Podcasts
          </a>
          .
        </span>
      </>
    ),
    cta: { label: "Lyssna på adventspredikan", href: "https://open.spotify.com/episode/7CPshAPOG56OtUwdkHwPRh?si=MHR71h_zSNGSxXgGREcwYg", external: true },
    // Visas tills gudstjänsterna börjar igen söndag 10 januari.
    expires: new Date("2027-01-10T00:00:00+01:00"),
  },
  {
    key: "digitala-verktyg",
    image: "/images/digitala-verktyg-card.jpg",
    alt: "Församlingens digitala verktyg: Bordssamtal, Memorera bibelord, Samtalskort för barnfamiljer och Bordsbön",
    title: "Har du upptäckt våra digitala verktyg?",
    description:
      "Frågor för bättre samtal runt bordet, bibelord att memorera som kort du kan vända, en bordsbön att be tillsammans hemma och samtalskort för hela familjen vid matbordet. Allt är gratis och fungerar direkt i mobilen – för dig, din familj eller hemgruppen.",
    cta: { label: "Upptäck verktygen", href: "#verktyg" },
  },
  {
    key: "fralst-fylld-formad",
    image: "/images/fralst-fylld-formad-card.jpg",
    alt: "Ny predikoserie: Frälst, fylld, formad – en resa genom Efesierbrevet. Start söndag 10 januari kl 15.30",
    title: "Ny predikoserie: Frälst, fylld, formad",
    description:
      "Från söndag 10 januari går vi tillsammans igenom Efesierbrevet och upptäcker vad det innebär att vara frälst, fylld och formad av Gud. Söndagar kl 15:30 på Föreningsgatan 32.",
    cta: { label: "Se kalendern", href: "#kalender" },
    expires: new Date("2027-02-08T00:00:00+01:00"),
  },
  {
    key: "unite-syd",
    image: "/images/unite-syd-card.jpg",
    alt: "UNITE – Your Kingdom Come, 29 december–1 januari. Ungdomar tillsammans på festivalen.",
    title: "UNITE Syd – nyårsfestival i Malmö",
    description: "Fira in det nya året på UNITE! En festival för unga på fem orter i Sverige – och UNITE Syd hålls här i Malmö! Årets tema är ”Your Kingdom Come” – Låt ditt rike komma. Häng med och bjud gärna med en kompis!",
    cta: { label: "Läs mer och anmäl dig", href: "https://theunitefestival.com/syd/", external: true },
    expires: new Date("2027-01-02T00:00:00+01:00"),
  },
  {
    key: "adventsspel-snart",
    image: "/images/adventsspel-card.jpg",
    alt: "Adventsspelet Följ Jesus: lärjungen följer Jesus genom natten mot stjärnan",
    title: "Nytt adventsspel: Följ Jesus",
    description: "Följ Jesus genom adventsnatten fram till stallet – 7777 steg bort. Hoppa över otro och stolthet, ducka för oro och stress, hämta kraft i Bibeln och bönen och stanna för att hjälpa den som behöver. Spelet öppnar på första december!",
    cta: { badge: "Startar 1 december kl 08", muted: true },
    expires: new Date("2026-12-01T08:00:00+01:00"),
  },
  {
    key: "adventsspel",
    image: "/images/adventsspel-card.jpg",
    alt: "Adventsspelet Följ Jesus: lärjungen följer Jesus genom natten mot stjärnan",
    title: "Nytt adventsspel: Följ Jesus",
    description: "Följ Jesus genom adventsnatten fram till stallet – 7777 steg bort. Hoppa över otro och stolthet, ducka för oro och stress, hämta kraft i Bibeln och bönen och stanna för att hjälpa den som behöver. Klarar du hela vägen?",
    cta: { label: "Spela här", href: "/adventsspel" },
    starts: new Date("2026-12-01T08:00:00+01:00"),
    expires: new Date("2026-12-30T00:00:00+01:00"),
  },
  {
    key: "jul-luciafest",
    image: "/images/jul-luciafest-card.jpg",
    alt: "Jul & Luciafest söndag 13 december kl. 14–17",
    title: "Jul & Luciafest – söndag 13 december kl 14–17",
    description: "Välkommen till en härlig eftermiddag för hela familjen! Vi firar jul och lucia tillsammans med luciasång, julfika och gemenskap. Plats: Mariaskolan, Stensjögatan 2. Bjud gärna med vänner och grannar!",
    cta: { label: "Anmäl dig här", href: "https://forms.gle/Uujvoiz9nzQFkL9YA", external: true },
    expires: new Date("2026-12-14T00:00:00+01:00"),
    hidden: true,
  },
  {
    key: "advent",
    image: "/images/adventsgudstjanst-card.jpg",
    alt: "Adventsgudstjänst söndag 29 november kl 15.30 i Centrumkyrkan Malmö",
    title: "Adventsgudstjänst – söndag 29 november kl 15:30",
    description: "Nu börjar det närma sig! Snart tänder vi det första adventsljuset och går in i adventstiden tillsammans. Välkommen till en stämningsfull gudstjänst med musik, ljus och hopp – nya och välkända adventssånger, barnkör och ett hoppfullt budskap inför julen. Kom gärna tidigare, vi har glöggmingel från kl 15:15, och efteråt bjuder vi på adventsfika. Bjud gärna med en vän!",
    expires: new Date("2026-11-30T00:00:00+01:00"),
  },
  {
    key: "bibelvers",
    image: "/images/bibelvers-card.jpg",
    alt: "En bibel bredvid ett verskort med Johannesevangeliet 3:16 och orden ”Så älskade Gud …”",
    title: "Nytt verktyg: Memorera bibelord",
    description: "Vill du bära Guds ord med dig i vardagen? Spara de bibelord du vill lära dig utantill som kort du kan vända. Framsidan visar början av versen och baksidan hela. Välj bland 50 kända bibelord eller lägg till egna, och öva i ordning eller slumpvis.",
    cta: { label: "Testa här", href: "/bibelvers" },
    // Visas från söndag 25 oktober, samma dag som predikan "Memorera & bevara".
    starts: new Date("2026-10-25T00:00:00+02:00"),
    hidden: true, // Ersatt av kortet "Har du upptäckt våra digitala verktyg?". Ta bort raden för att visa kortet igen.
  },
  {
    key: "skriften",
    image: "/images/skriften-card.jpg",
    alt: "Ny predikoserie: Skriften – att lära sig att älska Bibeln",
    title: "Ny predikoserie: Skriften – att lära sig att älska Bibeln",
    description: (
      <>
        Under oktober tittar vi närmare på Bibeln: hur vi kan läsa den, förstå den och bära den med oss i vardagen.
        <span style={{ display: "block", marginTop: 12 }}>
          {SKRIFTEN_DATES.map((d) => (
            <span key={d.date} style={{ display: "block", marginTop: 4 }}>
              <strong style={{ fontWeight: 600, color: "oklch(30% 0.015 50)" }}>{d.date}</strong> – {d.title}
            </span>
          ))}
        </span>
      </>
    ),
    cta: { label: "Lyssna här", href: "https://open.spotify.com/episode/5zI5EIE02fFijNmDETpLJ7?si=4a70fb9a94884d64", external: true },
    expires: new Date(2026, 9, 26),
  },
  {
    key: "alpha-sep",
    image: "/images/alpha-24-sep.png",
    alt: "Alpha-kurs start 24/9 kl 18.30, Centrumkyrkan Malmö & Immanuelskyrkan",
    title: "Ny Alpha-kurs torsdag 24 sep 2026 kl 18:30",
    description: 'Med Immanuelskyrkan, Köpenhamnsvägen 3 – med en egen "Centrumkyrkan samtalsgrupp". Nyfiken på tron? Alpha är perfekt för dig.',
    cta: { label: "Anmäl dig till Alpha", href: "mailto:stina.b.johansen@gmail.com?subject=Jag%20%C3%A4r%20intresserad%20av%20Alpha-kursen" },
    expires: new Date(2026, 8, 25),
  },
  {
    key: "kyrkoavgift",
    image: "/images/kyrkoavgiften-card.png",
    alt: "Kyrkoavgiften till Centrumkyrkan Malmö – registrera dig innan 31 oktober",
    title: "Ge din kyrkoavgift till Centrumkyrkan",
    description: "Du kan välja att ge 1 procent av din kommunalskatt direkt till församlingen. Du registrerar dig en gång med BankID, sedan sköter Skatteverket resten. Sista dag är 31 oktober.",
    cta: { label: "Anslut dig här", href: "https://app.assently.com/t/va8x1u" },
    expires: new Date(2026, 10, 1),
  },
  {
    key: "bordssamtal",
    image: "/images/bordssamtal-hero.png",
    alt: "Fyra personer samtalar runt ett bord med Bibel och samtalsfrågor",
    title: "Testa Bordssamtal – nytt digitalt verktyg",
    description: "Ett enkelt verktyg för att komma i gång med bättre och djupare samtal tillsammans med vänner eller i hemgruppen.",
    cta: { label: "Testa här", href: "/bordssamtal" },
    hidden: true, // Tillfälligt borttagen från Aktuellt. Ta bort raden för att visa kortet igen.
  },
  {
    key: "samtalskort",
    image: "/images/samtalskort-card.png",
    alt: "Samtalskort för barnfamiljer",
    imageFit: "contain",
    imageBg: "oklch(98.5% 0.006 90)",
    title: "Nya Samtalskort – för barnfamiljer",
    description: "Tio kort med bibelord, en praktik och en samtalsfråga – perfekt vid matbordet med barnen.",
    cta: { label: "Testa här", href: "/samtalskort" },
    hidden: true, // Tillfälligt borttagen från Aktuellt. Ta bort raden för att visa kortet igen.
  },
];

export default function AktuelltSection() {
  const visibleCards = CARDS.filter((c) => !c.hidden && (!c.starts || isExpired(c.starts)) && (!c.expires || !isExpired(c.expires)));

  return (
    <section style={{ padding: "56px 28px 96px" }}>
      <div style={{ maxWidth: 1080, margin: "0 auto" }}>
        <p
          style={{
            fontSize: 14,
            fontWeight: 600,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "oklch(50% 0.06 145)",
            margin: "0 0 24px",
            textAlign: "center",
          }}
        >
          Aktuellt
        </p>
        <div className="stack-3" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 24 }}>
          {visibleCards.map((card) => (
            <div key={card.key} style={{ display: "flex", flexDirection: "column", background: "oklch(96.5% 0.01 95)", borderRadius: 8, overflow: "hidden" }}>
              <div style={{ aspectRatio: "16/9", overflow: "hidden", background: card.imageBg }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={card.image}
                  alt={card.alt}
                  width={800}
                  height={450}
                  loading="lazy"
                  decoding="async"
                  style={{ width: "100%", height: "100%", objectFit: card.imageFit || "cover", display: "block" }}
                />
              </div>
              <div style={{ padding: 24 }}>
                <h2 className="h2-lora" style={{ fontFamily: "var(--font-lora), serif", fontSize: 20, fontWeight: 500, margin: "0 0 10px" }}>
                  {card.title}
                </h2>
                <p style={{ fontSize: 15, color: "oklch(42% 0.015 50)", margin: card.cta ? "0 0 16px" : 0 }}>{card.description}</p>
                {card.cta && "badge" in card.cta && (
                  <span
                    style={{
                      display: "inline-block",
                      background: card.cta.muted ? "oklch(85% 0.01 80)" : "oklch(50% 0.06 145)",
                      color: card.cta.muted ? "oklch(42% 0.015 50)" : "oklch(98.5% 0.006 90)",
                      padding: "11px 22px",
                      borderRadius: 100,
                      fontWeight: 500,
                      fontSize: 15,
                    }}
                  >
                    {card.cta.badge}
                  </span>
                )}
                {card.cta && "href" in card.cta && (
                  <a
                    href={card.cta.href}
                    {...(card.cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="btn-solid-green"
                    style={{
                      display: "inline-block",
                      background: "oklch(50% 0.06 145)",
                      color: "oklch(98.5% 0.006 90)",
                      padding: "11px 22px",
                      borderRadius: 100,
                      fontWeight: 500,
                      fontSize: 15,
                      alignSelf: "flex-start",
                    }}
                  >
                    {card.cta.label}
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
