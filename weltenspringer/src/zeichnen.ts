/** Zeichnet die Höhle auf die Leinwand. Alle Koordinaten in Kästchen. */
import { BODEN, GEHEIM, HOEHE, RAUM_BREITE, TASTEN, TASTE_Y, TUER_OBEN, abschnittBei, type Level, type WeltId } from './level';
import { lage, type Figur } from './physik';

type RGB = [number, number, number];
const hex = (s: string): RGB => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) as RGB;
const mische = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

type C = CanvasRenderingContext2D;
type Form = (c: C, x: number, boden: number, g: number, w: number) => void;
interface Thema {
  /** Je Abschnitt: Himmel oben, Himmel unten, Farbe der Kante, Farbe des Bodens. */
  paletten: RGB[][];
  /** Dieselben vier Farben, solange die Aufgabe davor nicht gelöst ist. */
  blass: RGB[];
  /** Was in den Gruben liegt: oben, unten, Wellenlinie, Blasen. */
  see: [string, string, string, string];
  kante: 'tropf' | 'flausch' | 'band' | 'stein';
  steg: 'stift' | 'wolke' | 'traeger' | 'markise';
  fahrt: 'lineal' | 'wolke' | 'brett';
  schlaefer: 'klecks' | 'schaf' | 'helm' | 'melone';
  tuer: string;
  ferne: Form[];
  /** Hängt von oben herab, mit Abstand des Musters. */
  decke: Form | null;
}
const p = (...zeilen: string[]) => zeilen.map((z) => z.split(' ').map(hex));
const GRAU = ['#f6f6f9', '#e1e2ea', '#b4b8c9', '#7f849c'].map(hex);

const THEMEN: Record<WeltId, Thema> = {
  tinte: {
    paletten: p('#ffe9cf #ffc3a3 #ff7352 #a83d58', '#fff3bd #ffd970 #ffac14 #a8562a', '#defad9 #9ee6ba #2fbd73 #1c7360', '#d3f7f8 #86dbe9 #12abc4 #17638a',
      '#dbe9ff #9dbfff #3f7cf5 #2c449f', '#efe3ff #c7acff #9258ee #533097', '#ffe3f0 #ffabd0 #f54d98 #93296d', '#fff0c4 #ffcf6b #f5a30a #6a3b8f'),
    blass: GRAU, see: ['#5a49e0', '#2c2191', '#a99cff', 'rgba(190,180,255,.7)'], kante: 'tropf', steg: 'stift', fahrt: 'lineal', schlaefer: 'klecks', tuer: '#3b2fb5',
    ferne: [(c, x, y, g) => fass(c, x, y, g * 1.1), stifte, buecher], decke: feder,
  },
  wolken: {
    paletten: p('#5fb0ff #c5e6ff #b9d6f7 #ffffff', '#ff9a76 #ffe0c2 #ffc9a8 #fff8f1', '#54cdb6 #cff5e9 #b4e6d8 #fafffd', '#8f8cf5 #dedcff #c9c6fb #fbfaff',
      '#ff86b7 #ffd9e8 #ffc0d8 #fff8fb', '#ffc23d #fff0c2 #ffe19a #fffdf5', '#39b9e6 #c8f0fb #aee3f5 #f8fdff', '#7a6ff0 #e3d9ff #cbbcff #fcfaff'),
    blass: p('#b9bdca #e3e5ec #cfd2dd #f3f4f7')[0], see: ['rgba(255,255,255,.3)', 'rgba(255,255,255,.05)', 'rgba(255,255,255,.55)', 'rgba(255,255,255,0)'],
    kante: 'flausch', steg: 'wolke', fahrt: 'wolke', schlaefer: 'schaf', tuer: '#7d86b3',
    ferne: [wolkeFern, ballon, wolkeFern], decke: null,
  },
  bau: {
    paletten: p('#fff3d9 #ffd9a3 #ffb01f #b0602a', '#e2f6ff #b5e3f7 #2ea6d9 #1d5f8a', '#ffe6dc #ffbfa8 #f0603a #93351f', '#e9f7d9 #c3e89e #6dbb2d #3c7024',
      '#fff7c9 #ffe36e #f2b705 #8c5a1e', '#e8e4ff #c3b9ff #7b63e6 #463290', '#dff7f1 #a5e6d8 #1fae98 #126b60', '#ffe9d2 #ffc98f #fa8a1e #8a4a22'),
    blass: GRAU, see: ['#c98f5a', '#8a5a33', '#e6b98a', 'rgba(240,210,174,.7)'], kante: 'band', steg: 'traeger', fahrt: 'brett', schlaefer: 'helm', tuer: '#e8574a',
    ferne: [haus, kran, geruest], decke: null,
  },
  markt: {
    paletten: p('#eafbd7 #c6eea1 #58b62c #2f7030', '#ffe5e0 #ffb9ad #ef4b3f #8f2430', '#fff6cc #ffe27a #f5b301 #8a5f14', '#e0f2ff #abd8fb #2f8fe6 #1b4f93',
      '#ffe9d6 #ffc494 #f7821b #8e4318', '#fbe3f4 #f3b0dc #d9479f #7f246b', '#dcf7f2 #a2e5da #18a999 #0f6660', '#f0f7c9 #d6ea7e #9bbf1f #566b12'),
    blass: GRAU, see: ['#56b9f0', '#1f6fc0', '#c8ebff', 'rgba(217,241,255,.8)'], kante: 'stein', steg: 'markise', fahrt: 'brett', schlaefer: 'melone', tuer: '#2f8f4e',
    ferne: [stand, baum, haus], decke: wimpel,
  },
};
const TINTE = '#2a2150';

/** Blöcke eines Rechenraums, wie sie gezeichnet werden. */
export interface RaumBild { x: number[]; b: number; wolken?: { marken: { i: number; text: string }[]; falsch: number[]; richtig: number | null } }
export interface Funke { x: number; y: number; vx: number; vy: number; t: number; dauer: number; g: number; farbe: string; art: 'punkt' | 'staub' | 'schnipsel' }
export interface Szene {
  welt: WeltId; l: Level; t: number; bild: (raum: number) => RaumBild; figur: Figur; x: number; y: number;
  /** Zusammendrücken der Figur, positiv = flach. */
  quetsch: number;
  /** Gelöste Räume, Wert = Sekunden seit dem Lösen. */
  geloest: (number | null)[];
  raum: number;
  tropfen: Set<number>; sterne: Set<number>;
  stoss: number[]; gewackelt: number[]; funken: Funke[];
  jubel: boolean;
}

export class Maler {
  c: CanvasRenderingContext2D;
  /** Pixel je Kästchen. */
  s = 60;
  breite = 17; hoehe = 13;
  constructor(readonly leinwand: HTMLCanvasElement) { this.c = leinwand.getContext('2d')!; }

  passeAn() {
    const w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1);
    this.leinwand.width = Math.round(w * d); this.leinwand.height = Math.round(h * d);
    // Ein Rechenraum muss immer ganz ins Bild passen
    this.s = Math.min(h / HOEHE, w / (RAUM_BREITE - 1));
    this.breite = w / this.s; this.hoehe = h / this.s;
  }
  /** Oberster sichtbarer Wert von y, der Boden bleibt unten. */
  get oben() { return HOEHE - this.hoehe; }

  zeichne(z: Szene, kx: number) {
    const { c } = this, d = this.leinwand.width / innerWidth;
    const links = kx - this.breite / 2;
    c.setTransform(this.s * d, 0, 0, this.s * d, -links * this.s * d, -this.oben * this.s * d);
    const x0 = Math.floor(links) - 1, x1 = Math.ceil(links + this.breite) + 1;
    const farben = new Map<number, RGB[]>();
    for (let x = x0; x <= x1; x++) farben.set(x, farbe(z, x + 0.5));
    const F = (x: number) => farben.get(Math.max(x0, Math.min(x1, Math.floor(x))))!;

    for (let x = x0; x <= x1; x++) {
      const p = F(x), g = c.createLinearGradient(0, 0, 0, BODEN);
      g.addColorStop(0, css(p[0])); g.addColorStop(1, css(p[1]));
      c.fillStyle = g; c.fillRect(x, this.oben, 1.03, this.hoehe);
    }
    const th = THEMEN[z.welt];
    this.hintergrund(th, links, F);
    this.see(z, th, x0, x1);
    this.gestein(z, th, x0, x1, F);
    z.l.raeume.forEach((r, i) => { if (r < x1 && r + RAUM_BREITE > x0) this.raum(z, th, r, i); });
    this.dinge(z, th, x0, x1);
    this.held(z);
    this.funken(z);
  }

  private hintergrund(th: Thema, links: number, F: (x: number) => RGB[]) {
    const { c } = this;
    // Ferne in zwei Ebenen, als helle Schatten
    for (const [tempo, abstand, gr, a] of [[0.7, 7.5, 1, 0.16], [0.4, 9, 1.5, 0.28]] as const) {
      const versatz = links * tempo;
      const n0 = Math.floor((links - versatz) / abstand) - 1, n1 = Math.ceil((links - versatz + this.breite) / abstand) + 1;
      for (let n = n0; n <= n1; n++) {
        const x = n * abstand + versatz, w = ((n * 7919) % 13 + 13) % 13;
        const f = F(x + 1.5);
        c.fillStyle = css(mische(f[1], f[2], a + 0.1), 0.75);
        th.ferne[w % 3](c, x, BODEN + 0.25, gr * 1.5, w);
        if (th.decke && w % 2) th.decke(c, x + abstand / 2, this.oben, gr * (1.4 + (w % 5) * 0.35), w);
      }
    }
  }

  private see(z: Szene, th: Thema, x0: number, x1: number) {
    const { c } = this, { l } = z;
    for (let x = x0; x <= x1; x++) {
      if (x < 0 || x >= l.ende || l.karte[(HOEHE - 1) * l.breite + x] === 1) continue;
      const welle = (q: number) => 11.65 + Math.sin(q * 1.7 + z.t * 2) * 0.09 + Math.sin(q * 0.9 - z.t * 1.3) * 0.06;
      const g = c.createLinearGradient(0, 11.6, 0, 13);
      g.addColorStop(0, th.see[0]); g.addColorStop(1, th.see[1]);
      c.fillStyle = g;
      c.beginPath(); c.moveTo(x - 0.02, 13);
      for (let i = 0; i <= 4; i++) c.lineTo(x - 0.02 + i * 0.26, welle(x + i * 0.25));
      c.lineTo(x + 1.02, 13); c.fill();
      c.strokeStyle = th.see[2]; c.lineWidth = 0.08; c.beginPath();
      for (let i = 0; i <= 4; i++) c.lineTo(x + i * 0.25, welle(x + i * 0.25) + 0.05);
      c.stroke();
      if (x % 3 === 0) {
        const k = (z.t * 0.35 + ((x * 37) % 10) / 10) % 1;
        c.globalAlpha = 1 - k; c.fillStyle = th.see[3];
        kreis(c, x + 0.5, 12.9 - k * 1.1, 0.07 + k * 0.05); c.globalAlpha = 1;
      }
    }
  }

  private gestein(z: Szene, th: Thema, x0: number, x1: number, F: (x: number) => RGB[]) {
    const { c } = this, { l } = z;
    const v = (x: number, y: number) => (x < 0 || x >= l.breite ? 1 : l.karte[Math.max(0, Math.min(HOEHE - 1, y)) * l.breite + x]);
    for (let x = x0; x <= x1; x++) {
      const f = F(x), koerper = css(f[3]), kante = css(f[2]);
      for (let y = Math.floor(this.oben) - 1; y < HOEHE; y++) if (v(x, y) === 1) {
        c.fillStyle = koerper;
        const dl = v(x - 1, y) !== 1, dr = v(x + 1, y) !== 1, dun = y < HOEHE - 1 && v(x, y + 1) !== 1;
        c.beginPath();
        c.roundRect(x - (dl ? 0 : 0.02), y - 0.02, 1 + (dl ? 0 : 0.02) + (dr ? 0 : 0.02), 1.04, [0, 0, dun && dr ? 0.35 : 0, dun && dl ? 0.35 : 0]);
        c.fill();
        const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
        c.fillStyle = css(mische(f[3], f[2], 0.3));
        if (th.kante === 'band') { c.fillRect(x, y + 0.47, 1.01, 0.05); c.fillRect(x + (y % 2 ? 0.22 : 0.72), y, 0.05, 0.5); c.fillRect(x + (y % 2 ? 0.72 : 0.22), y + 0.5, 0.05, 0.5); }
        else if (h % 4 === 0) kreis(c, x + 0.3 + (h % 5) / 12, y + 0.4 + (h % 3) / 10, 0.1 + (h % 4) / 40);
      }
      for (let y = 1; y < HOEHE; y++) if (v(x, y) === 1 && v(x, y - 1) !== 1) {
        const dl = v(x - 1, y) !== 1 || v(x - 1, y - 1) === 1 ? 0.06 : 0, dr = v(x + 1, y) !== 1 ? 0.06 : 0;
        c.fillStyle = kante;
        if (th.kante === 'tropf') { // Farbe läuft über die Kante
          c.beginPath(); c.roundRect(x - dl - 0.01, y - 0.04, 1.02 + dl + dr, 0.34, [dl ? 0.2 : 0, dr ? 0.2 : 0, 0.05, 0.05]); c.fill();
          for (let i = 0; i < 2; i++) {
            const w = (((x * 2 + i) * 2654435761) >>> 0) % 10;
            c.beginPath(); c.roundRect(x + 0.08 + i * 0.48, y + 0.15, 0.3, 0.2 + w * 0.045, 0.15); c.fill();
          }
          c.fillStyle = 'rgba(255,255,255,.38)'; c.fillRect(x, y + 0.03, 1.01, 0.07);
        } else if (th.kante === 'flausch') { // weiche Wolkenbuckel
          c.fillRect(x - 0.01, y + 0.3, 1.02, 0.14);
          c.fillStyle = koerper;
          for (let i = 0; i < 2; i++) { const w = (((x * 2 + i) * 2654435761) >>> 0) % 10; kreis(c, x + 0.25 + i * 0.5, y + 0.14, 0.3 + w * 0.012); }
          if (dl) kreis(c, x - 0.02, y + 0.3, 0.3);
          if (dr) kreis(c, x + 1.02, y + 0.3, 0.3);
        } else if (th.kante === 'band') { // Absperrband
          c.beginPath(); c.roundRect(x - dl - 0.01, y - 0.03, 1.02 + dl + dr, 0.3, [dl ? 0.1 : 0, dr ? 0.1 : 0, 0, 0]); c.fill();
          c.fillStyle = 'rgba(42,33,80,.3)';
          for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(x + i * 0.5 + 0.1, y + 0.27); c.lineTo(x + i * 0.5 + 0.34, y - 0.03); c.lineTo(x + i * 0.5 + 0.58, y - 0.03); c.lineTo(x + i * 0.5 + 0.34, y + 0.27); c.fill(); }
        } else { // Pflastersteine
          c.beginPath(); c.roundRect(x - dl - 0.01, y - 0.03, 1.02 + dl + dr, 0.3, 0.06); c.fill();
          c.fillStyle = 'rgba(255,255,255,.35)';
          for (let i = 0; i < 2; i++) { c.beginPath(); c.roundRect(x + 0.04 + i * 0.5, y + 0.01, 0.42, 0.2, 0.09); c.fill(); }
        }
      }
      for (let y = 0; y < HOEHE; y++) if (v(x, y) === 2 && v(x - 1, y) !== 2) {
        let n = 1; while (v(x + n, y) === 2) n++;
        if (th.steg === 'stift') buntstift(c, x, y, n, f); else if (th.steg === 'wolke') wolkenSteg(c, x, y, n, '#ffffff', css(f[2])); else if (th.steg === 'traeger') traeger(c, x, y, n, f); else markise(c, x, y, n, f);
      }
    }
  }

  private raum(z: Szene, th: Thema, r: number, i: number) {
    const { c } = this, auf = z.geloest[i], aktiv = z.raum === i;
    if (i !== GEHEIM) {
      // Türwächter, zerfließt nach dem Lösen
      const k = auf === null ? 0 : Math.min(1, auf / 0.7);
      if (k < 1) {
        const x = r + RAUM_BREITE - 0.5, h = (BODEN - TUER_OBEN) * (1 - k);
        c.fillStyle = th.tuer;
        c.beginPath(); c.roundRect(x - 0.62 - k * 0.3, BODEN - h, 1.24 + k * 0.6, h, 0.45); c.fill();
        if (k === 0) {
          for (let j = 0; j < 4; j++) kreis(c, x + (j % 2 ? 0.5 : -0.55), TUER_OBEN + 0.5 + j * 0.65, 0.24 + 0.03 * Math.sin(z.t * 2 + j));
          gesicht(c, x, TUER_OBEN + 1.2, 1, z.t, true);
        }
      }
    }
    const bild = z.bild(i), matt = auf !== null;
    const hub = (n: number) => (aktiv ? Math.sin(Math.min(1, Math.max(0, z.stoss[n] ?? 0)) * Math.PI) * 0.35 : 0);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (bild.wolken) {
      const w = bild.wolken, mitte = (n: number) => bild.x[n] + bild.b / 2, yl = TASTE_Y - 0.5;
      // Zahlenstrahl über den Wolken
      c.strokeStyle = TINTE; c.lineWidth = 0.07; c.lineCap = 'round';
      c.beginPath(); c.moveTo(mitte(0) - 0.4, yl); c.lineTo(mitte(bild.x.length - 1) + 0.55, yl);
      c.moveTo(mitte(bild.x.length - 1) + 0.33, yl - 0.16); c.lineTo(mitte(bild.x.length - 1) + 0.55, yl); c.lineTo(mitte(bild.x.length - 1) + 0.33, yl + 0.16);
      const lang = new Set(w.marken.map((m) => m.i));
      bild.x.forEach((_, n) => { const h = lang.has(n) ? 0.3 : 0.16; c.moveTo(mitte(n), yl - h); c.lineTo(mitte(n), yl + h); });
      c.stroke();
      const eng = w.marken.length > 4, gr = eng ? 0.4 : 0.5;
      for (const m of w.marken) {
        const breit = m.text.length * gr * 0.5 + 0.3;
        c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.roundRect(mitte(m.i) - breit / 2, yl - 0.42 - gr * 1.15, breit, gr * 1.15, 0.14); c.fill();
        c.fillStyle = TINTE; schrift(c, m.text, mitte(m.i), yl - 0.4 - gr * 0.55, gr, '700', 'Andika');
      }
      let ziel = -1;
      if (aktiv && !matt) bild.x.forEach((_, n) => { if (ziel < 0 || Math.abs(mitte(n) - z.x) < Math.abs(mitte(ziel) - z.x)) ziel = n; });
      bild.x.forEach((x, n) => {
        const y = TASTE_Y - hub(n), richtig = w.richtig === n, falsch = w.falsch.includes(n);
        c.globalAlpha = matt && !richtig ? 0.45 : 1;
        c.lineJoin = 'round'; c.strokeStyle = n === ziel ? '#ffc928' : TINTE; c.lineWidth = n === ziel ? 0.2 : 0.09;
        c.fillStyle = richtig ? '#35c27a' : falsch ? '#c9ccd8' : '#fff';
        c.beginPath(); c.roundRect(x, y + 0.2, bild.b, 0.72, 0.3);
        c.moveTo(x + bild.b * 0.08, y + 0.36); c.arc(x + bild.b * 0.34, y + 0.36, bild.b * 0.26, Math.PI, 0); c.moveTo(x + bild.b * 0.48, y + 0.4); c.arc(x + bild.b * 0.68, y + 0.4, bild.b * 0.2, Math.PI, 0);
        c.stroke(); c.fill();
        if (falsch) { c.strokeStyle = '#d83a52'; c.lineWidth = 0.1; c.beginPath(); c.moveTo(x + bild.b / 2 - 0.16, y + 0.42); c.lineTo(x + bild.b / 2 + 0.16, y + 0.74); c.moveTo(x + bild.b / 2 + 0.16, y + 0.42); c.lineTo(x + bild.b / 2 - 0.16, y + 0.74); c.stroke(); }
        if (richtig) { c.strokeStyle = '#fff'; c.lineWidth = 0.11; c.beginPath(); c.moveTo(x + bild.b / 2 - 0.2, y + 0.58); c.lineTo(x + bild.b / 2 - 0.05, y + 0.74); c.lineTo(x + bild.b / 2 + 0.22, y + 0.42); c.stroke(); }
      });
      c.globalAlpha = 1;
      return;
    }
    TASTEN.forEach((t, n) => {
      const x = bild.x[n], y = TASTE_Y - hub(n);
      const grund = t === 'ok' ? '#1fa866' : t === 'weg' ? '#e8574a' : '#fff';
      c.globalAlpha = matt ? 0.4 : 1;
      c.fillStyle = TINTE; c.beginPath(); c.roundRect(x, y, 1, 1.06, 0.2); c.fill();
      c.fillStyle = grund; c.beginPath(); c.roundRect(x + 0.06, y + 0.06, 0.88, 0.84, 0.15); c.fill();
      c.fillStyle = t === 'ok' || t === 'weg' ? '#fff' : TINTE;
      if (t === 'weg') { c.strokeStyle = '#fff'; c.lineWidth = 0.12; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 0.72, y + 0.48); c.lineTo(x + 0.28, y + 0.48); c.moveTo(x + 0.46, y + 0.3); c.lineTo(x + 0.28, y + 0.48); c.lineTo(x + 0.46, y + 0.66); c.stroke(); }
      else schrift(c, t === 'ok' ? 'OK' : t, x + 0.5, y + 0.52, t === 'ok' ? 0.46 : 0.68, '700', 'Andika');
      c.globalAlpha = 1;
    });
  }

  private dinge(z: Szene, th: Thema, x0: number, x1: number) {
    const { c } = this, { l, t } = z, da = (x: number) => x > x0 - 4 && x < x1 + 1;
    for (const g of l.fahrend) if (da(g.x) || da(g.x + g.dx)) { const p = lage(g, t); if (th.fahrt === 'lineal') lineal(c, p.x, p.y, g.b); else if (th.fahrt === 'wolke') { wolkenSteg(c, p.x, p.y, g.b + 0.55, '#fff2b0', '#f0c419'); } else brett(c, p.x, p.y, g.b, this.oben); }
    l.kleckse.forEach((k, i) => {
      if (!da(k.x)) return;
      const w = z.gewackelt[i] ?? 9, d = w < 0.7 ? Math.cos(w * 26) * Math.exp(-w * 5) * 0.45 : Math.sin(t * 1.8 + i) * 0.04;
      c.save(); c.translate(k.x, k.y); c.scale(1 + d * 0.7, 1 - d);
      const schlaeft = w > 0.9;
      const huegel = () => { c.beginPath(); c.moveTo(-1.05, 0); c.bezierCurveTo(-1.15, -0.35, -0.8, -0.35, -0.75, -0.6); c.bezierCurveTo(-0.6, -1.15, 0.6, -1.15, 0.75, -0.6); c.bezierCurveTo(0.8, -0.35, 1.15, -0.35, 1.05, 0); c.closePath(); };
      if (th.schlaefer === 'schaf') {
        c.fillStyle = '#fff'; c.strokeStyle = TINTE; c.lineWidth = 0.08; c.lineJoin = 'round';
        c.beginPath(); for (const [px, py, pr] of [[-0.6, -0.3, 0.42], [-0.25, -0.62, 0.45], [0.25, -0.62, 0.45], [0.6, -0.3, 0.42], [0, -0.3, 0.5]]) { c.moveTo(px + pr, py); c.arc(px, py, pr, 0, 7); } c.stroke(); c.fill();
        c.fillStyle = '#4a4266'; c.beginPath(); c.ellipse(0.72, -0.42, 0.3, 0.26, 0.2, 0, 7); c.fill(); c.beginPath(); c.ellipse(0.5, -0.66, 0.1, 0.17, -0.7, 0, 7); c.fill();
        gesicht(c, 0.76, -0.45, 0.42, t, schlaeft);
      } else {
        c.fillStyle = { klecks: '#6b52e8', helm: '#ff8a3d', melone: '#49a942' }[th.schlaefer]; huegel(); c.fill();
        if (th.schlaefer === 'melone') { c.save(); huegel(); c.clip(); c.fillStyle = '#2f7d33'; for (const q of [-0.7, -0.25, 0.2, 0.65]) { c.beginPath(); c.ellipse(q, -0.5, 0.09, 0.8, q * 0.5, 0, 7); c.fill(); } c.restore(); }
        if (th.schlaefer === 'helm') { c.fillStyle = '#ffd21f'; c.strokeStyle = TINTE; c.lineWidth = 0.07; c.beginPath(); c.arc(0, -0.78, 0.52, Math.PI, 0); c.lineTo(0.68, -0.72); c.lineTo(-0.52, -0.72); c.closePath(); c.fill(); c.stroke(); }
        else { c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(-0.32, -0.8, 0.2, 0.09, -0.4, 0, 7); c.fill(); }
        gesicht(c, 0, -0.45, 0.8, t, schlaeft);
      }
      c.restore();
      if (w > 1.2) for (let j = 0; j < 2; j++) { const q = (t * 0.4 + j * 0.5 + i * 0.3) % 1; c.fillStyle = `rgba(42,33,80,${0.75 * (1 - q)})`; schrift(c, 'z', k.x + 0.6 + q * 0.6, k.y - 1.1 - q * 1.1, 0.35 + q * 0.3, '800', 'Grandstander'); }
    });
    l.tropfen.forEach((p, i) => {
      if (!da(p.x) || z.tropfen.has(i)) return;
      const y = p.y + Math.sin(t * 2.6 + p.x) * 0.08;
      c.fillStyle = ['#f54d98', '#12abc4', '#ff7352', '#9258ee'][i % 4]; c.strokeStyle = '#fff'; c.lineWidth = 0.12; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(p.x, y - 0.42); c.bezierCurveTo(p.x + 0.12, y - 0.15, p.x + 0.3, y, p.x + 0.3, y + 0.14); c.arc(p.x, y + 0.14, 0.3, 0, Math.PI); c.bezierCurveTo(p.x - 0.3, y, p.x - 0.12, y - 0.15, p.x, y - 0.42); c.closePath(); c.stroke(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.75)'; kreis(c, p.x - 0.1, y + 0.12, 0.07);
    });
    l.sterne.forEach((p, i) => { if (da(p.x) && !z.sterne.has(i)) stern(c, p.x, p.y + Math.sin(t * 2) * 0.1, 0.55 + Math.sin(t * 4) * 0.03, Math.sin(t) * 0.15); });
    if (da(l.tor.x)) strudel(c, l.tor.x, l.tor.y, t, z.geloest[GEHEIM] === null ? '#f5a30a' : '#9aa0b5');
    const r = l.raeume[GEHEIM];
    if (da(r + 2)) strudel(c, r + 1.9, BODEN, t, '#f5a30a');
    if (da(l.ziel)) this.zielfass(l.ziel, t, z.jubel, z.welt === 'tinte');
  }

  private zielfass(x: number, t: number, jubel: boolean, mitFass: boolean) {
    const { c } = this;
    // Regenbogen steigt aus dem Tintenfass
    ['#ff7352', '#ffac14', '#2fbd73', '#12abc4', '#3f7cf5', '#9258ee', '#f54d98'].forEach((f, i) => {
      c.strokeStyle = f; c.lineWidth = 0.17; c.lineCap = 'butt';
      const h = (jubel ? 9 : 4.6) + Math.sin(t * 3 + i * 0.6) * 0.15, q = x + 0.52 - i * 0.17;
      c.beginPath(); c.moveTo(q + 1.5, BODEN - 1.7); c.bezierCurveTo(q + 1.5, BODEN - h, q + 1 - i * 0.03, BODEN - h, q - (jubel ? 1 : 0) + 0.4, BODEN - h - 0.4); c.stroke();
    });
    c.fillStyle = TINTE;
    if (mitFass) fass(c, x + 0.35, BODEN, 1.1); else { c.fillRect(x + 0.7, BODEN - 0.3, 0.16, 0.3); c.fillRect(x + 2.14, BODEN - 0.3, 0.16, 0.3); c.beginPath(); c.roundRect(x + 0.35, BODEN - 1.8, 2.3, 1.55, 0.3); c.fill(); }
    c.fillStyle = '#6b52e8'; c.beginPath(); c.roundRect(x + 0.55, BODEN - 1.05, 1.9, 0.9, 0.25); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x + 0.85, BODEN - 0.92, 1.3, 0.6, 0.12); c.fill();
    c.fillStyle = TINTE; c.textAlign = 'center'; c.textBaseline = 'middle'; schrift(c, 'ZIEL', x + 1.5, BODEN - 0.59, 0.44, '800', 'Grandstander');
  }

  private held(z: Szene) {
    const { c } = this, f = z.figur, t = z.t;
    const lauf = f.boden && Math.abs(f.vx) > 0.5, schwung = lauf ? Math.sin(z.x * 2.6) : 0;
    c.save(); c.translate(z.x, z.y);
    if (f.wolke) {
      c.fillStyle = '#fff'; c.strokeStyle = '#8f86c9'; c.lineWidth = 0.09;
      c.beginPath(); c.arc(-0.65, 0.1, 0.4, 1.6, 4.9); c.arc(-0.15, -0.2, 0.5, 3.6, 5.6); c.arc(0.5, -0.05, 0.45, 4.4, 6.9); c.arc(0.75, 0.2, 0.3, 5, 7.9); c.closePath(); c.fill(); c.stroke();
    }
    const q = z.quetsch + (lauf ? Math.abs(schwung) * 0.04 : Math.sin(t * 2.4) * 0.015) - (f.boden ? 0 : Math.min(0.14, Math.abs(f.vy) * 0.008));
    c.scale(f.blick * (1 + q * 0.8), 1 - q);
    c.lineJoin = c.lineCap = 'round';
    // Stiefel
    const bein = (dx: number, s: number) => { const luft = !f.boden && !f.wolke, y = luft ? -0.1 - s * 0.08 : -Math.max(0, s) * 0.2; c.fillStyle = '#12939f'; c.strokeStyle = TINTE; c.lineWidth = 0.075; c.beginPath(); c.roundRect(dx - 0.13 + s * 0.22, y - 0.27, 0.36, 0.27, [0.08, 0.14, 0.05, 0.05]); c.fill(); c.stroke(); };
    bein(-0.2, -schwung); bein(0.1, schwung);
    c.strokeStyle = TINTE; c.lineWidth = 0.08;
    // Rucksack
    c.fillStyle = '#f54d98'; c.beginPath(); c.roundRect(-0.58, -0.8, 0.35, 0.48, 0.13); c.fill(); c.stroke();
    // Regenmantel mit spitzer Kapuze
    const zipfel = Math.max(-0.12, Math.min(0.16, -f.vx * 0.012)) , hoch = f.boden ? 0 : Math.max(-0.1, Math.min(0.1, f.vy * 0.008));
    c.fillStyle = '#ffc928'; c.beginPath();
    c.moveTo(-0.44, -0.22); c.quadraticCurveTo(0, -0.12, 0.44, -0.22); c.lineTo(0.36, -0.66);
    c.bezierCurveTo(0.52, -1.1, 0.26, -1.32, 0.02 + zipfel, -1.46 - hoch); c.bezierCurveTo(-0.28, -1.32, -0.52, -1.1, -0.36, -0.66); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = '#d99a06'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(0.12, -0.62); c.lineTo(0.14, -0.24); c.stroke();
    // Gesicht
    c.strokeStyle = TINTE; c.lineWidth = 0.065; c.fillStyle = '#f3b98f'; c.beginPath(); c.ellipse(0.1, -0.92, 0.29, 0.25, 0, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#7a4326'; c.beginPath(); c.moveTo(-0.13, -1.02); c.quadraticCurveTo(0.1, -1.24, 0.33, -1.02); c.quadraticCurveTo(0.18, -1.08, 0.08, -0.99); c.quadraticCurveTo(0, -1.07, -0.13, -1.02); c.fill();
    c.fillStyle = TINTE; const zu = t % 3.7 < 0.12;
    for (const ex of [0.05, 0.25]) { c.beginPath(); c.ellipse(ex, -0.91, 0.042, zu ? 0.01 : 0.062, 0, 0, 7); c.fill(); }
    c.lineWidth = 0.045; c.beginPath(); if (z.jubel || !f.boden) { c.arc(0.15, -0.81, 0.055, 0, Math.PI); c.fill(); } else { c.arc(0.15, -0.83, 0.06, 0.3, 2.8); c.stroke(); }
    // Arm
    const arm = z.jubel || (!f.boden && f.vy < 0) ? -1.05 : -0.42 - Math.abs(schwung) * 0.08;
    c.strokeStyle = TINTE; c.lineWidth = 0.23; c.beginPath(); c.moveTo(-0.1, -0.56); c.lineTo(-0.2 + schwung * 0.22, arm + 0.1); c.stroke();
    c.strokeStyle = '#f0b010'; c.lineWidth = 0.13; c.stroke();
    c.restore();
  }

  private funken(z: Szene) {
    const { c } = this;
    for (const f of z.funken) {
      const k = 1 - f.t / f.dauer;
      c.globalAlpha = f.art === 'staub' ? k * 0.6 : Math.min(1, k * 2);
      c.fillStyle = f.farbe;
      if (f.art === 'schnipsel') { c.save(); c.translate(f.x, f.y); c.rotate(f.t * 6 + f.vx); c.fillRect(-0.12, -0.06, 0.24, 0.12 + 0.08 * Math.sin(f.t * 9)); c.restore(); }
      else kreis(c, f.x, f.y, f.art === 'staub' ? 0.1 + (1 - k) * 0.16 : 0.13 * k + 0.03);
    }
    c.globalAlpha = 1;
  }
}

/** Mischt Abschnittsfarben und lässt die Farbe nach dem Lösen von der Tür aus loslaufen. */
function farbe(z: Szene, x: number): RGB[] {
  const { l } = z, th = THEMEN[z.welt];
  const von = (q: number) => {
    const s = abschnittBei(l, q), pal = th.paletten[s];
    if (s === 0 || s === GEHEIM + 1) return pal;
    const t = z.geloest[s - 1];
    if (t === null) return th.blass;
    const k = Math.max(0, Math.min(1, (t * 17 - Math.abs(q - (l.raeume[s - 1] + RAUM_BREITE - 4))) / 5));
    return pal.map((c, i) => mische(th.blass[i], c, k));
  };
  const a = von(x), g = l.raeume.find((r) => Math.abs(x - r) < 2);
  if (g === undefined || g === l.raeume[GEHEIM]) return a;
  const b = von(x < g ? g + 0.1 : g - 0.1), k = 0.5 * (1 - Math.abs(x - g) / 2);
  return a.map((c, i) => mische(c, b[i], k));
}

function kreis(c: C, x: number, y: number, r: number) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
/** Safari zeichnet Schrift unter 1 px nicht zuverlässig, daher in 40-facher Größe und verkleinert. */
function schrift(c: C, t: string, x: number, y: number, gr: number, dicke: string, art: string) {
  c.save(); c.translate(x, y); c.scale(gr / 40, gr / 40); c.font = `${dicke} 40px ${art}, sans-serif`; c.fillText(t, 0, 0); c.restore();
}
function gesicht(c: C, x: number, y: number, g: number, t: number, schlaeft: boolean) {
  c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 0.075 * g; c.lineCap = 'round';
  for (const s of [-1, 1]) {
    if (schlaeft) { c.beginPath(); c.arc(x + s * 0.24 * g, y - 0.03, 0.11 * g, 0.3, Math.PI - 0.3); c.stroke(); }
    else kreis(c, x + s * 0.24 * g, y, 0.09 * g);
  }
  c.beginPath(); c.ellipse(x, y + 0.24 * g, 0.07 * g, (schlaeft ? 0.05 + 0.02 * Math.sin(t * 1.8) : 0.09) * g, 0, 0, 7); c.fill();
}
function stern(c: C, x: number, y: number, r: number, w: number) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = w - Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.5 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath(); c.lineJoin = 'round'; c.strokeStyle = TINTE; c.lineWidth = 0.2; c.stroke(); c.fillStyle = '#ffd21f'; c.fill(); c.strokeStyle = '#fff3a8'; c.lineWidth = 0.05; c.stroke();
}
function strudel(c: C, x: number, boden: number, t: number, f: string) {
  c.save(); c.translate(x, boden - 1.05);
  c.fillStyle = TINTE; c.beginPath(); c.ellipse(0, 0, 0.78, 1.05, 0, 0, 7); c.fill();
  c.strokeStyle = f; c.lineWidth = 0.13; c.beginPath(); c.ellipse(0, 0, 0.7, 0.97, 0, 0, 7); c.stroke();
  c.beginPath();
  for (let i = 0; i < 46; i++) { const a = i * 0.32 - t * 3, r = i / 46; c.lineTo(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.82); }
  c.lineWidth = 0.09; c.stroke(); c.restore();
}
function buntstift(c: C, x: number, y: number, n: number, f: RGB[]) {
  const rechts = x + n;
  c.fillStyle = css(mische(f[2], [255, 255, 255], 0.75)); c.beginPath(); c.moveTo(rechts - 0.62, y); c.lineTo(rechts + 0.08, y + 0.25); c.lineTo(rechts - 0.62, y + 0.5); c.fill();
  c.fillStyle = TINTE; c.beginPath(); c.moveTo(rechts - 0.17, y + 0.155); c.lineTo(rechts + 0.08, y + 0.25); c.lineTo(rechts - 0.17, y + 0.345); c.fill();
  c.fillStyle = css(f[2]); c.beginPath(); c.roundRect(x, y, n - 0.6, 0.5, [0.16, 0, 0, 0.16]); c.fill();
  c.fillStyle = 'rgba(255,255,255,.42)'; c.fillRect(x + 0.12, y + 0.05, n - 0.72, 0.1);
  c.fillStyle = css(f[3]); c.fillRect(x + 0.02, y + 0.34, n - 0.62, 0.16);
  c.fillStyle = '#fff'; c.fillRect(x + 0.32, y, 0.12, 0.5);
}
function lineal(c: C, x: number, y: number, b: number) {
  c.fillStyle = TINTE; c.beginPath(); c.roundRect(x, y, b, 0.52, 0.1); c.fill();
  c.fillStyle = '#ffe07a'; c.beginPath(); c.roundRect(x + 0.06, y + 0.05, b - 0.12, 0.41, 0.06); c.fill();
  c.fillStyle = TINTE;
  for (let i = 1; i < b * 5; i++) c.fillRect(x + i / 5 - 0.02, y + 0.05, 0.04, i % 5 === 0 ? 0.26 : 0.14);
}
function fass(c: C, x: number, boden: number, g: number) {
  c.beginPath(); c.roundRect(x, boden - 1.25 * g, 2.1 * g, 1.25 * g, 0.35 * g); c.roundRect(x + 0.6 * g, boden - 1.55 * g, 0.9 * g, 0.5 * g, 0.05 * g); c.roundRect(x + 0.45 * g, boden - 1.75 * g, 1.2 * g, 0.28 * g, 0.1 * g); c.fill();
}
function stifte(c: C, x: number, boden: number, g: number, w: number) {
  c.beginPath(); c.roundRect(x, boden - 1.1 * g, 1.3 * g, 1.1 * g, 0.12 * g);
  for (let i = 0; i < 3; i++) { const q = x + (0.1 + i * 0.4) * g, h = (1.9 + ((w + i * 5) % 4) * 0.25) * g; c.moveTo(q, boden - g); c.lineTo(q, boden - h); c.lineTo(q + 0.15 * g, boden - h - 0.35 * g); c.lineTo(q + 0.3 * g, boden - h); c.lineTo(q + 0.3 * g, boden - g); }
  c.fill();
}
function buecher(c: C, x: number, boden: number, g: number, w: number) {
  c.beginPath(); let y = boden;
  for (let i = 0; i < 3 + (w % 2); i++) { y -= 0.42 * g; c.roundRect(x + ((w + i * 3) % 4) * 0.1 * g, y, 2 * g, 0.37 * g, 0.08 * g); }
  c.fill();
}
function feder(c: C, x: number, oben: number, g: number) {
  c.beginPath(); c.moveTo(x - 0.38 * g, oben); c.lineTo(x + 0.38 * g, oben); c.lineTo(x + 0.38 * g, oben + 0.8 * g); c.quadraticCurveTo(x + 0.35 * g, oben + 1.4 * g, x, oben + 2 * g); c.quadraticCurveTo(x - 0.35 * g, oben + 1.4 * g, x - 0.38 * g, oben + 0.8 * g); c.fill();
}
function wimpel(c: C, x: number, oben: number, g: number) {
  c.beginPath();
  for (let i = -3; i < 3; i++) { const q = x + i * 0.8 * g, y = oben + 0.5 * g + Math.abs(i + 0.5) * 0.12 * g; c.moveTo(q, y); c.lineTo(q + 0.6 * g, y); c.lineTo(q + 0.3 * g, y + 0.75 * g); }
  c.rect(x - 2.5 * g, oben + 0.42 * g, 5 * g, 0.07 * g); c.fill();
}
function wolkeFern(c: C, x: number, boden: number, g: number, w: number) {
  const y = boden - (1.5 + (w % 5) * 1.4) * g * 0.8;
  c.beginPath(); c.roundRect(x, y - 0.5 * g, 2.6 * g, 0.5 * g, 0.25 * g); c.arc(x + 0.8 * g, y - 0.5 * g, 0.5 * g, 0, 7); c.arc(x + 1.6 * g, y - 0.62 * g, 0.62 * g, 0, 7); c.fill();
}
function ballon(c: C, x: number, boden: number, g: number, w: number) {
  const y = boden - (4 + (w % 4)) * g * 0.8;
  c.beginPath(); c.arc(x + g, y, 0.8 * g, 0, 7); c.moveTo(x + 0.45 * g, y + 0.6 * g); c.lineTo(x + 1.55 * g, y + 0.6 * g); c.lineTo(x + 1.2 * g, y + 1.3 * g); c.lineTo(x + 0.8 * g, y + 1.3 * g); c.rect(x + 0.78 * g, y + 1.4 * g, 0.44 * g, 0.34 * g); c.fill();
}
function haus(c: C, x: number, boden: number, g: number, w: number) {
  const h = (1.6 + (w % 4) * 0.5) * g;
  c.beginPath(); c.rect(x, boden - h, 2 * g, h); c.moveTo(x - 0.2 * g, boden - h); c.lineTo(x + g, boden - h - 0.9 * g); c.lineTo(x + 2.2 * g, boden - h); c.fill();
}
function kran(c: C, x: number, boden: number, g: number) {
  c.beginPath(); c.rect(x + 0.9 * g, boden - 5 * g, 0.3 * g, 5 * g); c.rect(x - 0.4 * g, boden - 4.6 * g, 3.4 * g, 0.24 * g); c.rect(x + 2.6 * g, boden - 4.4 * g, 0.07 * g, 1.3 * g); c.rect(x + 2.4 * g, boden - 3.2 * g, 0.5 * g, 0.4 * g); c.rect(x + 0.6 * g, boden - 0.3 * g, 0.9 * g, 0.3 * g); c.fill();
}
function geruest(c: C, x: number, boden: number, g: number, w: number) {
  c.beginPath();
  const n = 2 + (w % 3);
  for (let i = 0; i <= 2; i++) c.rect(x + i * g, boden - n * g, 0.1 * g, n * g);
  for (let i = 1; i <= n; i++) c.rect(x, boden - i * g, 2.1 * g, 0.1 * g);
  c.fill();
}
function stand(c: C, x: number, boden: number, g: number) {
  c.beginPath(); c.rect(x + 0.1 * g, boden - 1.6 * g, 0.12 * g, 1.6 * g); c.rect(x + 1.9 * g, boden - 1.6 * g, 0.12 * g, 1.6 * g); c.rect(x, boden - 0.8 * g, 2.1 * g, 0.8 * g);
  c.moveTo(x - 0.25 * g, boden - 1.5 * g); c.lineTo(x + 0.1 * g, boden - 2.2 * g); c.lineTo(x + 2 * g, boden - 2.2 * g); c.lineTo(x + 2.35 * g, boden - 1.5 * g); c.fill();
  for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x - 0.25 * g + (i + 0.5) * 0.65 * g, boden - 1.5 * g, 0.325 * g, 0, Math.PI); c.fill(); }
}
function baum(c: C, x: number, boden: number, g: number, w: number) {
  const h = (1.4 + (w % 3) * 0.4) * g;
  c.beginPath(); c.rect(x + 0.85 * g, boden - h, 0.3 * g, h); c.arc(x + g, boden - h - 0.5 * g, 0.9 * g, 0, 7); c.arc(x + 0.4 * g, boden - h, 0.6 * g, 0, 7); c.arc(x + 1.6 * g, boden - h, 0.6 * g, 0, 7); c.fill();
}
function wolkenSteg(c: C, x: number, y: number, n: number, hell: string, schatten: string) {
  c.fillStyle = schatten; c.beginPath(); c.roundRect(x - 0.1, y + 0.2, n + 0.2, 0.42, 0.21); c.fill();
  c.fillStyle = hell; c.beginPath(); c.roundRect(x - 0.12, y - 0.02, n + 0.24, 0.5, 0.25); c.fill();
  for (let i = 0; i < n * 2 - 1; i++) kreis(c, x + 0.45 + i * 0.5, y + 0.06, 0.26 + (i % 2) * 0.07);
}
function traeger(c: C, x: number, y: number, n: number, f: RGB[]) {
  c.fillStyle = css(f[3]); c.fillRect(x + 0.1, y + 0.1, n - 0.2, 0.34);
  c.fillStyle = css(f[2]); c.beginPath(); c.roundRect(x, y, n, 0.16, 0.05); c.roundRect(x, y + 0.36, n, 0.16, 0.05); c.fill();
  c.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < n * 2; i++) kreis(c, x + 0.25 + i * 0.5, y + 0.26, 0.05);
}
function markise(c: C, x: number, y: number, n: number, f: RGB[]) {
  for (let i = 0; i < n * 2; i++) {
    c.fillStyle = i % 2 ? '#fff' : css(f[2]);
    c.beginPath(); c.rect(x + i * 0.5, y, 0.51, 0.34); c.arc(x + i * 0.5 + 0.25, y + 0.33, 0.25, 0, Math.PI); c.fill();
  }
  c.fillStyle = css(f[3]); c.fillRect(x, y, n, 0.08);
}
function brett(c: C, x: number, y: number, b: number, oben: number) {
  c.strokeStyle = '#8a6a4a'; c.lineWidth = 0.06; c.beginPath(); c.moveTo(x + 0.3, y); c.lineTo(x + 0.3, oben); c.moveTo(x + b - 0.3, y); c.lineTo(x + b - 0.3, oben); c.stroke();
  c.fillStyle = TINTE; c.beginPath(); c.roundRect(x, y, b, 0.5, 0.1); c.fill();
  c.fillStyle = '#e8b06a'; c.beginPath(); c.roundRect(x + 0.06, y + 0.05, b - 0.12, 0.39, 0.06); c.fill();
  c.fillStyle = '#c98a45'; c.fillRect(x + 0.1, y + 0.22, b - 0.2, 0.04);
}
