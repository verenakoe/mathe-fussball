/**
 * Aufbau der Welten. Alle Maße in Kästchen, y wächst nach unten, der Boden liegt bei y = 11.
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
  /** Verstecktes Tor auf Höhe y. Zurück kommt man bei `zurueck` am Boden heraus. */
  tor(x: number, y: number, zurueck: number) { this.l.tor = { x: this.x0 + x, y }; this.l.torZurueck = { x: this.x0 + zurueck, y: BODEN }; }
  raum() {
    this.neu(RAUM_BREITE);
    this.fest(0, RAUM_BREITE - 1);
    this.fest(0, 0, 0, TUER_OBEN - 1);
    this.fest(RAUM_BREITE - 1, RAUM_BREITE - 1, 0, TUER_OBEN - 1);
    this.l.raeume.push(this.x0);
  }
}

export type WeltId = 'tinte' | 'wolken' | 'bau' | 'markt';
export const WELT_IDS: WeltId[] = ['tinte', 'wolken', 'bau', 'markt'];
type Strecke = [breite: number, bau: (b: Bau) => void];

/** Jede Welt: sechs Strecken, danach die Zielstrecke. Dazwischen liegen die Rechenräume. */
const PLAENE: Record<WeltId, Strecke[]> = {
  tinte: [
    [28, (b) => { // Laufen und springen lernen
      b.fest(0, 0, 0); b.fest(1, 16); b.fest(20, 27); b.fest(9, 10, 10);
      b.stift(12, 15, 8);
      b.tropfen([6, 10], [7, 10], [12, 7], [13, 7], [14, 7], [15, 7], [17, 8], [18, 7], [19, 8]);
    }],
    [34, (b) => { // Der erste schlafende Klecks
      b.fest(0, 8); b.fest(12, 23); b.fest(27, 33);
      b.klecks(16, BODEN);
      b.stift(18, 21, 6); b.stift(24, 26, 4);
      b.tropfen([9, 8], [10, 7], [11, 8], [16, 6], [16, 7], [18, 5], [19, 5], [20, 5], [21, 5], [24, 8], [25, 7], [26, 8]);
      b.stern(25, 3);
    }],
    [36, (b) => { // Mit dem Lineal über den Tintensee
      b.fest(0, 6); b.fest(20, 35); b.fest(24, 27, 9); b.fest(28, 30, 7);
      b.lineal(7.4, 10, 3, 9, 0, 6);
      b.stift(33, 35, 4);
      b.tropfen([10, 8], [12, 8], [14, 8], [16, 8], [25, 8], [26, 8], [29, 6], [32, 9], [33, 10]);
      b.stern(34, 3);
    }],
    [37, (b) => { // Klettern, ganz oben das versteckte Tor
      b.fest(0, 5); b.fest(32, 36);
      b.stift(7, 9, 9); b.stift(11, 13, 7); b.lineal(15.2, 5, 3, 0, 4, 5);
      b.stift(20, 22, 7); b.stift(24, 26, 8); b.klecks(25.5, 8); b.stift(28, 31, 3); b.stift(28, 30, 10);
      b.tropfen([8, 8], [12, 6], [16, 3], [21, 6], [25, 5], [25, 4], [29, 9], [30, 9]);
      b.tor(30, 3, 33.5);
    }],
    [34, (b) => { // Farbtöpfe als Trittsteine
      b.fest(0, 4); b.fest(7, 8, 10); b.fest(12, 13, 9); b.fest(17, 18, 10); b.fest(22, 23, 8); b.fest(28, 33);
      b.lineal(9, 5, 3, 10, 0, 7);
      b.tropfen([7, 9], [12, 8], [17, 9], [22, 7], [23, 7], [25, 7], [26, 8]);
      b.stern(10, 2);
    }],
    [38, (b) => { // Von Klecks zu Klecks
      b.fest(0, 5); b.fest(32, 37);
      b.stift(8, 9, 10); b.klecks(9, 10); b.stift(14, 15, 10); b.klecks(15, 10); b.stift(20, 21, 10); b.klecks(21, 10);
      b.lineal(24.5, 9, 3, 3.5, 0, 4);
      b.tropfen([11, 5], [12, 4], [13, 5], [17, 5], [18, 4], [19, 5], [23, 5], [24, 6], [30, 7]);
    }],
  ],
  wolken: [
    [30, (b) => { // Von Wolke zu Wolke
      b.fest(0, 0, 0); b.fest(1, 9); b.fest(13, 18); b.fest(22, 29);
      b.stift(14, 17, 8);
      b.tropfen([5, 10], [6, 10], [10, 8], [11, 7], [12, 8], [14, 7], [15, 7], [16, 7], [19, 8], [20, 7], [21, 8]);
    }],
    [34, (b) => { // Das schlafende Schaf
      b.fest(0, 6); b.fest(10, 12, 9); b.fest(16, 20); b.fest(24, 33);
      b.klecks(18, BODEN);
      b.stift(21, 23, 6); b.stift(25, 27, 4);
      b.tropfen([7, 8], [8, 7], [10, 8], [11, 8], [13, 8], [14, 8], [18, 6], [18, 7], [21, 5], [22, 5], [29, 10], [30, 10]);
      b.stern(26, 3);
    }],
    [36, (b) => { // Die Schwebewolke
      b.fest(0, 5); b.fest(18, 22); b.fest(27, 35);
      b.lineal(6.4, 10, 3, 8, 0, 6);
      b.stift(23, 25, 9); b.stift(28, 30, 7);
      b.tropfen([9, 8], [11, 8], [13, 8], [15, 8], [19, 10], [20, 10], [24, 8], [28, 6], [30, 6], [33, 10]);
      b.stern(29, 3);
    }],
    [37, (b) => { // Zwei Wege: unten gemütlich, oben zum Tor
      b.fest(0, 5); b.fest(27, 36);
      b.stift(7, 9, 9); b.klecks(8.5, 9); b.stift(12, 14, 10); b.stift(17, 19, 9); b.stift(22, 24, 10);
      b.stift(11, 14, 5); b.lineal(15.5, 5, 3, 6, 0, 5); b.stift(25, 28, 3);
      b.tropfen([13, 9], [18, 8], [23, 9], [12, 4], [13, 4], [18, 3], [21, 3], [25, 9], [26, 8]);
      b.tor(27, 3, 30.5);
    }],
    [34, (b) => { // Wolkentürme
      b.fest(0, 4); b.fest(7, 8, 9); b.fest(12, 13, 8); b.fest(17, 18, 9); b.fest(22, 23, 10); b.fest(27, 33);
      b.lineal(9, 5, 3, 9, 0, 7);
      b.tropfen([7, 8], [10, 7], [12, 7], [15, 7], [17, 8], [20, 8], [22, 9], [25, 8]);
      b.stern(18, 2);
    }],
    [38, (b) => { // Schaf, Schaf, Schwebewolke
      b.fest(0, 5); b.fest(32, 37);
      b.stift(8, 9, 10); b.klecks(9, 10); b.stift(15, 17, 8); b.stift(20, 21, 10); b.klecks(21, 10);
      b.lineal(24.5, 8, 3, 3.5, 0, 4);
      b.tropfen([11, 5], [12, 4], [13, 5], [15, 7], [16, 7], [18, 7], [23, 4], [24, 5], [30, 7]);
    }],
  ],
  bau: [
    [28, (b) => { // Stufen
      b.fest(0, 0, 0); b.fest(1, 18); b.fest(8, 10, 10); b.fest(11, 13, 9); b.fest(14, 15, 10); b.fest(22, 27);
      b.stift(16, 19, 7);
      b.tropfen([5, 10], [8, 9], [9, 9], [11, 8], [12, 8], [16, 6], [17, 6], [18, 6], [19, 9], [20, 8], [21, 9]);
    }],
    [34, (b) => { // Die Hebebühne
      b.fest(0, 7); b.fest(11, 14, 9); b.fest(11, 33);
      b.lineal(16.2, 4, 3, 0, 5, 5);
      b.stift(20, 24, 4); b.stift(27, 29, 7);
      b.tropfen([8, 8], [9, 7], [10, 8], [12, 8], [13, 8], [17, 2], [20, 3], [21, 3], [23, 3], [24, 3], [27, 6], [28, 6]);
      b.stern(22, 2);
    }],
    [36, (b) => { // Gerüst aus Trägern
      b.fest(0, 5); b.fest(25, 35);
      b.stift(7, 9, 9); b.stift(11, 13, 7); b.stift(15, 17, 5); b.stift(19, 22, 5);
      b.tropfen([8, 8], [12, 6], [16, 4], [19, 4], [22, 4], [24, 7], [25, 9], [30, 10], [31, 10]);
      b.stern(20, 1);
    }],
    [37, (b) => { // Über die Grube, dann hoch hinaus
      b.fest(0, 6); b.fest(18, 22); b.fest(26, 36);
      b.lineal(7.4, 10, 3, 7, 0, 6);
      b.klecks(20, BODEN); b.stift(23, 25, 6); b.stift(27, 30, 3);
      b.tropfen([10, 8], [12, 8], [14, 8], [16, 8], [20, 6], [20, 7], [23, 5], [24, 5], [27, 9], [28, 9]);
      b.tor(29, 3, 32.5);
    }],
    [34, (b) => { // Treppe hinauf, Sprung hinunter
      b.fest(0, 4); b.fest(5, 6, 10); b.fest(7, 8, 9); b.fest(9, 10, 8); b.fest(14, 15, 8); b.fest(19, 20, 9); b.fest(23, 33);
      b.tropfen([5, 9], [7, 8], [9, 7], [14, 7], [15, 7], [17, 6], [19, 8], [21, 8], [22, 9]);
      b.stern(12, 4);
    }],
    [38, (b) => { // Zwei Hebebühnen
      b.fest(0, 5); b.fest(32, 37);
      b.lineal(6.5, 5, 3, 0, 5, 6); b.stift(11, 14, 5); b.lineal(15.5, 5, 3, 7, 0, 6); b.stift(27, 29, 6);
      b.tropfen([8, 3], [11, 4], [13, 4], [17, 3], [20, 3], [23, 3], [27, 5], [28, 5], [30, 7], [31, 8]);
    }],
  ],
  markt: [
    [28, (b) => { // Zwischen Kisten und Markisen
      b.fest(0, 0, 0); b.fest(1, 27); b.fest(6, 7, 10); b.fest(12, 14, 10); b.fest(13, 13, 9);
      b.stift(17, 20, 8); b.stift(22, 25, 6);
      b.tropfen([4, 10], [6, 9], [7, 9], [13, 8], [17, 7], [18, 7], [19, 7], [22, 5], [23, 5], [24, 5], [25, 5]);
    }],
    [34, (b) => { // Die schlafende Melone
      b.fest(0, 10); b.fest(14, 33);
      b.klecks(6, BODEN); b.stift(8, 11, 5);
      b.stift(18, 21, 8); b.stift(24, 27, 8);
      b.tropfen([6, 6], [6, 7], [8, 4], [9, 4], [11, 8], [12, 7], [13, 8], [18, 7], [20, 7], [24, 7], [26, 7], [30, 10]);
      b.stern(10, 1);
    }],
    [36, (b) => { // Zwei Kähne über den Fluss
      b.fest(0, 5); b.fest(26, 35);
      b.lineal(6.4, 10, 3, 5, 0, 5); b.stift(15, 17, 9); b.lineal(18.3, 9, 3, 4, 0, 5);
      b.tropfen([8, 8], [10, 8], [12, 8], [15, 8], [16, 8], [20, 7], [22, 7], [24, 7], [29, 10], [30, 10]);
    }],
    [37, (b) => { // Über die Markisen zum Tor
      b.fest(0, 23); b.fest(27, 36); b.fest(4, 5, 10); b.fest(6, 8, 9);
      b.stift(10, 13, 7); b.stift(15, 17, 7); b.klecks(16, 7); b.stift(20, 23, 3);
      b.tropfen([4, 9], [7, 8], [10, 6], [12, 6], [16, 3], [16, 4], [18, 10], [19, 10], [24, 8], [25, 7], [26, 8]);
      b.tor(22, 3, 30.5);
    }],
    [34, (b) => { // Fässer im Fluss
      b.fest(0, 4); b.fest(7, 8, 10); b.fest(11, 12, 10); b.fest(15, 16, 8); b.fest(19, 20, 10); b.fest(23, 24, 9); b.fest(28, 33);
      b.lineal(9, 5, 3, 10, 0, 7);
      b.tropfen([7, 9], [11, 9], [15, 7], [16, 7], [19, 9], [23, 8], [26, 8], [10, 4], [14, 4]);
      b.stern(20, 2);
    }],
    [38, (b) => { // Markisen hoch über dem Fluss
      b.fest(0, 5); b.fest(29, 37);
      b.stift(7, 10, 9); b.stift(12, 15, 7); b.stift(17, 20, 9); b.klecks(18.5, 9); b.stift(23, 26, 6);
      b.tropfen([8, 8], [9, 8], [13, 6], [14, 6], [18, 5], [19, 5], [21, 4], [23, 5], [25, 5], [27, 7], [28, 8]);
      b.stern(24, 2);
    }],
  ],
};

function baue(plan: Strecke[]): Level {
  const b = new Bau();
  plan.forEach(([breite, f], i) => {
    b.neu(breite); b.l.abschnitte.push(b.x0); f(b);
    if (i === 0) b.l.start = { x: 3, y: BODEN };
    b.raum();
  });
  b.neu(20); b.l.abschnitte.push(b.x0);
  b.fest(0, 19); b.fest(19, 19, 0);
  b.tropfen([4, 9], [5, 8], [6, 9]);
  b.l.ziel = b.x0 + 12;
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

export const LEVELS = Object.fromEntries(WELT_IDS.map((id) => [id, baue(PLAENE[id])])) as Record<WeltId, Level>;

/** Blöcke eines Rechenraums: Ziffern oder Wolken zur Auswahl. */
export interface Bloecke { x: number[]; b: number }
export const ziffernBloecke = (raum: number): Bloecke => ({ x: TASTEN.map((_, i) => tasteX(raum, i)), b: 1 });
export function wahlBloecke(raum: number, n: number): Bloecke {
  const abstand = Math.min(1.4, 15.2 / (n - 1)), b = Math.min(1, abstand - 0.06);
  return { x: Array.from({ length: n }, (_, i) => raum + RAUM_BREITE / 2 + (i - (n - 1) / 2) * abstand - b / 2), b };
}

/** Nummer des Rechenraums an der Stelle x oder -1. */
export const raumBei = (l: Level, x: number) => l.raeume.findIndex((r) => x > r + 0.6 && x < r + RAUM_BREITE - 0.4);
/** Abschnitt an der Stelle x. Der Rechenraum k gehört schon zum Abschnitt k + 1. */
export function abschnittBei(l: Level, x: number): number {
  let k = 0;
  for (let i = 0; i < l.raeume.length; i++) if (x >= l.raeume[i]) k = i + 1;
  return k;
}
