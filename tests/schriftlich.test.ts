import { describe, expect, it } from 'vitest';
import { addition, division, multiplikation, subtraktion } from '../src/core/schriftlich';
import type { Raster } from '../src/core/typen';

/** Zeichnet das Raster als Text, Punkt = leeres Kästchen. */
function bild(r: Raster): string[] {
  const z = Array.from({ length: r.reihen }, () => Array(r.spalten).fill('.'));
  r.zellen.forEach((c) => { z[c.r][c.c] = c.z; });
  return z.map((x) => x.join(''));
}
const u = (r: Raster) => r.uebertraege.map((x) => `${x.r}/${x.c}:${x.z}`).sort();

describe('Schreibweisen wie im Schulbuch', () => {
  it('Addition mit drei Summanden, Übertrag in der untersten Summandenzeile', () => {
    const r = addition([2345, 1108, 3573]);
    expect(bild(r)).toEqual(['.2345', '+1108', '+3573', '.7026']);
    expect(u(r)).toEqual(['2/2:1', '2/3:1', '2/1:1'].sort());
  });
  it('Addition auf 10 000', () => expect(bild(addition([3000, 3000, 4000]))).toEqual(['..3000', '+.3000', '+.4000', '.10000']));
  it('Subtraktion mit Übertrag beim Subtrahenden', () => {
    const r = subtraktion(9634, 5271);
    expect(bild(r)).toEqual(['.THZE', '.9634', '−5271', '.4363']);
    expect(u(r)).toEqual(['2/2:1']);
  });
  it('Subtraktion von 10 000', () => expect(bild(subtraktion(10000, 4817))).toEqual(['.10000', '−.4817', '..5183']));
  it('Multiplikation: zuerst Zehner mit 0, dann Einer', () => {
    expect(bild(multiplikation(124, 36))).toEqual(['124·36', '3720..', '.744..', '4464..']);
    const r = multiplikation(247, 36);
    expect(bild(r)).toEqual(['247·36', '7410..', '1482..', '8892..']);
    expect(u(r).filter((x) => x.startsWith('0/'))).toEqual(['0/0:1', '0/1:2']);
  });
  it('Multiplikation zweistellig mal zweistellig', () => expect(bild(multiplikation(38, 64))).toEqual(['.38·64', '2280..', '.152..', '2432..']));
  it('Division mit Resten und herabgeholter Stelle', () => {
    const r = division(3944, 8);
    expect(bild(r)).toEqual(['THZE......', '3944:8=493', '074.......', '.024......', '...0R.....']);
    expect(r.bogen).toEqual({ r: 1, c: 1 });
  });
  it('Division mit einstelliger erster Teilrechnung', () =>
    expect(bild(division(6537, 3)).slice(1)).toEqual(['6537:3=2179', '05.........', '023........', '.027.......', '...0R......']));
  it('Division mit Null im Quotienten', () =>
    expect(bild(division(3216, 8)).slice(1)).toEqual(['3216:8=402', '001.......', '.016......', '...0R.....']));
});
