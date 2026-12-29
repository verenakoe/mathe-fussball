import { describe, expect, it } from 'vitest';
import { pruefe } from '../../src/core/loeser';
import { GEHEIM, WELT_IDS, type Taste } from '../src/level';
import { pruefeWelt } from '../src/loeser-welt';
import { Rechnung, WELTEN, aufgabeFuer } from '../src/raum';

const tippe = (r: Rechnung, zahlen: number[]) => {
  const t = r.aufgabe.eingabe.art === 'klecks' ? zahlen.map(String) : String(zahlen[0]).split('');
  for (const z of t) expect(r.druecke(z as Taste)).toBe('eingabe');
};
const loesung = (r: Rechnung) => { const a = r.aufgabe.antwort; return a.art === 'klecks' ? a.ziffern : a.art === 'zahlen' ? a.werte.map((w) => w.wert) : []; };
const glatt = (t: string) => Number(t.replace(/\u202f/g, ''));
const FUSSBALL = /Zuschauer|Rücken|Transfer|Tor\b|Spiel|Stadion|Trikot|Fan|€/;

describe('Rechenräume', () => {
  for (const welt of WELT_IDS) it(`${welt}: 150 Durchgänge, vom Löser geprüft und mit den Blöcken lösbar`, () => {
    const eigen = welt === 'bau' || welt === 'markt';
    for (let s = 1; s <= 150; s++) for (let k = 0; k <= GEHEIM; k++) {
      const ra = aufgabeFuer(welt, s, k), a = ra.aufgabe;
      const text = a.text.join(' ');
      expect(text).not.toMatch(FUSSBALL);
      const r = new Rechnung(ra);
      if (ra.wolken) {
        // Unabhängig nachrechnen: Schrittweite aus zwei Marken, dann die genannte Zahl suchen
        const w = ra.wolken, [m0, m1] = w.marken, schritt = (glatt(m1.text) - glatt(m0.text)) / (m1.i - m0.i);
        const wert = (i: number) => glatt(m0.text) + (i - m0.i) * schritt;
        expect(Number.isInteger(schritt) && schritt > 0).toBe(true);
        for (const m of w.marken) expect(wert(m.i)).toBe(glatt(m.text));
        expect(wert(w.n - 1)).toBeLessThanOrEqual(10000);
        let passend: number[];
        const rund = text.match(/Runde ([\d\u202f]+) auf (Zehner|Hunderter|Tausender)/);
        if (rund) {
          const n = glatt(rund[1]), ab = Array.from({ length: w.n }, (_, i) => Math.abs(wert(i) - n)), min = Math.min(...ab);
          expect(schritt).toBe({ Zehner: 10, Hunderter: 100, Tausender: 1000 }[rund[2]]);
          // nächste Marke, bei gleichem Abstand die größere
          passend = [ab.lastIndexOf(min)];
        } else {
          const n = glatt(text.match(/über der Zahl ([\d\u202f]+)\./)![1]);
          passend = Array.from({ length: w.n }, (_, i) => i).filter((i) => wert(i) === n);
          if (/Ein Schritt ist/.test(text)) expect(schritt).toBe(glatt(text.match(/Ein Schritt ist ([\d\u202f]+)\./)![1]));
        }
        expect(passend).toEqual([w.richtig]);
        expect(w.n).toBeLessThanOrEqual(16);
        expect(r.waehle(w.richtig)).toBe('richtig');
        continue;
      }
      expect(eigen && (k === 1 || k > 2 || welt === 'markt') ? pruefeWelt(a) : pruefe(a)).toBeNull();
      const [wert] = loesung(r);
      if (a.eingabe.art === 'zahlen') { expect(wert).toBeGreaterThanOrEqual(0); expect(wert).toBeLessThanOrEqual(10000); }
      expect(r.druecke('ok')).toBe('unvollstaendig');
      tippe(r, loesung(r));
      expect(r.druecke('ok')).toBe('richtig');
      expect(r.ergebnis('richtig')).toBe('erster');
    }
  }, 120000);
  it('Tintenhöhle behält ihre Rechenarten', () => {
    for (let s = 1; s <= 20; s++) expect(WELTEN.tinte.raeume.slice(0, 6).map((_, k) => aufgabeFuer('tinte', s, k).aufgabe.raster!.op)).toEqual(['add', 'sub', 'mul', 'div', 'mul', 'div']);
  });
  it('jede Statistikzeile kommt in ihrer Welt vor', () => {
    for (const w of Object.values(WELTEN)) expect(new Set(w.raeume.map((r) => r[0]))).toEqual(new Set(w.arten.map((a) => a[0])));
  });
  it('der Löser der Welten erkennt eine falsche Musterantwort', () => {
    const a = aufgabeFuer('markt', 3, 2).aufgabe;
    expect(pruefeWelt(a)).toBeNull();
    expect(pruefeWelt({ ...a, antwort: { art: 'zahlen', werte: [{ wert: loesung(new Rechnung({ aufgabe: a }))[0] + 1 }] } })).not.toBeNull();
  });
  it('zwei Versuche, dann der Rechenweg', () => {
    const r = new Rechnung(aufgabeFuer('tinte', 5, 0));
    tippe(r, loesung(r).map((z) => (z + 1) % 10));
    expect(r.druecke('ok')).toBe('nochmal');
    expect(r.druecke('ok')).toBe('zeigen');
    expect(r.ergebnis('zeigen')).toBe('gezeigt');
    const w = new Rechnung(aufgabeFuer('wolken', 5, 0)), falsch = (w.wolken!.richtig + 1) % w.wolken!.n;
    expect(w.waehle(falsch)).toBe('nochmal');
    expect(w.waehle(falsch)).toBe('nichts');
    expect(w.waehle((falsch + 1) % w.wolken!.n)).toBe('zeigen');
  });
});
