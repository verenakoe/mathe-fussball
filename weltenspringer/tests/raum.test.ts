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
        const rund = text.match(/Runde ([\d\u202f]+) auf (Zehner|Hunderter|Tausender|Zehntausender)/);
        if (rund) {
          const n = glatt(rund[1]), u = { Zehner: 10, Hunderter: 100, Tausender: 1000, Zehntausender: 10000 }[rund[2]]!;
          // nächstes Vielfaches der Stufe, bei gleichem Abstand das größere. Es muss als Wolke vorkommen.
          const ziel = n - (n % u) + (n % u >= u / 2 ? u : 0);
          expect(u % schritt).toBe(0);
          passend = Array.from({ length: w.n }, (_, i) => i).filter((i) => wert(i) === ziel);
          expect(wert(0)).toBeLessThanOrEqual(n); expect(wert(w.n - 1)).toBeGreaterThanOrEqual(n);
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
      expect(a.typ === 'sachaufgabe' ? pruefeWelt(a) : pruefe(a)).toBeNull();
      const [wert] = loesung(r);
      if (a.eingabe.art === 'zahlen') { expect(wert).toBeGreaterThanOrEqual(0); expect(wert).toBeLessThanOrEqual(10000); }
      expect(r.druecke('ok')).toBe('unvollstaendig');
      tippe(r, loesung(r));
      expect(r.druecke('ok')).toBe('richtig');
      expect(r.ergebnis('richtig')).toBe('erster');
    }
  }, 120000);
  it('Tintenhöhle behält ihre Rechenarten', () => {
    for (let s = 1; s <= 20; s++) expect(WELTEN.tinte.raeume.slice(0, 4).map((_, k) => aufgabeFuer('tinte', s, k).aufgabe.raster!.op)).toEqual(['add', 'sub', 'mul', 'div']);
  });
  it('der Übungsplan der Lehrerin ist abgedeckt, ohne den versteckten Raum', () => {
    // Text aller Pflichträume über 60 Durchgänge
    const texte: Record<string, string> = {};
    const arten = new Set<string>();
    for (const welt of WELT_IDS) for (let s = 1; s <= 60; s++) for (let k = 0; k < GEHEIM; k++) {
      const art = WELTEN[welt].raeume[k][0];
      arten.add(art);
      texte[art] = (texte[art] ?? '') + ' ' + aufgabeFuer(welt, s, k).aufgabe.text.join(' ');
    }
    const plan: [string, string, RegExp[]][] = [
      ['4 schriftliche Grundrechnungsarten', 'add sub mul div', []],
      ['doppelstelliges Multiplizieren', 'mul', []],
      ['Fachbegriffe', 'begriffe', [/Summand/, /Summe/, /Minuend/, /Subtrahend/, /Differenz/, /Faktor/, /Produkt/, /Dividend/, /Divisor/, /Quotient/]],
      ['Zahlenrätsel', 'raetsel', [/Ich denke mir eine Zahl/, /Unterschied/, /Quotienten/]],
      ['Sachaufgaben zu allen 4 Grundrechnungsarten', 'sach', [/zusammen/, /mehr als/, /mit je/, /gleichmäßig/]],
      ['Zahlenstrahl, auch Schritte erkennen', 'strahl', [/Ein Schritt ist/, /wie groß ein Schritt ist/]],
      ['Stellenwert', 'stellen', [/\d T/, /Schreibe als Zahl/, /Welche Ziffer steht an der/]],
      ['einfache Kopfrechnungen', 'kopf', []],
      ['Nachbarzahlen, vergleichen', 'nachbar', [/Vorgänger/, /Nachfolger/, /Hunderter kommt direkt/, /größte/, /kleinste/]],
      ['Runden auf Z, H, T, ZT, dazu Sachaufgaben', 'runden sach', [/auf Zehner\./, /auf Hunderter\./, /auf Tausender\./, /auf Zehntausender\./, /Zeitung rundet/]],
      ['Umfang von Rechteck und Quadrat, Sachaufgaben', 'umfang', [/lang und \d+ m breit/, /quadratische/, /doppelt|dreifach/, /keinen Zaun/, /1 m Zaun kostet/]],
      ['Umkehraufgaben', 'umkehr', [/Wie breit ist er/, /Wie lang ist er/, /Wie lang ist eine Seite/, /\d m \d dm/]],
      ['Umwandeln von Längenmaßen', 'laengen', [/mm/, /cm/, /dm/, /km/]],
      ['Schlussrechnung in drei Richtungen', 'schluss', [/^ ?1 .+ kostet .+ Wie viel kosten/m, /kosten \d+ Münzen\. Wie viel kostet 1 /, /kosten [\d\u202f]+ Münzen\. Wie viel kosten \d/]],
    ];
    for (const [zeile, art, muster] of plan) {
      const alle = art.split(' ');
      for (const a of alle) expect(arten.has(a), `${zeile}: ${a}`).toBe(true);
      const t = alle.map((a) => texte[a]).join(' ');
      for (const m of muster) expect(m.test(t), `${zeile}: ${m}`).toBe(true);
    }
  }, 60000);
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
