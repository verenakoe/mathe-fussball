import { f } from './format';
import { addition, division, lies, multiplikation, subtraktion } from './schriftlich';
import type { Aufgabe, Block, ChancenTyp, Raster, Rechenart, Schuss } from './typen';
import { Zufall } from './zufall';
import { LAENGE, type LaengenName } from './einheiten';

type Roh = Omit<Aufgabe, 'startwert' | 'typ' | 'schuss'>;
type Gen = (z: Zufall) => Roh;

const text = (t: string): Block => ({ art: 'text', text: t });
const rechnung = (links: string, ergebnis: number, vor?: string, einheit?: string): Block => ({ art: 'rechnung', links, ergebnis, vor, einheit });
const zahlAntwort = (wert: number) => ({
  eingabe: { art: 'zahlen' as const, felder: [{}] },
  antwort: { art: 'zahlen' as const, werte: [{ wert }] },
});
const ZEICHEN: Record<Rechenart, string> = { add: '+', sub: '−', mul: '·', div: ':' };

/* ---------- Zahlen für schriftliche Rechnungen ---------- */

export function addZahlen(z: Zufall): number[] {
  for (;;) {
    const n = z.ja(0.4) ? 3 : 2;
    const s = Array.from({ length: n }, (_, i) => z.zahl(i === 1 && z.ja(0.3) ? 120 : 1012, n === 3 ? 4800 : 7800));
    if (s.reduce((a, b) => a + b, 0) <= 10000) return s;
  }
}
export function subZahlen(z: Zufall): [number, number] {
  const m = z.ja(0.15) ? 10000 : z.zahl(2100, 9899);
  return [m, z.zahl(m === 10000 ? 1200 : 640, m - 1020)];
}
export function mulZahlen(z: Zufall): [number, number] {
  for (;;) {
    const a = z.ja(0.75) ? z.zahl(102, 620) : z.zahl(23, 99);
    const b = z.zahl(12, 96);
    if (b % 10 !== 0 && a * b <= 10000 && a * b >= 1000) return [a, b];
  }
}
export function divZahlen(z: Zufall): [number, number] {
  for (;;) {
    const d = z.zahl(3, 9);
    const q = z.zahl(112, 1650);
    const a = d * q;
    if (a >= 1000 && a <= 9999) return [a, d];
  }
}

function rasterFuer(op: Rechenart, z: Zufall): { raster: Raster; zahlen: number[] } {
  if (op === 'add') { const s = addZahlen(z); return { raster: addition(s), zahlen: s }; }
  if (op === 'sub') { const s = subZahlen(z); return { raster: subtraktion(...s), zahlen: s }; }
  if (op === 'mul') { const s = mulZahlen(z); return { raster: multiplikation(...s), zahlen: s }; }
  const s = divZahlen(z);
  return { raster: division(...s), zahlen: s };
}
const ohneUebertraege = (r: Raster): Raster => ({ ...r, uebertraege: [] });

/* ---------- Klecksaufgabe ---------- */

const klecks = (schwer: boolean): Gen => (z) => {
  const op: Rechenart = schwer ? z.aus(['mul', 'div'] as const) : z.aus(['add', 'sub'] as const);
  const { raster } = rasterFuer(op, z);
  const erlaubt: number[] = [];
  for (const [name, idx] of Object.entries(raster.zeilen)) {
    if (name === 'rest') continue;
    // Bei der Division sind führende Nullen der Restzeilen fix, die angeschriebene 0 bei t1 ebenso
    idx.forEach((i, k) => {
      if (/^z\d/.test(name) && k < idx.length - 2) return;
      if (name === 't1' && k === idx.length - 1) return;
      erlaubt.push(i);
    });
  }
  const anzahl = schwer ? z.zahl(3, 4) : 2;
  const kleckse = z.mische(erlaubt).slice(0, anzahl);
  kleckse.sort((a, b) => raster.zellen[a].r - raster.zellen[b].r || raster.zellen[a].c - raster.zellen[b].c);
  return {
    titel: 'Verschmierter Statistikzettel',
    text: ['Tippe auf einen Klecks und gib die verdeckte Ziffer ein.'],
    raster: ohneUebertraege(raster),
    eingabe: { art: 'klecks', kleckse },
    antwort: { art: 'klecks', ziffern: kleckse.map((i) => Number(raster.zellen[i].z)) },
    loesung: [text('So lautet die vollständige Rechnung:'), { art: 'raster', raster }],
    papier: schwer,
  };
};

/* ---------- VAR-Prüfung ---------- */

interface Fall { falsch: Raster; richtig: Raster; zelle: number | null; grund: string }

const einmal = (n: number, k: number) => Math.floor(n / 10 ** k) % 10;

/** Schreibt eine falsche Ziffer in Zeile e einer Addition oder Subtraktion. */
function ziffernfehler(richtig: Raster, name: string, stelleVonRechts: number, neu: number): { falsch: Raster; zelle: number } {
  const zelle = richtig.zeilen[name].at(-1 - stelleVonRechts)!;
  const zellen = richtig.zellen.map((c, i) => (i === zelle ? { ...c, z: String(neu) } : c));
  return { falsch: { ...richtig, zellen }, zelle };
}

function varAddSub(z: Zufall, op: 'add' | 'sub'): Fall | null {
  const { raster, zahlen } = rasterFuer(op, z);
  const moeglich: { k: number; neu: number; grund: string }[] = [];
  const breite = String(op === 'add' ? zahlen.reduce((a, b) => a + b, 0) : zahlen[0] - zahlen[1]).length;
  let u = 0;
  for (let k = 0; k < breite; k++) {
    for (const [faktor, grund] of [[0, 'Der Übertrag wurde vergessen.'], [2, 'Der Übertrag wurde doppelt gezählt.']] as const) {
      if (!u) continue;
      if (op === 'add') {
        const spalte = zahlen.reduce((a, s) => a + einmal(s, k), 0);
        const t = spalte + u, t2 = spalte + faktor * u;
        if (Math.floor(t / 10) === Math.floor(t2 / 10)) moeglich.push({ k, neu: t2 % 10, grund });
      } else {
        const oben = einmal(zahlen[0], k), unten = einmal(zahlen[1], k);
        const weiter = unten + u > oben ? 10 : 0;
        const e2 = oben + weiter - unten - faktor * u;
        if (e2 >= 0 && e2 <= 9) moeglich.push({ k, neu: e2, grund });
      }
    }
    if (op === 'add') u = Math.floor((zahlen.reduce((a, s) => a + einmal(s, k), 0) + u) / 10);
    else u = einmal(zahlen[1], k) + u > einmal(zahlen[0], k) ? 1 : 0;
  }
  const ok = moeglich.filter((m) => !(m.k === breite - 1 && m.neu === 0));
  if (!ok.length) return null;
  const w = z.aus(ok);
  return { ...ziffernfehler(raster, 'e', w.k, w.neu), richtig: raster, grund: w.grund };
}

function varMul(z: Zufall): Fall | null {
  const [a, m] = mulZahlen(z);
  const richtig = multiplikation(a, m);
  const mz = Math.floor(m / 10), me = m % 10;
  const art = z.aus(['einmaleins', 'einmaleins', 'uebertrag', 'null', 'summe'] as const);
  if (art === 'null') {
    const t1 = a * mz, t2 = a * me;
    if (t1 % 10 === 0) return null; // dort stünde zufällig doch eine 0
    const falsch = multiplikation(a, m, { t1: String(t1), e: String(t1 + t2) });
    return { falsch, richtig, zelle: falsch.zeilen.t1.at(-1)!, grund: 'In der Zehnerzeile fehlt die angeschriebene 0.' };
  }
  if (art === 'summe') {
    const t1 = a * mz * 10, t2 = a * me;
    const wahl: { k: number; neu: number }[] = [];
    let u = 0;
    const breite = String(a * m).length;
    for (let k = 0; k < breite; k++) {
      const s = einmal(t1, k) + einmal(t2, k);
      if (u && Math.floor(s / 10) === Math.floor((s + u) / 10) && !(k === breite - 1 && s % 10 === 0)) wahl.push({ k, neu: s % 10 });
      u = Math.floor((s + u) / 10);
    }
    if (!wahl.length) return null;
    const w = z.aus(wahl);
    return { ...ziffernfehler(richtig, 'e', w.k, w.neu), richtig, grund: 'Beim Zusammenzählen wurde der Übertrag vergessen.' };
  }
  // Fehler in einem Teilprodukt, danach folgerichtig weitergerechnet
  const zehner = z.ja(0.5);
  const faktor = zehner ? mz : me;
  const wahl: { k: number; diff: number; grund: string }[] = [];
  let u = 0;
  const la = String(a).length;
  for (let k = 0; k < la; k++) {
    const t = einmal(a, k) * faktor + u;
    const kandidaten = art === 'uebertrag' ? (u ? [-u, u] : []) : faktor > 1 ? [-faktor, faktor] : [];
    for (const d of kandidaten) {
      if (t + d < 0 || Math.floor((t + d) / 10) !== Math.floor(t / 10)) continue;
      if (k === la - 1 && t + d === 0) continue;
      const grund = art === 'einmaleins'
        ? `Einmaleins-Fehler: ${einmal(a, k)} · ${faktor} = ${einmal(a, k) * faktor}.`
        : d < 0 ? 'Der Übertrag wurde vergessen.' : 'Der Übertrag wurde doppelt gezählt.';
      wahl.push({ k, diff: d * 10 ** k, grund });
    }
    u = Math.floor(t / 10);
  }
  if (!wahl.length) return null;
  const w = z.aus(wahl);
  const t1 = (a * mz + (zehner ? w.diff : 0)) * 10;
  const t2 = a * me + (zehner ? 0 : w.diff);
  if (t1 + t2 > 10000) return null;
  const falsch = multiplikation(a, m, { t1: String(t1), t2: String(t2), e: String(t1 + t2) });
  const zelle = falsch.zeilen[zehner ? 't1' : 't2'].at(-1 - w.k - (zehner ? 1 : 0))!;
  return { falsch, richtig, zelle, grund: w.grund };
}

function varDiv(z: Zufall): Fall | null {
  const [a, d] = divZahlen(z);
  const richtig = division(a, d);
  const schritte = Object.keys(richtig.zeilen).filter((n) => /^z\d/.test(n)).length;
  const schritt = z.zahl(0, schritte - 1);
  const zeile = lies(richtig, 'z' + (schritt + 1));
  const rest = Number(zeile.at(-2)), stelle = Number(zeile.at(-1));
  if (z.ja(0.6)) {
    const wert = rest + z.aus([-1, 1]);
    if (wert < 0 || wert >= d) return null;
    const falsch = division(a, d, { schritt, art: 'rest', wert });
    return { falsch, richtig, zelle: falsch.zeilen['z' + (schritt + 1)].at(-2)!, grund: `Der Rest stimmt nicht. Richtig ist ${rest}.` };
  }
  // Verrutscht: Nachbarstelle des Dividenden statt der nächsten Stelle
  const za = String(a).split('').map(Number);
  const pos = za.length - schritte + schritt;
  const nachbarn = [za[pos - 1], za[pos + 1]].filter((x) => x !== undefined && x !== stelle);
  if (!nachbarn.length) return null;
  const falsch = division(a, d, { schritt, art: 'stelle', wert: z.aus(nachbarn) });
  return { falsch, richtig, zelle: falsch.zeilen['z' + (schritt + 1)].at(-1)!, grund: `Die Stelle wurde falsch herabgeholt. Richtig ist ${stelle}.` };
}

const varPruefung = (schwer: boolean): Gen => (z) => {
  const op: Rechenart = schwer ? z.aus(['mul', 'div'] as const) : z.aus(['add', 'sub'] as const);
  let fall: Fall | null = null;
  if (schwer && z.ja(0.2)) {
    const { raster } = rasterFuer(op, z);
    fall = { falsch: raster, richtig: raster, zelle: null, grund: 'Die Rechnung ist fehlerfrei.' };
  }
  while (!fall) fall = op === 'mul' ? varMul(z) : op === 'div' ? varDiv(z) : varAddSub(z, op);
  return {
    titel: 'VAR-Prüfung',
    text: [schwer
      ? 'Prüfe die Rechnung. Tippe auf das Kästchen, in dem der Fehler entsteht. Vielleicht stimmt auch alles.'
      : 'In der Rechnung steckt ein Fehler. Tippe auf das Kästchen, in dem er entsteht.'],
    raster: ohneUebertraege(fall.falsch),
    eingabe: { art: 'var', keinFehler: schwer },
    antwort: { art: 'var', zelle: fall.zelle },
    loesung: fall.zelle === null
      ? [text(fall.grund), { art: 'raster', raster: fall.richtig }]
      : [text(fall.grund + ' Hier entsteht der Fehler:'), { art: 'raster', raster: ohneUebertraege(fall.falsch), markiert: fall.zelle },
         text('So ist es richtig:'), { art: 'raster', raster: fall.richtig }],
    papier: schwer,
  };
};

/* ---------- Zahlenrätsel ---------- */

const VIELFACH: Record<number, string> = { 2: 'das Doppelte', 3: 'das Dreifache', 4: 'das Vierfache', 5: 'das Fünffache' };

function raetselTitel(z: Zufall, n: number): string {
  if (n >= 1 && n <= 99) return 'Gesucht: die Rückennummer';
  if (n >= 1000 && z.ja(0.6)) return 'Gesucht: die Zuschauerzahl';
  return 'Gesucht: der Transfercode';
}

const raetselLeicht: Gen = (z) => {
  const art = z.zahl(1, 4);
  if (art <= 2) {
    const mitVielfach = art === 2;
    const k = z.zahl(2, 5);
    const y = mitVielfach ? z.zahl(2, 12) * 10 : z.zahl(3, 40) * 5;
    const ziel = mitVielfach ? y * k : y;
    const kleiner = z.ja(0.5) || ziel < 30;
    const x = kleiner ? z.zahl(11, 89) : z.zahl(11, Math.min(89, ziel - 5));
    const erg = kleiner ? ziel + x : ziel - x;
    return {
      titel: raetselTitel(z, erg),
      text: [`Ich denke mir eine Zahl. Wenn ich sie um ${f(x)} ${kleiner ? 'verkleinere' : 'vergrößere'}, erhalte ich ${mitVielfach ? `${VIELFACH[k]} von ${f(y)}` : f(y)}. Wie heißt meine Zahl?`],
      ...zahlAntwort(erg),
      loesung: [
        ...(mitVielfach ? [rechnung(`${k} · ${f(y)}`, ziel)] : []),
        text('Rechne mit der Umkehraufgabe:'),
        rechnung(`${f(ziel)} ${kleiner ? '+' : '−'} ${f(x)}`, erg),
      ],
    };
  }
  if (art === 3) {
    const b = z.zahl(3, 60) * 10, diff = z.zahl(2, 30) * 10, a = b + diff;
    const plus = z.ja(0.5) || diff < 40;
    const c = plus ? z.zahl(12, 95) : z.zahl(11, diff - 10);
    const erg = plus ? diff + c : diff - c;
    return {
      titel: raetselTitel(z, erg),
      text: [`Berechne den Unterschied der Zahlen ${f(a)} und ${f(b)}. ${plus ? 'Addiere zum Ergebnis' : 'Subtrahiere vom Ergebnis'} die Zahl ${f(c)}. Wie heißt die Zahl?`],
      ...zahlAntwort(erg),
      loesung: [rechnung(`${f(a)} − ${f(b)}`, diff), rechnung(`${f(diff)} ${plus ? '+' : '−'} ${f(c)}`, erg)],
    };
  }
  const d = z.zahl(2, 9), q = z.zahl(2, 9) * z.aus([10, 100]);
  const plus = z.ja(0.5);
  const c = z.zahl(3, Math.min(q - 1, 18));
  const erg = plus ? q + c : q - c;
  return {
    titel: raetselTitel(z, erg),
    text: [`Finde den Quotienten aus ${f(d * q)} und ${d}. ${plus ? 'Addiere' : 'Subtrahiere'} ${c}. Wie heißt die Zahl?`],
    ...zahlAntwort(erg),
    loesung: [rechnung(`${f(d * q)} : ${d}`, q), rechnung(`${f(q)} ${plus ? '+' : '−'} ${c}`, erg)],
  };
};

interface Schritt { op: '+' | '−' | '·' | ':'; n: number; wort?: 'doppelt' | 'halb' | 'drittel' }
const wende = (w: number, s: Schritt) => (s.op === '+' ? w + s.n : s.op === '−' ? w - s.n : s.op === '·' ? w * s.n : w / s.n);
const UMKEHR = { '+': '−', '−': '+', '·': ':', ':': '·' } as const;

function naechsterSchritt(z: Zufall, w: number, zuletzt: string): Schritt | null {
  const s = z.aus<Schritt>([
    { op: '+', n: z.zahl(13, 480) }, { op: '−', n: z.zahl(13, 480) },
    { op: '·', n: 2, wort: 'doppelt' }, { op: ':', n: 2, wort: 'halb' }, { op: ':', n: 3, wort: 'drittel' },
    { op: '·', n: z.zahl(3, 6) }, { op: ':', n: z.zahl(4, 9) },
  ]);
  const n = wende(w, s);
  const gruppe = '+−'.includes(s.op) ? 'strich' : 'punkt' + s.op;
  if (gruppe === zuletzt || !Number.isInteger(n) || n < 4 || n > 10000) return null;
  if (zuletzt.startsWith('punkt') && gruppe.startsWith('punkt') && zuletzt !== gruppe) return null;
  return s;
}

function kette(z: Zufall, start: number, laenge: number): Schritt[] | null {
  const schritte: Schritt[] = [];
  let w = start, zuletzt = '';
  for (let versuch = 0; schritte.length < laenge && versuch < 60; versuch++) {
    const s = naechsterSchritt(z, w, zuletzt);
    if (!s) continue;
    schritte.push(s);
    w = wende(w, s);
    zuletzt = '+−'.includes(s.op) ? 'strich' : 'punkt' + s.op;
  }
  return schritte.length === laenge ? schritte : null;
}

function befehl(s: Schritt): string {
  if (s.wort === 'doppelt') return 'Verdopple das Ergebnis.';
  if (s.wort === 'halb') return 'Halbiere das Ergebnis.';
  if (s.wort === 'drittel') return 'Drittele das Ergebnis.';
  if (s.op === '+') return `Addiere ${f(s.n)}.`;
  if (s.op === '−') return `Subtrahiere ${f(s.n)}.`;
  return s.op === '·' ? `Multipliziere das Ergebnis mit ${s.n}.` : `Dividiere das Ergebnis durch ${s.n}.`;
}

function nebensatz(s: Schritt, erster: boolean): string {
  const vorne = erster ? (s.op === '−' ? 'von ihr ' : s.op === '+' ? 'zu ihr ' : 'sie ') : s.wort ? 'das Ergebnis ' : 'danach ';
  if (s.wort) return vorne + { doppelt: 'verdoppelst', halb: 'halbierst', drittel: 'drittelst' }[s.wort];
  return vorne + { '+': `${f(s.n)} addierst`, '−': `${f(s.n)} subtrahierst`, '·': `mit ${s.n} multiplizierst`, ':': `durch ${s.n} dividierst` }[s.op];
}

const raetselSchwer: Gen = (z) => {
  if (z.ja(0.5)) {
    // Umkehrkette
    for (;;) {
      const x = z.zahl(24, 900);
      const s = kette(z, x, z.zahl(3, 4));
      if (!s) continue;
      const werte = s.reduce<number[]>((w, t) => [...w, wende(w.at(-1)!, t)], [x]);
      const saetze = s.map((t, i) => nebensatz(t, i === 0));
      const zurueck = s.map((t, i) => rechnung(`${f(werte[i + 1])} ${UMKEHR[t.op]} ${f(t.n)}`, werte[i])).reverse();
      return {
        titel: raetselTitel(z, x),
        text: [`Du erhältst meine Zahl, wenn du ${saetze.join(', ')} und bei der Zahl ${f(werte.at(-1)!)} landest. Wie heißt meine Zahl?`],
        ...zahlAntwort(x),
        loesung: [text('Rechne rückwärts, immer mit der Umkehraufgabe:'), ...zurueck],
        papier: true,
      };
    }
  }
  for (;;) {
    let anfang: string, start: number;
    const l: Block[] = [];
    const art = z.zahl(1, 5);
    if (art === 1) {
      const d = z.zahl(3, 9); start = z.zahl(60, 1100);
      if (d * start > 9999) continue;
      anfang = `Finde den Quotienten aus ${f(d * start)} und ${d}.`; l.push(rechnung(`${f(d * start)} : ${d}`, start));
    } else if (art === 2) {
      const a = z.zahl(23, 240), b = z.zahl(3, 9); start = a * b;
      anfang = `Berechne das Produkt aus ${f(a)} und ${b}.`; l.push(rechnung(`${f(a)} · ${b}`, start));
    } else if (art === 3) {
      const a = z.zahl(400, 4000), b = z.zahl(120, a - 100); start = a - b;
      anfang = `Berechne den Unterschied der Zahlen ${f(a)} und ${f(b)}.`; l.push(rechnung(`${f(a)} − ${f(b)}`, start));
    } else if (art === 4) {
      const a = z.zahl(130, 3000), b = z.zahl(130, 3000); start = a + b;
      anfang = `Berechne die Summe aus ${f(a)} und ${f(b)}.`; l.push(rechnung(`${f(a)} + ${f(b)}`, start));
    } else {
      const n = z.aus([3, 4]), d = z.aus([3, 9]), max = 10 ** n - 1; start = max / d;
      anfang = `Wähle die höchste ${n}-stellige Zahl. Dividiere sie durch ${d}.`; l.push(rechnung(`${f(max)} : ${d}`, start));
    }
    const s = kette(z, start, z.zahl(2, 3));
    if (!s) continue;
    let w = start;
    for (const t of s) { const n = wende(w, t); l.push(rechnung(`${f(w)} ${t.op} ${f(t.n)}`, n)); w = n; }
    return {
      titel: raetselTitel(z, w),
      text: [`${anfang} ${s.map(befehl).join(' ')} Wie heißt die Zahl?`],
      ...zahlAntwort(w), loesung: l, papier: true,
    };
  }
};

/* ---------- Fachbegriffe ---------- */

const ROLLEN: Record<Rechenart, [string, string, string]> = {
  add: ['Summand', 'Summand', 'Summe'],
  sub: ['Minuend', 'Subtrahend', 'Differenz'],
  mul: ['Faktor', 'Faktor', 'Produkt'],
  div: ['Dividend', 'Divisor', 'Quotient'],
};
const ALLE_ROLLEN = [...new Set(Object.values(ROLLEN).flat())];
const ARTIKEL: Record<string, string> = { Summand: 'der', Summe: 'die', Minuend: 'der', Subtrahend: 'der', Differenz: 'die', Faktor: 'der', Produkt: 'das', Dividend: 'der', Divisor: 'der', Quotient: 'der' };

const begriffeLeicht: Gen = (z) => {
  const op = z.aus(['add', 'sub', 'sub', 'mul', 'div', 'div'] as const);
  let a: number, b: number, e: number;
  do {
    if (op === 'add') { a = z.zahl(120, 890); b = z.zahl(120, 890); e = a + b; }
    else if (op === 'sub') { a = z.zahl(400, 980); b = z.zahl(110, 390); e = a - b; }
    else if (op === 'mul') { a = z.zahl(12, 89); b = z.zahl(3, 9); e = a * b; }
    else { b = z.zahl(3, 9); e = z.zahl(12, 89); a = b * e; }
  } while (a === b || b === e || a === e);
  const zahlen = [a, b, e].map(f);
  const teile = [zahlen[0], ZEICHEN[op], zahlen[1], '=', zahlen[2]];
  const welche = z.zahl(0, 2);
  const rolle = ROLLEN[op][welche];
  const eindeutig = ROLLEN[op].filter((r) => r === rolle).length === 1;
  const loesung: Block[] = [
    text(`${ROLLEN[op][0]} ${ZEICHEN[op]} ${ROLLEN[op][1]} = ${ROLLEN[op][2]}`),
    text(`${zahlen[welche]} ist ${eindeutig ? ARTIKEL[rolle] : 'ein'} ${rolle}.`),
  ];
  // Bei + und · heißen zwei Zahlen gleich, dort wird nur nach dem Namen gefragt
  if (eindeutig && z.ja(0.5)) {
    const optionen = z.mische(zahlen);
    return {
      titel: 'Fachbegriffe', text: [`Welche Zahl ist ${ARTIKEL[rolle]} ${rolle}?`], gleichung: { teile },
      eingabe: { art: 'wahl', optionen, mehrfach: false },
      antwort: { art: 'wahl', idx: [optionen.indexOf(zahlen[welche])] }, loesung,
    };
  }
  const eigene = ROLLEN[op].filter((r) => r !== rolle);
  const fremde = z.mische(ALLE_ROLLEN.filter((r) => !ROLLEN[op].includes(r)));
  const optionen = z.mische([rolle, ...new Set(eigene), ...fremde].slice(0, 4));
  return {
    titel: 'Fachbegriffe', text: ['Wie heißt die markierte Zahl in dieser Rechnung?'],
    gleichung: { teile, markiert: [0, 2, 4][welche] },
    eingabe: { art: 'wahl', optionen, mehrfach: false },
    antwort: { art: 'wahl', idx: [optionen.indexOf(rolle)] }, loesung,
  };
};

const begriffeSchwer: Gen = (z) => {
  const art = z.zahl(1, 8);
  let satz: string, erg: number, links: string;
  if (art === 1) { const a = z.zahl(23, 240), b = z.zahl(3, 9); erg = a * b; satz = `Berechne das Produkt aus ${f(a)} und ${b}.`; links = `${f(a)} · ${b}`; }
  else if (art === 2) { const b = z.zahl(3, 9); erg = z.zahl(45, 680); satz = `Der Dividend ist ${f(b * erg)}, der Divisor ist ${b}. Berechne den Quotienten.`; links = `${f(b * erg)} : ${b}`; }
  else if (art === 3) { const a = z.zahl(900, 6000), b = z.zahl(210, 880); erg = a - b; satz = `Der Minuend ist ${f(a)}, der Subtrahend ist ${f(b)}. Berechne die Differenz.`; links = `${f(a)} − ${f(b)}`; }
  else if (art === 4) { const a = z.zahl(400, 4800), b = z.zahl(400, 4800); erg = a + b; satz = `Die Summanden heißen ${f(a)} und ${f(b)}. Berechne die Summe.`; links = `${f(a)} + ${f(b)}`; }
  else if (art === 5) { erg = z.zahl(23, 320); const b = z.zahl(3, 9); satz = `Das Produkt ist ${f(erg * b)}, ein Faktor ist ${b}. Wie heißt der andere Faktor?`; links = `${f(erg * b)} : ${b}`; }
  else if (art === 6) { const e = z.zahl(130, 3500), b = z.zahl(130, 3500); erg = e + b; satz = `Die Differenz ist ${f(e)}, der Subtrahend ist ${f(b)}. Wie heißt der Minuend?`; links = `${f(e)} + ${f(b)}`; }
  else if (art === 7) { const q = z.zahl(23, 320), b = z.zahl(3, 9); erg = q * b; satz = `Der Quotient ist ${f(q)}, der Divisor ist ${b}. Wie heißt der Dividend?`; links = `${f(q)} · ${b}`; }
  else { const s = z.zahl(200, 4000); erg = z.zahl(200, 4000); satz = `Die Summe ist ${f(s + erg)}, ein Summand ist ${f(s)}. Wie heißt der andere Summand?`; links = `${f(s + erg)} − ${f(s)}`; }
  const op: Rechenart = art === 4 || art === 6 ? 'add' : art === 3 || art === 8 ? 'sub' : art === 1 || art === 7 ? 'mul' : 'div';
  const [x, , y] = links.split(' ').map((t) => Number(t.replace(/\D/g, '')));
  const raster = op === 'add' ? addition([x, y]) : op === 'sub' ? subtraktion(x, y) : op === 'mul' ? multiplikation(x, y) : division(x, y);
  return { titel: 'Fachbegriffe', text: [satz], ...zahlAntwort(erg), loesung: [rechnung(links, erg), { art: 'raster', raster }], papier: true };
};

/* ---------- Runden ---------- */

const STUFEN: Record<number, string> = { 10: 'Zehner', 100: 'Hunderter', 1000: 'Tausender', 10000: 'Zehntausender' };
export const runde = (n: number, auf: number) => Math.floor((n + auf / 2) / auf) * auf;

export function rundungsLoesung(n: number, auf: number): Block[] {
  const stelle = Math.floor(n / (auf / 10)) % 10;
  const name = { 10: 'Einerstelle', 100: 'Zehnerstelle', 1000: 'Hunderterstelle', 10000: 'Tausenderstelle' }[auf];
  return [text(`Schau auf die ${name}: Dort steht ${stelle}. ${stelle >= 5 ? 'Ab 5 wird aufgerundet.' : 'Bis 4 wird abgerundet.'}`), text(`${f(n)} ≈ ${f(runde(n, auf))}`)];
}

const rundenAuf = (stufen: number[]): Gen => (z) => {
  const auf = z.aus(stufen);
  let n: number;
  do n = z.zahl(auf === 10 ? 112 : 1015, 9985); while (n % 10 === 0);
  return { titel: 'Runden', text: [`Runde ${f(n)} auf ${STUFEN[auf]}.`], ...zahlAntwort(runde(n, auf)), loesung: rundungsLoesung(n, auf) };
};

const rundenSchwer: Gen = (z) => {
  if (z.ja(0.45)) return rundenAuf([1000, 1000, 1000, 1000, 10000])(z);
  const auf = z.aus([10, 100, 100]);
  const ziel = z.zahl(11, 97) * 100 + (auf === 10 ? z.zahl(1, 9) * 10 : 0);
  const h = auf / 2;
  const rand = [ziel - h, ziel + h - 1];
  const falschRand = [ziel - h - 1, ziel + h];
  const drin = new Set<number>([z.aus(rand)]);
  const draussen = new Set<number>([z.aus(falschRand)]);
  const anzahl = z.zahl(2, 4);
  while (drin.size < anzahl) drin.add(z.zahl(ziel - h, ziel + h - 1));
  while (draussen.size < 6 - anzahl) draussen.add(z.ja(0.5) ? z.zahl(ziel + h, ziel + 2 * auf) : z.zahl(ziel - 2 * auf, ziel - h - 1));
  const zahlen = z.mische([...drin, ...draussen]);
  return {
    titel: 'Runden', text: [`Welche Zahlen ergeben auf ${STUFEN[auf]} gerundet ${f(ziel)}? Tippe alle an.`],
    eingabe: { art: 'wahl', optionen: zahlen.map(f), mehrfach: true },
    antwort: { art: 'wahl', idx: zahlen.flatMap((n, i) => (drin.has(n) ? [i] : [])) },
    loesung: [text(`Alle Zahlen von ${f(ziel - h)} bis ${f(ziel + h - 1)} ergeben gerundet ${f(ziel)}.`), text(`Richtig sind: ${zahlen.filter((n) => drin.has(n)).map(f).join(', ')}`)],
  };
};

/* ---------- Zahlenstrahl ---------- */

const strahl = (schwer: boolean): Gen => (z) => {
  const schritt = schwer ? z.aus([2, 5, 20, 25, 50, 200, 250, 500]) : z.aus([1, 10, 100]);
  // Beschriftet wird jeder k-te Teilstrich
  const k = schwer ? z.aus([4, 5]) : 10;
  const teile = schwer ? k * z.aus([2, 3]) : 20;
  const gross = schritt * k;
  const maxStart = Math.floor((10000 - teile * schritt) / gross);
  const von = z.zahl(0, maxStart) * gross;
  let teil: number;
  do teil = z.zahl(1, teile - 1); while (teil % k === 0);
  const beschriftet = Array.from({ length: teile / k + 1 }, (_, i) => von + i * gross);
  const erg = von + teil * schritt;
  const davor = von + Math.floor(teil / k) * gross;
  const n = teil % k;
  return {
    titel: 'Zahlenstrahl',
    text: [schwer ? 'Finde zuerst heraus, wie groß ein Schritt ist. Welche Zahl ist markiert?' : `Ein Schritt ist ${f(schritt)}. Welche Zahl ist markiert?`],
    strahl: { von, bis: von + teile * schritt, teile, beschriftet, pfeile: [{ teil, name: '?' }] },
    ...zahlAntwort(erg),
    loesung: [
      ...(schwer ? [text(`Von ${f(von)} bis ${f(von + gross)} sind es ${k} Schritte.`), rechnung(`${f(gross)} : ${k}`, schritt, 'Ein Schritt:')] : []),
      rechnung(`${f(davor)} + ${n} · ${f(schritt)}`, erg),
    ],
  };
};

/* ---------- Längenmaße ---------- */

const laengenLeicht: Gen = (z) => {
  const [gross, klein] = z.aus<[LaengenName, LaengenName]>([['m', 'dm'], ['dm', 'cm'], ['cm', 'mm'], ['m', 'cm'], ['km', 'm'], ['dm', 'mm']]);
  const k = LAENGE[gross] / LAENGE[klein];
  const n = z.zahl(2, k === 10 ? 60 : 9);
  const runter = z.ja(0.6);
  const [a, ea, b, eb] = runter ? [n, gross, n * k, klein] : [n * k, klein, n, gross];
  return {
    titel: 'Längenmaße', text: [`${f(a)} ${ea} = ? ${eb}`],
    eingabe: { art: 'zahlen', felder: [{ nach: eb }] }, antwort: { art: 'zahlen', werte: [{ wert: b }] },
    loesung: [text(`1 ${gross} = ${f(k)} ${klein}`), text(`${f(a)} ${ea} = ${f(b)} ${eb}`)],
  };
};

const laengenSchwer: Gen = (z) => {
  if (z.ja(0.3)) {
    // Rest gesucht: 325 cm = 3 m ? cm
    const [gross, klein] = z.aus<[LaengenName, LaengenName]>([['m', 'cm'], ['km', 'm'], ['m', 'dm'], ['dm', 'mm']]);
    const k = LAENGE[gross] / LAENGE[klein];
    const g = z.zahl(2, 9), r = z.zahl(1, k - 1);
    return {
      titel: 'Längenmaße', text: [`${f(g * k + r)} ${klein} = ${g} ${gross} ? ${klein}`],
      eingabe: { art: 'zahlen', felder: [{ nach: klein }] }, antwort: { art: 'zahlen', werte: [{ wert: r }] },
      loesung: [text(`${g} ${gross} = ${f(g * k)} ${klein}`), rechnung(`${f(g * k + r)} − ${f(g * k)}`, r, undefined, klein)],
    };
  }
  const gruppen: LaengenName[][] = [['m', 'dm', 'cm'], ['m', 'dm', 'cm'], ['dm', 'cm', 'mm'], ['m', 'cm'], ['km', 'm'], ['m', 'dm', 'mm'], ['m', 'cm', 'mm']];
  const g = z.aus(gruppen);
  const ziel = g.at(-1)!;
  const teile = g.map((e, i) => {
    if (i === 0) return { e, n: z.zahl(2, 9) };
    const platz = LAENGE[g[i - 1]] / LAENGE[e];
    return { e, n: z.zahl(1, platz - 1) };
  });
  const werte = teile.map((t) => (t.n * LAENGE[t.e]) / LAENGE[ziel]);
  const summe = werte.reduce((a, b) => a + b, 0);
  return {
    titel: 'Längenmaße', text: [`${teile.map((t) => `${t.n} ${t.e}`).join(' ')} = ? ${ziel}`],
    eingabe: { art: 'zahlen', felder: [{ nach: ziel }] }, antwort: { art: 'zahlen', werte: [{ wert: summe }] },
    loesung: [
      ...teile.slice(0, -1).map((t, i) => text(`${t.n} ${t.e} = ${f(werte[i])} ${ziel}`)),
      rechnung(werte.map(f).join(' + '), summe, undefined, ziel),
    ],
    papier: true,
  };
};

/* ---------- Kopfrechnen ---------- */

function kopfPaar(z: Zufall): { a: number; op: '+' | '−' | '·' | ':'; b: number; e: number } {
  for (;;) {
    const op = z.aus(['+', '−', '·', ':'] as const);
    const x = z.zahl(2, 9), y = z.zahl(2, 9);
    const p = z.aus([10, 100, 1000]);
    if (op === '·' && x * y * p <= 10000) return { a: x * p, op, b: y, e: x * y * p };
    if (op === ':' && x * y * p <= 10000) return { a: x * y * p, op, b: y, e: x * p };
    const q = z.aus([10, 100]);
    const a = z.zahl(12, 89) * q, b = z.zahl(3, 60) * q;
    if (op === '+' && a + b <= 10000) return { a, op, b, e: a + b };
    if (op === '−' && a - b > 0) return { a, op, b, e: a - b };
  }
}

const kopfLeicht: Gen = (z) => {
  const { a, op, b, e } = kopfPaar(z);
  const l: Block[] = [];
  if (op === ':' || op === '·') {
    const nullen = String(a).match(/0+$/)?.[0].length ?? 0;
    const p = 10 ** nullen;
    if (op === '·') l.push(rechnung(`${a / p} · ${b}`, (a / p) * b, 'Denk an'));
    else if ((a / p) % b === 0) l.push(rechnung(`${a / p} : ${b}`, a / p / b, 'Denk an'));
  }
  l.push(rechnung(`${f(a)} ${op} ${f(b)}`, e));
  return { titel: 'Kopfrechnen', text: [`${f(a)} ${op} ${f(b)} = ?`], ...zahlAntwort(e), loesung: l };
};

const kopfSchwer: Gen = (z) => {
  for (;;) {
    const { a, op, b, e } = kopfPaar(z);
    if (op === '+' || op === '−') continue;
    const s = z.aus<{ op: '+' | '−' | '·' | ':'; n: number }>([
      { op: '+', n: z.zahl(3, 45) * 10 }, { op: '−', n: z.zahl(3, 45) * 10 }, { op: '·', n: z.zahl(2, 5) }, { op: ':', n: z.zahl(2, 9) },
    ]);
    const e2 = wende(e, s);
    if (!Number.isInteger(e2) || e2 <= 0 || e2 > 10000 || (s.op === op) || ('·:'.includes(s.op) && s.n === b)) continue;
    const satz = { '+': `Addiere dann ${f(s.n)}.`, '−': `Subtrahiere dann ${f(s.n)}.`, '·': `Multipliziere das Ergebnis mit ${s.n}.`, ':': `Dividiere das Ergebnis durch ${s.n}.` }[s.op];
    return {
      titel: 'Kopfrechnen', text: [`Rechne ${f(a)} ${op} ${f(b)}. ${satz}`], ...zahlAntwort(e2),
      loesung: [rechnung(`${f(a)} ${op} ${f(b)}`, e), rechnung(`${f(e)} ${s.op} ${f(s.n)}`, e2)],
    };
  }
};

export const CHANCEN_GENERATOREN: Record<ChancenTyp, Record<Schuss, Gen>> = {
  klecks: { elfer: klecks(false), weit: klecks(true) },
  var: { elfer: varPruefung(false), weit: varPruefung(true) },
  raetsel: { elfer: raetselLeicht, weit: raetselSchwer },
  begriffe: { elfer: begriffeLeicht, weit: begriffeSchwer },
  runden: { elfer: rundenAuf([10, 100]), weit: rundenSchwer },
  strahl: { elfer: strahl(false), weit: strahl(true) },
  laengen: { elfer: laengenLeicht, weit: laengenSchwer },
  kopf: { elfer: kopfLeicht, weit: kopfSchwer },
};
