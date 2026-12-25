import { it } from 'vitest';
import { chance, rohChance } from '../src/core/aufgaben';
import { ANZAHL, pruefeViele } from './hilfe';

it(`Klecksaufgabe weit: ${ANZAHL} Aufgaben, jede mit genau einer Lösung`, () =>
  pruefeViele((s) => rohChance('klecks', 'weit', s), (s) => chance('klecks', 'weit', s)), 120000);
