import { describe, expect, it } from 'vitest';
import { pruefeViele, ANZAHL } from './hilfe';
import { bericht, chance, istRichtig, papier, rohBericht, rohChance, rohPapier } from '../src/core/aufgaben';
import { pruefe, zahlAusWort } from '../src/core/loeser';
import { zahlwortTeile } from '../src/core/format';
import { BERICHT_TYPEN, CHANCEN_TYPEN, PAPIER_TYPEN } from '../src/core/typen';
import { Zufall } from '../src/core/zufall';

describe('Torchancen', () => {
  for (const typ of CHANCEN_TYPEN.filter((t) => t !== 'klecks')) for (const schuss of ['elfer', 'weit'] as const)
    it(`${typ} ${schuss}: ${ANZAHL} Aufgaben`, () => pruefeViele((s) => rohChance(typ, schuss, s), (s) => chance(typ, schuss, s)), 120000);
});

describe('Papieraufgaben', () => {
  for (const typ of PAPIER_TYPEN) it(`${typ}: ${ANZAHL} Aufgaben`, () => pruefeViele((s) => rohPapier(typ, s), (s) => papier(typ, s)), 60000);
});

describe('Spielbericht', () => {
  const daten = (s: number) => {
    const z = new Zufall(s * 7919);
    let zuschauer: number;
    do zuschauer = z.zahl(1012, 9987); while (zuschauer % 100 === 0);
    return { zuschauer, tore: z.zahl(0, 6), gegentore: z.zahl(0, 5), vorher: { tore: z.zahl(0, 40), gegentore: z.zahl(0, 40), punkte: z.zahl(0, 27) } };
  };
  for (const typ of BERICHT_TYPEN) it(`${typ}: ${ANZAHL} Aufgaben`, () => pruefeViele((s) => rohBericht(typ, daten(s), s), (s) => bericht(typ, daten(s), s)));
});

describe('Löser findet eingebaute Fehler', () => {
  it('lehnt falsche Musterantworten ab', () => {
    for (let s = 1; s <= 50; s++) for (const typ of PAPIER_TYPEN) {
      const a = papier(typ, s);
      if (a.antwort.art === 'zahlen') a.antwort.werte[0].wert += 1;
      expect(pruefe(a)).not.toBeNull();
    }
  });
  it('lehnt falsche Lösungszeilen ab', () => {
    const a = chance('raetsel', 'weit', 3);
    const r = a.loesung.find((b) => b.art === 'rechnung')!;
    if (r.art === 'rechnung') r.ergebnis += 1;
    expect(pruefe(a)).toMatch(/Lösungszeile/);
  });
});

describe('Verhalten', () => {
  it('gleicher Startwert ergibt gleiche Aufgabe', () => {
    for (const typ of CHANCEN_TYPEN) expect(chance(typ, 'weit', 42)).toEqual(chance(typ, 'weit', 42));
  });
  it('Zahlwörter lassen sich zurücklesen', () => {
    for (let n = 1000; n < 10000; n++) expect(zahlAusWort(zahlwortTeile(n).join(''))).toBe(n);
    expect(zahlwortTeile(5943).join('')).toBe('fünftausendneunhundertdreiundvierzig');
    expect(zahlwortTeile(1409).join('')).toBe('eintausendvierhundertneun');
  });
  it('gleichwertige Einheiten zählen, falsche nicht', () => {
    const a = papier('umkehrGemischt', 5);
    const w = a.antwort.art === 'zahlen' ? a.antwort.werte[0].wert : 0;
    expect(istRichtig(a, { art: 'zahlen', werte: [{ wert: w * 10, einheit: 0 }] })).toBe(true);
    expect(istRichtig(a, { art: 'zahlen', werte: [{ wert: w, einheit: 2 }] })).toBe(false);
    expect(istRichtig(a, { art: 'zahlen', werte: [{ wert: w }] })).toBe(false);
  });
});
