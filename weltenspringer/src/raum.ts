/** Eine Aufgabe im Rechenraum: Eingabe über Ziffernblöcke, zwei Versuche, danach der Rechenweg. */
import { chance, istRichtig } from '../../src/core/aufgaben';
import type { Antwort, Aufgabe, Rechenart } from '../../src/core/typen';
import { ableiten } from '../../src/core/zufall';
import { GEHEIM, type Taste } from './level';

const PLAN: Rechenart[] = ['add', 'sub', 'mul', 'div', 'mul', 'div'];

/** Holt für jeden Raum die vorgesehene Rechenart. Die Aufgabe ist schon vom unabhängigen Löser geprüft. */
export function aufgabeFuer(startwert: number, raum: number): Aufgabe {
  if (raum === GEHEIM) return chance('raetsel', 'weit', ableiten(startwert, 77));
  const op = PLAN[raum], schuss = op === 'add' || op === 'sub' ? 'elfer' : 'weit';
  for (let i = 0; i < 500; i++) {
    const a = chance('klecks', schuss, ableiten(startwert, raum, i));
    if (a.raster!.op === op) return a;
  }
  throw new Error(`Keine Aufgabe für Raum ${raum}`);
}

export type Ergebnis = 'erster' | 'zweiter' | 'gezeigt';
export type Folge = 'eingabe' | 'unvollstaendig' | 'nochmal' | 'richtig' | 'zeigen' | 'nichts';

export class Rechnung {
  /** Bei Klecksen eine Ziffer je Klecks, beim Zahlenrätsel eine Zahl. */
  eingaben: string[];
  aktiv = 0;
  versuche = 0;
  constructor(readonly aufgabe: Aufgabe) {
    this.eingaben = aufgabe.eingabe.art === 'klecks' ? aufgabe.eingabe.kleckse.map(() => '') : [''];
  }
  private get klecks() { return this.aufgabe.eingabe.art === 'klecks'; }
  antwort(): Antwort | null {
    if (this.eingaben.some((e) => e === '')) return null;
    return this.klecks ? { art: 'klecks', ziffern: this.eingaben.map(Number) } : { art: 'zahlen', werte: [{ wert: Number(this.eingaben[0]) }] };
  }
  druecke(t: Taste): Folge {
    if (t === 'ok') {
      const a = this.antwort();
      if (!a) return 'unvollstaendig';
      this.versuche++;
      if (istRichtig(this.aufgabe, a)) return 'richtig';
      return this.versuche >= 2 ? 'zeigen' : 'nochmal';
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
