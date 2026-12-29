import { expect, it } from 'vitest';
import { suche } from './suche';

it('Strecke 2: Rechenraum, alle Tropfen und Sterne erreichbar', () => {
  const e = suche(1);
  expect({ ziel: e.ziel, tropfen: e.fehlendeTropfen, sterne: e.fehlendeSterne, tor: e.tor }).toEqual({ ziel: true, tropfen: [], sterne: [], tor: false });
}, 60000);
