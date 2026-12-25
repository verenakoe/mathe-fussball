import type { Einheit } from './typen';

export const LAENGE = { mm: 1, cm: 10, dm: 100, m: 1000, km: 1_000_000 } as const;
export type LaengenName = keyof typeof LAENGE;
export const laenge = (name: LaengenName): Einheit => ({ name, faktor: LAENGE[name], gruppe: 'länge' });
export const EURO: Einheit = { name: '€', faktor: 1, gruppe: 'geld' };
export const ding = (name: string): Einheit => ({ name, faktor: 1, gruppe: name });
