import { BODEN, GEHEIM, LEVEL as L, RAUM_BREITE } from '../src/level';
import { DT, neueFigur, schritt, type Ereignis, type Figur } from '../src/physik';

const HALTEN = 8, PHASEN = 5, ALLE_OFFEN = L.raeume.map(() => true);
const TASTEN = [-1, 0, 1].flatMap((d) => [false, true].map((j) => ({ d, j })));

/** Durchsucht mit der echten Physik alle erreichbaren Bewegungen einer Strecke, in groben Schritten. */
export function suche(k: number) {
  const von = L.abschnitte[k], bis = L.raeume[k] + 1.5;
  const hier = (p: { x: number }) => p.x >= von && p.x < bis;
  const bahn = L.fahrend.find(hier)?.dauer ?? 0;
  const tropfenHier = L.tropfen.map((t, i) => ({ ...t, i })).filter(hier), sterneHier = L.sterne.map((t, i) => ({ ...t, i })).filter(hier);
  const phase = (n: number) => (bahn ? Math.floor(((n * HALTEN * DT) % bahn) / (bahn / PHASEN)) : 0);
  const schluessel = (f: Figur, n: number) => `${Math.round(f.x * 2)},${Math.round(f.y * 2)},${Math.round(f.vx / 5)},${Math.round(f.vy / 6)},${+f.boden},${+f.gehalten},${phase(n)}`;
  const tropfen = new Set<number>(), sterne = new Set<number>();
  let tor = false, ziel = false;
  const gesehen = new Set<string>();
  let offen: { f: Figur; n: number }[] = [];
  const knoten = (f: Figur, n: number, naechste: typeof offen) => {
    const s = schluessel(f, n);
    if (!gesehen.has(s)) {
      gesehen.add(s);
      if (f.x > bis) ziel ||= f.boden; else naechste.push({ f, n });
    }
  };
  knoten(neueFigur(von + (k ? 1 : 3), BODEN), 0, offen);
  while (offen.length) {
    const naechste: typeof offen = [];
    for (const { f: a, n } of offen) for (const { d, j } of TASTEN) {
      const f: Figur = { ...a };
      let weg = false;
      const melde = (e: Ereignis) => { if (e.art === 'wolke') weg = true; };
      for (let i = 0; i < HALTEN && !weg; i++) {
        schritt(L, f, { links: d < 0, rechts: d > 0, sprung: j, sprungNeu: j && i === 0 && !a.gehalten }, (n * HALTEN + i) * DT, ALLE_OFFEN, melde);
        for (const t of tropfenHier) if (Math.hypot(t.x - f.x, t.y - (f.y - 0.65)) < 0.85) tropfen.add(t.i);
        for (const t of sterneHier) if (Math.hypot(t.x - f.x, t.y - (f.y - 0.65)) < 0.95) sterne.add(t.i);
        if (f.boden && Math.hypot(L.tor.x - f.x, L.tor.y - f.y) < 0.8) tor = true;
      }
      // Ein Sturz in die Tinte ist eine Wolkenfahrt zurück auf festen Boden
      if (weg || f.x < von) continue;
      knoten(f, n + 1, naechste);
    }
    offen = naechste;
  }
  return {
    ziel, tor,
    fehlendeTropfen: tropfenHier.filter((t) => !tropfen.has(t.i)), fehlendeSterne: sterneHier.filter((t) => !sterne.has(t.i)),
  };
}
export { GEHEIM, L, RAUM_BREITE };
