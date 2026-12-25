export type Rechenart = 'add' | 'sub' | 'mul' | 'div';

export const CHANCEN_TYPEN = ['klecks', 'var', 'raetsel', 'begriffe', 'runden', 'strahl', 'laengen', 'kopf'] as const;
export type ChancenTyp = (typeof CHANCEN_TYPEN)[number];

export const PAPIER_TYPEN = [
  'umfangRechteck', 'umfangZusatz', 'umfangKosten', 'umfangQuadrat',
  'umkehrRechteck', 'umkehrQuadrat', 'umkehrGemischt',
  'schlussEinheitMehrheit', 'schlussMehrheitEinheit', 'schlussMehrheitMehrheit', 'sachaufgabe',
] as const;
export type PapierTyp = (typeof PAPIER_TYPEN)[number];

export const BERICHT_TYPEN = [
  'rundeH', 'rundeT', 'differenzSpiel', 'saisonTore', 'saisonDifferenz', 'punkte',
  'bStrahl', 'bNachbarn', 'bStellen', 'bZahlwort',
] as const;
export type BerichtTyp = (typeof BERICHT_TYPEN)[number];

export type AufgabenTyp = ChancenTyp | PapierTyp | BerichtTyp;
export type Schuss = 'elfer' | 'weit';

export const TYP_NAMEN: Record<ChancenTyp | PapierTyp, string> = {
  klecks: 'Klecksaufgabe', var: 'VAR-Prüfung', raetsel: 'Zahlenrätsel', begriffe: 'Fachbegriffe',
  runden: 'Runden', strahl: 'Zahlenstrahl', laengen: 'Längenmaße', kopf: 'Kopfrechnen',
  umfangRechteck: 'Umfang Rechteck', umfangZusatz: 'Umfang mit Zusatz', umfangKosten: 'Umfang mit Kosten',
  umfangQuadrat: 'Umfang Quadrat', umkehrRechteck: 'Umkehraufgabe Rechteck', umkehrQuadrat: 'Umkehraufgabe Quadrat',
  umkehrGemischt: 'Umkehraufgabe mit gemischten Einheiten',
  schlussEinheitMehrheit: 'Schlussrechnung: Einheit zu Mehrheit',
  schlussMehrheitEinheit: 'Schlussrechnung: Mehrheit zu Einheit',
  schlussMehrheitMehrheit: 'Schlussrechnung: Mehrheit zu Mehrheit',
  sachaufgabe: 'Sachaufgabe',
};

/** Ein Kästchen mit genau einem Zeichen. */
export interface Zelle {
  r: number;
  c: number;
  z: string;
  art: 'ziffer' | 'zeichen' | 'kopf';
}

export interface Linie {
  r: number;
  c0: number;
  c1: number;
  art: 'einfach' | 'doppelt';
}

/** Schriftliche Rechnung im Kästchenraster. `zeilen` benennt, welche Zellen eine Zahl bilden. */
export interface Raster {
  op: Rechenart;
  reihen: number;
  spalten: number;
  zellen: Zelle[];
  /** Kleine Überträge, rechts unten im Kästchen. */
  uebertraege: { r: number; c: number; z: string }[];
  linien: Linie[];
  /** Stellenwert-Bogen über dem Dividenden: letzte Stelle des ersten Teildividenden. */
  bogen?: { r: number; c: number };
  zeilen: Record<string, number[]>;
}

export interface Zahlenstrahl {
  von: number;
  bis: number;
  /** Anzahl gleich großer Abschnitte. */
  teile: number;
  beschriftet: number[];
  /** Pfeile, jeweils als Nummer des Teilstrichs. */
  pfeile: { teil: number; name: string }[];
}

export interface Einheit {
  name: string;
  /** Umrechnung auf die kleinste gemeinsame Einheit. Gleiche Gruppe = vergleichbar. */
  faktor: number;
  gruppe: string;
}

export interface Feld {
  label?: string;
  /** Feste Einheit hinter dem Feld. */
  nach?: string;
  /** Auswahl der Einheit durch das Kind. */
  einheiten?: Einheit[];
  /** Plus oder Minus muss gewählt werden. */
  vorzeichen?: boolean;
}

export type Eingabe =
  | { art: 'zahlen'; felder: Feld[] }
  | { art: 'klecks'; kleckse: number[] }
  | { art: 'var'; keinFehler: boolean }
  | { art: 'wahl'; optionen: string[]; mehrfach: boolean }
  | { art: 'bausteine'; teile: string[] };

export type Antwort =
  | { art: 'zahlen'; werte: { wert: number; einheit?: number }[] }
  | { art: 'klecks'; ziffern: number[] }
  | { art: 'var'; zelle: number | null }
  | { art: 'wahl'; idx: number[] }
  | { art: 'bausteine'; wort: string };

export type Block =
  | { art: 'text'; text: string }
  /** Rechenzeile "linke Seite = Ergebnis", dahinter optional eine Einheit. */
  | { art: 'rechnung'; vor?: string; links: string; ergebnis: number; einheit?: string }
  | { art: 'raster'; raster: Raster; markiert?: number };

export interface Formelwahl {
  optionen: string[];
  richtig: number[];
  /** Bezeichnung der gesuchten Größe, die vor dem Gleichheitszeichen steht. */
}

export interface Skizze {
  oben: string;
  seite: string;
  offen?: boolean;
}

export interface Aufgabe {
  typ: AufgabenTyp;
  schuss?: Schuss;
  startwert: number;
  titel: string;
  text: string[];
  raster?: Raster;
  strahl?: Zahlenstrahl;
  /** Rechnung in einer Zeile, `markiert` hebt eine Zahl hervor. */
  gleichung?: { teile: string[]; markiert?: number };
  formel?: Formelwahl;
  skizze?: Skizze;
  eingabe: Eingabe;
  antwort: Antwort;
  loesung: Block[];
  /** Darf auf Papier gerechnet werden. */
  papier?: boolean;
}
