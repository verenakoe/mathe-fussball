/**
 * Unabhängiger Löser für die Aufgaben der Bauwelt und der Marktwelt.
 * Er liest nur den Text, den auch das Kind sieht, und rechnet auf eigenem Weg: Seiten abgehen, zählen, durchprobieren.
 * Er verwendet keine Rechnung der Generatoren.
 */
import type { Aufgabe } from '../../src/core/typen';

const MAX = 10000;
const N = Number;
const weg = (grund: string): never => { throw new Error(grund); };

/** Sucht die eine natürliche Zahl im Zahlenraum, die passt. */
function suche(passt: (x: number) => boolean): number {
  const t: number[] = [];
  for (let x = 0; x <= MAX; x++) if (passt(x)) t.push(x);
  return t.length === 1 ? t[0] : weg(`${t.length} Lösungen`);
}
/** n-mal dieselbe Zahl zusammenzählen, mit Kontrolle des Zahlenraums. */
function vielfach(n: number, wert: number): number {
  let s = 0;
  for (let i = 0; i < n; i++) { s += wert; if (s > MAX) weg(`Zwischenergebnis ${s}`); }
  return s;
}

/** Wie vielfach, aber für das Durchprobieren: Zu große Werte passen einfach nicht. */
function probe(n: number, wert: number): number {
  let s = 0;
  for (let i = 0; i < n && s <= MAX; i++) s += wert;
  return s;
}

export function loeseWelt(roh: string): number {
  const t = roh.replace(/\u202f/g, '');
  let m: RegExpMatchArray | null;
  // Bauwelt
  if ((m = t.match(/ist (\d+) m lang und (\d+) m breit/))) {
    const l = N(m[1]), b = N(m[2]);
    let u = 0;
    for (const seite of [l, b, l, b]) u += seite; // einmal rundherum gehen
    const fach = t.match(/Absperrband (doppelt|dreifach) gespannt/);
    if (fach) return vielfach(fach[1] === 'doppelt' ? 2 : 3, u);
    if (/Mauer/.test(t)) return u - l;
    if ((m = t.match(/1 m Zaun kostet (\d+) Münzen/))) return vielfach(N(m[1]), u);
    return u;
  }
  if ((m = t.match(/Seitenlänge von (\d+) m/))) return vielfach(4, N(m[1]));
  if ((m = t.match(/quadratischer Bauplatz hat einen Umfang von (\d+) m/))) { const u = N(m[1]); return suche((x) => x + x + x + x === u); }
  if ((m = t.match(/Umfang von (\d+) m\. Er ist (\d+) m (?:lang|breit)/))) { const u = N(m[1]), k = N(m[2]); return suche((x) => x + k + x + k === u); }
  if ((m = t.match(/Breite von (\d+) m (\d+) dm und einen Umfang von (\d+) dm/))) {
    const k = vielfach(N(m[1]), 10) + N(m[2]), u = N(m[3]);
    const x = suche((y) => y + k + y + k === u);
    return x > k ? x : weg('Die gesuchte Seite ist nicht die längere');
  }
  // Marktwelt
  if ((m = t.match(/^1 .+? kostet (\d+) Münzen\. Wie viel kosten (\d+) /))) return vielfach(N(m[2]), N(m[1]));
  if ((m = t.match(/^(\d+) .+? kosten (\d+) Münzen\. Wie viel kostet 1 /))) { const n = N(m[1]), s = N(m[2]); return suche((p) => probe(n, p) === s); }
  if ((m = t.match(/^(\d+) .+? kosten (\d+) Münzen\. Wie viel kosten (\d+) /))) {
    const n = N(m[1]), s = N(m[2]);
    return vielfach(N(m[3]), suche((p) => probe(n, p) === s));
  }
  if ((m = t.match(/stehen (\d+) \S+ mit je (\d+) /))) return vielfach(N(m[1]), N(m[2]));
  if ((m = t.match(/^(\d+) Eier werden gleichmäßig in (\d+) Körbe/))) { const s = N(m[1]), d = N(m[2]); if (d < 1 || d > 9) weg('Divisor'); return suche((q) => probe(d, q) === s); }
  if ((m = t.match(/Vormittag kommen (\d+) Leute auf den Markt, am Nachmittag (\d+)\./))) {
    const a = N(m[1]), b = N(m[2]);
    return /zusammen/.test(t) ? (a + b <= MAX ? a + b : weg('Zahlenraum')) : suche((x) => b + x === a);
  }
  if ((m = t.match(/verkauft (\d+) .+? zu je (\d+) Münzen\. Für den Stand zahlt sie (\d+) Münzen/))) { const e = vielfach(N(m[1]), N(m[2])), g = N(m[3]); return suche((x) => x + g === e); }
  return weg(`Unlesbar: ${t}`);
}

/** Liefert null, wenn die Musterantwort stimmt, sonst den Grund. */
export function pruefeWelt(a: Pick<Aufgabe, 'text' | 'antwort'>): string | null {
  try {
    const soll = loeseWelt(a.text.join(' '));
    if (a.antwort.art !== 'zahlen' || a.antwort.werte.length !== 1) return 'Falsche Antwortart';
    return a.antwort.werte[0].wert === soll ? null : `Musterantwort ${a.antwort.werte[0].wert}, Löser ${soll}`;
  } catch (e) {
    return (e as Error).message;
  }
}
