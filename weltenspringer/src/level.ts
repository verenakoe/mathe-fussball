/**
 * Aufbau der Tintenhöhle. Alle Maße in Kästchen, y wächst nach unten, der Boden liegt bei y = 11.
 * Hüpfstrecken und Rechenräume wechseln sich ab.
 */
export const HOEHE = 13;
export const BODEN = 11;
export const RAUM_BREITE = 18;
/** Unterkante der Türöffnung ist der Boden, die Oberkante liegt hier. */
export const TUER_OBEN = 8;

export interface Fahrend { x: number; y: number; b: number; dx: number; dy: number; dauer: number }
export interface Punkt { x: number; y: number }
export interface Level {
  breite: number;
  /** 0 leer, 1 fest, 2 Buntstift (nur von oben fest). */
  karte: Uint8Array;
  fahrend: Fahrend[];
  kleckse: Punkt[];
  tropfen: Punkt[];
  sterne: Punkt[];
  /** Linker Rand jedes Rechenraums. Der letzte ist der versteckte. */
  raeume: number[];
  /** Beginn der Abschnitte. Abschnitt k wird bunt, wenn Raum k - 1 gelöst ist. */
  abschnitte: number[];
  start: Punkt;
  tor: Punkt;
  /** Punkt, an dem man aus dem versteckten Raum wieder herauskommt. */
  torZurueck: Punkt;
  ziel: number;
  /** Ende des Hauptwegs, dahinter liegt nur der versteckte Raum. */
  ende: number;
}

export const RAEUME = 6;
export const GEHEIM = RAEUME;
export const TASTEN = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'weg', 'ok'] as const;
export type Taste = (typeof TASTEN)[number];
export const TASTE_Y = 7.1;
export const tasteX = (raum: number, i: number) => raum + 1.35 + i * 1.3;

class Bau {
  spalten: number[][] = [];
  l: Omit<Level, 'breite' | 'karte'> = {
    fahrend: [], kleckse: [], tropfen: [], sterne: [], raeume: [], abschnitte: [],
    start: { x: 0, y: 0 }, tor: { x: 0, y: 0 }, torZurueck: { x: 0, y: 0 }, ziel: 0, ende: 0,
  };
  x0 = 0;
  neu(breite: number) {
    this.x0 = this.spalten.length;
    for (let i = 0; i < breite; i++) this.spalten.push(new Array(HOEHE).fill(0));
  }
  fest(von: number, bis: number, oben = BODEN, unten = HOEHE - 1) {
    for (let x = von; x <= bis; x++) for (let y = oben; y <= unten; y++) this.spalten[this.x0 + x][y] = 1;
  }
  stift(von: number, bis: number, y: number) {
    for (let x = von; x <= bis; x++) this.spalten[this.x0 + x][y] = 2;
  }
  lineal(x: number, y: number, b: number, dx: number, dy: number, dauer: number) {
    this.l.fahrend.push({ x: this.x0 + x, y, b, dx, dy, dauer });
  }
  /** Schlafender Klecks auf Höhe y, wirkt als Trampolin. */
  klecks(x: number, y: number) { this.l.kleckse.push({ x: this.x0 + x, y }); }
  tropfen(...p: [number, number][]) { for (const [x, y] of p) this.l.tropfen.push({ x: this.x0 + x + 0.5, y: y + 0.5 }); }
  stern(x: number, y: number) { this.l.sterne.push({ x: this.x0 + x + 0.5, y: y + 0.5 }); }
  raum() {
    this.neu(RAUM_BREITE);
    this.fest(0, RAUM_BREITE - 1);
    this.fest(0, 0, 0, TUER_OBEN - 1);
    this.fest(RAUM_BREITE - 1, RAUM_BREITE - 1, 0, TUER_OBEN - 1);
    this.l.raeume.push(this.x0);
  }
}

function baue(): Level {
  const b = new Bau();
  const strecke = (breite: number, f: () => void) => { b.neu(breite); b.l.abschnitte.push(b.x0); f(); };

  strecke(28, () => { // Laufen und springen lernen
    b.fest(0, 0, 0); b.fest(1, 16); b.fest(20, 27); b.fest(9, 10, 10);
    b.stift(12, 15, 8);
    b.tropfen([6, 10], [7, 10], [12, 7], [13, 7], [14, 7], [15, 7], [17, 8], [18, 7], [19, 8]);
    b.l.start = { x: 3, y: BODEN };
  });
  b.raum();
  strecke(34, () => { // Der erste schlafende Klecks
    b.fest(0, 8); b.fest(12, 23); b.fest(27, 33);
    b.klecks(16, BODEN);
    b.stift(18, 21, 6); b.stift(24, 26, 4);
    b.tropfen([9, 8], [10, 7], [11, 8], [16, 6], [16, 7], [18, 5], [19, 5], [20, 5], [21, 5], [24, 8], [25, 7], [26, 8]);
    b.stern(25, 3);
  });
  b.raum();
  strecke(36, () => { // Mit dem Lineal über den Tintensee
    b.fest(0, 6); b.fest(20, 35); b.fest(24, 27, 9); b.fest(28, 30, 7);
    b.lineal(7.4, 10, 3, 9, 0, 6);
    b.stift(33, 35, 4);
    b.tropfen([10, 8], [12, 8], [14, 8], [16, 8], [25, 8], [26, 8], [29, 6], [32, 9], [33, 10]);
    b.stern(34, 3);
  });
  b.raum();
  strecke(37, () => { // Klettern, ganz oben das versteckte Tor
    b.fest(0, 5); b.fest(32, 36);
    b.stift(7, 9, 9); b.stift(11, 13, 7); b.lineal(15.2, 5, 3, 0, 4, 5);
    b.stift(20, 22, 7); b.stift(24, 26, 8); b.klecks(25.5, 8); b.stift(28, 31, 3); b.stift(28, 30, 10);
    b.tropfen([8, 8], [12, 6], [16, 3], [21, 6], [25, 5], [25, 4], [29, 9], [30, 9]);
    b.l.tor = { x: b.x0 + 30, y: 3 };
    b.l.torZurueck = { x: b.x0 + 33.5, y: BODEN };
  });
  b.raum();
  strecke(34, () => { // Farbtöpfe als Trittsteine
    b.fest(0, 4); b.fest(7, 8, 10); b.fest(12, 13, 9); b.fest(17, 18, 10); b.fest(22, 23, 8); b.fest(28, 33);
    b.lineal(9, 5, 3, 10, 0, 7);
    b.tropfen([7, 9], [12, 8], [17, 9], [22, 7], [23, 7], [25, 7], [26, 8]);
    b.stern(10, 2);
  });
  b.raum();
  strecke(38, () => { // Von Klecks zu Klecks
    b.fest(0, 5); b.fest(32, 37);
    b.stift(8, 9, 10); b.klecks(9, 10); b.stift(14, 15, 10); b.klecks(15, 10); b.stift(20, 21, 10); b.klecks(21, 10);
    b.lineal(24.5, 9, 3, 3.5, 0, 4);
    b.tropfen([11, 5], [12, 4], [13, 5], [17, 5], [18, 4], [19, 5], [23, 5], [24, 6], [30, 7]);
  });
  b.raum();
  strecke(20, () => {
    b.fest(0, 19); b.fest(19, 19, 0);
    b.tropfen([4, 9], [5, 8], [6, 9]);
    b.l.ziel = b.x0 + 12;
  });
  b.l.ende = b.spalten.length;
  b.neu(8); b.fest(0, 7, 0);
  b.raum();
  b.fest(0, 0, 0); // links ganz zu
  b.fest(RAUM_BREITE - 1, RAUM_BREITE - 1, 0);
  b.neu(8); b.fest(0, 7, 0);

  const breite = b.spalten.length, karte = new Uint8Array(breite * HOEHE);
  b.spalten.forEach((s, x) => s.forEach((v, y) => { karte[y * breite + x] = v; }));
  return { breite, karte, ...b.l };
}

export const LEVEL = baue();

/** Nummer des Rechenraums an der Stelle x oder -1. */
export const raumBei = (l: Level, x: number) => l.raeume.findIndex((r) => x > r + 0.6 && x < r + RAUM_BREITE - 0.4);
/** Abschnitt an der Stelle x. Der Rechenraum k gehört schon zum Abschnitt k + 1. */
export function abschnittBei(l: Level, x: number): number {
  let k = 0;
  for (let i = 0; i < l.raeume.length; i++) if (x >= l.raeume[i]) k = i + 1;
  return k;
}
