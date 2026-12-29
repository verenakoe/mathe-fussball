import { describe, expect, it } from 'vitest';
import { pruefe } from '../../src/core/loeser';
import { GEHEIM, type Taste } from '../src/level';
import { Rechnung, aufgabeFuer } from '../src/raum';

const tippe = (r: Rechnung, zahlen: number[]) => {
  const t = r.aufgabe.eingabe.art === 'klecks' ? zahlen.map(String) : String(zahlen[0]).split('');
  for (const z of t) expect(r.druecke(z as Taste)).toBe('eingabe');
};
const loesung = (r: Rechnung) => { const a = r.aufgabe.antwort; return a.art === 'klecks' ? a.ziffern : a.art === 'zahlen' ? a.werte.map((w) => w.wert) : []; };

describe('Rechenräume', () => {
  it('100 Durchgänge: richtige Rechenart, vom Löser geprüft, mit den Blöcken lösbar', () => {
    for (let s = 1; s <= 100; s++) for (let k = 0; k <= GEHEIM; k++) {
      const a = aufgabeFuer(s, k);
      expect(pruefe(a)).toBeNull();
      if (k < GEHEIM) expect(a.raster!.op).toBe(['add', 'sub', 'mul', 'div', 'mul', 'div'][k]);
      else expect(a.text.join(' ')).not.toMatch(/Zuschauer|Rücken|Transfer|Tor|Spiel/);
      const r = new Rechnung(a);
      expect(r.druecke('ok')).toBe('unvollstaendig');
      tippe(r, loesung(r));
      expect(r.druecke('ok')).toBe('richtig');
      expect(r.ergebnis('richtig')).toBe('erster');
    }
  }, 120000);
  it('zwei Versuche, dann der Rechenweg', () => {
    const r = new Rechnung(aufgabeFuer(5, 0));
    const falsch = loesung(r).map((z) => (z + 1) % 10);
    tippe(r, falsch);
    expect(r.druecke('ok')).toBe('nochmal');
    expect(r.druecke('ok')).toBe('zeigen');
    expect(r.ergebnis('zeigen')).toBe('gezeigt');
  });
  it('Löschen geht Klecks für Klecks zurück', () => {
    const r = new Rechnung(aufgabeFuer(5, 2));
    tippe(r, loesung(r));
    const n = r.eingaben.length;
    for (let i = 0; i < n; i++) r.druecke('weg');
    r.aktiv = n - 1;
    expect(r.eingaben.filter((e) => e).length).toBeLessThan(n);
    tippe(r, [1]);
  });
});
