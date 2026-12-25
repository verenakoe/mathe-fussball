import { BALANCE } from './balance';
import { Zufall } from './zufall';

export interface Verein {
  name: string;
  /** 1 bis 5, beim eigenen Verein ohne Bedeutung. */
  staerke: number;
  spieler: string[];
}

/** Teams sind Nummern 0 bis 5, 0 ist der eigene Verein. */
export interface Partie {
  runde: number;
  heim: number;
  gast: number;
  th: number;
  tg: number;
  zuschauer?: number;
  /** Spielzeit des Kindes in Sekunden, nur bei eigenen Spielen. */
  dauer?: number;
}

export interface TabellenZeile {
  team: number; spiele: number; s: number; u: number; n: number; tore: number; gegentore: number; diff: number; punkte: number;
}

export const RUNDEN = 10;

/** Spielplan: 6 Vereine, Hin- und Rückrunde, jeder gegen jeden daheim und auswärts. */
export function spielplan(startwert: number): [number, number][][] {
  const z = new Zufall(startwert);
  const t = z.mische([0, 1, 2, 3, 4, 5]);
  const hin: [number, number][][] = [];
  for (let r = 0; r < 5; r++) {
    const rest = t.slice(1);
    const kreis = [t[0], ...rest.slice(r), ...rest.slice(0, r)];
    hin.push([0, 1, 2].map((i) => {
      const a = kreis[i], b = kreis[5 - i];
      return (i === 0 ? r % 2 === 0 : i % 2 === 0) ? [a, b] : [b, a];
    }));
  }
  return [...hin, ...hin.map((r) => r.map(([a, b]) => [b, a] as [number, number]))];
}

export function tabelle(partien: readonly Partie[]): TabellenZeile[] {
  const z: TabellenZeile[] = Array.from({ length: 6 }, (_, team) => ({ team, spiele: 0, s: 0, u: 0, n: 0, tore: 0, gegentore: 0, diff: 0, punkte: 0 }));
  for (const p of partien)
    for (const [team, t, g] of [[p.heim, p.th, p.tg], [p.gast, p.tg, p.th]]) {
      const x = z[team];
      x.spiele++; x.tore += t; x.gegentore += g;
      if (t > g) { x.s++; x.punkte += 3; } else if (t === g) { x.u++; x.punkte++; } else x.n++;
    }
  z.forEach((x) => { x.diff = x.tore - x.gegentore; });
  return z.sort((a, b) => b.punkte - a.punkte || b.diff - a.diff || b.tore - a.tore || a.team - b.team);
}

function tore(z: Zufall, erwartung: number): number {
  // Poisson-Verteilung nach Knuth
  const grenze = Math.exp(-Math.max(0.25, erwartung));
  let k = 0, p = z.roh();
  while (p > grenze && k < BALANCE.simMaxTore) { k++; p *= z.roh(); }
  return k;
}

export function simuliere(z: Zufall, heim: number, gast: number): [number, number] {
  const d = (heim - gast) * BALANCE.simStaerke;
  return [tore(z, BALANCE.simTore + d + BALANCE.simHeim), tore(z, BALANCE.simTore - d)];
}

export const GEGNER_VORLAGE: { name: string; spieler: string[] }[] = [
  { name: 'FC Blitzhausen', spieler: ['Funkner', 'Zackl', 'Voltmann'] },
  { name: 'SV Donnerkogel', spieler: ['Grollmayr', 'Wetterstein', 'Polterer'] },
  { name: 'Kickers Wolkental', spieler: ['Nebelhuber', 'Schwebler', 'Lüftner'] },
  { name: 'SC Adlerspitz', spieler: ['Fluggmayr', 'Krallinger', 'Schwingl'] },
  { name: 'Union Funkelbach', spieler: ['Glitzner', 'Sprudler', 'Kieselmann'] },
];
