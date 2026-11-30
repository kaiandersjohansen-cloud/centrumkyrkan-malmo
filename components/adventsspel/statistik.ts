// Skickar anonyma händelser från adventsspelet till statistiken. Varje enhet får
// ett slumpat id i webbläsaren; inga namn eller personuppgifter skickas.

const ENHET_KEY = "centrumkyrkan-adventsspel-enhet";
export const LATT_KEY = "centrumkyrkan-adventsspel-latt";

// Har man valt "Lätt väg"? Valet sparas i webbläsaren.
export function lasLatt(): boolean {
  try {
    return localStorage.getItem(LATT_KEY) === "1";
  } catch {
    return false;
  }
}

export function sparaLatt(latt: boolean): void {
  try {
    localStorage.setItem(LATT_KEY, latt ? "1" : "0");
  } catch {}
}

function enhet(): string {
  try {
    let id = localStorage.getItem(ENHET_KEY) ?? "";
    if (!/^[a-z0-9]{16,40}$/.test(id)) {
      id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(36).padStart(2, "0")).join("");
      localStorage.setItem(ENHET_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

export type Spelhandelse = "oppna" | "start" | "ljus1" | "ljus2" | "ljus3" | "ljus4" | "framme" | "dela";

export function skicka(typ: Spelhandelse, latt: boolean = lasLatt()): void {
  // Räkna inte automatiska testwebbläsare.
  if (typeof navigator !== "undefined" && navigator.webdriver) return;
  const id = enhet();
  if (!id) return;
  fetch("/api/adventsspel/handelse", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ typ, enhet: id, latt }),
    keepalive: true,
  }).catch(() => {});
}
