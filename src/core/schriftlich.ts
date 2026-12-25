import type { Raster, Zelle, Linie } from './typen';

const ziffern = (n: number) => String(n).split('');
const STELLEN = ['T', 'H', 'Z', 'E'];

class Bau {
  zellen: Zelle[] = [];
  uebertraege: Raster['uebertraege'] = [];
  linien: Linie[] = [];
  zeilen: Record<string, number[]> = {};
  zeichen(r: number, c: number, z: string, art: Zelle['art'] = 'zeichen') {
    this.zellen.push({ r, c, z, art });
  }
  /** Schreibt Ziffern so, dass die letzte in Spalte `ende` steht. */
  zahl(name: string, r: number, ende: number, text: string) {
    const z = text.split('');
    this.zeilen[name] = z.map((ch, i) => {
      this.zellen.push({ r, c: ende - z.length + 1 + i, z: ch, art: 'ziffer' });
      return this.zellen.length - 1;
    });
  }
  uebertrag(r: number, c: number, wert: number) {
    if (wert > 0) this.uebertraege.push({ r, c, z: String(wert) });
  }
  kopf(r: number, ende: number, stellen: number) {
    STELLEN.slice(4 - stellen).forEach((s, i) => this.zeichen(r, ende - stellen + 1 + i, s, 'kopf'));
  }
}

/** Addition: untereinander, Übertrag klein in der untersten Summandenzeile. */
export function addition(summanden: number[]): Raster {
  const b = new Bau();
  const summe = summanden.reduce((x, y) => x + y, 0);
  const breite = String(summe).length;
  const ende = breite; // Spalte 0 gehört dem Rechenzeichen
  const n = summanden.length;
  summanden.forEach((s, i) => {
    if (i) b.zeichen(i, 0, '+');
    b.zahl('s' + (i + 1), i, ende, String(s));
  });
  b.zahl('e', n, ende, String(summe));
  const laengste = Math.max(...summanden.map((s) => String(s).length));
  let u = 0;
  for (let k = 0; k < laengste; k++) {
    if (k) b.uebertrag(n - 1, ende - k, u);
    const teil = summanden.reduce((x, s) => x + (Math.floor(s / 10 ** k) % 10), u);
    u = Math.floor(teil / 10);
  }
  b.linien.push({ r: n - 1, c0: 1, c1: ende, art: 'einfach' }, { r: n, c0: 1, c1: ende, art: 'doppelt' });
  return { op: 'add', reihen: n + 1, spalten: ende + 1, ...teile(b) };
}

/** Subtraktion im Ergänzungsverfahren, Übertrag klein in der Zeile des Subtrahenden. */
export function subtraktion(minuend: number, subtrahend: number): Raster {
  if (subtrahend > minuend) throw new Error('Negatives Ergebnis');
  const b = new Bau();
  const breite = String(minuend).length;
  const ende = breite;
  const kopf = breite <= 4 ? 1 : 0;
  if (kopf) b.kopf(0, ende, breite);
  b.zahl('m', kopf, ende, String(minuend));
  b.zeichen(kopf + 1, 0, '−');
  b.zahl('s', kopf + 1, ende, String(subtrahend));
  b.zahl('e', kopf + 2, ende, String(minuend - subtrahend));
  let u = 0;
  for (let k = 0; k < breite; k++) {
    b.uebertrag(kopf + 1, ende - k, u);
    const oben = Math.floor(minuend / 10 ** k) % 10;
    const unten = (Math.floor(subtrahend / 10 ** k) % 10) + u;
    u = unten > oben ? 1 : 0;
  }
  b.linien.push({ r: kopf + 1, c0: 1, c1: ende, art: 'einfach' }, { r: kopf + 2, c0: 1, c1: ende, art: 'doppelt' });
  return { op: 'sub', reihen: kopf + 3, spalten: ende + 1, ...teile(b) };
}

/**
 * Multiplikation: Angabe in einer Zeile, zuerst Zehner mit angeschriebener 0, dann Einer, dann Summe.
 * Die Einerstelle steht bei zweistelligem Multiplikator unter dem Malpunkt.
 */
export function multiplikation(a: number, m: number, ersatz?: { t1?: string; t2?: string; e?: string }): Raster {
  const b = new Bau();
  const zweistellig = m >= 10;
  const la = String(a).length;
  const t1 = ersatz?.t1 ?? String(a * Math.floor(m / 10) * 10);
  const t2 = ersatz?.t2 ?? String(a * (m % 10));
  const e = ersatz?.e ?? String(a * m);
  const breite = Math.max(e.length, zweistellig ? Math.max(t1.length, t2.length) : 0);
  const einerRel = zweistellig ? la : la - 1;
  const start = Math.max(0, breite - 1 - einerRel);
  const einer = start + einerRel;
  b.zahl('a', 0, start + la - 1, String(a));
  b.zeichen(0, start + la, '·');
  b.zahl('b', 0, start + la + String(m).length, String(m));
  const rechts = start + la + String(m).length;
  // Überträge des ersten Teilprodukts stehen klein in der Angabezeile
  const erster = zweistellig ? Math.floor(m / 10) : m;
  let u = 0;
  ziffern(a).reverse().forEach((z, k) => {
    if (k) b.uebertrag(0, start + la - 1 - k, u);
    u = Math.floor((Number(z) * erster + u) / 10);
  });
  b.linien.push({ r: 0, c0: start, c1: rechts, art: 'einfach' });
  const links = einer - breite + 1;
  if (!zweistellig) {
    b.zahl('e', 1, einer, e);
    b.linien.push({ r: 1, c0: links, c1: einer, art: 'doppelt' });
    return { op: 'mul', reihen: 2, spalten: rechts + 1, ...teile(b) };
  }
  b.zahl('t1', 1, einer, t1);
  b.zahl('t2', 2, einer, t2);
  b.zahl('e', 3, einer, e);
  u = 0;
  const lt = Math.max(t1.length, t2.length);
  for (let k = 0; k < lt; k++) {
    if (k) b.uebertrag(2, einer - k, u);
    const s = Number(t1.at(-1 - k) ?? 0) + Number(t2.at(-1 - k) ?? 0) + u;
    u = Math.floor(s / 10);
  }
  b.linien.push({ r: 2, c0: links, c1: einer, art: 'einfach' }, { r: 3, c0: links, c1: einer, art: 'doppelt' });
  return { op: 'mul', reihen: 4, spalten: rechts + 1, ...teile(b) };
}

export interface DivisionsFehler {
  /** Nummer des Schritts, ab 0. */
  schritt: number;
  art: 'rest' | 'stelle';
  wert: number;
}

/** Kurzform der Division: unter dem Dividenden stehen nur Reste mit herabgeholter nächster Stelle. */
export function division(a: number, d: number, fehler?: DivisionsFehler): Raster {
  const b = new Bau();
  const za = ziffern(a).map(Number);
  const n = za.length;
  const erste = za[0] >= d || n === 1 ? 1 : 2;
  const kopf = n <= 4 ? 1 : 0;
  if (kopf) b.kopf(0, n - 1, n);
  b.zahl('a', kopf, n - 1, String(a));
  b.zeichen(kopf, n, ':');
  b.zahl('d', kopf, n + 1, String(d));
  b.zeichen(kopf, n + 2, '=');
  let teil = Number(za.slice(0, erste).join(''));
  let breite = erste;
  let quotient = '';
  let r = kopf + 1;
  let schritt = 0;
  for (let stelle = erste; ; stelle++, schritt++, r++) {
    quotient += Math.floor(teil / d);
    let rest = teil % d;
    if (fehler?.schritt === schritt && fehler.art === 'rest') rest = fehler.wert;
    if (stelle === n) {
      b.zahl('rest', r, n - 1, String(rest));
      b.zeichen(r, n, 'R');
      break;
    }
    let naechste = za[stelle];
    if (fehler?.schritt === schritt && fehler.art === 'stelle') naechste = fehler.wert;
    b.zahl('z' + (schritt + 1), r, stelle, String(rest).padStart(breite, '0') + naechste);
    teil = rest * 10 + naechste;
    breite = 2;
  }
  const q0 = n + 3;
  b.zahl('q', kopf, q0 + quotient.length - 1, quotient);
  b.linien.push({ r: kopf, c0: q0, c1: q0 + quotient.length - 1, art: 'doppelt' });
  return {
    op: 'div', reihen: r + 1, spalten: q0 + quotient.length, ...teile(b),
    bogen: { r: kopf, c: erste - 1 },
  };
}

function teile(b: Bau) {
  return { zellen: b.zellen, uebertraege: b.uebertraege, linien: b.linien, zeilen: b.zeilen };
}

export const lies = (r: Raster, name: string) => r.zeilen[name].map((i) => r.zellen[i].z).join('');
