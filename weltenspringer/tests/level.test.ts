import { describe, expect, it } from 'vitest';
import { BODEN, LEVELS, RAUM_BREITE } from '../src/level';

const L = LEVELS.tinte;
import { DT, neueFigur, schritt } from '../src/physik';

const ALLE_OFFEN = L.raeume.map(() => true);

describe('Tintenhöhle', () => {
  it('geschlossene Türen halten, offene nicht', () => {
    for (const auf of [false, true]) {
      const r = L.raeume[0], f = neueFigur(r + 8, BODEN);
      for (let i = 0; i < 200; i++) schritt(L, f, { links: false, rechts: true, sprung: false, sprungNeu: false }, i * DT, ALLE_OFFEN.map(() => auf));
      expect(f.x > r + RAUM_BREITE).toBe(auf);
    }
  });
  it('jeder Ziffernblock lässt sich einzeln anstoßen', () => {
    for (let n = 0; n < 12; n++) {
      const getroffen: number[] = [];
      const f = neueFigur(L.raeume[2] + 1.85 + n * 1.3, BODEN);
      for (let i = 0; i < 60; i++) schritt(L, f, { links: false, rechts: false, sprung: true, sprungNeu: i === 0 }, i * DT, [], (e) => { if (e.art === 'stoss') getroffen.push(e.taste); });
      expect(getroffen).toEqual([n]);
    }
  });
});
