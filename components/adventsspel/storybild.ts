// Skapar en stående bild (1080 × 1920) av resultatet i adventsspelet, att dela
// i till exempel en Instagram-story. Instagram tar inte emot länkar i storyn via
// delningsmenyn, men bilder går bra – länken läggs till med en länkdekal.

function typsnitt(variabel: string, reserv: string): string {
  const v = getComputedStyle(document.body).getPropertyValue(variabel).trim();
  return v ? `${v}, ${reserv}` : reserv;
}

export async function skapaStorybild({ steg, ljus, framme }: { steg?: number; ljus?: number; framme?: boolean }): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const serif = typsnitt("--font-lora", "Georgia, serif");
  const sans = typsnitt("--font-public-sans", "system-ui, sans-serif");
  await document.fonts?.ready;

  // Natthimmel.
  const himmel = ctx.createLinearGradient(0, 0, 0, H);
  himmel.addColorStop(0, "#121735");
  himmel.addColorStop(0.6, "#2c2a5c");
  himmel.addColorStop(1, "#4a3a6e");
  ctx.fillStyle = himmel;
  ctx.fillRect(0, 0, W, H);
  let fro = 7;
  const slump = () => ((fro = (fro * 9301 + 49297) % 233280) / 233280);
  ctx.fillStyle = "#fffbe8";
  for (let i = 0; i < 160; i++) {
    ctx.globalAlpha = 0.35 + slump() * 0.6;
    ctx.beginPath();
    ctx.arc(slump() * W, slump() * H * 0.62, slump() * 3 + 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Stjärnan.
  const sx = W / 2;
  const sy = 330;
  const glod = ctx.createRadialGradient(sx, sy, 0, sx, sy, 260);
  glod.addColorStop(0, "rgba(255,240,190,0.6)");
  glod.addColorStop(1, "rgba(255,240,190,0)");
  ctx.fillStyle = glod;
  ctx.fillRect(sx - 260, sy - 260, 520, 520);
  ctx.fillStyle = "#fff6d6";
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? (i % 4 === 0 ? 95 : 60) : 15;
    const v = (i * Math.PI) / 4 - Math.PI / 2;
    ctx.lineTo(sx + Math.cos(v) * r, sy + Math.sin(v) * r);
  }
  ctx.closePath();
  ctx.fill();

  // Kullar och väg.
  const mark = 1500;
  ctx.fillStyle = "#2a2550";
  ctx.beginPath();
  ctx.moveTo(0, mark);
  for (let x = 0; x <= W; x += 20) ctx.lineTo(x, mark - 190 - Math.sin(x / 170) * 40);
  ctx.lineTo(W, mark);
  ctx.fill();
  ctx.fillStyle = "#221d40";
  ctx.beginPath();
  ctx.moveTo(0, mark);
  for (let x = 0; x <= W; x += 20) ctx.lineTo(x, mark - 80 - Math.sin(x / 120 + 2) * 26);
  ctx.lineTo(W, mark);
  ctx.fill();
  ctx.fillStyle = "#b8955f";
  ctx.fillRect(0, mark, W, H - mark);
  ctx.fillStyle = "#9d7d4c";
  ctx.fillRect(0, mark, W, 12);

  // Lärjungen och Jesus (förstorade).
  const figur = (x: number, jesus: boolean) => {
    const s = 3.2;
    const b = mark;
    if (jesus) {
      const aura = ctx.createRadialGradient(x, b - 130, 10, x, b - 130, 260);
      aura.addColorStop(0, "rgba(255,238,190,0.5)");
      aura.addColorStop(1, "rgba(255,238,190,0)");
      ctx.fillStyle = aura;
      ctx.fillRect(x - 260, b - 390, 520, 520);
    }
    ctx.fillStyle = jesus ? "#f2ede2" : "#8a5a35";
    ctx.beginPath();
    ctx.moveTo(x - 10 * s, b - 56 * s);
    ctx.lineTo(x + 10 * s, b - 56 * s);
    ctx.lineTo(x + 15 * s, b - 4 * s);
    ctx.lineTo(x - 15 * s, b - 4 * s);
    ctx.closePath();
    ctx.fill();
    if (jesus) {
      ctx.strokeStyle = "#a33a32";
      ctx.lineWidth = 5 * s;
      ctx.beginPath();
      ctx.moveTo(x - 9 * s, b - 54 * s);
      ctx.lineTo(x + 11 * s, b - 22 * s);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#c48b4c";
      ctx.fillRect(x - 12 * s, b - 30 * s, 24 * s, 4 * s);
    }
    ctx.fillStyle = jesus ? "#c99567" : "#d4a274";
    ctx.beginPath();
    ctx.arc(x + 1 * s, b - 64 * s, 8.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = jesus ? "#4a2f1c" : "#2f2219";
    ctx.beginPath();
    ctx.arc(x, b - 67 * s, 9 * s, Math.PI, Math.PI * 2);
    ctx.fill();
    if (jesus) {
      ctx.fillRect(x - 9 * s, b - 67 * s, 5 * s, 13 * s);
      ctx.beginPath();
      ctx.arc(x + 2 * s, b - 59.5 * s, 5.5 * s, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.fill();
    }
  };
  figur(340, false);
  figur(700, true);

  // Text.
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#e9c46a";
  ctx.font = `700 40px ${sans}`;
  ctx.fillText("ETT ADVENTSSPEL", W / 2, 600);
  ctx.fillStyle = "#fbf6ea";
  ctx.font = `500 150px ${serif}`;
  ctx.fillText("Följ Jesus", W / 2, 760);

  ctx.font = `600 54px ${sans}`;
  if (framme) {
    ctx.fillText("Jag kom fram till stallet!", W / 2, 900);
    ctx.font = `400 44px ${sans}`;
    ctx.fillText(`${steg ?? 7777} steg · 4 av 4 adventsljus ⭐`, W / 2, 975);
  } else if (steg !== undefined) {
    ctx.fillText(`Jag följde Jesus ${steg} steg`, W / 2, 900);
    ctx.font = `400 44px ${sans}`;
    ctx.fillText(`och tände ${ljus ?? 0} av 4 adventsljus`, W / 2, 975);
  } else {
    ctx.fillText("Klarar du hela vägen", W / 2, 900);
    ctx.fillText("fram till stallet?", W / 2, 970);
  }

  // Adventsljusen.
  const antal = framme ? 4 : (ljus ?? 0);
  for (let i = 0; i < 4; i++) {
    const lx = W / 2 - 135 + i * 90;
    ctx.fillStyle = "#7b4f9e";
    ctx.fillRect(lx - 16, 1070, 32, 90);
    if (i < antal) {
      ctx.fillStyle = "#ffd36b";
      ctx.beginPath();
      ctx.ellipse(lx, 1045, 11, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = "#2a2140";
  ctx.font = `700 46px ${sans}`;
  ctx.fillText(framme ? "Klarar du det också?" : "Testa du också!", W / 2, 1680);
  ctx.font = `600 40px ${sans}`;
  ctx.fillText("centrumkyrkanmalmo.se/adventsspel", W / 2, 1750);

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("Kunde inte skapa bilden"))), "image/png"));
}
