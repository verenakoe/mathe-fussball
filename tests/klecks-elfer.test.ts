import { it } from 'vitest';
import { chance, rohChance } from '../src/core/aufgaben';
import { ANZAHL, pruefeViele } from './hilfe';

it(`Klecksaufgabe elfer: ${ANZAHL} Aufgaben, jede mit genau einer Lösung`, () =>
  pruefeViele((s) => rohChance('klecks', 'elfer', s), (s) => chance('klecks', 'elfer', s)), 120000);
