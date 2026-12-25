/** Zufallsgenerator mit Startwert (mulberry32). Gleicher Startwert, gleiche Aufgabe. */
export class Zufall {
  private s: number;
  constructor(readonly startwert: number) {
    this.s = startwert >>> 0;
  }
  roh(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** Ganze Zahl von min bis max, beide eingeschlossen. */
  zahl(min: number, max: number): number {
    return min + Math.floor(this.roh() * (max - min + 1));
  }
  ja(wahrscheinlichkeit: number): boolean {
    return this.roh() < wahrscheinlichkeit;
  }
  aus<T>(liste: readonly T[]): T {
    if (!liste.length) throw new Error('Leere Liste');
    return liste[this.zahl(0, liste.length - 1)];
  }
  mische<T>(liste: readonly T[]): T[] {
    const a = [...liste];
    for (let i = a.length - 1; i > 0; i--) {
      const j = this.zahl(0, i);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
}

/** Leitet aus einem Startwert weitere, voneinander unabhängige Startwerte ab. */
export function ableiten(startwert: number, ...teile: number[]): number {
  let h = startwert ^ 0x9e3779b9;
  for (const t of teile) {
    h = Math.imul(h ^ (t + 0x7f4a7c15), 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
  }
  return h >>> 0;
}
