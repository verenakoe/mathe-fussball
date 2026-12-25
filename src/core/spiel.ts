/** Spielablauf ohne Oberfläche. Jede Funktion verändert den Spielstand in einem Schritt, danach wird gespeichert. */
import { BALANCE } from './balance';
import { berichtTypen, type BerichtDaten } from './bericht';
import * as erzeuge from './aufgaben';
import { GEGNER_VORLAGE, RUNDEN, simuliere, spielplan, tabelle, type Partie, type Verein } from './liga';
import { CHANCEN_TYPEN, PAPIER_TYPEN, type Aufgabe, type ChancenTyp, type PapierTyp, type Schuss } from './typen';
import { Zufall, ableiten } from './zufall';

export interface Quote { versuche: number; treffer: number; nachschuss: number }
const quote = (): Quote => ({ versuche: 0, treffer: 0, nachschuss: 0 });

export interface Lauf {
  art: 'saison' | 'freundschaft';
  startwert: number;
  gegner: number;
  heim: boolean;
  zuschauer: number;
  phase: 'papier' | 'spiel' | 'bericht';
  papierTyp: PapierTyp;
  /** Schon ein Fehlversuch (oder falsche Formel) bei der Papieraufgabe. */
  papierFehler: boolean;
  papierVersuche: number;
  formelOk: boolean;
  heimvorteil: boolean;
  typen: ChancenTyp[];
  chance: number;
  aktuell: { schuetze: number; schuss: Schuss; nachschuss: boolean } | null;
  tore: number;
  gegentore: number;
  gegnerRest: number;
  toreSpieler: number[];
  toreGegner: number[];
  berichtNr: number;
  sterne: number;
  sekunden: number;
}

export interface Stand {
  version: 1;
  ton: boolean;
  farbe: string;
  vereine: Verein[];
  saison: number;
  saisonStart: number;
  partien: Partie[];
  /** Saisontore je Team und Spieler. */
  schuetzen: number[][];
  /** Zahl aller begonnenen Spiele, sorgt für frische Startwerte und den Wechsel im Spielbericht. */
  spiele: number;
  lauf: Lauf | null;
  quoten: Partial<Record<ChancenTyp | PapierTyp, Quote>>;
  schuesse: Record<Schuss, Quote>;
  serie: number;
  besteSerie: number;
  sterne: number;
  hoechsterSieg: { tore: number; gegentore: number; gegner: string } | null;
  freundschaften: number;
  archiv: { saison: number; platz: number; punkte: number; tore: number; gegentore: number }[];
}

export function neuerStand(name: string, farbe: string, spieler: string[], startwert: number): Stand {
  const s: Stand = {
    version: 1, ton: true, farbe,
    vereine: [{ name, staerke: 3, spieler }, ...GEGNER_VORLAGE.map((g) => ({ ...g, spieler: [...g.spieler], staerke: 1 }))],
    saison: 0, saisonStart: startwert, partien: [], schuetzen: [], spiele: 0, lauf: null,
    quoten: {}, schuesse: { elfer: quote(), weit: quote() }, serie: 0, besteSerie: 0, sterne: 0, hoechsterSieg: null, freundschaften: 0, archiv: [],
  };
  neueSaison(s, startwert);
  return s;
}

export function neueSaison(s: Stand, startwert: number) {
  if (saisonFertig(s) && s.archiv.at(-1)?.saison !== s.saison) archiviere(s);
  s.saison++;
  s.saisonStart = startwert;
  s.partien = [];
  s.lauf = null;
  s.schuetzen = s.vereine.map((v) => v.spieler.map(() => 0));
  const staerken = new Zufall(ableiten(startwert, 1)).mische([1, 2, 3, 4, 5]);
  s.vereine.slice(1).forEach((v, i) => { v.staerke = staerken[i]; });
}

function archiviere(s: Stand) {
  const t = tabelle(s.partien), platz = t.findIndex((x) => x.team === 0);
  s.archiv.push({ saison: s.saison, platz: platz + 1, punkte: t[platz].punkte, tore: t[platz].tore, gegentore: t[platz].gegentore });
}

export const gespielteRunden = (s: Stand) => s.partien.length / 3;
export const saisonFertig = (s: Stand) => gespielteRunden(s) >= RUNDEN;

export function naechstePartie(s: Stand): { runde: number; gegner: number; heim: boolean } | null {
  const runde = gespielteRunden(s);
  if (runde >= RUNDEN) return null;
  const [h, g] = spielplan(s.saisonStart)[runde].find((p) => p.includes(0))!;
  return { runde, gegner: h === 0 ? g : h, heim: h === 0 };
}

/** Zieht die Aufgabentypen. Klecks, VAR und Rätsel kommen öfter, kein Typ mehr als zweimal. */
export function ziehTypen(z: Zufall, anzahl: number): ChancenTyp[] {
  return z.mische([...CHANCEN_TYPEN, 'klecks', 'var', 'raetsel'] as ChancenTyp[]).slice(0, anzahl);
}

export function starteSpiel(s: Stand, art: Lauf['art']) {
  const partie = art === 'saison' ? naechstePartie(s) : null;
  if (art === 'saison' && !partie) throw new Error('Saison ist zu Ende');
  s.spiele++;
  const startwert = ableiten(s.saisonStart, 100 + s.spiele);
  const z = new Zufall(startwert);
  const gegner = partie?.gegner ?? z.zahl(1, 5);
  const papierPlan = new Zufall(ableiten(s.saisonStart, 2)).mische(PAPIER_TYPEN);
  let zuschauer: number;
  do zuschauer = z.zahl(...BALANCE.zuschauer); while (zuschauer % 100 === 0);
  s.lauf = {
    art, startwert, gegner, heim: partie?.heim ?? z.ja(0.5), zuschauer, phase: 'papier',
    papierTyp: partie ? papierPlan[partie.runde] : z.aus(PAPIER_TYPEN),
    papierFehler: false, papierVersuche: 0, formelOk: false, heimvorteil: false,
    typen: ziehTypen(z, BALANCE.chancen + BALANCE.heimvorteil), chance: 0, aktuell: null,
    tore: 0, gegentore: 0, gegnerRest: BALANCE.gegnerChancen[s.vereine[gegner].staerke - 1],
    toreSpieler: s.vereine[0].spieler.map(() => 0), toreGegner: s.vereine[gegner].spieler.map(() => 0),
    berichtNr: 0, sterne: 0, sekunden: 0,
  };
}

export const anzahlChancen = (l: Lauf) => BALANCE.chancen + (l.heimvorteil ? BALANCE.heimvorteil : 0);

/* ---------- Aufgaben zum aktuellen Punkt im Spiel ---------- */

export const papierAufgabe = (l: Lauf): Aufgabe => erzeuge.papier(l.papierTyp, ableiten(l.startwert, 10));
export const schussAufgabe = (l: Lauf): Aufgabe => erzeuge.chance(l.typen[l.chance], l.aktuell!.schuss, ableiten(l.startwert, 20, l.chance, l.aktuell!.schuss === 'elfer' ? 0 : 1));

export function berichtDaten(s: Stand): BerichtDaten {
  const l = s.lauf!;
  const ich = tabelle(s.partien).find((t) => t.team === 0)!;
  return { zuschauer: l.zuschauer, tore: l.tore, gegentore: l.gegentore, vorher: l.art === 'saison' ? { tore: ich.tore, gegentore: ich.gegentore, punkte: ich.punkte } : undefined };
}
export const berichtListe = (s: Stand) => berichtTypen(s.spiele, s.lauf!.art === 'saison');
export const berichtsAufgabe = (s: Stand): Aufgabe => erzeuge.bericht(berichtListe(s)[s.lauf!.berichtNr], berichtDaten(s), ableiten(s.lauf!.startwert, 30, s.lauf!.berichtNr));

/* ---------- Antworten ---------- */

function zaehle(q: Quote, ergebnis: 'treffer' | 'nachschuss' | 'daneben') {
  q.versuche++;
  if (ergebnis !== 'daneben') q[ergebnis]++;
}
const quoteFuer = (s: Stand, typ: ChancenTyp | PapierTyp) => (s.quoten[typ] ??= quote());

/** Eine falsche Formel kostet den Heimvorteil, das Kind darf neu wählen. */
export function formelAntwort(s: Stand, richtig: boolean) {
  if (richtig) s.lauf!.formelOk = true;
  else s.lauf!.papierFehler = true;
}

export function papierAntwort(s: Stand, richtig: boolean): 'heimvorteil' | 'richtig' | 'nochmal' | 'falsch' {
  const l = s.lauf!;
  l.papierVersuche++;
  if (!richtig && l.papierVersuche < 2) { l.papierFehler = true; return 'nochmal'; }
  const sauber = richtig && !l.papierFehler;
  zaehle(quoteFuer(s, l.papierTyp), sauber ? 'treffer' : richtig ? 'nachschuss' : 'daneben');
  l.heimvorteil = sauber;
  l.phase = 'spiel';
  return sauber ? 'heimvorteil' : richtig ? 'richtig' : 'falsch';
}

export function waehleSchuss(s: Stand, schuetze: number, schuss: Schuss) {
  s.lauf!.aktuell = { schuetze, schuss, nachschuss: false };
}

export interface SchussFolge {
  ergebnis: 'tor' | 'nachschuss' | 'vorbei';
  schuetze: string;
  /** Weitschusstor hat dem Gegner eine Chance genommen. */
  gestoppt: boolean;
  gegner: { tor: boolean; name: string }[];
  stand: [number, number];
  ende: boolean;
}

export function schussAntwort(s: Stand, richtig: boolean): SchussFolge {
  const l = s.lauf!, a = l.aktuell!;
  const basis = { schuetze: s.vereine[0].spieler[a.schuetze], gestoppt: false, gegner: [], ende: false };
  if (!richtig && !a.nachschuss) {
    a.nachschuss = true;
    s.serie = 0;
    return { ...basis, ergebnis: 'nachschuss', stand: [l.tore, l.gegentore] };
  }
  const art = richtig ? (a.nachschuss ? 'nachschuss' : 'treffer') : 'daneben';
  zaehle(quoteFuer(s, l.typen[l.chance]), art);
  zaehle(s.schuesse[a.schuss], art);
  if (art === 'treffer') { s.serie++; s.besteSerie = Math.max(s.besteSerie, s.serie); }
  let gestoppt = false;
  if (richtig) {
    l.tore++;
    l.toreSpieler[a.schuetze]++;
    if (a.schuss === 'weit' && l.gegnerRest > 0) { l.gegnerRest--; gestoppt = true; }
  }
  const zwischen: [number, number] = [l.tore, l.gegentore];
  const gegner = gegenangriffe(s);
  l.chance++;
  l.aktuell = null;
  const ende = l.chance >= anzahlChancen(l);
  if (ende) l.phase = 'bericht';
  return { ...basis, ergebnis: richtig ? 'tor' : 'vorbei', gestoppt, gegner, stand: zwischen, ende };
}

/** Verteilt die offenen Chancen des Gegners gleichmäßig auf die restliche Spielzeit. */
function gegenangriffe(s: Stand): SchussFolge['gegner'] {
  const l = s.lauf!;
  const z = new Zufall(ableiten(l.startwert, 40, l.chance));
  const verein = s.vereine[l.gegner];
  const pausen = anzahlChancen(l) - l.chance;
  const schnitt = l.gegnerRest / pausen;
  const anzahl = pausen <= 1 ? l.gegnerRest : Math.floor(schnitt) + (z.ja(schnitt % 1) ? 1 : 0);
  const rueckrunde = l.art === 'saison' && gespielteRunden(s) >= RUNDEN / 2;
  const quote = BALANCE.gegnerQuote[verein.staerke - 1] + (rueckrunde ? BALANCE.rueckrunde : 0);
  l.gegnerRest -= anzahl;
  return Array.from({ length: anzahl }, () => {
    const wer = z.zahl(0, verein.spieler.length - 1);
    const tor = z.ja(quote);
    if (tor) { l.gegentore++; l.toreGegner[wer]++; }
    return { tor, name: verein.spieler[wer] };
  });
}

/** Liefert true, wenn der Bericht fertig ist. Dann ist das Spiel verbucht und `lauf` leer. */
export function berichtAntwort(s: Stand, richtig: boolean): boolean {
  const l = s.lauf!;
  if (richtig) { l.sterne++; s.sterne++; }
  l.berichtNr++;
  if (l.berichtNr < berichtListe(s).length) return false;
  verbuche(s);
  return true;
}

function verbuche(s: Stand) {
  const l = s.lauf!;
  const vorsprung = l.tore - l.gegentore;
  const alt = s.hoechsterSieg;
  if (vorsprung > 0 && (!alt || vorsprung > alt.tore - alt.gegentore || (vorsprung === alt.tore - alt.gegentore && l.tore > alt.tore)))
    s.hoechsterSieg = { tore: l.tore, gegentore: l.gegentore, gegner: s.vereine[l.gegner].name };
  if (l.art === 'freundschaft') s.freundschaften++;
  else {
    const runde = gespielteRunden(s);
    const z = new Zufall(ableiten(s.saisonStart, 50, runde));
    for (const [heim, gast] of spielplan(s.saisonStart)[runde]) {
      if (heim === 0 || gast === 0) {
        const [th, tg] = heim === 0 ? [l.tore, l.gegentore] : [l.gegentore, l.tore];
        s.partien.push({ runde, heim, gast, th, tg, zuschauer: l.zuschauer, dauer: Math.round(l.sekunden) });
        l.toreSpieler.forEach((n, i) => { s.schuetzen[0][i] += n; });
        l.toreGegner.forEach((n, i) => { s.schuetzen[l.gegner][i] += n; });
      } else {
        const [th, tg] = simuliere(z, s.vereine[heim].staerke, s.vereine[gast].staerke);
        s.partien.push({ runde, heim, gast, th, tg });
        for (const [team, n] of [[heim, th], [gast, tg]]) for (let i = 0; i < n; i++) s.schuetzen[team][z.zahl(0, s.vereine[team].spieler.length - 1)]++;
      }
    }
    if (saisonFertig(s)) archiviere(s);
  }
  s.lauf = null;
}
