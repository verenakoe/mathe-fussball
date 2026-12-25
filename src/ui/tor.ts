import { h, svg } from './dom';

/** Tor mit Tormann und Ball. Der Zustand steuert nur CSS-Klassen. */
export function torbild(zustand: 'bereit' | 'tor' | 'gehalten'): HTMLElement {
  const netz: SVGElement[] = [];
  for (let x = 70; x <= 330; x += 20) netz.push(svg('path', { d: `M${x} 34V150` }));
  for (let y = 50; y <= 146; y += 16) netz.push(svg('path', { d: `M60 ${y}H340` }));
  return h('div', { class: `torbild ${zustand}`, 'aria-hidden': 'true' },
    svg('svg', { viewBox: '0 0 400 230' },
      svg('path', { d: 'M0 150H400V230H0z', class: 'rasen' }), svg('path', { d: 'M20 230L60 150H340L380 230', class: 'strafraum' }),
      svg('g', { class: 'netz' }, netz), svg('path', { d: 'M60 152V32H340V152', class: 'stange' }),
      svg('g', { class: 'tormann' },
        svg('path', { d: 'M184 96l-24-22M216 96l24-22', class: 'arm' }), svg('rect', { x: 182, y: 88, width: 36, height: 36, rx: 8, class: 'leib' }),
        svg('circle', { cx: 200, cy: 74, r: 12, class: 'kopf' }), svg('path', { d: 'M191 122v28M209 122v28', class: 'bein' })),
      svg('g', { class: 'ball' }, svg('circle', { r: 13 }), svg('path', { d: 'M0-6l6 4-2 7h-8l-2-7z' }))));
}
