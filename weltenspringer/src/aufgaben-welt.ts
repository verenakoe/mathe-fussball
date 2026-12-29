/** Eigene Sachaufgaben für Bauwelt und Marktwelt. Jede wird vor dem Anzeigen vom Löser in loeser-welt.ts nachgerechnet. */
import { f } from '../../src/core/format';
import { division, multiplikation } from '../../src/core/schriftlich';
import type { Aufgabe, Block } from '../../src/core/typen';
import { Zufall } from '../../src/core/zufall';

export type Roh = Pick<Aufgabe, 'text' | 'eingabe' | 'antwort' | 'loesung' | 'skizze'>;
type Gen = (z: Zufall) => Roh;

const text = (t: string): Block => ({ art: 'text', text: t });
const rechnung = (links: string, ergebnis: number, einheit?: string, vor?: string): Block => ({ art: 'rechnung', links, ergebnis, einheit, vor });
const zahl = (wert: number, einheit: string): Pick<Aufgabe, 'eingabe' | 'antwort'> => ({
  eingabe: { art: 'zahlen', felder: [{ nach: einheit }] }, antwort: { art: 'zahlen', werte: [{ wert }] },
});

/* ---------- Bauwelt: Umfang und Umkehraufgaben ---------- */

function seiten(z: Zufall): [number, number] {
  const l = z.zahl(14, 68);
  return [l, z.zahl(Math.ceil(l * 0.4), l - 3)];
}
const umfangSchritte = (l: number, b: number, e: string): Block[] => [
  rechnung(`2 · ${f(l)}`, 2 * l, e), rechnung(`2 · ${f(b)}`, 2 * b, e), rechnung(`${f(2 * l)} + ${f(2 * b)}`, 2 * (l + b), e, 'u:'),
];
const ORTE = ['Die Baugrube', 'Der Bauplatz', 'Das Fundament'];

export const umfangRechteck: Gen = (z) => {
  const [l, b] = seiten(z), u = 2 * (l + b);
  return {
    text: [`${z.aus(ORTE)} ist ${l} m lang und ${b} m breit. Rundherum kommt ein Bauzaun.`, 'Wie viele Meter Zaun werden gebraucht?'],
    skizze: { oben: `${l} m`, seite: `${b} m` }, ...zahl(u, 'm'),
    loesung: [text(`Angabe: l = ${l} m, b = ${b} m`), text('Formel: u = 2 · l + 2 · b'), ...umfangSchritte(l, b, 'm'), text(`Antwort: Es werden ${f(u)} m Zaun gebraucht.`)],
  };
};

export const umfangQuadrat: Gen = (z) => {
  const s = z.zahl(13, 96);
  return {
    text: [`Der quadratische ${z.aus(['Lagerplatz', 'Sandplatz', 'Kranplatz'])} hat eine Seitenlänge von ${s} m. Rundherum wird ein Absperrband gespannt.`, 'Wie viele Meter Band werden gebraucht?'],
    skizze: { oben: `${s} m`, seite: `${s} m` }, ...zahl(4 * s, 'm'),
    loesung: [text(`Angabe: s = ${s} m`), text('Formel: u = 4 · s'), rechnung(`4 · ${s}`, 4 * s, 'm', 'u:'), text(`Antwort: Es werden ${f(4 * s)} m Band gebraucht.`)],
  };
};

export const umkehr: Gen = (z) => {
  if (z.ja(0.3)) {
    const s = z.zahl(13, 96), u = 4 * s;
    return {
      text: [`Ein quadratischer Bauplatz hat einen Umfang von ${f(u)} m.`, 'Wie lang ist eine Seite?'],
      skizze: { oben: '?', seite: '?' }, ...zahl(s, 'm'),
      loesung: [text(`Angabe: u = ${f(u)} m`), text('Formel: s = u : 4'), rechnung(`${f(u)} : 4`, s, 'm', 's:'), text(`Antwort: Eine Seite ist ${s} m lang.`)],
    };
  }
  const [l, b] = seiten(z), u = 2 * (l + b), langGesucht = z.ja(0.5);
  const bekannt = langGesucht ? b : l, gesucht = langGesucht ? l : b;
  return {
    text: [`Ein rechteckiger Bauplatz hat einen Umfang von ${f(u)} m. Er ist ${bekannt} m ${langGesucht ? 'breit' : 'lang'}.`, `Wie ${langGesucht ? 'lang' : 'breit'} ist er?`],
    skizze: langGesucht ? { oben: '?', seite: `${b} m` } : { oben: `${l} m`, seite: '?' }, ...zahl(gesucht, 'm'),
    loesung: [text(`Angabe: u = ${f(u)} m, ${langGesucht ? 'b' : 'l'} = ${bekannt} m`), rechnung(`2 · ${bekannt}`, 2 * bekannt, 'm'), rechnung(`${f(u)} − ${f(2 * bekannt)}`, u - 2 * bekannt, 'm'),
      rechnung(`${f(u - 2 * bekannt)} : 2`, gesucht, 'm', langGesucht ? 'l:' : 'b:'), text(`Antwort: Der Bauplatz ist ${gesucht} m ${langGesucht ? 'lang' : 'breit'}.`)],
  };
};

export const umkehrGemischt: Gen = (z) => {
  const m = z.zahl(2, 6), d = z.zahl(1, 9), b = m * 10 + d;
  const l = b + z.zahl(8, 45), u = 2 * (l + b);
  return {
    text: [`${z.aus(['Eine rechteckige Glasplatte', 'Eine rechteckige Holzplatte', 'Eine rechteckige Betonplatte'])} hat eine Breite von ${m} m ${d} dm und einen Umfang von ${f(u)} dm.`, 'Wie lang ist die längere Seite?'],
    skizze: { oben: '?', seite: `${m} m ${d} dm` }, ...zahl(l, 'dm'),
    loesung: [text('Zuerst in die gleiche Einheit umwandeln:'), rechnung(`${m} · 10 + ${d}`, b, 'dm', 'b:'), rechnung(`2 · ${b}`, 2 * b, 'dm'), rechnung(`${f(u)} − ${f(2 * b)}`, u - 2 * b, 'dm'),
      rechnung(`${f(u - 2 * b)} : 2`, l, 'dm', 'l:'), text(`Antwort: Die längere Seite ist ${f(l)} dm lang.`)],
  };
};

export const umfangZusatz: Gen = (z) => {
  const [l, b] = seiten(z), u = 2 * (l + b);
  const kopf = `${z.aus(ORTE)} ist ${l} m lang und ${b} m breit.`, angabe = text(`Angabe: l = ${l} m, b = ${b} m`), skizze = { oben: `${l} m`, seite: `${b} m` };
  const art = z.zahl(1, 3);
  if (art === 1) {
    const [n, wort] = z.aus<[number, string]>([[2, 'doppelt'], [3, 'dreifach']]);
    return {
      text: [`${kopf} Rundherum wird ein Absperrband ${wort} gespannt.`, 'Wie viele Meter Band werden gebraucht?'], skizze, ...zahl(u * n, 'm'),
      loesung: [angabe, ...umfangSchritte(l, b, 'm'), rechnung(`${f(u)} · ${n}`, u * n, 'm'), text(`Antwort: Es werden ${f(u * n)} m Band gebraucht.`)],
    };
  }
  if (art === 2) {
    const erg = l + 2 * b;
    return {
      text: [`${kopf} An einer Längsseite steht schon eine Mauer. Dort braucht man keinen Zaun.`, 'Wie viele Meter Zaun werden gebraucht?'], skizze: { ...skizze, offen: true }, ...zahl(erg, 'm'),
      loesung: [angabe, text('Gebraucht werden eine Länge und zwei Breiten.'), rechnung(`2 · ${b}`, 2 * b, 'm'), rechnung(`${l} + ${f(2 * b)}`, erg, 'm'), text(`Antwort: Es werden ${f(erg)} m Zaun gebraucht.`)],
    };
  }
  const p = z.zahl(3, 9);
  return {
    text: [`${kopf} Rundherum kommt ein Bauzaun. 1 m Zaun kostet ${p} Münzen.`, 'Wie viele Münzen kostet der ganze Zaun?'], skizze, ...zahl(u * p, 'Münzen'),
    loesung: [angabe, ...umfangSchritte(l, b, 'm'), rechnung(`${f(u)} · ${p}`, u * p, 'Münzen'), text(`Antwort: Der Zaun kostet ${f(u * p)} Münzen.`)],
  };
};

/* ---------- Marktwelt: Schlussrechnung und Sachaufgaben ---------- */

const WAREN: [string, string][] = [
  ['Melone', 'Melonen'], ['Kürbis', 'Kürbisse'], ['Korb Äpfel', 'Körbe Äpfel'], ['Glas Honig', 'Gläser Honig'],
  ['Laib Brot', 'Laibe Brot'], ['Blumenstrauß', 'Blumensträuße'], ['Sack Erdäpfel', 'Säcke Erdäpfel'], ['Kiste Birnen', 'Kisten Birnen'],
];
const preis = (z: Zufall, schwer: boolean) => (schwer ? z.zahl(104, 870) : z.zahl(12, 95));
const mal = (p: number, n: number, schwer: boolean): Block[] => [rechnung(`${n} · ${f(p)}`, n * p, 'Münzen'), ...(schwer ? [{ art: 'raster' as const, raster: multiplikation(p, n) }] : [])];
const durch = (t: number, n: number, schwer: boolean): Block[] => [rechnung(`${f(t)} : ${n}`, t / n, 'Münzen'), ...(schwer ? [{ art: 'raster' as const, raster: division(t, n) }] : [])];

export const schluss = (von: 'eins' | 'viele', zu: 'eins' | 'viele', schwer: boolean): Gen => (z) => {
  for (;;) {
    const [sg, pl] = z.aus(WAREN), p = preis(z, schwer);
    const n1 = z.zahl(schwer ? 3 : 2, 9), n2 = z.zahl(schwer ? 3 : 2, 9);
    if (n1 === n2 || n1 * p > 10000 || n2 * p > 10000) continue;
    if (von === 'eins') return {
      text: [`1 ${sg} kostet ${f(p)} Münzen.`, `Wie viel kosten ${n2} ${pl}?`], ...zahl(n2 * p, 'Münzen'),
      loesung: [...mal(p, n2, schwer), text(`Antwort: ${n2} ${pl} kosten ${f(n2 * p)} Münzen.`)],
    };
    if (zu === 'eins') return {
      text: [`${n1} ${pl} kosten ${f(n1 * p)} Münzen.`, `Wie viel kostet 1 ${sg}?`], ...zahl(p, 'Münzen'),
      loesung: [...durch(n1 * p, n1, schwer), text(`Antwort: 1 ${sg} kostet ${f(p)} Münzen.`)],
    };
    return {
      text: [`${n1} ${pl} kosten ${f(n1 * p)} Münzen.`, `Wie viel kosten ${n2} ${pl}?`], ...zahl(n2 * p, 'Münzen'),
      loesung: [text(`Zuerst der Preis für 1 ${sg}:`), ...durch(n1 * p, n1, schwer), text(`Dann der Preis für ${n2} ${pl}:`), ...mal(p, n2, schwer), text(`Antwort: ${n2} ${pl} kosten ${f(n2 * p)} Münzen.`)],
    };
  }
};

export const sachaufgabe: Gen = (z) => {
  const art = z.zahl(1, 4);
  if (art === 1) for (;;) {
    const a = z.zahl(112, 480), b = z.zahl(12, 36);
    if (b % 10 === 0 || a * b > 10000) continue;
    const [ding, viele] = z.aus([['Kisten', 'Äpfeln'], ['Säcke', 'Erdäpfeln'], ['Steigen', 'Marillen']]);
    const frucht = viele.replace(/n$/, '');
    return {
      text: [`Am Markt stehen ${a} ${ding} mit je ${b} ${viele}.`, `Wie viele ${frucht} sind das?`], ...zahl(a * b, frucht),
      loesung: [rechnung(`${a} · ${b}`, a * b, frucht), { art: 'raster', raster: multiplikation(a, b) }, text(`Antwort: Es sind ${f(a * b)} ${frucht}.`)],
    };
  }
  if (art === 2) for (;;) {
    const d = z.zahl(3, 9), q = z.zahl(112, 1650), t = d * q;
    if (t < 1000 || t > 9999) continue;
    return {
      text: [`${f(t)} Eier werden gleichmäßig in ${d} Körbe verteilt.`, 'Wie viele Eier kommen in jeden Korb?'], ...zahl(q, 'Eier'),
      loesung: [rechnung(`${f(t)} : ${d}`, q, 'Eier'), { art: 'raster', raster: division(t, d) }, text(`Antwort: In jeden Korb kommen ${f(q)} Eier.`)],
    };
  }
  const a = z.zahl(1250, 5600), b = z.zahl(820, a - 150);
  if (art === 3) return {
    text: [`Am Vormittag kommen ${f(a)} Leute auf den Markt, am Nachmittag ${f(b)}.`, 'Wie viele Leute sind es zusammen?'], ...zahl(a + b, 'Leute'),
    loesung: [rechnung(`${f(a)} + ${f(b)}`, a + b, 'Leute'), text(`Antwort: Zusammen sind es ${f(a + b)} Leute.`)],
  };
  return {
    text: [`Am Vormittag kommen ${f(a)} Leute auf den Markt, am Nachmittag ${f(b)}.`, 'Wie viele Leute kommen am Vormittag mehr als am Nachmittag?'], ...zahl(a - b, 'Leute'),
    loesung: [rechnung(`${f(a)} − ${f(b)}`, a - b, 'Leute'), text(`Antwort: Am Vormittag kommen ${f(a - b)} Leute mehr.`)],
  };
};

export const zweiSchritte: Gen = (z) => {
  for (;;) {
    const [, pl] = z.aus(WAREN), n = z.zahl(12, 48), p = z.zahl(13, 96), g = z.zahl(12, 95) * 10;
    if (p % 10 === 0 || n % 10 === 0 || n * p > 10000 || n * p - g < 100) continue;
    return {
      text: [`Die Marktfrau verkauft ${n} ${pl} zu je ${p} Münzen. Für den Stand zahlt sie ${f(g)} Münzen.`, 'Wie viele Münzen bleiben ihr?'], ...zahl(n * p - g, 'Münzen'),
      loesung: [rechnung(`${n} · ${p}`, n * p, 'Münzen'), { art: 'raster', raster: multiplikation(n, p) }, rechnung(`${f(n * p)} − ${f(g)}`, n * p - g, 'Münzen'), text(`Antwort: Ihr bleiben ${f(n * p - g)} Münzen.`)],
    };
  }
};
