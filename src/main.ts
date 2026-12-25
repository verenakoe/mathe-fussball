import '@fontsource/andika/latin-400.css';
import '@fontsource/andika/latin-700.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import './style.css';
import { istRichtig } from './core/aufgaben';
import { f, mitVorzeichen } from './core/format';
import { GEGNER_VORLAGE, RUNDEN, spielplan, tabelle, type Partie } from './core/liga';
import * as spiel from './core/spiel';
import { lade, loesche, speichere } from './core/speicher';
import { CHANCEN_TYPEN, PAPIER_TYPEN, TYP_NAMEN, type Schuss } from './core/typen';
import { ohneTastatur, zeigeAufgabe, zeigeLoesung } from './ui/aufgabe';
import { h, knopf } from './ui/dom';
import { ton, tonAn } from './ui/ton';
import { torbild } from './ui/tor';

const app = document.getElementById('app')!;
const FARBEN = [['Rot', '#c4302b'], ['Orange', '#d9730d'], ['Gelb', '#e0b100'], ['Grün', '#1d8a4a'], ['Türkis', '#0e8c8c'], ['Blau', '#1f5fc4'], ['Violett', '#7440b5'], ['Schwarz', '#2b2f36']] as const;
const neuerStartwert = () => crypto.getRandomValues(new Uint32Array(1))[0];

let stand: spiel.Stand | null = lade();
let speicherOk = true;
const sichere = () => { if (stand) speicherOk = speichere(stand); };

function zeige(klasse: string, ...inhalt: Parameters<typeof h>[2][]) {
  ohneTastatur();
  if (stand) { document.documentElement.style.setProperty('--team', stand.farbe); tonAn(stand.ton); }
  app.className = klasse;
  app.replaceChildren(h('div', { class: 'seite' }, ...inhalt));
  window.scrollTo(0, 0);
}
const team = (i: number) => stand!.vereine[i].name;

/* ---------- Einrichtung ---------- */

function einrichten() {
  let farbe: string = FARBEN[5][1];
  const name = h('input', { id: 'verein', maxlength: 22, autocomplete: 'off', placeholder: 'z. B. FC Rechenblitz' });
  const spieler = ['Blitz', 'Kanone', 'Turbo', 'Rakete', 'Luchs'].map((v, i) => h('input', { maxlength: 16, autocomplete: 'off', value: v, 'aria-label': `Spieler ${i + 1}` }));
  const farben = h('div', { class: 'farben' });
  const male = () => {
    document.documentElement.style.setProperty('--team', farbe);
    farben.replaceChildren(...FARBEN.map(([n, w]) => knopf('', () => { farbe = w; male(); }, 'farbe' + (w === farbe ? ' an' : ''), { style: `--f:${w}`, 'aria-label': n, 'aria-pressed': w === farbe })));
  };
  male();
  zeige('einrichten', h('form', { class: 'karte formular', onsubmit: (e: Event) => {
    e.preventDefault();
    const namen = spieler.map((s, i) => s.value.trim() || `Spieler ${i + 1}`);
    stand = spiel.neuerStand(name.value.trim() || 'FC Rechenblitz', farbe, namen, neuerStartwert());
    sichere(); ton('pfiff'); kabine();
  } },
    h('h1', {}, 'Dein Verein'),
    h('div', { class: 'zwei' },
      h('div', {}, h('label', { for: 'verein' }, 'Vereinsname'), name, h('p', { class: 'beschriftung' }, 'Trikotfarbe'), farben),
      h('div', {}, h('p', { class: 'beschriftung' }, 'Deine 5 Feldspieler'), h('div', { class: 'namen' }, spieler))),
    h('div', { class: 'zeile' }, h('p', { class: 'klein' }, 'Alle Namen bleiben auf diesem Gerät.'), h('button', { type: 'submit', class: 'knopf haupt' }, 'Saison beginnen'))));
}

/* ---------- Kabine ---------- */

function kabine() {
  const s = stand!;
  const l = s.lauf;
  const p = spiel.naechstePartie(s);
  const t = tabelle(s.partien);
  const starte = (art: 'saison' | 'freundschaft') => { if (!s.lauf) { spiel.starteSpiel(s, art); sichere(); } ton('pfiff'); spielseite(); };
  let haupt: HTMLElement;
  if (l) haupt = h('div', { class: 'naechstes' }, h('p', { class: 'ueber' }, 'Angepfiffen'), h('h1', {}, paarung(l.heim, l.gegner)),
    h('p', {}, l.phase === 'papier' ? 'Die Papieraufgabe vor dem Spiel wartet.' : l.phase === 'spiel' ? `Es steht ${zwischenstand(l)}.` : 'Der Spielbericht ist noch offen.'), knopf('Weiterspielen', () => spielseite(), 'knopf haupt riesig'));
  else if (p) {
    const g = s.vereine[p.gegner];
    const platz = t.findIndex((x) => x.team === p.gegner) + 1;
    haupt = h('div', { class: 'naechstes' }, h('p', { class: 'ueber' }, `Spieltag ${p.runde + 1} von ${RUNDEN}, ${p.heim ? 'Heimspiel' : 'Auswärtsspiel'}`), h('h1', {}, paarung(p.heim, p.gegner)),
      h('p', {}, `Gegnerstärke ${g.staerke} von 5`, h('span', { class: 'staerke', 'aria-hidden': 'true' }, [1, 2, 3, 4, 5].map((n) => h('i', { class: n <= g.staerke ? 'an' : '' }))), p.runde ? `, derzeit Platz ${platz}` : ''),
      knopf('Spiel beginnen', () => starte('saison'), 'knopf haupt riesig'));
  } else {
    const platz = t.findIndex((x) => x.team === 0) + 1;
    haupt = h('div', { class: 'naechstes' + (platz === 1 ? ' meister' : '') }, h('p', { class: 'ueber' }, `Saison ${s.saison} ist zu Ende`), h('h1', {}, platz === 1 ? `${team(0)} ist Meister!` : `Platz ${platz} für ${team(0)}`),
      platz === 1 ? pokal() : null, h('p', {}, `${t[platz - 1].punkte} Punkte, Tordifferenz ${mitVorzeichen(t[platz - 1].diff)}`),
      h('div', { class: 'zeile links' }, knopf('Neue Saison', () => { spiel.neueSaison(s, neuerStartwert()); sichere(); kabine(); }, 'knopf haupt'), knopf('Freundschaftsspiel', () => starte('freundschaft'))));
  }
  zeige('kabine', leiste(), speicherOk ? null : h('p', { class: 'warnung' }, 'Dieses Gerät speichert den Spielstand nicht. Schalte den privaten Modus aus.'),
    h('div', { class: 'kabinenplan' }, haupt, h('div', { class: 'karte' }, h('h2', {}, `Tabelle, Saison ${s.saison}`), tabellenbild(true))));
}
const zwischenstand = (l: spiel.Lauf) => (l.heim ? `${l.tore} : ${l.gegentore}` : `${l.gegentore} : ${l.tore}`);
const paarung = (heim: boolean, gegner: number) => (heim ? [team(0), h('span', { class: 'gegen' }, 'gegen'), team(gegner)] : [team(gegner), h('span', { class: 'gegen' }, 'gegen'), team(0)]);
const pokal = () => h('div', { class: 'pokal', 'aria-hidden': 'true' }, '🏆');

function leiste(titel?: string) {
  return h('header', { class: 'leiste' }, h('span', { class: 'wappen' }, titel ?? team(0)),
    h('nav', {}, titel ? knopf('Zurück', kabine, 'knopf hell') : [knopf('Statistikbuch', () => statistik(), 'knopf hell'), knopf('Einstellungen', einstellungen, 'knopf hell')]));
}

/* ---------- Spieltag ---------- */

let uhr: number | undefined;
function spielzeit(an: boolean) {
  clearInterval(uhr);
  if (an) uhr = window.setInterval(() => { if (stand?.lauf && !document.hidden) stand.lauf.sekunden++; }, 1000);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) sichere(); });

function anzeige(rechts: string, werte?: [number, number]) {
  const l = stand!.lauf!;
  const [t, g] = werte ?? [l.tore, l.gegentore];
  const ich = h('span', { class: 'ich' }, team(0)), er = h('span', {}, team(l.gegner));
  return h('header', { class: 'anzeige' }, knopf('Pause', () => { spielzeit(false); sichere(); kabine(); }, 'knopf hell'),
    h('div', { class: 'spielstand' }, l.heim ? ich : er, h('strong', {}, l.heim ? `${t} : ${g}` : `${g} : ${t}`), l.heim ? er : ich), h('span', { class: 'phase' }, rechts));
}

function spielseite() {
  spielzeit(true);
  const l = stand!.lauf!;
  if (l.phase === 'papier') papierseite();
  else if (l.phase === 'bericht') berichtseite();
  else if (l.aktuell) schussseite();
  else schusswahl();
}

function papierseite() {
  const s = stand!, l = s.lauf!, a = spiel.papierAufgabe(l);
  zeige('spiel', anzeige('Vor dem Spiel'), zeigeAufgabe(a, {
    kopf: `Papieraufgabe: ${a.titel}`,
    hinweis: l.papierVersuche ? 'Das stimmt noch nicht. Du hast einen zweiten Versuch.' : 'Nimm Papier: Angabe, Skizze, Formel, Rechnung, Antwort.',
    formelOk: l.formelOk,
    formelAntwort: (ok) => { spiel.formelAntwort(s, ok); if (!ok) ton('daneben'); sichere(); },
    fertig: (x) => {
      const e = spiel.papierAntwort(s, istRichtig(a, x));
      sichere();
      if (e === 'nochmal') { ton('daneben'); papierseite(); return; }
      ton(e === 'falsch' ? 'daneben' : 'stern');
      zeige('spiel', anzeige('Vor dem Spiel'), h('div', { class: 'folge karte' },
        h('h1', {}, e === 'heimvorteil' ? 'Heimvorteil!' : e === 'richtig' ? 'Richtig' : 'Das war es nicht'),
        h('p', {}, e === 'heimvorteil' ? 'Du bekommst eine zusätzliche Torchance.' : e === 'richtig' ? 'Das Spiel beginnt mit 5 Torchancen.' : 'Das Spiel beginnt mit 5 Torchancen. So wird die Aufgabe gerechnet:'),
        zeigeLoesung(a.loesung), knopf('Anpfiff', () => { ton('pfiff'); spielseite(); }, 'knopf haupt riesig')));
    },
  }));
}

let letzterSchuetze = 0;
const chancenText = (l: spiel.Lauf) => `Chance ${l.chance + 1} von ${spiel.anzahlChancen(l)}`;

function schusswahl() {
  const s = stand!, l = s.lauf!;
  const male = () => zeige('spiel wahl', anzeige(chancenText(l)), h('div', { class: 'schusswahl' },
    h('div', { class: 'karte' }, h('h2', {}, 'Wer schießt?'), h('div', { class: 'kader' }, s.vereine[0].spieler.map((n, i) => knopf([h('span', { class: 'trikot', 'aria-hidden': 'true' }, String(i + 7)), h('span', {}, n), h('small', {}, `${(l.art === 'saison' ? s.schuetzen[0][i] : 0) + l.toreSpieler[i]} Tore`)], () => { letzterSchuetze = i; ton('tipp'); male(); }, 'spieler' + (i === letzterSchuetze ? ' an' : ''), { 'aria-pressed': i === letzterSchuetze })))),
    h('div', { class: 'schuesse' }, schussknopf('elfer', 'Elfmeter', 'Leichte Aufgabe. Richtig ist ein Tor.'), schussknopf('weit', 'Weitschuss', 'Schwere Aufgabe. Richtig ist ein Tor, und der Gegner verliert eine Chance.'))));
  const schussknopf = (art: Schuss, name: string, text: string) => knopf([h('strong', {}, name), h('span', {}, text)], () => { spiel.waehleSchuss(s, letzterSchuetze, art); sichere(); schussseite(); }, `schuss ${art}`);
  male();
}

function schussseite() {
  const s = stand!, l = s.lauf!, a = spiel.schussAufgabe(l), akt = l.aktuell!;
  const wer = s.vereine[0].spieler[akt.schuetze];
  zeige('spiel', anzeige(chancenText(l)), zeigeAufgabe(a, {
    kopf: `${akt.schuss === 'elfer' ? 'Elfmeter' : 'Weitschuss'} für ${wer}: ${a.titel}`,
    hinweis: akt.nachschuss ? 'Gehalten! Der Ball ist noch im Spiel: Nachschuss.' : undefined, knopfText: 'Schuss!',
    fertig: (x) => {
      const folge = spiel.schussAntwort(s, istRichtig(a, x));
      sichere();
      if (folge.ergebnis === 'nachschuss') { ton('daneben'); schussseite(); return; }
      schussfolge(folge, a);
    },
  }));
}

function schussfolge(o: spiel.SchussFolge, a: ReturnType<typeof spiel.schussAufgabe>) {
  const l = stand!.lauf!;
  const tor = o.ergebnis === 'tor';
  ton(tor ? 'tor' : 'daneben');
  if (o.gegner.some((g) => g.tor)) setTimeout(() => ton('gegentor'), tor ? 1500 : 700);
  const ticker = [
    o.gestoppt && h('li', {}, `Weitschusstor: ${team(l.gegner)} verliert eine Chance.`),
    ...o.gegner.map((g) => h('li', { class: g.tor ? 'gegentor' : '' }, g.tor ? `Tor für ${team(l.gegner)}: ${g.name} trifft.` : `${g.name} (${team(l.gegner)}) schießt, dein Tormann hält.`)),
    h('li', { class: 'neu' }, `Spielstand: ${zwischenstand(l)}`),
  ];
  const links = tor ? h('div', {}, torbild('tor')) : h('div', {}, h('p', { class: 'ueber' }, 'So ist es richtig'), zeigeLoesung(a.loesung));
  zeige('spiel', anzeige(o.ende ? 'Abpfiff' : 'Weiter geht es', undefined), h('div', { class: 'folge karte zweispaltig' }, links,
    h('div', {}, h('h1', { class: tor ? 'jubel' : '' }, tor ? 'Tor!' : 'Vorbei'), h('p', {}, tor ? `${o.schuetze} trifft.` : `Kein Tor für ${o.schuetze}.`), h('ul', { class: 'ticker' }, ticker),
      knopf(o.ende ? 'Zum Spielbericht' : 'Weiter', () => { if (o.ende) ton('pfiff'); spielseite(); }, 'knopf haupt riesig'))));
}

function berichtseite() {
  const s = stand!, l = s.lauf!, a = spiel.berichtsAufgabe(s), n = spiel.berichtListe(s).length;
  const sterne = '★'.repeat(l.sterne) || 'noch kein Stern';
  zeige('spiel', anzeige(`Spielbericht ${l.berichtNr + 1} von ${n}`), zeigeAufgabe(a, {
    kopf: `Spielbericht: ${a.titel}`, hinweis: `Reporter-Sterne: ${sterne}`, knopfText: 'Eintragen',
    fertig: (x) => {
      const ok = istRichtig(a, x), runde = spiel.gespielteRunden(s), saison = l.art === 'saison';
      const fertig = spiel.berichtAntwort(s, ok);
      sichere();
      ton(ok ? 'stern' : 'daneben');
      const weiter = () => (fertig ? abschluss(l, saison ? runde : null) : berichtseite());
      if (ok) { weiter(); return; }
      // Nach dem letzten Eintrag ist das Spiel verbucht, die Anzeige braucht noch die Daten dieses Spiels
      const kopf = h('header', { class: 'anzeige' }, h('span', {}), h('div', { class: 'spielstand' }, h('span', {}, 'Spielbericht')), h('span', { class: 'phase' }, `${l.sterne} von ${n} Sternen`));
      zeige('spiel', kopf, h('div', { class: 'folge karte' }, h('h1', {}, 'Korrektur'), zeigeLoesung(a.loesung), knopf('Weiter', weiter, 'knopf haupt riesig')));
    },
  }));
}

function abschluss(l: spiel.Lauf, runde: number | null) {
  spielzeit(false);
  const s = stand!;
  const partien = runde === null ? [] : s.partien.filter((p) => p.runde === runde);
  zeige('kabine', h('header', { class: 'leiste' }, h('span', { class: 'wappen' }, `Endstand ${team(l.heim ? 0 : l.gegner)} ${zwischenstand(l)} ${team(l.heim ? l.gegner : 0)}`), h('nav', {}, knopf('Zur Kabine', kabine, 'knopf hell'))),
    h('div', { class: 'kabinenplan' },
      h('div', { class: 'karte' }, h('h2', {}, runde === null ? 'Freundschaftsspiel' : `Ergebnisse, Spieltag ${runde + 1}`), partien.length ? partienliste(partien) : h('p', {}, `Endstand ${zwischenstand(l)}`), h('p', { class: 'sterne' }, `Reporter-Sterne: ${l.sterne ? '★'.repeat(l.sterne) : 'keine'}`), h('p', { class: 'klein' }, `Spielzeit: ${zeit(l.sekunden)}`)),
      h('div', { class: 'karte' }, h('h2', {}, 'Tabelle'), tabellenbild(true))));
}

/* ---------- Tabellen und Statistikbuch ---------- */

const zeit = (s: number) => `${Math.floor(s / 60)} min ${Math.round(s) % 60} s`;
const partienliste = (p: Partie[]) => h('ul', { class: 'partien' }, p.map((x) => h('li', { class: x.heim === 0 || x.gast === 0 ? 'eigene' : '' }, h('span', {}, team(x.heim)), h('strong', {}, `${x.th} : ${x.tg}`), h('span', {}, team(x.gast)))));

function tabellenbild(kurz: boolean) {
  const t = tabelle(stand!.partien);
  const spalten: [string, string, (x: (typeof t)[number]) => string | number][] = kurz
    ? [['Sp', 'Spiele', (x) => x.spiele], ['Diff', 'Tordifferenz', (x) => mitVorzeichen(x.diff)], ['Pkt', 'Punkte', (x) => x.punkte]]
    : [['Sp', 'Spiele', (x) => x.spiele], ['S', 'Siege', (x) => x.s], ['U', 'Unentschieden', (x) => x.u], ['N', 'Niederlagen', (x) => x.n], ['Tore', 'Tore', (x) => x.tore], ['Geg.', 'Gegentore', (x) => x.gegentore], ['Diff', 'Tordifferenz', (x) => mitVorzeichen(x.diff)], ['Pkt', 'Punkte', (x) => x.punkte]];
  return tafel(['', 'Verein', ...spalten.map((s) => s[0])], t.map((x, i) => ({ eigen: x.team === 0, zellen: [i + 1, team(x.team), ...spalten.map((s) => s[2](x))] })), spalten.map((s) => s[1]));
}

function tafel(kopf: (string | number)[], zeilen: { eigen?: boolean; zellen: (string | number)[] }[], lang: string[] = []) {
  return h('div', { class: 'tafelbox' }, h('table', { class: 'tafel' }, h('thead', {}, h('tr', {}, kopf.map((k, i) => h('th', { scope: 'col', title: lang[i - 2] }, k)))),
    h('tbody', {}, zeilen.map((z) => h('tr', { class: z.eigen ? 'eigen' : '' }, z.zellen.map((c) => h('td', { class: typeof c === 'number' || /^[+−]?\d/.test(c) ? 'zahl' : '' }, c)))))));
}

const REITER = ['Tabelle', 'Ergebnisse', 'Torschützen', 'Zuschauer', 'Schüsse', 'Aufgaben', 'Rekorde'] as const;
function statistik(reiter: (typeof REITER)[number] = 'Tabelle') {
  const s = stand!;
  zeige('statistik', leiste('Statistikbuch'), h('div', { class: 'reiter', role: 'tablist' }, REITER.map((r) => knopf(r, () => statistik(r), 'reiterknopf' + (r === reiter ? ' an' : ''), { role: 'tab', 'aria-selected': r === reiter }))),
    h('section', { class: 'karte' }, inhalt()));

  function inhalt() {
    const leer = (t: string) => h('p', { class: 'leer' }, t);
    const q = (x: spiel.Quote | undefined) => { const y = x ?? { versuche: 0, treffer: 0, nachschuss: 0 }; return [y.versuche, y.treffer, y.nachschuss, y.versuche ? `${y.treffer + y.nachschuss} von ${y.versuche}` : '–']; };
    switch (reiter) {
      case 'Tabelle': return [h('h2', {}, `Saison ${s.saison}`), tabellenbild(false)];
      case 'Ergebnisse': {
        const gespielt = spiel.gespielteRunden(s);
        return h('div', { class: 'runden' }, spielplan(s.saisonStart).map((r, i) => h('div', {}, h('h3', {}, `Spieltag ${i + 1}`), i < gespielt ? partienliste(s.partien.filter((p) => p.runde === i))
          : h('ul', { class: 'partien offen' }, r.map(([a, b]) => h('li', { class: a === 0 || b === 0 ? 'eigene' : '' }, h('span', {}, team(a)), h('strong', {}, '– : –'), h('span', {}, team(b))))))));
      }
      case 'Torschützen': {
        const alle = s.schuetzen.flatMap((v, i) => v.map((n, k) => ({ team: i, name: s.vereine[i].spieler[k], n }))).sort((a, b) => b.n - a.n);
        const platz = (l: typeof alle) => l.map((x) => ({ eigen: x.team === 0, zellen: [l.findIndex((y) => y.n === x.n) + 1, x.name, team(x.team), x.n] }));
        return h('div', { class: 'zwei' }, h('div', {}, h('h2', {}, 'Dein Team'), tafel(['', 'Name', 'Verein', 'Tore'], platz(alle.filter((x) => x.team === 0)))), h('div', {}, h('h2', {}, 'Liga'), alle[0].n ? tafel(['', 'Name', 'Verein', 'Tore'], platz(alle.filter((x) => x.n).slice(0, 10))) : leer('Noch kein Tor in dieser Saison.')));
      }
      case 'Zuschauer': {
        const h_ = s.partien.filter((p) => p.heim === 0);
        if (!h_.length) return leer('Nach dem ersten Heimspiel stehen hier die Zuschauerzahlen.');
        const z = h_.map((p) => p.zuschauer!);
        return h('div', { class: 'zwei' }, tafel(['Spieltag', 'Gegner', 'Zuschauer'], h_.map((p) => ({ zellen: [p.runde + 1, team(p.gast), f(p.zuschauer!)] }))),
          kennzahlen([['Höchste Zahl', f(Math.max(...z))], ['Niedrigste Zahl', f(Math.min(...z))], ['Saisonsumme', f(z.reduce((a, b) => a + b, 0))]]));
      }
      case 'Schüsse': return tafel(['Schussart', 'Versuche', 'Direkt', 'Nachschuss', 'Tore'], [['Elfmeter', 'elfer'], ['Weitschuss', 'weit']].map(([n, k]) => ({ zellen: [n, ...q(s.schuesse[k as Schuss])] })));
      case 'Aufgaben': return h('div', { class: 'zwei' }, [['Torchancen', CHANCEN_TYPEN], ['Papieraufgaben', PAPIER_TYPEN]].map(([t, l]) => h('div', {}, h('h2', {}, t as string), tafel(['Aufgabe', 'Direkt', 'Im 2. Versuch', 'Richtig'], (l as readonly (keyof typeof TYP_NAMEN)[]).map((k) => { const x = q(s.quoten[k]); return { zellen: [TYP_NAMEN[k], x[1], x[2], x[3]] }; })))));
      case 'Rekorde': return [kennzahlen([
        ['Höchster Sieg', s.hoechsterSieg ? `${s.hoechsterSieg.tore} : ${s.hoechsterSieg.gegentore}` : '–', s.hoechsterSieg ? `gegen ${s.hoechsterSieg.gegner}` : ''],
        ['Längste Serie ohne Fehler', String(s.besteSerie), `aktuell ${s.serie}`], ['Reporter-Sterne', String(s.sterne)], ['Freundschaftsspiele', String(s.freundschaften)],
        ['Schnellstes Ligaspiel', (() => { const d = s.partien.flatMap((p) => (p.dauer ? [p.dauer] : [])); return d.length ? zeit(Math.min(...d)) : '–'; })(), 'in dieser Saison']]),
        s.archiv.length ? [h('h2', {}, 'Frühere Saisonen'), tafel(['Saison', 'Platz', 'Punkte', 'Tore', 'Gegentore'], s.archiv.map((a) => ({ zellen: [a.saison, a.platz, a.punkte, a.tore, a.gegentore] })))] : null];
    }
  }
}
const kennzahlen = (l: [string, string, string?][]) => h('dl', { class: 'kennzahlen' }, l.map(([n, w, u]) => h('div', {}, h('dt', {}, n), h('dd', {}, w), u ? h('small', {}, u) : null)));

/* ---------- Einstellungen ---------- */

function einstellungen() {
  const s = stand!;
  const eingabe = (wert: string, max: number, setze: (v: string) => void, label: string) => h('input', { value: wert, maxlength: max, autocomplete: 'off', 'aria-label': label, onchange: (e: Event) => { const v = (e.target as HTMLInputElement).value.trim(); if (v) { setze(v); sichere(); } else (e.target as HTMLInputElement).value = wert; } });
  let sicher = false;
  const zurueck = h('div', { class: 'zeile links' });
  const maleZurueck = () => zurueck.replaceChildren(...(sicher
    ? [h('p', {}, 'Wirklich alles löschen? Auch das Statistikbuch ist dann weg.'), knopf('Ja, alles löschen', () => { loesche(); stand = null; einrichten(); }, 'knopf rot'), knopf('Abbrechen', () => { sicher = false; maleZurueck(); })]
    : [knopf('Saison neu starten', () => { const nr = s.saison, fertig = spiel.saisonFertig(s); spiel.neueSaison(s, neuerStartwert()); if (!fertig) s.saison = nr; sichere(); kabine(); }), knopf('Alles löschen', () => { sicher = true; maleZurueck(); })]));
  maleZurueck();
  zeige('einstellungen', leiste('Einstellungen'), h('div', { class: 'karte formular' },
    h('div', { class: 'zeile links' }, h('span', {}, 'Töne'), knopf(s.ton ? 'Ein' : 'Aus', () => { s.ton = !s.ton; sichere(); einstellungen(); if (s.ton) ton('stern'); }, 'chip gross' + (s.ton ? ' an' : ''), { 'aria-pressed': s.ton }),
      h('span', { class: 'farbtitel' }, 'Trikotfarbe'), h('div', { class: 'farben' }, FARBEN.map(([n, w]) => knopf('', () => { s.farbe = w; sichere(); einstellungen(); }, 'farbe' + (w === s.farbe ? ' an' : ''), { style: `--f:${w}`, 'aria-label': n, 'aria-pressed': w === s.farbe })))),
    h('div', { class: 'zwei' },
      h('div', {}, h('h2', {}, 'Dein Team'), eingabe(s.vereine[0].name, 22, (v) => { s.vereine[0].name = v; }, 'Vereinsname'), h('div', { class: 'namen' }, s.vereine[0].spieler.map((n, i) => eingabe(n, 16, (v) => { s.vereine[0].spieler[i] = v; }, `Spieler ${i + 1}`)))),
      h('div', {}, h('h2', {}, 'Andere Vereine'), h('div', { class: 'namen' }, s.vereine.slice(1).map((v, i) => eingabe(v.name, 22, (x) => { v.name = x; }, GEGNER_VORLAGE[i].name))))),
    h('h2', {}, 'Neu anfangen'), zurueck));
}

if (stand) kabine(); else einrichten();
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol.startsWith('http')) void navigator.serviceWorker.register('./sw.js').catch(() => undefined);
