/** Eine Aufgabe im Rechenraum: Eingabe über Blöcke, zwei Versuche, danach der Rechenweg. */
import { chance, istRichtig } from '../../src/core/aufgaben';
import { f } from '../../src/core/format';
import type { Antwort, Aufgabe, Rechenart } from '../../src/core/typen';
import { Zufall, ableiten } from '../../src/core/zufall';
import { nachbar, sachLeicht, sachSchwer, schluss, stellenwert, umfangQuadrat, umfangRechteck, umfangZusatz, umkehr, umkehrGemischt, zweiSchritte, type Roh } from './aufgaben-welt';
import { GEHEIM, type Taste, type WeltId } from './level';
import { pruefeWelt } from './loeser-welt';

/** Sprungziele auf einem Zahlenstrahl: eine Wolke je Teilstrich. */
export interface Wolken { n: number; richtig: number; marken: { i: number; text: string }[] }
export interface RaumAufgabe { aufgabe: Aufgabe; wolken?: Wolken }

/** Sucht in den geprüften Aufgaben des Fußballspiels die erste, die passt. */
function finde(typ: 'klecks' | 'strahl' | 'runden' | 'laengen' | 'kopf' | 'raetsel' | 'begriffe', schuss: 'elfer' | 'weit', startwert: number, passt: (a: Aufgabe) => boolean = () => true): Aufgabe {
  for (let i = 0; i < 600; i++) {
    const a = chance(typ, schuss, ableiten(startwert, i));
    if (passt(a)) return a;
  }
  throw new Error(`Keine passende Aufgabe: ${typ}`);
}
/** Eigene Aufgabe, so lange neu erzeugt, bis der unabhängige Löser zustimmt. */
function eigene(gen: (z: Zufall) => Roh, startwert: number): Aufgabe {
  let grund: string | null = null;
  for (let i = 0; i < 200; i++) {
    const s = ableiten(startwert, i), a = gen(new Zufall(s));
    grund = pruefeWelt(a);
    if (!grund) return { ...a, typ: 'sachaufgabe', startwert: s, titel: '', papier: true };
  }
  throw new Error(`Keine gültige Aufgabe: ${grund}`);
}

const klecks = (op: Rechenart) => (s: number): RaumAufgabe => ({ aufgabe: finde('klecks', op === 'add' || op === 'sub' ? 'elfer' : 'weit', s, (a) => a.raster!.op === op) });
const fertig = (typ: 'laengen' | 'kopf' | 'raetsel' | 'begriffe', schuss: 'elfer' | 'weit', passt: (a: Aufgabe) => boolean = () => true) => (s: number): RaumAufgabe => ({ aufgabe: finde(typ, schuss, s, (a) => a.eingabe.art === 'zahlen' && passt(a)) });
/** Wählt je Durchgang eine von mehreren Aufgabenarten, damit über mehrere Runden alles vorkommt. */
const eine = (...wahl: ((s: number) => RaumAufgabe)[]) => (s: number): RaumAufgabe => wahl[s % wahl.length](s);
const KETTE = /^Du erhältst meine Zahl/;
const selbst = (gen: (z: Zufall) => Roh) => (s: number): RaumAufgabe => ({ aufgabe: eigene(gen, s) });

/** Zahlenstrahl: Die geprüfte Ableseaufgabe wird umgedreht. Die Zahl ist gegeben, die Wolke darüber gesucht. */
const strahl = (schuss: 'elfer' | 'weit') => (s: number): RaumAufgabe => {
  const a = finde('strahl', schuss, s, (x) => x.strahl!.pfeile.length === 1 && x.antwort.art === 'zahlen');
  const st = a.strahl!, schritt = (st.bis - st.von) / st.teile, ziel = st.pfeile[0].teil;
  // Höchstens 16 Wolken haben Platz. Ein längerer Strahl wird auf den Teil mit der gesuchten Zahl gekürzt.
  const n = Math.min(st.teile + 1, 16), ab = ziel < n ? 0 : st.teile + 1 - n;
  const wert = (i: number) => st.von + (ab + i) * schritt;
  const marken = st.beschriftet.map((v) => ({ i: (v - st.von) / schritt - ab, text: f(v) })).filter((m) => m.i >= 0 && m.i < n);
  const hinweis = a.text[0].replace(/ ?Welche Zahl ist markiert\?/, '');
  return {
    aufgabe: { ...a, text: [hinweis, `Spring gegen die Wolke über der Zahl ${f(wert(ziel - ab))}.`], eingabe: { art: 'wahl', optionen: Array.from({ length: n }, (_, i) => f(wert(i))), mehrfach: false }, antwort: { art: 'wahl', idx: [ziel - ab] } },
    wolken: { n, richtig: ziel - ab, marken },
  };
};
/** Runden: Auf dem Strahl stehen alle Zehner, Hunderter oder Tausender der Umgebung. */
const runden = (stufe: 'Zehner' | 'Hunderter' | 'Tausender') => (s: number): RaumAufgabe => {
  const a = finde('runden', stufe === 'Tausender' ? 'weit' : 'elfer', s, (x) => x.eingabe.art === 'zahlen' && x.text[0].endsWith(`auf ${stufe}.`));
  const u = { Zehner: 10, Hunderter: 100, Tausender: 1000 }[stufe], wert = (a.antwort as { werte: { wert: number }[] }).werte[0].wert;
  const zahl = Number(a.text[0].replace(/\u202f/g, '').match(/\d+/)![0]), von = Math.floor(zahl / (10 * u)) * 10 * u;
  return rundenRaum(a, a.text[0], Array.from({ length: 11 }, (_, i) => von + i * u), wert);
};
function rundenRaum(a: Aufgabe, frage: string, werte: number[], wert: number): RaumAufgabe {
  return {
    aufgabe: { ...a, text: [frage, 'Spring gegen die Wolke über der gerundeten Zahl.'], eingabe: { art: 'wahl', optionen: werte.map(f), mehrfach: false }, antwort: { art: 'wahl', idx: [werte.indexOf(wert)] } },
    wolken: { n: werte.length, richtig: werte.indexOf(wert), marken: werte.map((v, i) => ({ i, text: f(v) })) },
  };
}
/** Runden auf Zehntausender: Auf dem Strahl von 0 bis 10 000 passen nur die beiden Enden. */
const rundenZT = (s: number): RaumAufgabe => {
  const z = new Zufall(s), n = z.zahl(1012, 9890), stelle = Math.floor(n / 1000), wert = stelle >= 5 ? 10000 : 0;
  const a: Aufgabe = {
    typ: 'runden', startwert: s, titel: '', text: [], eingabe: { art: 'wahl', optionen: [], mehrfach: false }, antwort: { art: 'wahl', idx: [] },
    loesung: [{ art: 'text', text: `Schau auf die Tausenderstelle: Dort steht ${stelle}. ${stelle >= 5 ? 'Ab 5 wird aufgerundet.' : 'Bis 4 wird abgerundet.'}` }, { art: 'text', text: `${f(n)} ≈ ${f(wert)}` }],
  };
  return rundenRaum(a, `Runde ${f(n)} auf Zehntausender.`, Array.from({ length: 11 }, (_, i) => i * 1000), wert);
};

export interface Welt {
  id: WeltId; name: string; stoff: string; geschichte: string;
  /** Sieben Räume, der letzte ist der versteckte. Je Raum: Schlüssel fürs Statistikbuch und Aufgabe. */
  raeume: [art: string, bau: (startwert: number) => RaumAufgabe][];
  /** Zeilen im Statistikbuch. */
  arten: [art: string, name: string][];
}
export const WELTEN: Record<WeltId, Welt> = {
  tinte: {
    id: 'tinte', name: 'Tintenhöhle', stoff: 'Schriftliches Rechnen, Fachbegriffe, Zahlenrätsel',
    geschichte: 'Die Tinte hat Ziffern in den Rechnungen verdeckt. Finde sie, dann wird die Höhle wieder bunt.',
    raeume: [['add', klecks('add')], ['sub', klecks('sub')], ['mul', klecks('mul')], ['div', klecks('div')], ['begriffe', fertig('begriffe', 'weit')],
      ['raetsel', eine(fertig('raetsel', 'elfer'), fertig('raetsel', 'weit', (a) => !KETTE.test(a.text[0])))], ['raetsel', fertig('raetsel', 'weit', (a) => KETTE.test(a.text[0]))]],
    arten: [['add', 'Addition'], ['sub', 'Subtraktion'], ['mul', 'Multiplikation'], ['div', 'Division'], ['begriffe', 'Fachbegriffe'], ['raetsel', 'Zahlenrätsel']],
  },
  wolken: {
    id: 'wolken', name: 'Wolkenwelt', stoff: 'Zahlenstrahl, Runden, Stellenwert, Nachbarzahlen, Kopfrechnen',
    geschichte: 'Über jedem Strich des Zahlenstrahls hängt eine Wolke. Spring gegen die richtige.',
    raeume: [['strahl', eine(strahl('weit'), strahl('elfer'), strahl('weit'))], ['runden', eine(runden('Zehner'), runden('Hunderter'))], ['stellen', selbst(stellenwert)],
      ['runden', eine(runden('Tausender'), rundenZT, runden('Tausender'))], ['nachbar', selbst(nachbar)], ['kopf', fertig('kopf', 'elfer')], ['kopf', fertig('kopf', 'weit')]],
    arten: [['strahl', 'Zahlenstrahl'], ['runden', 'Runden'], ['stellen', 'Stellenwert, Zahlwort'], ['nachbar', 'Nachbarzahlen, Vergleichen'], ['kopf', 'Kopfrechnen']],
  },
  bau: {
    id: 'bau', name: 'Bauwelt', stoff: 'Längenmaße, Umfang, Umkehraufgaben',
    geschichte: 'Auf der Baustelle muss jedes Maß stimmen. Rechne nach, dann geht es weiter.',
    raeume: [['laengen', fertig('laengen', 'elfer')], ['umfang', eine(selbst(umfangRechteck), selbst(umfangQuadrat))], ['laengen', fertig('laengen', 'weit')], ['umfang', selbst(umfangZusatz)], ['umkehr', selbst(umkehr)], ['umkehr', selbst(umkehrGemischt)], ['umfang', selbst(umfangZusatz)]],
    arten: [['laengen', 'Längenmaße'], ['umfang', 'Umfang'], ['umkehr', 'Umkehraufgabe']],
  },
  markt: {
    id: 'markt', name: 'Marktwelt', stoff: 'Schlussrechnung, Sachaufgaben',
    geschichte: 'Am Markt wird gerechnet: Was kostet eines, was kosten viele? Der richtige Betrag öffnet den Weg.',
    raeume: [['schluss', selbst(schluss('eins', 'viele', false))], ['schluss', selbst(schluss('viele', 'eins', false))], ['schluss', selbst(schluss('viele', 'viele', false))], ['sach', selbst(sachLeicht)],
      ['schluss', eine(selbst(schluss('viele', 'viele', true)), selbst(schluss('viele', 'eins', true)), selbst(schluss('eins', 'viele', true)))], ['sach', selbst(sachSchwer)], ['sach', selbst(zweiSchritte)]],
    arten: [['schluss', 'Schlussrechnung'], ['sach', 'Sachaufgabe']],
  },
};

export const aufgabeFuer = (welt: WeltId, startwert: number, raum: number): RaumAufgabe => WELTEN[welt].raeume[raum][1](ableiten(startwert, raum, raum === GEHEIM ? 77 : 0));

export type Ergebnis = 'erster' | 'zweiter' | 'gezeigt';
export type Folge = 'eingabe' | 'unvollstaendig' | 'nochmal' | 'richtig' | 'zeigen' | 'nichts';

export class Rechnung {
  /** Bei Klecksen eine Ziffer je Klecks, sonst eine Zahl. */
  eingaben: string[];
  aktiv = 0;
  versuche = 0;
  /** Schon falsch angesprungene Wolken. */
  falsch: number[] = [];
  readonly aufgabe: Aufgabe;
  readonly wolken?: Wolken;
  constructor(r: RaumAufgabe) {
    this.aufgabe = r.aufgabe; this.wolken = r.wolken;
    this.eingaben = r.aufgabe.eingabe.art === 'klecks' ? r.aufgabe.eingabe.kleckse.map(() => '') : [''];
  }
  private get klecks() { return this.aufgabe.eingabe.art === 'klecks'; }
  antwort(): Antwort | null {
    if (this.eingaben.some((e) => e === '')) return null;
    return this.klecks ? { art: 'klecks', ziffern: this.eingaben.map(Number) } : { art: 'zahlen', werte: [{ wert: Number(this.eingaben[0]) }] };
  }
  private werte(a: Antwort): Folge {
    this.versuche++;
    if (istRichtig(this.aufgabe, a)) return 'richtig';
    return this.versuche >= 2 ? 'zeigen' : 'nochmal';
  }
  /** Sprung gegen eine Wolke. */
  waehle(i: number): Folge {
    if (this.falsch.includes(i)) return 'nichts';
    const folge = this.werte({ art: 'wahl', idx: [i] });
    if (folge !== 'richtig') this.falsch.push(i);
    return folge;
  }
  druecke(t: Taste): Folge {
    if (t === 'ok') {
      const a = this.antwort();
      return a ? this.werte(a) : 'unvollstaendig';
    }
    if (!this.klecks) {
      const e = this.eingaben[0];
      if (t === 'weg') this.eingaben[0] = e.slice(0, -1);
      else if (e.length < 5) this.eingaben[0] = (e === '0' ? '' : e) + t;
      else return 'nichts';
      return 'eingabe';
    }
    if (t === 'weg') {
      // Leerer Klecks: zurück zum vorigen
      if (this.eingaben[this.aktiv] === '' && this.aktiv > 0) this.aktiv--;
      this.eingaben[this.aktiv] = '';
      return 'eingabe';
    }
    this.eingaben[this.aktiv] = t;
    const leer = this.eingaben.findIndex((e) => e === '');
    if (leer >= 0) this.aktiv = leer;
    return 'eingabe';
  }
  ergebnis(f: 'richtig' | 'zeigen'): Ergebnis {
    return f === 'zeigen' ? 'gezeigt' : this.versuche === 1 ? 'erster' : 'zweiter';
  }
}
