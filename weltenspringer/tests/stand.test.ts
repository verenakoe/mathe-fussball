import { beforeEach, describe, expect, it } from 'vitest';
import { gesamtBuch, lade, mitLauf, neuerLauf, speichere, sterneVon, zeileVon } from '../src/stand';

const lager = new Map<string, string>();
beforeEach(() => {
  lager.clear();
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => lager.get(k) ?? null, setItem: (k: string, v: string) => { lager.set(k, v); } };
});

describe('Spielstand', () => {
  it('übernimmt den Stand des Prototyps mit einer Welt', () => {
    const lauf = { ...neuerLauf('tinte'), ergebnisse: ['erster', 'gezeigt', null, null, null, null, null], tropfen: [1, 2, 3], sterne: [0] };
    lager.set('weltenspringer', JSON.stringify({ version: 1, ton: false, lauf, buch: { laeufe: 2, tropfen: 80, spruenge: 300, kaestchen: 900, hopp: 12, wolken: 4, meisteSterne: 7, meisteTropfen: 50, aufgaben: { add: { erster: 2, zweiter: 0, gezeigt: 0 }, sub: { erster: 1, zweiter: 1, gezeigt: 0 }, mul: { erster: 0, zweiter: 0, gezeigt: 0 }, div: { erster: 0, zweiter: 0, gezeigt: 0 }, raetsel: { erster: 0, zweiter: 0, gezeigt: 0 } } } }));
    const s = lade();
    expect(s.version).toBe(2);
    expect(s.ton).toBe(false);
    expect(s.laeufe.tinte).toEqual(lauf);
    expect(s.buch.welten.tinte).toEqual({ runden: 2, sterne: 7, tropfen: 50 });
    const b = gesamtBuch(s);
    expect(zeileVon(b, 'add')).toEqual({ erster: 3, zweiter: 0, gezeigt: 0 });
    expect(zeileVon(b, 'sub')).toEqual({ erster: 1, zweiter: 1, gezeigt: 1 });
    expect(b.tropfen).toBe(83);
    speichere(s);
    expect(lade()).toEqual(s);
  });
  it('zählt je Welt und je Aufgabenart', () => {
    const s = lade(), l = neuerLauf('markt');
    l.ergebnisse = ['erster', 'zweiter', 'gezeigt', null, null, 'erster', null]; l.fertig = true; l.sterne = [0, 1];
    expect(sterneVon(l)).toBe(5);
    const b = mitLauf(s.buch, 'markt', l);
    expect(b.welten.markt).toEqual({ runden: 1, sterne: 5, tropfen: 0 });
    expect(b.welten.tinte.runden).toBe(0);
    expect(zeileVon(b, 'schluss')).toEqual({ erster: 1, zweiter: 1, gezeigt: 1 });
    expect(zeileVon(b, 'sach')).toEqual({ erster: 1, zweiter: 0, gezeigt: 0 });
  });
  it('kaputte Daten führen zu einem leeren Stand', () => {
    lager.set('weltenspringer', '{"version":7}');
    expect(lade().laeufe).toEqual({});
  });
});
