/**
 * Unabhängiger Löser. Er sieht nur, was auch das Kind sieht (Text, Raster, Zahlenstrahl, Auswahl),
 * und rechnet die Antwort auf eigenem Weg aus, wo möglich durch Durchprobieren.
 * Er verwendet absichtlich keine Rechenfunktionen der Generatoren.
 */
import type { Antwort, Aufgabe, Raster } from './typen';

const MAX = 10000;
const zahlenIn = (t: string) => [...t.replace(/\u202f/g, '').matchAll(/\d+/g)].map((m) => Number(m[0]));
const glatt = (t: string) => t.replace(/\u202f/g, '');

export class LoeserFehler extends Error {}
const weg = (grund: string): never => { throw new LoeserFehler(grund); };

/* ---------- Ausdrücke auswerten ---------- */

/** Wertet "2 · 105 + 2 · 68" aus. `streng` prüft jeden Zwischenschritt auf Zahlenraum und Rest. */
export function werteAus(ausdruck: string, variablen: Record<string, number> = {}, streng = false): number {
  const token = glatt(ausdruck).match(/\d+|[a-z]|[+−·:()]/g) ?? [];
  let i = 0;
  const pruef = (n: number) => {
    if (streng && (!Number.isInteger(n) || n < 0 || n > MAX)) weg(`Zwischenergebnis ${n} in ${ausdruck}`);
    return n;
  };
  const atom = (): number => {
    const t = token[i++];
    if (t === '(') { const v = strich(); if (token[i++] !== ')') weg('Klammer'); return v; }
    if (t !== undefined && /^\d+$/.test(t)) return pruef(Number(t));
    if (t !== undefined && t in variablen) return variablen[t];
    return weg(`Unlesbar: ${ausdruck}`);
  };
  const punkt = (): number => {
    let v = atom();
    while (token[i] === '·' || token[i] === ':') {
      const op = token[i++], w = atom();
      if (op === ':' && streng && (w < 1 || w > 9)) weg(`Divisor ${w}`);
      v = pruef(op === '·' ? v * w : v / w);
    }
    return v;
  };
  const strich = (): number => {
    let v = punkt();
    while (token[i] === '+' || token[i] === '−') { const op = token[i++], w = punkt(); v = pruef(op === '+' ? v + w : v - w); }
    return v;
  };
  const v = strich();
  if (i !== token.length) weg(`Rest in ${ausdruck}`);
  return v;
}

/* ---------- Schriftliche Rechnungen ---------- */

type Zeilen = Record<string, string>;
const zeilenText = (r: Raster): Zeilen => Object.fromEntries(Object.entries(r.zeilen).map(([n, idx]) => [n, idx.map((i) => r.zellen[i].z).join('')]));
const N = Number;

/** Stimmt die ganze Rechnung, Zeile für Zeile? */
function stimmt(op: Raster['op'], t: Zeilen): boolean {
  for (const [name, s] of Object.entries(t)) if (s.length > 1 && s[0] === '0' && !/^z\d/.test(name)) return false;
  if (op === 'add') {
    let s = 0;
    for (const n in t) if (n[0] === 's') s += N(t[n]);
    return s === N(t.e) && s <= MAX;
  }
  if (op === 'sub') return N(t.s) + N(t.e) === N(t.m);
  if (op === 'mul') {
    const a = N(t.a), b = N(t.b), e = N(t.e);
    if (a * b !== e || e > MAX) return false;
    if (t.t1 === undefined) return t.b.length === 1;
    return N(t.t1) === a * N(t.b[0]) * 10 && N(t.t2) === a * N(t.b[1]);
  }
  const a = N(t.a), d = N(t.d);
  if (d < 1 || a % d !== 0 || a / d !== N(t.q) || t.rest !== '0') return false;
  // Rest nach k Stellen = Anfangsstück modulo Divisor
  const zeilen = Object.keys(t).filter((n) => /^z\d/.test(n)).length;
  if (t.q.length !== zeilen + 1) return false;
  const erste = t.a.length - zeilen;
  for (let k = 0; k < zeilen; k++) {
    const rest = N(t.a.slice(0, erste + k)) % d;
    if (N(t['z' + (k + 1)]) !== rest * 10 + N(t.a[erste + k])) return false;
  }
  return true;
}

function loeseKlecks(r: Raster, kleckse: number[]): number[] {
  const wo: { name: string; pos: number }[] = kleckse.map((i) => {
    for (const [name, idx] of Object.entries(r.zeilen)) { const pos = idx.indexOf(i); if (pos >= 0) return { name, pos }; }
    return weg('Klecks ohne Zeile');
  });
  const vorlage: Record<string, string[]> = Object.fromEntries(Object.entries(r.zeilen).map(([n, idx]) => [n, idx.map((i) => (kleckse.includes(i) ? '?' : r.zellen[i].z))]));
  const fest: Zeilen = {};
  for (const n in vorlage) if (!vorlage[n].includes('?')) fest[n] = vorlage[n].join('');
  const offen = [...new Set(wo.map((w) => w.name))];
  const treffer: number[][] = [];
  for (let k = 0; k < 10 ** kleckse.length; k++) {
    const z = String(k).padStart(kleckse.length, '0');
    wo.forEach((w, i) => { vorlage[w.name][w.pos] = z[i]; });
    const t: Zeilen = { ...fest };
    for (const n of offen) t[n] = vorlage[n].join('');
    if (stimmt(r.op, t)) { treffer.push(z.split('').map(Number)); if (treffer.length > 1) weg('Klecksaufgabe nicht eindeutig'); }
  }
  return treffer[0] ?? weg('Klecksaufgabe unlösbar');
}

/** Alle Kästchen, deren Ziffer nicht zu den vorher aufgeschriebenen Ziffern passt. */
function fehlerquellen(r: Raster): number[] {
  const t = zeilenText(r), falsch: number[] = [];
  const vergleiche = (name: string, soll: number) => {
    const s = String(soll), ist = t[name];
    if (s.length !== ist.length) weg('Falsche Länge');
    for (let i = 0; i < s.length; i++) if (s[i] !== ist[i]) falsch.push(r.zeilen[name][i]);
  };
  if (r.op === 'add') vergleiche('e', Object.keys(t).filter((n) => n[0] === 's').reduce((a, n) => a + N(t[n]), 0));
  else if (r.op === 'sub') vergleiche('e', N(t.m) - N(t.s));
  else if (r.op === 'mul') {
    const ohneNull = N(t.a) * N(t.b[0]);
    if (N(t.t1) === ohneNull && t.t1.at(-1) === '0') weg('Fehlende 0 ist nicht erkennbar');
    if (N(t.t1) === ohneNull) falsch.push(r.zeilen.t1.at(-1)!);
    else vergleiche('t1', ohneNull * 10);
    vergleiche('t2', N(t.a) * N(t.b[1]));
    vergleiche('e', N(t.t1) + N(t.t2));
  } else {
    const d = N(t.d), schritte = t.q.length - 1, erste = t.a.length - schritte;
    let teil = N(t.a.slice(0, erste));
    for (let k = 0; k <= schritte; k++) {
      if (N(t.q[k]) !== Math.floor(teil / d)) falsch.push(r.zeilen.q[k]);
      if (k === schritte) { if (N(t.rest) !== teil % d) falsch.push(r.zeilen.rest[0]); break; }
      const zeile = t['z' + (k + 1)], idx = r.zeilen['z' + (k + 1)];
      if (N(zeile.at(-2)) !== teil % d) falsch.push(idx.at(-2)!);
      if (zeile.at(-1) !== t.a[erste + k]) falsch.push(idx.at(-1)!);
      teil = N(zeile.at(-2)) * 10 + N(zeile.at(-1));
    }
  }
  return falsch;
}

/* ---------- Texte ---------- */

/** Sucht alle natürlichen Zahlen im Zahlenraum, die eine Bedingung erfüllen. Es muss genau eine geben. */
function suche(bedingung: (x: number) => boolean, max = MAX): number {
  const t: number[] = [];
  for (let x = 0; x <= max; x++) if (bedingung(x)) t.push(x);
  return t.length === 1 ? t[0] : weg(`${t.length} Lösungen`);
}

const FACH: Record<string, number> = { Doppelte: 2, Dreifache: 3, Vierfache: 4, Fünffache: 5 };

function befehlAnwenden(w: number, satz: string): number {
  const n = zahlenIn(satz)[0];
  if (/^(Addiere|zu ihr|danach \d+ addierst)/.test(satz)) return w + n;
  if (/^(Subtrahiere|von ihr|danach \d+ subtrahierst)/.test(satz)) return w - n;
  if (/verdoppel|Verdopple/.test(satz)) return w * 2;
  if (/halbier/i.test(satz)) return w / 2;
  if (/drittel/i.test(satz)) return w / 3;
  if (/multiplizier/i.test(satz)) return w * n;
  if (/dividier/i.test(satz)) return w / n;
  return weg(`Unbekannter Befehl: ${satz}`);
}

function anfangswert(satz: string): number {
  const [a, b] = zahlenIn(satz);
  if (/Quotienten aus/.test(satz)) return a / b;
  if (/Produkt aus/.test(satz)) return a * b;
  if (/Unterschied der Zahlen/.test(satz)) return a - b;
  if (/Summe aus/.test(satz)) return a + b;
  if (/höchste \d-stellige/.test(satz)) return N('9'.repeat(a));
  return weg(`Unbekannter Anfang: ${satz}`);
}

function loeseRaetsel(t: string): number {
  let m = t.match(/Wenn ich sie um (\d+) (verkleinere|vergrößere), erhalte ich (?:das (\S+) von )?(\d+)/);
  if (m) {
    const x = N(m[1]), ziel = N(m[4]) * (m[3] ? FACH[m[3]] ?? weg('Vielfaches') : 1), minus = m[2] === 'verkleinere';
    return suche((n) => (minus ? n - x : n + x) === ziel);
  }
  m = t.match(/^Du erhältst meine Zahl, wenn du (.+) und bei der Zahl (\d+) landest\./);
  if (m) {
    const teile = m[1].split(', '), ende = N(m[2]);
    return suche((n) => {
      let w = n;
      for (const s of teile) { w = befehlAnwenden(w, s); if (!Number.isInteger(w) || w < 0 || w > MAX) return false; }
      return w === ende;
    });
  }
  const saetze = t.split(/(?<=[.?])\s+/).filter((s) => !/^Wie heißt/.test(s));
  let w = anfangswert(saetze[0]);
  for (const s of saetze.slice(1)) {
    w = /^Dividiere sie durch/.test(s) ? w / zahlenIn(s)[0] : befehlAnwenden(w, s);
    if (!Number.isInteger(w) || w < 0 || w > MAX) weg(`Zwischenergebnis ${w}`);
  }
  return w;
}

const MM: Record<string, number> = { mm: 1, cm: 10, dm: 100, m: 1000, km: 1000000 };
const inMM = (t: string) => [...t.matchAll(/(\d+) (km|mm|cm|dm|m)\b/g)].reduce((s, x) => s + N(x[1]) * MM[x[2]], 0);

const AUF: Record<string, number> = { Zehner: 10, Hunderter: 100, Tausender: 1000, Zehntausender: 10000 };
/** Runden über den kleinsten Abstand, bei gleichem Abstand nach oben. */
function rundeAuf(n: number, auf: number): number {
  let unten = 0;
  while (unten + auf <= n) unten += auf;
  return n - unten < unten + auf - n ? unten : unten + auf;
}

function loeseBegriff(a: Aufgabe): number[] {
  const g = a.gleichung!, opt = (a.eingabe as { optionen: string[] }).optionen;
  const [x, op, y, , e] = g.teile.map(glatt);
  if (werteAus(`${x} ${op} ${y}`, {}, true) !== N(e)) weg('Gleichung falsch');
  const namen = { '+': ['Summand', 'Summand', 'Summe'], '−': ['Minuend', 'Subtrahend', 'Differenz'], '·': ['Faktor', 'Faktor', 'Produkt'], ':': ['Dividend', 'Divisor', 'Quotient'] }[op]!;
  const gefragt = g.markiert === undefined ? undefined : namen[g.markiert / 2];
  return opt.flatMap((o, i) => {
    if (gefragt) return o === gefragt ? [i] : [];
    const rolle = a.text[0].match(/ist (?:der|die|das) (\S+)\?/)![1];
    return namen.some((n, k) => n === rolle && glatt(o) === [x, y, e][k]) ? [i] : [];
  });
}

function loeseBegriffText(t: string): number {
  const z = zahlenIn(t);
  if (/^Berechne das Produkt/.test(t)) return z[0] * z[1];
  const wert = (name: string) => { const m = t.match(new RegExp(`${name} ist (\\d+)`)); return m ? N(m[1]) : undefined; };
  const [dd, ds, mi, su, pr, fa, di, qu, sm, sd] = ['Dividend', 'Divisor', 'Minuend', 'Subtrahend', 'Produkt', 'Faktor', 'Differenz', 'Quotient', 'Summe', 'Summand'].map(wert);
  if (dd && ds) return suche((x) => x * ds === dd);
  if (mi && su) return suche((x) => su + x === mi);
  if (/^Die Summanden/.test(t)) return z[0] + z[1];
  if (pr && fa) return suche((x) => x * fa === pr);
  if (di && su) return suche((x) => x - su === di);
  if (qu && ds) return suche((x) => x / ds === qu);
  if (sm && sd) return suche((x) => x + sd === sm);
  return weg(`Unlesbar: ${t}`);
}

/* ---------- Papieraufgaben ---------- */

function loesePapier(a: Aufgabe): number[] {
  const t = glatt(a.text.join(' '));
  const zahl = (re: RegExp) => { const m = t.match(re); return m ? N(m[1]) : undefined; };
  const l = zahl(/(\d+) m lang/), b = zahl(/(\d+) m breit/);
  const mitB = (() => { const m = t.match(/(?:Zaun kostet|Rolle Zaun reicht für) (\d+)/); return m ? N(m[1]) : undefined; })();
  if (l !== undefined && b !== undefined) {
    let u = 0;
    for (const seite of [l, b, l, b]) u += seite; // einmal rundherum gehen
    if (/Tribüne/.test(t)) return [u - l];
    const mal = { doppelt: 2, dreifach: 3, fünffach: 5 }[t.match(/Absperrband (doppelt|dreifach|fünffach)/)?.[1] as 'doppelt'];
    if (mal) return [u * mal];
    const reserve = zahl(/noch (\d+) m Reserve/);
    if (reserve !== undefined) return [u + reserve * (/jede der 4 Seiten/.test(t) ? 4 : /Je Längsseite/.test(t) ? 2 : weg('Reserve'))];
    if (mitB !== undefined) return [u, /Rolle/.test(t) ? suche((n) => n * mitB === u) : u * mitB];
    return [u];
  }
  if (/quadratischer/.test(t)) {
    const s = zahl(/Seitenlänge von (\d+) m/);
    if (s !== undefined) return [s + s + s + s];
    const u = zahl(/Umfang von (\d+) m/)!;
    return [suche((x) => x + x + x + x === u)];
  }
  if (/Umfang von/.test(t)) {
    const um = t.match(/Umfang von (\d+) (m|dm)\b/)!;
    const bekannt = t.match(/(?:Länge|Breite) von ((?:\d+ (?:m|dm)\b ?)+)/)!;
    const e = MM[um[2]], k = inMM(bekannt[1]) / e;
    return [suche((x) => k + x + k + x === N(um[1]))];
  }
  if (['schlussEinheitMehrheit', 'schlussMehrheitEinheit', 'schlussMehrheitMehrheit'].includes(a.typ)) {
    const m = t.match(/^(\d+) \S+ (?:kostet|kosten|hat|haben) (\d+) .*(?:kostet|kosten|haben|hat) (\d+) \S+\?$/) ?? weg('Schlussrechnung');
    const [n, summe, k] = [N(m[1]), N(m[2]), N(m[3])];
    return [suche((x) => x * n === summe * k)];
  }
  const z = zahlenIn(t);
  if (/zahlen je/.test(t)) return [z[0] * z[1]];
  if (/drei Heimspielen/.test(t)) { const s = [z[0], z[1], z[2]].sort((x, y) => x - y); return [z[0] + z[1] + z[2], s[2] - s[0]]; }
  if (/hat \d+ Plätze/.test(t)) { const rest = suche((x) => z[1] + x === z[0]); return [rest, suche((x) => x * z[2] === rest)]; }
  if (/Getränke bestellt/.test(t)) return [suche((x) => x * z[1] === z[0])];
  if (/Schals um je/.test(t)) return [z[0] * z[1], z[0] * z[1] - z[2]];
  return weg(`Unlesbar: ${t}`);
}

/** Setzt die Zahlen der Angabe in jede angebotene Formel ein. */
function pruefeFormel(a: Aufgabe, ergebnis: number): string | null {
  const t = glatt(a.text.join(' '));
  const v: Record<string, number> = {};
  const hol = (name: string, re: RegExp) => { const m = t.match(re); if (m) v[name] = m[2] ? inMM(m[1]) / 100 : N(m[1]); };
  hol('l', /(\d+) m lang/); hol('b', /(\d+) m breit/); hol('s', /Seitenlänge von (\d+)/);
  hol('u', /Umfang von (\d+)/); hol('l', /Länge von (\d+) m/);
  const gemischt = t.match(/Breite von (\d+) m (\d+) dm/);
  if (gemischt) v.b = N(gemischt[1]) * 10 + N(gemischt[2]); else hol('b', /Breite von (\d+) m/);
  const richtig = a.formel!.optionen.flatMap((o, i) => (werteAus(o.replace(/^[a-z] = /, ''), v) === ergebnis ? [i] : []));
  return JSON.stringify(richtig) === JSON.stringify(a.formel!.richtig) && richtig.length === 1 ? null : 'Formelauswahl falsch';
}

/* ---------- Zahlwort ---------- */

const GRUND: Record<string, number> = { ein: 1, eins: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12, sechzehn: 16, siebzehn: 17, zwanzig: 20, dreißig: 30, vierzig: 40, fünfzig: 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90 };
export function zahlAusWort(w: string): number {
  if (!w) return 0;
  let m = w.match(/^(.+?)tausend(.*)$/); if (m) return GRUND[m[1]] * 1000 + zahlAusWort(m[2]);
  m = w.match(/^(.+?)hundert(.*)$/); if (m) return GRUND[m[1]] * 100 + zahlAusWort(m[2]);
  if (w in GRUND) return GRUND[w];
  m = w.match(/^(.+)und(.+)$/); if (m) return GRUND[m[1]] + GRUND[m[2]];
  m = w.match(/^(.+)zehn$/); if (m) return GRUND[m[1]] + 10;
  return weg(`Zahlwort ${w}`);
}

/* ---------- Alles zusammen ---------- */

export function loese(a: Aufgabe): Antwort {
  const t = glatt(a.text.join(' '));
  const eine = (wert: number): Antwort => ({ art: 'zahlen', werte: [{ wert }] });
  switch (a.typ) {
    case 'klecks': return { art: 'klecks', ziffern: loeseKlecks(a.raster!, (a.eingabe as { kleckse: number[] }).kleckse) };
    case 'var': {
      const f = fehlerquellen(a.raster!);
      if (f.length > 1) weg('Mehrere Fehlerquellen');
      if (!f.length && !(a.eingabe as { keinFehler: boolean }).keinFehler) weg('Kein Fehler vorhanden');
      return { art: 'var', zelle: f[0] ?? null };
    }
    case 'raetsel': return eine(loeseRaetsel(t));
    case 'begriffe': return a.gleichung ? { art: 'wahl', idx: loeseBegriff(a) } : eine(loeseBegriffText(t));
    case 'runden': {
      let m = t.match(/^Runde (\d+) auf (\S+)\.$/);
      if (m) return eine(rundeAuf(N(m[1]), AUF[m[2]]));
      m = t.match(/auf (\S+) gerundet (\d+)\?/) ?? weg('Runden');
      const auf = AUF[m[1]], ziel = N(m[2]);
      return { art: 'wahl', idx: (a.eingabe as { optionen: string[] }).optionen.flatMap((o, i) => (rundeAuf(N(glatt(o)), auf) === ziel ? [i] : [])) };
    }
    case 'strahl': {
      const s = a.strahl!, [x, y] = s.beschriftet;
      const strecke = (s.bis - s.von) / s.teile;
      if (!Number.isInteger(strecke) || s.beschriftet.some((n) => (n - s.von) % strecke)) weg('Zahlenstrahl');
      if (y === undefined || y <= x) weg('Zu wenig Beschriftung');
      const angabe = t.match(/Ein Schritt ist (\d+)/);
      if (angabe && N(angabe[1]) !== strecke) weg('Schrittweite');
      let n = s.von;
      for (let i = 0; i < s.pfeile[0].teil; i++) n += strecke;
      return eine(n);
    }
    case 'laengen': {
      const [links, rechts] = t.split(' = ');
      const ziel = rechts.match(/\? (km|mm|cm|dm|m)$/)![1];
      return eine((inMM(links) - inMM(rechts.replace('?', ''))) / MM[ziel]);
    }
    case 'kopf': {
      const m = t.match(/^(\d+ . \d+) = \?$/);
      if (m) return eine(werteAus(m[1], {}, true));
      const [, erst, dann] = t.match(/^Rechne (.+?)\. (.+)$/)!;
      return eine(befehlAnwenden(werteAus(erst, {}, true), dann));
    }
    case 'rundeH': return eine(rundeAuf(zahlenIn(t)[0], 100));
    case 'rundeT': return eine(rundeAuf(zahlenIn(t)[0], 1000));
    case 'differenzSpiel': case 'saisonDifferenz': { const [x, y] = zahlenIn(t); return eine(x - y); }
    case 'saisonTore': { const [x, y] = zahlenIn(t); return eine(x + y); }
    case 'punkte': return eine(zahlenIn(t)[0] + (/einen Sieg/.test(t) ? 3 : /ein Unentschieden/.test(t) ? 1 : /eine Niederlage/.test(t) ? 0 : weg('Punkte')));
    case 'bStrahl': {
      const n = zahlenIn(t)[0], s = a.strahl!;
      const abstand = s.pfeile.map((p) => Math.abs(s.von + ((s.bis - s.von) / s.teile) * p.teil - n));
      const min = Math.min(...abstand);
      if (min > 5 || abstand.filter((x) => x < 60).length !== 1) weg('Pfeile zu nah');
      return { art: 'wahl', idx: [abstand.indexOf(min)] };
    }
    case 'bNachbarn': {
      const n = zahlenIn(t)[0];
      if (n % 100 === 0) weg('Ist selbst ein Hunderter');
      let u = n; while (u % 100) u--;
      let o = n; while (o % 100) o++;
      return { art: 'zahlen', werte: [{ wert: u }, { wert: o }] };
    }
    case 'bStellen': return { art: 'zahlen', werte: String(zahlenIn(t)[0]).split('').map((x) => ({ wert: N(x) })) };
    case 'bZahlwort': {
      const n = zahlenIn(t)[0], teile = (a.eingabe as { teile: string[] }).teile;
      const wort = (a.antwort as { wort: string }).wort;
      if (zahlAusWort(wort) !== n) weg(`${wort} ist nicht ${n}`);
      let rest = wort;
      while (rest) { const p = teile.find((x) => rest.startsWith(x) && zahlAusWort(x) > 0 && (x.length === rest.length || teile.some((y) => rest.slice(x.length).startsWith(y)))); if (!p) return weg('Baustein fehlt'); rest = rest.slice(p.length); }
      return { art: 'bausteine', wort };
    }
    default: return { art: 'zahlen', werte: loesePapier(a).map((wert) => ({ wert })) };
  }
}

/** Prüft Antwort, Zahlenraum und jede Zeile der Musterlösung. Liefert null, wenn alles stimmt. */
export function pruefe(a: Aufgabe): string | null {
  try {
    const l = loese(a), soll = a.antwort;
    if (l.art !== soll.art) return 'Andere Antwortart';
    if (l.art === 'zahlen' && soll.art === 'zahlen') {
      if (l.werte.length !== soll.werte.length || l.werte.some((w, i) => w.wert !== soll.werte[i].wert)) return `Löser: ${l.werte.map((w) => w.wert)}, Aufgabe: ${soll.werte.map((w) => w.wert)}`;
      const vz = a.eingabe.art === 'zahlen' && a.eingabe.felder[0].vorzeichen;
      if (l.werte.some((w) => !Number.isInteger(w.wert) || w.wert > MAX || (w.wert < 0 && !vz))) return 'Außerhalb des Zahlenraums';
    } else if (JSON.stringify(l) !== JSON.stringify(soll)) return `Löser: ${JSON.stringify(l)}, Aufgabe: ${JSON.stringify(soll)}`;
    if (l.art === 'wahl' && !l.idx.length) return 'Keine richtige Auswahl';
    if (a.eingabe.art === 'wahl' && new Set(a.eingabe.optionen).size !== a.eingabe.optionen.length) return 'Doppelte Auswahl';
    for (const x of a.text) if (zahlenIn(x).some((n) => n > MAX)) return 'Angabe außerhalb des Zahlenraums';
    if (a.formel && l.art === 'zahlen') { const f = pruefeFormel(a, l.werte[0].wert); if (f) return f; }
    for (const b of a.loesung) {
      if (b.art === 'rechnung' && werteAus(b.links, {}, true) !== b.ergebnis) return `Lösungszeile falsch: ${b.links} = ${b.ergebnis}`;
      if (b.art === 'raster' && b.markiert === undefined && !stimmt(b.raster.op, zeilenText(b.raster))) return 'Lösungsraster falsch';
    }
    return null;
  } catch (e) {
    if (e instanceof LoeserFehler) return e.message;
    throw e;
  }
}
