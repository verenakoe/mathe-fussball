import type { Raster, Zahlenstrahl } from '../core/typen';
import { f } from '../core/format';
import { h, svg } from './dom';

export interface RasterOptionen {
  /** Zellnummer des Kleckses zu eingegebener Ziffer. */
  kleckse?: Map<number, string>;
  gewaehlt?: number | null;
  markiert?: number;
  /** Zellen werden antippbar. */
  tippe?: (zelle: number) => void;
  /** Kleinere Kästchen für Musterlösungen. */
  klein?: boolean;
}

const KLECKS_FARBEN = ['#2c5fb3', '#c9543f', '#3f8f56', '#b8860b'];
const KLECKS = 'M50 6c9-1 12 10 20 11s17-5 21 3-5 14-4 22 11 13 7 21-14 5-20 11-5 18-14 19-12-9-21-9-15 9-22 4-2-15-7-22S1 57 4 48s14-8 18-15-2-17 5-22 14-4 23-5z';

export function zeichneRaster(r: Raster, o: RasterOptionen = {}): HTMLElement {
  const el = h('div', { class: 'raster' + (o.klein ? ' mini' : ''), style: `--reihen:${r.reihen};--spalten:${r.spalten}`, role: 'group', 'aria-label': 'Rechnung im Kästchenraster' });
  let farbe = 0;
  r.zellen.forEach((z, i) => {
    const pos = `grid-area:${z.r + 1}/${z.c + 1}`;
    if (o.kleckse?.has(i)) {
      const wert = o.kleckse.get(i)!;
      const b = h('button', { type: 'button', class: 'zelle klecks' + (o.gewaehlt === i ? ' aktiv' : '') + (wert ? ' voll' : ''), style: `${pos};--klecks:${KLECKS_FARBEN[farbe++ % 4]}`, 'aria-label': wert ? `Klecks, eingegeben ${wert}` : 'Klecks', 'data-zelle': i, onclick: () => o.tippe?.(i) },
        svg('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' }, svg('path', { d: KLECKS })), h('span', {}, wert));
      el.append(b);
      return;
    }
    const klasse = `zelle ${z.art}` + (o.markiert === i ? ' markiert' : '') + (o.gewaehlt === i ? ' aktiv' : '');
    if (o.tippe && !o.kleckse && z.art === 'ziffer') el.append(h('button', { type: 'button', class: klasse + ' tippbar', style: pos, 'data-zelle': i, onclick: () => o.tippe!(i) }, z.z));
    else el.append(h('span', { class: klasse, style: pos }, z.z));
  });
  for (const u of r.uebertraege) el.append(h('span', { class: 'uebertrag', style: `grid-area:${u.r + 1}/${u.c + 1}` }, u.z));
  for (const l of r.linien) el.append(h('span', { class: `linie ${l.art}`, style: `grid-area:${l.r + 1}/${l.c0 + 1}/${l.r + 2}/${l.c1 + 2}` }));
  if (r.bogen) el.append(h('span', { class: 'bogen', style: `grid-area:${r.bogen.r + 1}/1/${r.bogen.r + 2}/${r.bogen.c + 2}` }));
  return h('div', { class: 'heft' }, el);
}

export function zeichneStrahl(s: Zahlenstrahl): SVGElement {
  const B = 680, R = 40, y = 78;
  const x = (teil: number) => R + ((B - 2 * R) * teil) / s.teile;
  const schritt = (s.bis - s.von) / s.teile;
  const lang = new Set(s.beschriftet.map((n) => (n - s.von) / schritt));
  const el = svg('svg', { viewBox: `0 0 ${B} 140`, class: 'strahl', role: 'img', 'aria-label': `Zahlenstrahl von ${s.von} bis ${s.bis}` });
  el.append(svg('path', { d: `M${R - 22} ${y}H${B - R + 24}m-9-6l9 6-9 6`, class: 'achse' }));
  for (let i = 0; i <= s.teile; i++) {
    const mittel = s.teile === 100 ? i % 10 === 0 : s.teile === 20 && i % 5 === 0;
    const hoehe = lang.has(i) ? 17 : mittel ? 12 : 7;
    el.append(svg('path', { d: `M${x(i)} ${y - hoehe}V${y + hoehe}`, class: lang.has(i) ? 'strich lang' : 'strich' }));
  }
  for (const n of s.beschriftet) el.append(svg('text', { x: x((n - s.von) / schritt), y: y + 44, class: 'zahl' }, f(n)));
  for (const p of s.pfeile) {
    el.append(svg('path', { d: `M${x(p.teil)} 34V${y - 14}m-6-10l6 10 6-10`, class: 'pfeil' }), svg('text', { x: x(p.teil), y: 25, class: 'name' }, p.name));
  }
  return el;
}
