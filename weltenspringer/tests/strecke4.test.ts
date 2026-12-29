import { expect, it } from 'vitest';
import { suche } from './suche';

it('Strecke 4: Rechenraum, alle Tropfen und Sterne erreichbar', () => {
  const e = suche(3);
  expect({ ziel: e.ziel, tropfen: e.fehlendeTropfen, sterne: e.fehlendeSterne, tor: e.tor }).toEqual({ ziel: true, tropfen: [], sterne: [], tor: true });
}, 60000);
