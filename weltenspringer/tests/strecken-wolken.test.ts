import { describe, expect, it } from 'vitest';
import { LEVELS, RAEUME } from '../src/level';
import { suche } from './suche';

describe('Strecken der Welt wolken', () => {
  const L = LEVELS.wolken;
  let tor = 0;
  for (let k = 0; k < RAEUME; k++) it(`Strecke ${k + 1}: Rechenraum, alle Tropfen und Sterne erreichbar`, () => {
    const e = suche(L, k);
    if (e.tor) tor++;
    expect({ ziel: e.ziel, tropfen: e.fehlendeTropfen, sterne: e.fehlendeSterne }).toEqual({ ziel: true, tropfen: [], sterne: [] });
  }, 60000);
  it('hat drei Sterne zum Erspringen und genau ein verstecktes Tor', () => {
    expect(L.sterne.length).toBe(3);
    expect(tor).toBe(1);
  });
});
