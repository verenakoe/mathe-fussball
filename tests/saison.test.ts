import { describe, expect, it } from 'vitest';
import { istRichtig } from '../src/core/aufgaben';
import { BALANCE } from '../src/core/balance';
import { spielplan, tabelle } from '../src/core/liga';
import * as spiel from '../src/core/spiel';
import { Zufall } from '../src/core/zufall';

function spieleSpiel(s: spiel.Stand, art: 'saison' | 'freundschaft', z: Zufall, koennen: number) {
  spiel.starteSpiel(s, art);
  const l = s.lauf!;
  while (l.phase === 'papier') { const a = spiel.papierAufgabe(l); spiel.papierAntwort(s, z.ja(koennen) && istRichtig(a, a.antwort)); }
  const chancen = spiel.anzahlChancen(l);
  expect(chancen).toBe(BALANCE.chancen + (l.heimvorteil ? 1 : 0));
  while (l.phase === 'spiel') {
    spiel.waehleSchuss(s, z.zahl(0, 4), z.ja(0.5) ? 'elfer' : 'weit');
    spiel.schussAufgabe(l);
    if (spiel.schussAntwort(s, z.ja(koennen)).ergebnis === 'nachschuss') spiel.schussAntwort(s, z.ja(koennen));
    s = JSON.parse(JSON.stringify(s)); Object.assign(l, s.lauf); s.lauf = l; // Neustart mitten im Spiel
  }
  expect(l.gegnerRest).toBe(0);
  expect(l.toreSpieler.reduce((a, b) => a + b)).toBe(l.tore);
  for (;;) { spiel.berichtsAufgabe(s); if (spiel.berichtAntwort(s, z.ja(koennen))) break; }
  return s;
}

describe('Liga', () => {
  it('jeder spielt daheim und auswärts gegen jeden', () => {
    for (let k = 0; k < 200; k++) {
      const plan = spielplan(k);
      expect(plan.length).toBe(10);
      for (const r of plan) expect(new Set(r.flat()).size).toBe(6);
      expect(new Set(plan.flat().map((p) => p.join())).size).toBe(30);
    }
  });
  it('reiht nach Punkten, Tordifferenz, Toren', () => {
    const p = (heim: number, gast: number, th: number, tg: number) => ({ runde: 0, heim, gast, th, tg });
    const t = tabelle([p(0, 1, 2, 0), p(2, 3, 3, 1), p(4, 5, 1, 0)]);
    expect(t.map((x) => x.team)).toEqual([2, 0, 4, 5, 3, 1]);
  });
});

describe('Saison', () => {
  it('viele ganze Saisonen laufen ohne Absturz durch', () => {
    for (let k = 1; k <= 25; k++) {
      const z = new Zufall(k);
      let s = spiel.neuerStand('Test', '#000', ['A', 'B', 'C', 'D', 'E'], k * 1000);
      for (let r = 0; r < 10; r++) s = spieleSpiel(s, 'saison', z, 0.3 + (k % 7) / 10);
      expect(spiel.saisonFertig(s)).toBe(true);
      expect(s.archiv.length).toBe(1);
      const t = tabelle(s.partien);
      expect(t.every((x) => x.spiele === 10)).toBe(true);
      expect(t.reduce((a, x) => a + x.diff, 0)).toBe(0);
      s.vereine.forEach((_, i) => expect(s.schuetzen[i].reduce((a, b) => a + b)).toBe(t.find((x) => x.team === i)!.tore));
      s = spieleSpiel(s, 'freundschaft', z, 0.8);
      expect(s.partien.length).toBe(30);
      spiel.neueSaison(s, k);
      expect([s.saison, s.partien.length, s.archiv.length]).toEqual([2, 0, 1]);
    }
  }, 60000);
  it('kein Aufgabentyp kommt dreimal in einem Spiel vor', () => {
    for (let k = 0; k < 2000; k++) {
      const n = new Map<string, number>();
      for (const t of spiel.ziehTypen(new Zufall(k), 6)) n.set(t, (n.get(t) ?? 0) + 1);
      expect(Math.max(...n.values())).toBeLessThan(3);
    }
  });
});
