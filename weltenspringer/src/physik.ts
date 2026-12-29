/** Bewegung der Figur. Rein rechnerisch, ohne Bildschirm, damit Tests das Level durchspielen können. */
import { BODEN, HOEHE, RAUM_BREITE, TASTE_Y, TUER_OBEN, ziffernBloecke, type Bloecke, type Fahrend, type Level } from './level';

/** Stellschrauben für das Sprunggefühl. */
export const GEFUEHL = {
  tempo: 7.2, beschleunigung: 55, bremse: 70, inDerLuft: 42,
  schwerkraft: 44, fallen: 54, maxFall: 20,
  sprung: 17.4,
  /** Kurz getippt springt er niedriger, aber immer hoch genug für die Ziffernblöcke. */
  loslassen: 0.45, mindestens: 1.8,
  /** So lange darf er nach der Kante noch abspringen, Sekunden. */
  kante: 0.1,
  /** So früh darf vor dem Landen getippt werden, Sekunden. */
  vormerken: 0.13,
  klecks: 23.5,
  wolke: 1.15,
};
export const FIGUR_B = 0.8;
export const FIGUR_H = 1.3;
export const DT = 1 / 60;

export interface Figur {
  /** Mitte der Füße. */
  x: number; y: number; vx: number; vy: number;
  boden: boolean; blick: 1 | -1;
  kante: number; vormerk: number;
  /** Lineal, auf dem er steht, oder -1. */
  auf: number;
  gehalten: boolean; steigt: boolean; absprung: number;
  sicherX: number; sicherY: number;
  /** Läuft, während ihn die Wolke zurückträgt. */
  wolke: { t: number; x: number; y: number } | null;
}
export interface Steuerung { links: boolean; rechts: boolean; sprung: boolean; sprungNeu: boolean }
export type Ereignis =
  | { art: 'sprung' } | { art: 'landung'; wucht: number } | { art: 'hopp'; i: number }
  | { art: 'stoss'; raum: number; taste: number } | { art: 'wolke' } | { art: 'abgesetzt' };

export const neueFigur = (x: number, y: number): Figur => ({
  x, y, vx: 0, vy: 0, boden: true, blick: 1, kante: 0, vormerk: 0, auf: -1, gehalten: false, steigt: false, absprung: 0, sicherX: x, sicherY: y, wolke: null,
});

export function lage(f: Fahrend, t: number) {
  const k = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / f.dauer);
  return { x: f.x + f.dx * k, y: f.y + f.dy * k };
}

const feld = (l: Level, x: number, y: number) => (x < 0 || x >= l.breite ? 1 : y < 0 || y >= HOEHE ? 0 : l.karte[y * l.breite + x]);
const E = 1e-6;

interface Kasten { x0: number; x1: number; y0: number; y1: number; raum?: number; taste?: number }
/** Türen und Ziffernblöcke in der Nähe. */
function kaesten(l: Level, offen: readonly boolean[], x: number, bloecke: (raum: number) => Bloecke): Kasten[] {
  const k: Kasten[] = [];
  l.raeume.forEach((r, i) => {
    if (x < r - 2 || x > r + RAUM_BREITE + 2) return;
    if (!offen[i]) k.push({ x0: r + RAUM_BREITE - 1, x1: r + RAUM_BREITE, y0: TUER_OBEN, y1: BODEN });
    const bl = bloecke(i);
    bl.x.forEach((tx, n) => k.push({ x0: tx, x1: tx + bl.b, y0: TASTE_Y, y1: TASTE_Y + 1, raum: i, taste: n }));
  });
  return k;
}

export function schritt(l: Level, f: Figur, s: Steuerung, t: number, offen: readonly boolean[], melde: (e: Ereignis) => void = () => {}, bloecke: (raum: number) => Bloecke = (i) => ziffernBloecke(l.raeume[i])) {
  const G = GEFUEHL;
  if (f.wolke) {
    f.wolke.t += DT / G.wolke;
    const k = Math.min(1, f.wolke.t), w = k * k * (3 - 2 * k);
    f.x = f.wolke.x + (f.sicherX - f.wolke.x) * w;
    f.y = f.wolke.y + (f.sicherY - f.wolke.y) * w - Math.sin(Math.PI * k) * 2.5;
    f.gehalten = s.sprung;
    if (k >= 1) { f.wolke = null; f.y = f.sicherY; f.vx = f.vy = 0; f.boden = true; f.auf = -1; melde({ art: 'abgesetzt' }); }
    return;
  }
  // Lineal nimmt ihn mit
  if (f.auf >= 0) {
    const a = lage(l.fahrend[f.auf], t - DT), b = lage(l.fahrend[f.auf], t);
    f.x += b.x - a.x; f.y = b.y;
  }
  const will = (s.rechts ? 1 : 0) - (s.links ? 1 : 0);
  if (will) f.blick = will as 1 | -1;
  const kraft = (f.boden ? (will && will * f.vx >= 0 ? G.beschleunigung : G.bremse) : G.inDerLuft) * DT;
  const soll = will * G.tempo;
  f.vx = f.vx < soll ? Math.min(soll, f.vx + kraft) : Math.max(soll, f.vx - kraft);

  f.kante = f.boden ? G.kante : Math.max(0, f.kante - DT);
  f.vormerk = s.sprungNeu ? G.vormerken : Math.max(0, f.vormerk - DT);
  if (f.vormerk > 0 && f.kante > 0) {
    f.vy = -G.sprung; f.vormerk = f.kante = 0; f.boden = false; f.auf = -1; f.steigt = true; f.absprung = f.y;
    melde({ art: 'sprung' });
  }
  if (f.steigt && !s.sprung && f.vy < 0 && f.absprung - f.y >= G.mindestens) { f.vy *= G.loslassen; f.steigt = false; }
  if (f.vy >= 0) f.steigt = false;
  f.gehalten = s.sprung;
  f.vy = Math.min(G.maxFall, f.vy + (f.vy < 0 ? G.schwerkraft : G.fallen) * DT);

  const kisten = kaesten(l, offen, f.x, bloecke);
  const h = FIGUR_B / 2;
  // Waagrecht
  f.x += f.vx * DT;
  const y0 = Math.floor(f.y - FIGUR_H + E), y1 = Math.floor(f.y - E - 0.02);
  if (f.vx !== 0 || f.auf >= 0) {
    const richtung = f.vx > 0 ? 1 : -1;
    const kx = Math.floor(f.x + richtung * h);
    for (let y = y0; y <= y1; y++) if (feld(l, kx, y) === 1) { f.x = richtung > 0 ? kx - h - E : kx + 1 + h + E; f.vx = 0; break; }
    for (const k of kisten) if (f.y - 0.02 > k.y0 && f.y - FIGUR_H < k.y1 && f.x + h > k.x0 && f.x - h < k.x1) {
      f.x = f.x < (k.x0 + k.x1) / 2 ? k.x0 - h - E : k.x1 + h + E; f.vx = 0;
    }
  }
  // Senkrecht
  const vorher = f.y, warAmBoden = f.boden, fallTempo = f.vy;
  f.y += f.vy * DT;
  f.boden = false;
  const links = Math.floor(f.x - h + E), rechts = Math.floor(f.x + h - E);
  if (f.vy < 0) {
    f.auf = -1;
    const kopf = f.y - FIGUR_H;
    let bester: Kasten | null = null, weite = 9;
    for (const k of kisten) if (kopf < k.y1 && vorher - FIGUR_H >= k.y1 - 0.05 && f.x + h > k.x0 && f.x - h < k.x1) {
      const d = Math.abs(f.x - (k.x0 + k.x1) / 2);
      if (d < weite) { weite = d; bester = k; }
    }
    if (bester) { f.y = bester.y1 + FIGUR_H + E; f.vy = 2; if (bester.taste !== undefined) melde({ art: 'stoss', raum: bester.raum!, taste: bester.taste }); }
    const ky = Math.floor(f.y - FIGUR_H);
    for (let x = links; x <= rechts; x++) if (feld(l, x, ky) === 1) { f.y = ky + 1 + FIGUR_H + E; f.vy = 0; break; }
    if (f.y - FIGUR_H < 0) { f.y = FIGUR_H; f.vy = 0; }
  } else {
    let halt = Infinity, auf = -1;
    const ky = Math.floor(f.y);
    for (let x = links; x <= rechts; x++) {
      const v = feld(l, x, ky);
      if (v && vorher <= ky + 0.05) halt = Math.min(halt, ky);
    }
    for (const k of kisten) if (vorher <= k.y0 + 0.05 && f.y >= k.y0 && f.x + h > k.x0 && f.x - h < k.x1) halt = Math.min(halt, k.y0);
    l.fahrend.forEach((g, i) => {
      if (Math.abs(g.x - f.x) > 20) return;
      const a = lage(g, t - DT), b = lage(g, t);
      if (f.x + h > b.x && f.x - h < b.x + g.b && vorher <= Math.max(a.y, b.y) + 0.05 && f.y >= b.y && b.y <= halt) { halt = b.y; auf = i; }
    });
    l.kleckse.forEach((k, i) => {
      if (f.vy > 1.5 && Math.abs(k.x - f.x) < 1 && vorher <= k.y - 0.45 && f.y >= k.y - 0.8 && !f.wolke) {
        f.y = k.y - 0.8; f.vy = -G.klecks; f.steigt = false; f.auf = -1; halt = Infinity; auf = -1; f.kante = 0;
        melde({ art: 'hopp', i });
      }
    });
    if (halt < Infinity && f.vy >= 0) {
      f.y = halt; f.vy = 0; f.boden = true; f.auf = auf;
      if (!warAmBoden) melde({ art: 'landung', wucht: fallTempo });
      if (auf < 0) {
        const m = Math.floor(f.x);
        if ([-1, 0, 1].every((d) => feld(l, m + d, halt) === 1)) { f.sicherX = f.x; f.sicherY = halt; }
      }
    } else f.auf = -1;
  }
  if (f.y > 12.6) { f.wolke = { t: 0, x: f.x, y: f.y }; f.auf = -1; f.boden = false; melde({ art: 'wolke' }); }
}
