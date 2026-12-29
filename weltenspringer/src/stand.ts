/** Spielstand und Statistikbuch. Eigener Schlüssel, das Fußballspiel bleibt unberührt. */
import { LEVELS, RAEUME, WELT_IDS, type WeltId } from './level';
import { WELTEN, type Ergebnis } from './raum';

const SCHLUESSEL = 'weltenspringer';

export interface Lauf {
  startwert: number;
  ergebnisse: (Ergebnis | null)[];
  tropfen: number[]; sterne: number[];
  x: number; y: number;
  spruenge: number; kaestchen: number; hopp: number; wolken: number; sekunden: number;
  fertig: boolean;
}
type Zeile = Record<Ergebnis, number>;
export interface Rekord { runden: number; sterne: number; tropfen: number }
export interface Buch {
  tropfen: number; spruenge: number; kaestchen: number; hopp: number; wolken: number;
  /** Je Aufgabenart, z. B. add oder runden. */
  aufgaben: Record<string, Zeile>;
  welten: Record<WeltId, Rekord>;
}
export interface Stand { version: 2; ton: boolean; laeufe: Partial<Record<WeltId, Lauf>>; buch: Buch }

export const neuerLauf = (welt: WeltId): Lauf => ({
  startwert: Math.floor(Math.random() * 2 ** 31), ergebnisse: Array(RAEUME + 1).fill(null), tropfen: [], sterne: [],
  x: LEVELS[welt].start.x, y: LEVELS[welt].start.y, spruenge: 0, kaestchen: 0, hopp: 0, wolken: 0, sekunden: 0, fertig: false,
});
const zeile = (): Zeile => ({ erster: 0, zweiter: 0, gezeigt: 0 });
const neuesBuch = (): Buch => ({
  tropfen: 0, spruenge: 0, kaestchen: 0, hopp: 0, wolken: 0, aufgaben: {},
  welten: Object.fromEntries(WELT_IDS.map((w) => [w, { runden: 0, sterne: 0, tropfen: 0 }])) as Record<WeltId, Rekord>,
});

/** Sterne eines Laufs: je selbst gelöster Aufgabe einer, dazu die ersprungenen. */
export const sterneVon = (l: Lauf) => l.sterne.length + l.ergebnisse.filter((e) => e && e !== 'gezeigt').length;
export const sterneGesamt = (welt: WeltId) => RAEUME + 1 + LEVELS[welt].sterne.length;
export const hatBegonnen = (l: Lauf | undefined) => !!l && (l.ergebnisse.some((e) => e) || l.tropfen.length > 0);

/** Buch einschließlich eines Durchgangs. */
export function mitLauf(b: Buch, welt: WeltId, l: Lauf): Buch {
  const n = structuredClone(b), r = n.welten[welt];
  if (l.fertig) r.runden++;
  r.sterne = Math.max(r.sterne, sterneVon(l)); r.tropfen = Math.max(r.tropfen, l.tropfen.length);
  n.tropfen += l.tropfen.length; n.spruenge += l.spruenge; n.kaestchen += l.kaestchen; n.hopp += l.hopp; n.wolken += l.wolken;
  l.ergebnisse.forEach((e, i) => { if (e) (n.aufgaben[WELTEN[welt].raeume[i][0]] ??= zeile())[e]++; });
  return n;
}
/** Buch mit allen laufenden Durchgängen. */
export const gesamtBuch = (s: Stand) => WELT_IDS.reduce((b, w) => (s.laeufe[w] ? mitLauf(b, w, s.laeufe[w]!) : b), s.buch);
export const zeileVon = (b: Buch, art: string): Zeile => b.aufgaben[art] ?? zeile();

/** Stand des Prototyps mit nur einer Welt. */
interface Alt { version: 1; ton: boolean; lauf: Lauf; buch: { laeufe: number; tropfen: number; spruenge: number; kaestchen: number; hopp: number; wolken: number; meisteSterne: number; meisteTropfen: number; aufgaben: Record<string, Zeile> } }

export function lade(): Stand {
  try {
    const s = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? 'null') as Stand | Alt | null;
    if (s?.version === 2 && s.buch?.welten && s.laeufe) return s;
    if (s?.version === 1 && s.lauf?.ergebnisse?.length === RAEUME + 1 && s.buch?.aufgaben) {
      const b = neuesBuch(), a = s.buch;
      Object.assign(b, { tropfen: a.tropfen, spruenge: a.spruenge, kaestchen: a.kaestchen, hopp: a.hopp, wolken: a.wolken, aufgaben: a.aufgaben });
      b.welten.tinte = { runden: a.laeufe, sterne: a.meisteSterne, tropfen: a.meisteTropfen };
      return { version: 2, ton: s.ton, laeufe: { tinte: s.lauf }, buch: b };
    }
  } catch { /* nichts Brauchbares gespeichert */ }
  return { version: 2, ton: true, laeufe: {}, buch: neuesBuch() };
}
export function speichere(s: Stand) {
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify(s)); } catch { /* privater Modus: Spiel läuft ohne Speichern */ }
}
