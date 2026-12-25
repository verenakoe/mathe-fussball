import { berichtAufgabe, type BerichtDaten } from './bericht';
import { pruefe } from './loeser';
import { PAPIER_GENERATOREN } from './papier';
import { CHANCEN_GENERATOREN } from './torchancen';
import type { Antwort, Aufgabe, BerichtTyp, ChancenTyp, PapierTyp, Schuss } from './typen';
import { Zufall, ableiten } from './zufall';

/** Erzeugt so lange, bis der unabhängige Löser zustimmt. Ungeprüfte Aufgaben kommen nie auf den Schirm. */
function geprueft(startwert: number, bau: (s: number) => Aufgabe): Aufgabe {
  let grund: string | null = null;
  for (let i = 0; i < 400; i++) {
    const a = bau(ableiten(startwert, i));
    grund = pruefe(a);
    if (!grund) return a;
  }
  throw new Error(`Keine gültige Aufgabe für Startwert ${startwert}: ${grund}`);
}

export const rohChance = (typ: ChancenTyp, schuss: Schuss, s: number): Aufgabe => ({ ...CHANCEN_GENERATOREN[typ][schuss](new Zufall(s)), typ, schuss, startwert: s });
export const rohPapier = (typ: PapierTyp, s: number): Aufgabe => ({ ...PAPIER_GENERATOREN[typ](new Zufall(s)), typ, startwert: s });
export const rohBericht = (typ: BerichtTyp, d: BerichtDaten, s: number): Aufgabe => ({ ...berichtAufgabe(typ, d, new Zufall(s)), typ, startwert: s });

export const chance = (typ: ChancenTyp, schuss: Schuss, startwert: number) => geprueft(startwert, (s) => rohChance(typ, schuss, s));
export const papier = (typ: PapierTyp, startwert: number) => geprueft(startwert, (s) => rohPapier(typ, s));
export const bericht = (typ: BerichtTyp, d: BerichtDaten, startwert: number) => geprueft(startwert, (s) => rohBericht(typ, d, s));

/** Vergleicht die Eingabe des Kindes mit der Musterantwort. Gleichwertige Längen gelten auch in anderer Einheit. */
export function istRichtig(a: Aufgabe, e: Antwort): boolean {
  const s = a.antwort;
  if (s.art === 'zahlen' && e.art === 'zahlen') {
    const felder = a.eingabe.art === 'zahlen' ? a.eingabe.felder : [];
    return s.werte.every((w, i) => {
      const x = e.werte[i];
      const einheiten = felder[i]?.einheiten;
      if (!x) return false;
      if (!einheiten || w.einheit === undefined) return x.wert === w.wert;
      if (x.einheit === undefined) return false;
      const soll = einheiten[w.einheit], ist = einheiten[x.einheit];
      return soll.gruppe === ist.gruppe && x.wert * ist.faktor === w.wert * soll.faktor;
    });
  }
  if (s.art === 'wahl' && e.art === 'wahl') return JSON.stringify([...e.idx].sort((x, y) => x - y)) === JSON.stringify(s.idx);
  return JSON.stringify(s) === JSON.stringify(e);
}
