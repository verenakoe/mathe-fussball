import { EURO, ding, laenge } from './einheiten';
import { f } from './format';
import { addition, division, multiplikation, subtraktion } from './schriftlich';
import type { Aufgabe, Block, Einheit, PapierTyp } from './typen';
import { Zufall } from './zufall';

type Roh = Omit<Aufgabe, 'startwert' | 'typ' | 'schuss'>;
type Gen = (z: Zufall) => Roh;

const text = (t: string): Block => ({ art: 'text', text: t });
const rechnung = (links: string, ergebnis: number, einheit?: string, vor?: string): Block => ({ art: 'rechnung', links, ergebnis, einheit, vor });
const raster = (r: ReturnType<typeof addition>): Block => ({ art: 'raster', raster: r });

const M = laenge('m'), DM = laenge('dm'), CM = laenge('cm');

function felder(...liste: { wert: number; einheiten: Einheit[]; richtig: number; label?: string }[]): Pick<Aufgabe, 'eingabe' | 'antwort'> {
  return {
    eingabe: { art: 'zahlen', felder: liste.map((l) => ({ label: l.label, einheiten: l.einheiten })) },
    antwort: { art: 'zahlen', werte: liste.map((l) => ({ wert: l.wert, einheit: l.richtig })) },
  };
}
const inMeter = (wert: number, label?: string) => ({ wert, label, einheiten: [CM, M, EURO], richtig: 1 });
const inEuro = (wert: number, label?: string) => ({ wert, label, einheiten: [EURO, M, ding('Stück')], richtig: 0 });

/** Beide Schreibweisen gelten. Gezeigt wird zufällig eine davon, dazu zwei falsche Formeln. */
function formel(z: Zufall, richtig: string[], falsch: string[]) {
  const r = z.aus(richtig);
  const optionen = z.mische([r, ...z.mische(falsch).slice(0, 2)]);
  return { optionen, richtig: [optionen.indexOf(r)] };
}
const U_RECHTECK = ['u = 2 · l + 2 · b', 'u = (l + b) · 2'];
const U_FALSCH = ['u = l + b', 'u = l · b', 'u = 2 · l + b', 'u = 4 · l'];

function feld(z: Zufall): [number, number] {
  const l = z.zahl(48, 118);
  return [l, z.zahl(Math.ceil(l * 0.5), Math.floor(l * 0.8))];
}
const umfangSchritte = (l: number, b: number, e: string): Block[] => [
  rechnung(`2 · ${f(l)}`, 2 * l, e), rechnung(`2 · ${f(b)}`, 2 * b, e), rechnung(`${f(2 * l)} + ${f(2 * b)}`, 2 * (l + b), e, 'u:'),
];
const PLAETZE = ['Das Spielfeld', 'Der Trainingsplatz', 'Der Nachwuchsplatz'];

const umfangRechteck: Gen = (z) => {
  const [l, b] = feld(z);
  const u = 2 * (l + b);
  const was = z.aus(['eine neue Bande', 'ein neuer Zaun', 'ein Absperrband']);
  const kurz = { 'eine neue Bande': 'Bande', 'ein neuer Zaun': 'Zaun', 'ein Absperrband': 'Absperrband' }[was];
  return {
    titel: 'Stadion', text: [`${z.aus(PLAETZE)} ist ${l} m lang und ${b} m breit. Rundherum kommt ${was}.`, `Wie viel m ${kurz} werden gebraucht?`],
    skizze: { oben: `${l} m`, seite: `${b} m` },
    formel: formel(z, U_RECHTECK, U_FALSCH), ...felder(inMeter(u)),
    loesung: [text(`Angabe: l = ${l} m, b = ${b} m`), text('Formel: u = 2 · l + 2 · b'), ...umfangSchritte(l, b, 'm'), text(`Antwort: Es werden ${f(u)} m ${kurz} gebraucht.`)],
  };
};

const umfangZusatz: Gen = (z) => {
  const [l, b] = feld(z);
  const u = 2 * (l + b);
  const platz = z.aus(PLAETZE);
  const kopf = `${platz} ist ${l} m lang und ${b} m breit.`;
  const angabe = text(`Angabe: l = ${l} m, b = ${b} m`);
  const skizze = { oben: `${l} m`, seite: `${b} m` };
  const art = z.zahl(1, 4);
  if (art === 1) {
    const [n, wort] = z.aus<[number, string]>([[2, 'doppelt'], [3, 'dreifach'], [5, 'fünffach']]);
    return {
      titel: 'Stadion', text: [`${kopf} Rundherum wird ein Absperrband ${wort} gespannt.`, 'Wie viel m Absperrband werden gebraucht?'], skizze,
      formel: formel(z, [`(2 · l + 2 · b) · ${n}`, `(l + b) · 2 · ${n}`], ['2 · l + 2 · b', `(l + b) · ${n === 2 ? 3 : n}`, `(2 · l + 2 · b) : ${n}`]),
      ...felder(inMeter(u * n)),
      loesung: [angabe, ...umfangSchritte(l, b, 'm'), rechnung(`${f(u)} · ${n}`, u * n, 'm'), text(`Antwort: Es werden ${f(u * n)} m Absperrband gebraucht.`)],
    };
  }
  if (art === 2) {
    const erg = l + 2 * b;
    return {
      titel: 'Stadion', text: [`${kopf} ${platz.startsWith('Das') ? 'Es' : 'Er'} bekommt einen neuen Zaun. Entlang einer Längsseite steht die Tribüne, dort ist kein Zaun nötig.`, 'Wie viel m Zaun werden gebraucht?'],
      skizze: { ...skizze, offen: true },
      formel: formel(z, ['l + 2 · b', 'l + b + b'], ['2 · l + 2 · b', '2 · l + b', 'l + b']), ...felder(inMeter(erg)),
      loesung: [angabe, text('Nur eine Längsseite und zwei Breiten brauchen einen Zaun: l + 2 · b'), rechnung(`2 · ${b}`, 2 * b, 'm'), rechnung(`${l} + ${f(2 * b)}`, erg, 'm'), text(`Antwort: Es werden ${f(erg)} m Zaun gebraucht.`)],
    };
  }
  const jede = art === 3;
  const r = z.zahl(2, 4), n = jede ? 4 : 2;
  return {
    titel: 'Stadion', text: [`${kopf} Rundherum wird ein Absperrband gespannt. ${jede ? 'Für jede der 4 Seiten' : 'Je Längsseite'} werden noch ${r} m Reserve eingerechnet.`, 'Wie viel m Absperrband werden gebraucht?'], skizze,
    formel: formel(z, [`2 · l + 2 · b + ${n} · ${r}`, `(l + b) · 2 + ${n} · ${r}`], [`2 · l + 2 · b + ${r}`, '2 · l + 2 · b', `l + b + ${n} · ${r}`, `2 · l + 2 · b − ${n} · ${r}`]),
    ...felder(inMeter(u + n * r)),
    loesung: [angabe, ...umfangSchritte(l, b, 'm'), rechnung(`${n} · ${r}`, n * r, 'm', 'Reserve:'), rechnung(`${f(u)} + ${n * r}`, u + n * r, 'm'), text(`Antwort: Es werden ${f(u + n * r)} m Absperrband gebraucht.`)],
  };
};

const umfangKosten: Gen = (z) => {
  const rolle = z.ja(0.4);
  let l: number, b: number, u: number;
  do { [l, b] = feld(z); u = 2 * (l + b); } while (rolle && u % 8 !== 0);
  const preis = z.zahl(12, Math.min(26, Math.floor(10000 / u)));
  const zweit = rolle ? u / 8 : u * preis;
  return {
    titel: 'Stadion',
    text: [`${z.aus(PLAETZE)} ist ${l} m lang und ${b} m breit. Rundherum kommt ein neuer Zaun.`, 'a) Wie viel m Zaun werden gebraucht?',
      rolle ? 'b) Eine Rolle Zaun reicht für 8 m. Wie viele Rollen werden gebraucht?' : `b) 1 m Zaun kostet ${preis} €. Wie viel kostet der ganze Zaun?`],
    skizze: { oben: `${l} m`, seite: `${b} m` },
    formel: formel(z, U_RECHTECK, U_FALSCH),
    ...felder(inMeter(u, 'a)'), rolle ? { wert: zweit, label: 'b)', einheiten: [M, ding('Rollen'), EURO], richtig: 1 } : inEuro(zweit, 'b)')),
    loesung: [text(`a) l = ${l} m, b = ${b} m, u = 2 · l + 2 · b`), ...umfangSchritte(l, b, 'm'),
      rolle ? rechnung(`${f(u)} : 8`, zweit, 'Rollen', 'b)') : rechnung(`${f(u)} · ${preis}`, zweit, '€', 'b)'),
      raster(rolle ? division(u, 8) : multiplikation(u, preis)),
      text(rolle ? `Antwort: Es werden ${f(u)} m Zaun gebraucht, das sind ${zweit} Rollen.` : `Antwort: Es werden ${f(u)} m Zaun gebraucht. Sie kosten ${f(zweit)} €.`)],
  };
};

const umfangQuadrat: Gen = (z) => {
  const s = z.zahl(18, 148);
  return {
    titel: 'Trainingsplatz', text: [`Ein quadratischer Trainingsplatz hat eine Seitenlänge von ${s} m. Die Linie rundherum wird neu gezogen.`, 'Wie viel m Linie sind das?'],
    skizze: { oben: `${s} m`, seite: `${s} m` },
    formel: formel(z, ['u = 4 · s', 'u = s · 4'], ['u = 2 · s', 'u = s + 4', 'u = s : 4', 'u = s · s']), ...felder(inMeter(4 * s)),
    loesung: [text(`Angabe: s = ${s} m`), text('Formel: u = 4 · s'), rechnung(`4 · ${s}`, 4 * s, 'm'), text(`Antwort: Es sind ${f(4 * s)} m Linie.`)],
  };
};

const umkehrRechteck: Gen = (z) => {
  const [l, b] = feld(z);
  const u = 2 * (l + b);
  const sucheB = z.ja(0.7);
  const [k, g] = sucheB ? [l, b] : [b, l];
  const [ks, gs] = sucheB ? ['l', 'b'] : ['b', 'l'];
  return {
    titel: 'Stadion',
    text: [`Ein rechteckiges Spielfeld hat einen Umfang von ${f(u)} m und eine ${sucheB ? 'Länge' : 'Breite'} von ${k} m.`, `Wie ${sucheB ? 'breit' : 'lang'} ist das Spielfeld?`],
    skizze: sucheB ? { oben: `${l} m`, seite: '?' } : { oben: '?', seite: `${b} m` },
    formel: formel(z, [`${gs} = (u − 2 · ${ks}) : 2`, `${gs} = u : 2 − ${ks}`], [`${gs} = u − ${ks}`, `${gs} = u − 2 · ${ks}`, `${gs} = u : 4`]),
    ...felder(inMeter(g)),
    loesung: [text(`Angabe: u = ${f(u)} m, ${ks} = ${k} m`), rechnung(`2 · ${k}`, 2 * k, 'm'), rechnung(`${f(u)} − ${f(2 * k)}`, u - 2 * k, 'm'), rechnung(`${f(u - 2 * k)} : 2`, g, 'm', `${gs}:`),
      text(`Antwort: Das Spielfeld ist ${g} m ${sucheB ? 'breit' : 'lang'}.`)],
  };
};

const umkehrQuadrat: Gen = (z) => {
  const s = z.zahl(23, 145);
  const u = 4 * s;
  return {
    titel: 'Trainingsplatz', text: [`Ein quadratischer Trainingsplatz hat einen Umfang von ${f(u)} m.`, 'Wie lang ist eine Seite?'],
    skizze: { oben: '?', seite: '?' },
    formel: formel(z, ['s = u : 4', 's = u : 2 : 2'], ['s = u · 4', 's = u : 2', 's = u − 4']), ...felder(inMeter(s)),
    loesung: [text(`Angabe: u = ${f(u)} m`), text('Formel: s = u : 4'), rechnung(`${f(u)} : 4`, s, 'm'), raster(division(u, 4)), text(`Antwort: Eine Seite ist ${s} m lang.`)],
  };
};

const umkehrGemischt: Gen = (z) => {
  const m = z.zahl(2, 6), d = z.zahl(1, 9);
  const b = m * 10 + d;
  const l = b + z.zahl(8, 45);
  const u = 2 * (l + b);
  const was = z.aus(['Eine rechteckige Werbetafel', 'Eine rechteckige Trainermatte', 'Ein rechteckiger Umkleideraum']);
  return {
    titel: 'Stadion', text: [`${was} hat eine Breite von ${m} m ${d} dm und einen Umfang von ${f(u)} dm.`, 'Wie lang ist eine Längsseite?'],
    skizze: { oben: '?', seite: `${m} m ${d} dm` },
    formel: formel(z, ['l = (u − 2 · b) : 2', 'l = u : 2 − b'], ['l = u − b', 'l = u − 2 · b', 'l = u : 4']),
    ...felder({ wert: l, einheiten: [CM, DM, M], richtig: 1 }),
    loesung: [text('Zuerst in die gleiche Einheit umwandeln:'), rechnung(`${m} · 10 + ${d}`, b, 'dm', 'b:'), rechnung(`2 · ${b}`, 2 * b, 'dm'), rechnung(`${f(u)} − ${f(2 * b)}`, u - 2 * b, 'dm'), rechnung(`${f(u - 2 * b)} : 2`, l, 'dm', 'l:'),
      text(`Antwort: Eine Längsseite ist ${f(l)} dm lang.`)],
  };
};

/* ---------- Schlussrechnung ---------- */

interface Ware { eins: string; viele: string; min: number; max: number }
const WAREN: Ware[] = [
  { eins: 'Schal', viele: 'Schals', min: 12, max: 24 }, { eins: 'Ball', viele: 'Bälle', min: 18, max: 39 },
  { eins: 'Trikot', viele: 'Trikots', min: 38, max: 79 }, { eins: 'Kappe', viele: 'Kappen', min: 11, max: 23 },
  { eins: 'Trainingsjacke', viele: 'Trainingsjacken', min: 45, max: 98 }, { eins: 'Jahreskarte', viele: 'Jahreskarten', min: 125, max: 290 },
];

const schluss = (von: 'eins' | 'viele', nach: 'eins' | 'viele'): Gen => (z) => {
  const sitz = z.ja(0.25);
  const w = sitz ? { eins: 'Reihe', viele: 'Reihen', min: 18, max: 46 } : z.aus(WAREN);
  const p = z.zahl(w.min, w.max);
  const n = von === 'eins' ? 1 : z.zahl(3, 9);
  let m = 1;
  if (nach === 'viele') do m = z.zahl(3, von === 'eins' ? 9 : 8); while (m === n);
  const name = (k: number) => `${k} ${k === 1 ? w.eins : w.viele}`;
  const verb = (k: number) => (sitz ? (k === 1 ? 'hat' : 'haben') : k === 1 ? 'kostet' : 'kosten');
  const e = sitz ? 'Sitzplätze' : '€';
  const block: Block[] = [text(`${name(n)} … ${f(n * p)} ${e}`)];
  if (von === 'viele') block.push(rechnung(`${f(n * p)} : ${n}`, p, e, `${name(1)}:`));
  if (nach === 'viele') block.push(rechnung(`${p} · ${m}`, p * m, e, `${name(m)}:`));
  block.push(text(`Antwort: ${name(m)} ${verb(m)} ${f(m * p)} ${e}.`));
  return {
    titel: sitz ? 'Tribüne' : 'Fanshop',
    text: [`${name(n)} ${verb(n)} ${f(n * p)} ${e}.`, sitz ? `Wie viele Sitzplätze ${verb(m)} ${name(m)}?` : `Wie viel ${verb(m)} ${name(m)}?`],
    ...felder({ wert: m * p, einheiten: sitz ? [EURO, ding('Sitzplätze'), ding('Reihen')] : [EURO, ding('Stück'), M], richtig: sitz ? 1 : 0 }), loesung: block,
  };
};

const sachaufgabe: Gen = (z) => {
  const art = z.zahl(1, 5);
  if (art === 1) {
    let n: number, p: number;
    do { n = z.zahl(112, 720); p = z.zahl(11, 28); } while (n * p > 10000 || p === 20);
    return {
      titel: 'Stadionkassa', text: [`${n} Zuschauer zahlen je ${p} € Eintritt.`, 'Wie viel Geld nimmt der Verein ein?'], ...felder({ ...inEuro(n * p), einheiten: [EURO, ding('Zuschauer'), M] }),
      loesung: [rechnung(`${n} · ${p}`, n * p, '€'), raster(multiplikation(n, p)), text(`Antwort: Der Verein nimmt ${f(n * p)} € ein.`)],
    };
  }
  if (art === 2) {
    const [a, b, c] = [z.zahl(1200, 3300), z.zahl(1200, 3300), z.zahl(1200, 3300)];
    const s = a + b + c, max = Math.max(a, b, c), min = Math.min(a, b, c);
    if (max === min) return sachaufgabe(z);
    const zu = [ding('Zuschauer'), EURO, M];
    return {
      titel: 'Saisonzahlen', text: [`Zu drei Heimspielen kamen ${f(a)}, ${f(b)} und ${f(c)} Zuschauer.`, 'a) Wie viele Zuschauer waren es zusammen?', 'b) Wie groß ist der Unterschied zwischen dem bestbesuchten und dem am schlechtesten besuchten Spiel?'],
      ...felder({ wert: s, label: 'a)', einheiten: zu, richtig: 0 }, { wert: max - min, label: 'b)', einheiten: zu, richtig: 0 }),
      loesung: [rechnung(`${f(a)} + ${f(b)} + ${f(c)}`, s, 'Zuschauer', 'a)'), raster(addition([a, b, c])), rechnung(`${f(max)} − ${f(min)}`, max - min, 'Zuschauer', 'b)'), raster(subtraktion(max, min))],
    };
  }
  if (art === 3) {
    const alle = z.zahl(4200, 9800), weg = z.zahl(1200, alle - 900);
    const kassen = z.zahl(3, 8);
    const rest = alle - weg - ((alle - weg) % kassen);
    const verkauft = alle - rest;
    return {
      titel: 'Stadionkassa', text: [`Das Stadion hat ${f(alle)} Plätze. ${f(verkauft)} Karten sind schon verkauft.`, 'a) Wie viele Karten sind noch übrig?', `b) Die übrigen Karten werden gleichmäßig auf ${kassen} Kassen verteilt. Wie viele Karten bekommt jede Kassa?`],
      ...felder({ wert: rest, label: 'a)', einheiten: [EURO, ding('Karten'), ding('Kassen')], richtig: 1 }, { wert: rest / kassen, label: 'b)', einheiten: [EURO, ding('Karten'), ding('Kassen')], richtig: 1 }),
      loesung: [rechnung(`${f(alle)} − ${f(verkauft)}`, rest, 'Karten', 'a)'), raster(subtraktion(alle, verkauft)), rechnung(`${f(rest)} : ${kassen}`, rest / kassen, 'Karten', 'b)'), raster(division(rest, kassen))],
    };
  }
  if (art === 4) {
    const n = z.zahl(4, 9), je = z.zahl(112, 980);
    return {
      titel: 'Saisonzahlen', text: [`Der Verein hat ${f(n * je)} Getränke bestellt. Sie reichen genau für ${n} Heimspiele, für jedes Spiel gleich viele.`, 'Wie viele Getränke gibt es pro Heimspiel?'],
      ...felder({ wert: je, einheiten: [ding('Heimspiele'), EURO, ding('Getränke')], richtig: 2 }),
      loesung: [rechnung(`${f(n * je)} : ${n}`, je, 'Getränke'), raster(division(n * je, n)), text(`Antwort: Pro Heimspiel gibt es ${je} Getränke.`)],
    };
  }
  const n = z.zahl(23, 78), p = z.zahl(12, 39);
  const ein = n * p, kosten = z.zahl(110, ein - 60);
  return {
    titel: 'Fanshop', text: [`Der Fanshop verkauft ${n} Schals um je ${p} €. Der Einkauf hat ${f(kosten)} € gekostet.`, 'a) Wie viel Geld nimmt der Fanshop ein?', 'b) Wie viel Geld bleibt nach dem Einkauf übrig?'],
    ...felder(inEuro(ein, 'a)'), inEuro(ein - kosten, 'b)')),
    loesung: [rechnung(`${n} · ${p}`, ein, '€', 'a)'), raster(multiplikation(n, p)), rechnung(`${f(ein)} − ${f(kosten)}`, ein - kosten, '€', 'b)'), raster(subtraktion(ein, kosten))],
  };
};

export const PAPIER_GENERATOREN: Record<PapierTyp, Gen> = {
  umfangRechteck, umfangZusatz, umfangKosten, umfangQuadrat, umkehrRechteck, umkehrQuadrat, umkehrGemischt,
  schlussEinheitMehrheit: schluss('eins', 'viele'), schlussMehrheitEinheit: schluss('viele', 'eins'), schlussMehrheitMehrheit: schluss('viele', 'viele'),
  sachaufgabe,
};
