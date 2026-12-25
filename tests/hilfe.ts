import { expect } from 'vitest';
import { istRichtig } from '../src/core/aufgaben';
import { pruefe } from '../src/core/loeser';
import type { Aufgabe } from '../src/core/typen';

export const ANZAHL = 1000;
/** Nur bei Klecksen darf der Generator Kandidaten liefern, die der Löser wegen Mehrdeutigkeit ablehnt. */
const erlaubt = (g: string | null) => g === null || g === 'Klecksaufgabe nicht eindeutig';

export function pruefeViele(roh: (s: number) => Aufgabe, fertig: (s: number) => Aufgabe) {
  const gruende = new Map<string, number>();
  for (let s = 1; s <= ANZAHL; s++) {
    const g = pruefe(roh(s));
    if (!erlaubt(g)) gruende.set(g!, s);
    const a = fertig(s);
    expect(pruefe(a)).toBeNull();
    expect(istRichtig(a, a.antwort)).toBe(true);
  }
  expect(Object.fromEntries(gruende)).toEqual({});
}
