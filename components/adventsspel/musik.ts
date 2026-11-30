// Bakgrundsmusik till adventsspelet: "Stilla natt" (Franz Gruber, 1818, fri från
// upphovsrätt) spelad som en speldosa med Web Audio. Ingen ljudfil behövs.

// Melodin i sextondelar: [midi-ton, längd]. En takt (6/8) är 12 sextondelar.
const MELODI: [number, number][] = [
  [67, 3], [69, 1], [67, 2], [64, 6],
  [67, 3], [69, 1], [67, 2], [64, 6],
  [74, 4], [74, 2], [71, 6],
  [72, 4], [72, 2], [67, 6],
  [69, 4], [69, 2], [72, 3], [71, 1], [69, 2],
  [67, 3], [69, 1], [67, 2], [64, 6],
  [69, 4], [69, 2], [72, 3], [71, 1], [69, 2],
  [67, 3], [69, 1], [67, 2], [64, 6],
  [74, 4], [74, 2], [77, 3], [74, 1], [71, 2],
  [72, 6], [76, 6],
  [72, 3], [67, 1], [64, 2], [67, 3], [65, 1], [62, 2],
  [60, 12],
];

// Ackord per halvtakt (6 sextondelar): grundton i basen.
const C = [48, 55, 64];
const F = [41, 53, 57];
const G = [43, 55, 59];
const ACKORD: number[][] = [C, C, C, C, G, G, C, C, F, F, C, C, F, F, C, C, G, G, C, C, C, G, C, C];

const SEXTONDEL = 0.13; // sekunder
const TAKT_SEXTONDELAR = 12;
const LAT_SEXTONDELAR = MELODI.reduce((s, [, l]) => s + l, 0);
const PAUS_SEXTONDELAR = 12; // en takts paus innan låten börjar om

const frekvens = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

// Enkelt eko så att det låter som i ett kyrkorum.
function skapaEko(ctx: AudioContext): ConvolverNode {
  const langd = Math.floor(ctx.sampleRate * 2.4);
  const impuls = ctx.createBuffer(2, langd, ctx.sampleRate);
  for (let kanal = 0; kanal < 2; kanal++) {
    const data = impuls.getChannelData(kanal);
    for (let i = 0; i < langd; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / langd, 3);
  }
  const eko = ctx.createConvolver();
  eko.buffer = impuls;
  return eko;
}

function speldosa(ctx: AudioContext, ut: AudioNode, midi: number, start: number, langd: number) {
  const f = frekvens(midi + 12);
  const ton = ctx.createGain();
  ton.gain.setValueAtTime(0, start);
  ton.gain.linearRampToValueAtTime(0.32, start + 0.008);
  ton.gain.exponentialRampToValueAtTime(0.001, start + Math.max(0.9, langd * 1.6));
  ton.connect(ut);
  for (const [multipel, styrka] of [
    [1, 1],
    [2, 0.28],
    [3, 0.08],
  ] as const) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = f * multipel;
    const g = ctx.createGain();
    g.gain.value = styrka;
    osc.connect(g).connect(ton);
    osc.start(start);
    osc.stop(start + Math.max(1, langd * 1.7));
  }
}

function matta(ctx: AudioContext, ut: AudioNode, toner: number[], start: number, langd: number) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(0.07, start + 0.25);
  g.gain.setValueAtTime(0.07, start + langd - 0.15);
  g.gain.linearRampToValueAtTime(0, start + langd + 0.3);
  g.connect(ut);
  for (const midi of toner) {
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = frekvens(midi);
    osc.connect(g);
    osc.start(start);
    osc.stop(start + langd + 0.35);
  }
}

export type Musik = { stoppa: () => void; pausa: () => void; fortsatt: () => void };

export function startaMusik(): Musik | null {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 1.2);
  master.connect(ctx.destination);
  const eko = skapaEko(ctx);
  const ekoNiva = ctx.createGain();
  ekoNiva.gain.value = 0.35;
  eko.connect(ekoNiva).connect(master);
  const torr = ctx.createGain();
  torr.gain.value = 0.8;
  torr.connect(master);
  const buss = ctx.createGain();
  buss.connect(torr);
  buss.connect(eko);

  // Schemalägg toner en bit i förväg så att musiken går jämnt.
  const varv = LAT_SEXTONDELAR + PAUS_SEXTONDELAR;
  let nastaVarv = ctx.currentTime + 0.3;
  function schemalagg() {
    while (nastaVarv < ctx.currentTime + 1.5) {
      let t = nastaVarv;
      for (const [midi, l] of MELODI) {
        speldosa(ctx, buss, midi, t, l * SEXTONDEL);
        t += l * SEXTONDEL;
      }
      ACKORD.forEach((ackord, i) => matta(ctx, buss, ackord, nastaVarv + (i * TAKT_SEXTONDELAR * SEXTONDEL) / 2, (TAKT_SEXTONDELAR / 2) * SEXTONDEL));
      nastaVarv += varv * SEXTONDEL;
    }
  }
  schemalagg();
  const timer = setInterval(schemalagg, 500);

  return {
    stoppa() {
      clearInterval(timer);
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
      setTimeout(() => ctx.close().catch(() => {}), 500);
    },
    pausa() {
      ctx.suspend().catch(() => {});
    },
    fortsatt() {
      ctx.resume().catch(() => {});
    },
  };
}
