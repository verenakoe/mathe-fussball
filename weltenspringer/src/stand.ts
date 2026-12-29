/** Spielstand und Statistikbuch. Eigener Schlüssel, das Fußballspiel bleibt unberührt. */
import type { Rechenart } from '../../src/core/typen';
import { LEVEL, RAEUME } from './level';
import type { Ergebnis } from './raum';

const SCHLUESSEL = 'weltenspringer';
export type Art = Rechenart | 'raetsel';
export const ARTEN: [Art, string][] = [['add', 'Addition'], ['sub', 'Subtraktion'], ['mul', 'Multiplikation'], ['div', 'Division'], ['raetsel', 'Zahlenrätsel']];
/** Rechenart je Raum, der letzte ist der versteckte. */
export const RAUM_ART: Art[] = ['add', 'sub', 'mul', 'div', 'mul', 'div', 'raetsel'];

export interface Lauf {
  startwert: number;
  ergebnisse: (Ergebnis | null)[];
  tropfen: number[]; sterne: number[];
  x: number; y: number;
  spruenge: number; kaestchen: number; hopp: number; wolken: number; sekunden: number;
  fertig: boolean;
}
type Zeile = Record<Ergebnis, number>;
export interface Buch {
  laeufe: number; tropfen: number; spruenge: number; kaestchen: number; hopp: number; wolken: number;
  meisteSterne: number; meisteTropfen: number;
  aufgaben: Record<Art, Zeile>;
}
export interface Stand { version: 1; ton: boolean; lauf: Lauf; buch: Buch }

export const neuerLauf = (): Lauf => ({
  startwert: Math.floor(Math.random() * 2 ** 31), ergebnisse: Array(RAEUME + 1).fill(null), tropfen: [], sterne: [],
  x: LEVEL.start.x, y: LEVEL.start.y, spruenge: 0, kaestchen: 0, hopp: 0, wolken: 0, sekunden: 0, fertig: false,
});
const zeile = (): Zeile => ({ erster: 0, zweiter: 0, gezeigt: 0 });
const neuesBuch = (): Buch => ({
  laeufe: 0, tropfen: 0, spruenge: 0, kaestchen: 0, hopp: 0, wolken: 0, meisteSterne: 0, meisteTropfen: 0,
  aufgaben: { add: zeile(), sub: zeile(), mul: zeile(), div: zeile(), raetsel: zeile() },
});

/** Sterne eines Laufs: je selbst gelöster Aufgabe einer, dazu die ersprungenen. */
export const sterneVon = (l: Lauf) => l.sterne.length + l.ergebnisse.filter((e) => e && e !== 'gezeigt').length;
export const STERNE_GESAMT = RAEUME + 1 + LEVEL.sterne.length;

/** Buch einschließlich des laufenden Durchgangs. */
export function mitLauf(b: Buch, l: Lauf): Buch {
  const n = structuredClone(b);
  if (l.fertig) n.laeufe++;
  n.tropfen += l.tropfen.length; n.spruenge += l.spruenge; n.kaestchen += l.kaestchen; n.hopp += l.hopp; n.wolken += l.wolken;
  n.meisteSterne = Math.max(n.meisteSterne, sterneVon(l));
  n.meisteTropfen = Math.max(n.meisteTropfen, l.tropfen.length);
  l.ergebnisse.forEach((e, i) => { if (e) n.aufgaben[RAUM_ART[i]][e]++; });
  return n;
}

export function lade(): Stand {
  try {
    const s = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? 'null') as Stand | null;
    if (s?.version === 1 && s.lauf?.ergebnisse?.length === RAEUME + 1 && s.buch?.aufgaben) return s;
  } catch { /* nichts Brauchbares gespeichert */ }
  return { version: 1, ton: true, lauf: neuerLauf(), buch: neuesBuch() };
}
export function speichere(s: Stand) {
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify(s)); } catch { /* privater Modus: Spiel läuft ohne Speichern */ }
}
