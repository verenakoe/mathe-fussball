import '@fontsource/andika/latin-400.css';
import '@fontsource/andika/latin-700.css';
import '@fontsource/grandstander/latin-700.css';
import '@fontsource/grandstander/latin-800.css';
import './style.css';
import { f as zahl } from '../../src/core/format';
import type { Aufgabe, Block } from '../../src/core/typen';
import { h, knopf, svg } from '../../src/ui/dom';
import { zeichneRaster } from '../../src/ui/raster';
import { BODEN, GEHEIM, LEVELS, RAEUME, RAUM_BREITE, TASTEN, TASTE_Y, WELT_IDS, raumBei, wahlBloecke, ziffernBloecke, type Bloecke, type WeltId } from './level';
import { DT, neueFigur, schritt, type Ereignis, type Steuerung } from './physik';
import { Rechnung, WELTEN, aufgabeFuer } from './raum';
import { gesamtBuch, hatBegonnen, lade, mitLauf, neuerLauf, speichere, sterneGesamt, sterneVon, zeileVon, type Lauf } from './stand';
import { ton, tonAn } from './ton';
import { Maler, type Funke, type RaumBild, type Szene } from './zeichnen';

const stand = lade();
tonAn(stand.ton);
let welt: WeltId = WELT_IDS.find((w) => hatBegonnen(stand.laeufe[w]) && !stand.laeufe[w]!.fertig) ?? 'tinte';
let L = LEVELS[welt];
let lauf: Lauf = (stand.laeufe[welt] ??= neuerLauf(welt));

const leinwand = h('canvas', { 'aria-label': 'Spielfeld' });
const maler = new Maler(leinwand);
const heft = h('section', { class: 'heft-tafel', hidden: true });
const anzeige = h('div', { class: 'anzeige' });
const blende = h('div', { class: 'blende' });
const pad = h('div', { class: 'pad', 'aria-hidden': 'true' }, h('span', { class: 'pfeil l' }, pfeil()), h('span', { class: 'pfeil r' }, pfeil()));
const sprungKnopf = h('div', { class: 'sprung', 'aria-hidden': 'true' }, pfeil());
document.getElementById('app')!.append(leinwand, pad, sprungKnopf, anzeige, heft, blende);

function pfeil() { return svg('svg', { viewBox: '0 0 24 24' }, svg('path', { d: 'M15 4 7 12l8 8' })); }
const bild_ = (art: 'stern' | 'tropfen') => svg('svg', { viewBox: '0 0 24 24', class: 'bild ' + art }, svg('path', { d: art === 'stern' ? 'M12 2l3 6.6 7.1.8-5.3 4.9 1.5 7.1L12 17.8 5.7 21.4l1.5-7.1L1.9 9.4 9 8.6z' : 'M12 2c2 4.5 7 8 7 13a7 7 0 01-14 0c0-5 5-8.500 7-13z' }));

/* ---------- Zustand ---------- */

let figur = neueFigur(lauf.x, lauf.y);
let zeit = 0, kamera = figur.x, quetsch = 0, quetschTempo = 0;
let tropfen = new Set(lauf.tropfen), sterne = new Set(lauf.sterne);
/** Sekunden seit dem Lösen, 99 = schon lange. */
let geloest: (number | null)[] = lauf.ergebnisse.map((e) => (e ? 99 : null));
const rechnungen = new Map<number, Rechnung>();
let raum = -1, gezeigt = false, meldung = '', richtigBis = 0;
const stoss: number[] = Array(16).fill(0);
let gewackelt: number[] = L.kleckse.map(() => 9);
const funken: Funke[] = [];
let pause = true, jubel = false, ungespeichert = false;
const st: Steuerung = { links: false, rechts: false, sprung: false, sprungNeu: false };

function sichere() {
  lauf.tropfen = [...tropfen]; lauf.sterne = [...sterne];
  lauf.x = figur.sicherX; lauf.y = figur.sicherY;
  stand.laeufe[welt] = lauf; speichere(stand); ungespeichert = false;
}

function streue(x: number, y: number, n: number, art: Funke['art'], farben: string[], kraft = 5) {
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 6.28, k = kraft * (0.4 + Math.random() * 0.6);
    funken.push({ x, y, vx: Math.cos(w) * k, vy: Math.sin(w) * k - (art === 'staub' ? 0 : kraft * 0.5), t: 0, dauer: art === 'schnipsel' ? 2.2 : 0.45 + Math.random() * 0.3, g: art === 'staub' ? 0 : art === 'schnipsel' ? 7 : 16, farbe: farben[i % farben.length], art });
  }
}
const BUNT = ['#ff7352', '#ffac14', '#2fbd73', '#12abc4', '#3f7cf5', '#9258ee', '#f54d98'];

/* ---------- Rechenraum ---------- */

function rechnung(k: number): Rechnung {
  let r = rechnungen.get(k);
  if (!r) { r = new Rechnung(aufgabeFuer(welt, lauf.startwert, k)); rechnungen.set(k, r); }
  return r;
}
/** Wo die Blöcke eines Raums hängen: zwölf Ziffernblöcke oder eine Wolke je Teilstrich. */
function bloecke(k: number): Bloecke {
  const w = rechnung(k).wolken;
  return w ? wahlBloecke(L.raeume[k], w.n) : ziffernBloecke(L.raeume[k]);
}
function bild(k: number): RaumBild {
  const r = rechnung(k), w = r.wolken;
  return { ...bloecke(k), wolken: w && { marken: w.marken, falsch: r.falsch, richtig: geloest[k] !== null || (k === raum && gezeigt) ? w.richtig : null } };
}
function skizze(s: NonNullable<Aufgabe['skizze']>) {
  const quadrat = s.oben === s.seite, b = quadrat ? 96 : 170, x = 60, y = 8, hoehe = 84;
  return svg('svg', { viewBox: '0 0 330 122', class: 'skizze', role: 'img', 'aria-label': `Skizze: ${s.oben} und ${s.seite}` },
    svg('path', { d: `M${x} ${y}V${y + hoehe}H${x + b}V${y}` + (s.offen ? '' : 'Z'), class: 'rand' }),
    s.offen ? svg('path', { d: `M${x} ${y}H${x + b}`, class: 'offen' }) : null,
    s.offen ? svg('text', { x: x + b / 2, y: y + 22 }, 'Mauer') : null,
    svg('text', { x: x + b / 2, y: y + hoehe + 24 }, s.oben), svg('text', { x: x + b + 10, y: y + hoehe / 2 + 7, class: 'links' }, s.seite));
}

function zeigeLoesung(bloecke: Block[]) {
  return h('div', { class: 'loesung' }, bloecke.map((b) => {
    if (b.art === 'text') return h('p', {}, b.text);
    if (b.art === 'rechnung') return h('p', { class: 'rechenzeile' }, b.vor ? b.vor + ' ' : '', `${b.links} = `, h('strong', {}, zahl(b.ergebnis)), b.einheit ? ' ' + b.einheit : '');
    return zeichneRaster(b.raster, { markiert: b.markiert, klein: true });
  }));
}

function maleHeft() {
  const sichtbar = raum >= 0 && (geloest[raum] === null || zeit < richtigBis);
  heft.hidden = !sichtbar;
  if (!sichtbar) return;
  const r = rechnung(raum), a = r.aufgabe, e = a.eingabe;
  // Über den Wolken steht der Zahlenstrahl, er muss frei bleiben
  const platz = (TASTE_Y - (r.wolken ? 1.75 : 0) - maler.oben) * maler.s - 16;
  heft.style.maxHeight = `${platz}px`;
  const reihen = (a.raster?.reihen ?? 0) + 1;
  heft.style.setProperty('--k', `${Math.max(20, Math.min(52, (platz - 96) / reihen))}px`);
  const art = WELTEN[welt].raeume[raum][0], name = WELTEN[welt].arten.find((x) => x[0] === art)![1];
  const kopf = raum === GEHEIM ? `Versteckter Raum: ${name}` : e.art === 'klecks' ? `Raum ${raum + 1} von ${RAEUME}: Welche Ziffern hat die Tinte verdeckt?` : `Raum ${raum + 1} von ${RAEUME}: ${name}`;
  if (geloest[raum] !== null) {
    heft.replaceChildren(h('p', { class: 'kopf' }, kopf), h('p', { class: 'gross gut' }, 'Richtig!'), h('p', { class: 'hinweis' }, raum === GEHEIM ? 'Ein Extrastern für dich. Durch den Strudel kommst du zurück.' : 'Der Weg ist frei. Die Farbe ist zurück.'));
    return;
  }
  if (gezeigt) {
    heft.replaceChildren(h('p', { class: 'kopf' }, r.wolken ? 'Die richtige Wolke ist jetzt grün' : 'So geht der Rechenweg'), zeigeLoesung(a.loesung), knopf('Weiter', weiter, 'knopf'));
    return;
  }
  const teile: (Node | string)[] = [h('p', { class: 'kopf' }, kopf)];
  let hinweis: string;
  if (a.raster && e.art === 'klecks') {
    const k = e.kleckse;
    teile.push(zeichneRaster(a.raster, { kleckse: new Map(k.map((z, i) => [z, r.eingaben[i]])), gewaehlt: k[r.aktiv], tippe: (z) => { r.aktiv = k.indexOf(z); ton('block'); maleHeft(); } }));
    hinweis = 'Spring von unten gegen eine Ziffer. Der gelb umrandete Klecks bekommt sie. OK prüft.';
  } else if (r.wolken) {
    teile.push(...a.text.map((t) => h('p', { class: 'angabe' }, t)));
    hinweis = 'Die gelb umrandete Wolke ist genau über dir.';
  } else {
    const einheit = e.art === 'zahlen' ? e.felder[0].nach : undefined;
    const angabe = h('div', { class: 'angaben' }, a.text.map((t) => h('p', { class: 'angabe' + (a.text.join('').length < 22 ? ' riesig' : '') }, t)));
    teile.push(a.skizze ? h('div', { class: 'mitskizze' }, angabe, skizze(a.skizze)) : angabe,
      h('p', { class: 'eingabe' }, h('span', { class: 'zahlfeld' }, r.eingaben[0] ? zahl(Number(r.eingaben[0])) : '\u00a0'), einheit ? h('span', { class: 'einheit' }, einheit) : null));
    hinweis = 'Spring von unten gegen die Ziffern. OK prüft.' + (a.papier ? ' Papier ist erlaubt.' : '');
  }
  teile.push(h('p', { class: 'hinweis' + (meldung ? ' wichtig' : ''), role: 'status' }, meldung || hinweis));
  heft.replaceChildren(...teile);
}

function loese(k: number, wie: 'richtig' | 'zeigen') {
  lauf.ergebnisse[k] = rechnung(k).ergebnis(wie);
  geloest[k] = 0; gezeigt = false; meldung = '';
  if (wie === 'richtig') { richtigBis = zeit + 2.2; ton('richtig'); streue(figur.x, figur.y - 3, 46, 'schnipsel', BUNT, 9); } else ton('tor');
  sichere(); maleAnzeige(); maleHeft();
}
function weiter() { if (raum >= 0 && gezeigt) loese(raum, 'zeigen'); }

function taste(n: number) {
  if (raum < 0 || geloest[raum] !== null) return;
  stoss[n] = 0.001;
  const r = rechnung(raum);
  if (gezeigt) { if (!r.wolken && TASTEN[n] === 'ok') weiter(); return; }
  const folge = r.wolken ? r.waehle(n) : r.druecke(TASTEN[n]);
  ton(folge === 'nochmal' || folge === 'unvollstaendig' ? 'falsch' : 'block');
  if (folge === 'richtig') return loese(raum, 'richtig');
  if (folge === 'zeigen') { gezeigt = true; meldung = ''; }
  else if (folge === 'nochmal') meldung = r.wolken ? 'Das war nicht die richtige Wolke. Schau noch einmal genau, du hast einen zweiten Versuch.' : 'Das stimmt noch nicht. Rechne in Ruhe nach, du hast einen zweiten Versuch.';
  else if (folge === 'unvollstaendig') meldung = r.aufgabe.eingabe.art === 'klecks' ? 'Unter einem Klecks fehlt noch eine Ziffer.' : 'Gib zuerst eine Zahl ein.';
  else if (folge === 'eingabe') meldung = '';
  maleHeft();
}

/* ---------- Anzeige und Tafeln ---------- */

function maleAnzeige() {
  anzeige.replaceChildren(
    h('span', { class: 'wert' }, bild_('stern'), `${sterneVon(lauf)} von ${sterneGesamt(welt)}`),
    h('span', { class: 'wert' }, bild_('tropfen'), `${tropfen.size}`),
    knopf('Welten', () => { sichere(); zeigeKarte(); }, 'klein'),
    knopf('Buch', () => zeigeBuch(), 'klein'),
  );
}
const minuten = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')} min`;

function tafel(titel: string, ...inhalt: (Node | string | null)[]) {
  pause = true; st.links = st.rechts = st.sprung = false;
  blende.replaceChildren(h('div', { class: 'tafel' }, h('h1', {}, titel), ...inhalt));
  blende.classList.add('offen');
}
function zu() { blende.classList.remove('offen'); blende.replaceChildren(); pause = false; }

/** Lädt eine Welt mit ihrem gespeicherten Durchgang. Ein fertiger Durchgang wandert ins Buch, dann beginnt ein neuer. */
function betrete(w: WeltId) {
  welt = w; L = LEVELS[w];
  let l = stand.laeufe[w];
  if (l?.fertig) { stand.buch = mitLauf(stand.buch, w, l); l = undefined; }
  lauf = l ?? neuerLauf(w);
  figur = neueFigur(lauf.x, lauf.y);
  tropfen = new Set(lauf.tropfen); sterne = new Set(lauf.sterne); geloest = lauf.ergebnisse.map((e) => (e ? 99 : null));
  gewackelt = L.kleckse.map(() => 9);
  rechnungen.clear(); raum = -1; gezeigt = false; meldung = ''; richtigBis = 0; jubel = false; funken.length = 0;
  kamera = zielKamera();
  sichere(); maleAnzeige(); maleHeft();
}

function zeigeKarte() {
  const b = gesamtBuch(stand);
  const karten = WELT_IDS.map((w, i) => {
    const l = stand.laeufe[w], laeuft = hatBegonnen(l) && !l!.fertig, rekord = b.welten[w];
    const zustand = laeuft ? `Läuft: ${sterneVon(l!)} von ${sterneGesamt(w)} Sternen` : rekord.runden ? `Beste Runde: ${rekord.sterne} von ${sterneGesamt(w)} Sternen` : 'Noch nicht gespielt';
    return h('button', { type: 'button', class: `weltkarte ${w}`, onclick: () => { ton('tropfen'); if (w !== welt || lauf.fertig) betrete(w); zu(); } },
      h('span', { class: 'nr' }, `Welt ${i + 1}`), h('strong', {}, WELTEN[w].name), h('span', { class: 'stoff' }, WELTEN[w].stoff), h('span', { class: 'zustand' }, zustand));
  });
  tafel('Weltenspringer',
    h('div', { class: 'welten' }, karten),
    h('ul', { class: 'regeln' },
      h('li', {}, 'Links unten läufst du, rechts unten springst du. Lang drücken springt höher.'),
      h('li', {}, 'Fällst du hinunter, trägt dich eine Wolke zurück.'),
      h('li', {}, 'Im Rechenraum springst du von unten gegen die Blöcke. Papier ist erlaubt.')),
    h('div', { class: 'reihe' }, knopf('Statistikbuch', () => zeigeBuch(zeigeKarte), 'knopf zweit')));
}

function zeigeBuch(zurueck: () => void = zu) {
  const b = gesamtBuch(stand);
  const zeilen = WELT_IDS.flatMap((w) => [
    h('tr', { class: 'gruppe' }, h('th', { colspan: 6 }, WELTEN[w].name)),
    ...WELTEN[w].arten.map(([art, name]) => {
      const z = zeileVon(b, art), n = z.erster + z.zweiter + z.gezeigt;
      return h('tr', {}, h('th', {}, name), h('td', {}, n), h('td', {}, z.erster), h('td', {}, z.zweiter), h('td', {}, z.gezeigt), h('td', {}, n ? `${Math.round((100 * z.erster) / n)} %` : '–'));
    }),
  ]);
  const wert = (name: string, w: string | number) => h('div', { class: 'kennzahl' }, h('strong', {}, w), h('span', {}, name));
  let sicher = false;
  const neu = knopf(`Neue Runde: ${WELTEN[welt].name}`, () => {
    if (!sicher && !lauf.fertig) { sicher = true; neu.textContent = 'Wirklich? Diese Runde beginnt von vorn'; return; }
    neueRunde();
  }, 'knopf zweit');
  tafel('Statistikbuch',
    h('div', { class: 'scroll' }, h('table', {}, h('thead', {}, h('tr', {}, ['Aufgabenart', 'Aufgaben', '1. Versuch', '2. Versuch', 'Rechenweg gezeigt', 'Quote 1. Versuch'].map((t) => h('th', {}, t)))), h('tbody', {}, zeilen))),
    h('div', { class: 'kennzahlen' },
      WELT_IDS.map((w) => wert(`${WELTEN[w].name}: Sterne in der besten Runde, ${b.welten[w].runden} ${b.welten[w].runden === 1 ? 'fertige Runde' : 'fertige Runden'}`, `${b.welten[w].sterne} von ${sterneGesamt(w)}`)),
      wert('Tropfen gesamt', zahl(b.tropfen)), wert('Sprünge', zahl(b.spruenge)), wert('gelaufene Kästchen', zahl(Math.round(b.kaestchen))), wert('Wolkenfahrten', zahl(b.wolken))),
    h('div', { class: 'reihe' }, knopf('Zurück', zurueck, 'knopf'), zurueck === zu ? neu : null,
      knopf(stand.ton ? 'Ton aus' : 'Ton ein', () => { stand.ton = !stand.ton; tonAn(stand.ton); speichere(stand); zeigeBuch(zurueck); }, 'knopf zweit')));
}

function zeigeZiel() {
  const selbst = lauf.ergebnisse.filter((e) => e && e !== 'gezeigt').length, erster = lauf.ergebnisse.filter((e) => e === 'erster').length;
  const geheim = lauf.ergebnisse[GEHEIM];
  tafel(`${WELTEN[welt].name} geschafft!`,
    h('div', { class: 'kennzahlen' },
      h('div', { class: 'kennzahl' }, h('strong', {}, `${sterneVon(lauf)} von ${sterneGesamt(welt)}`), h('span', {}, 'Sterne')),
      h('div', { class: 'kennzahl' }, h('strong', {}, `${tropfen.size} von ${L.tropfen.length}`), h('span', {}, 'Tropfen')),
      h('div', { class: 'kennzahl' }, h('strong', {}, `${selbst} von ${RAEUME + 1}`), h('span', {}, `Aufgaben selbst gelöst, ${erster} beim 1. Versuch`)),
      h('div', { class: 'kennzahl' }, h('strong', {}, minuten(lauf.sekunden)), h('span', {}, `${lauf.spruenge} Sprünge, ${lauf.wolken} Wolkenfahrten`))),
    h('p', {}, geheim ? 'Du hast auch den versteckten Raum gefunden.' : 'Irgendwo in dieser Welt gibt es noch einen versteckten Raum mit einer Extra-Aufgabe.'),
    h('div', { class: 'reihe' }, knopf('Zu den Welten', zeigeKarte, 'knopf'), knopf('Neue Runde mit neuen Aufgaben', neueRunde, 'knopf zweit'), knopf('Statistikbuch', () => zeigeBuch(zeigeZiel), 'knopf zweit')));
}

function neueRunde() {
  stand.buch = mitLauf(stand.buch, welt, lauf);
  delete stand.laeufe[welt];
  betrete(welt); zu();
}

/* ---------- Ablauf ---------- */

function ereignis(e: Ereignis) {
  switch (e.art) {
    case 'sprung': lauf.spruenge++; quetschTempo = -3.2; ton('sprung'); streue(figur.x, figur.y, 4, 'staub', ['#fff'], 1.2); break;
    case 'landung': if (e.wucht > 5) { quetschTempo = Math.min(4.5, e.wucht * 0.26); streue(figur.x, figur.y, 5, 'staub', ['#fff'], 1.6); } break;
    case 'hopp': lauf.hopp++; gewackelt[e.i] = 0; quetschTempo = -4.5; ton('hopp'); streue(figur.x, figur.y, 10, 'punkt', ['#fff', '#ffe07a'], 5); break;
    case 'stoss': taste(e.taste); break;
    case 'wolke': lauf.wolken++; ton('wolke'); streue(figur.x, 12, 14, 'punkt', welt === 'tinte' ? ['#5a49e0', '#a99cff'] : ['#fff', '#dfe9ff'], 6); break;
    case 'abgesetzt': break;
  }
}

function springeZu(x: number, y: number) {
  streue(figur.x, figur.y - 0.7, 18, 'punkt', ['#f5a30a', '#ffe07a'], 5);
  figur = neueFigur(x, y); ton('tor');
  kamera = zielKamera();
  streue(x, y - 0.7, 18, 'punkt', ['#f5a30a', '#ffe07a'], 5);
}

function zielKamera() {
  const halb = maler.breite / 2, k = raumBei(L, figur.x);
  if (k === GEHEIM) return L.raeume[k] + RAUM_BREITE / 2;
  if (k >= 0 && geloest[k] === null) return L.raeume[k] + RAUM_BREITE / 2;
  return Math.max(halb, Math.min(L.ende - halb, figur.x + figur.blick * 1.6));
}

function tick() {
  zeit += DT; lauf.sekunden += DT;
  const vorher = figur.x;
  schritt(L, figur, st, zeit, geloest.map((g) => g !== null), ereignis, bloecke);
  st.sprungNeu = false;
  if (!figur.wolke) lauf.kaestchen += Math.abs(figur.x - vorher);

  const mx = figur.x, my = figur.y - 0.65;
  L.tropfen.forEach((p, i) => { if (!tropfen.has(i) && Math.hypot(p.x - mx, p.y - my) < 0.85) { tropfen.add(i); ton('tropfen'); streue(p.x, p.y, 6, 'punkt', ['#fff', '#12abc4', '#f54d98'], 3.5); ungespeichert = true; maleAnzeige(); } });
  L.sterne.forEach((p, i) => { if (!sterne.has(i) && Math.hypot(p.x - mx, p.y - my) < 0.95) { sterne.add(i); ton('stern'); streue(p.x, p.y, 22, 'punkt', ['#ffd21f', '#fff3a8', '#fff'], 7); lauf.sterne = [...sterne]; ungespeichert = true; maleAnzeige(); } });

  if (figur.boden && geloest[GEHEIM] === null && Math.hypot(L.tor.x - figur.x, L.tor.y - figur.y) < 0.8) springeZu(L.raeume[GEHEIM] + 5.5, BODEN);
  if (figur.boden && Math.abs(L.raeume[GEHEIM] + 1.9 - figur.x) < 0.5 && figur.y === BODEN) springeZu(L.torZurueck.x, L.torZurueck.y);

  const k = raumBei(L, figur.x);
  if (k !== raum) { raum = k; gezeigt = false; meldung = ''; maleHeft(); }
  if (richtigBis && zeit >= richtigBis) { richtigBis = 0; maleHeft(); }
  if (!jubel && figur.boden && figur.x > L.ziel + 0.2 && figur.x < L.ende) {
    jubel = true; lauf.fertig = true; ton('ziel'); sichere();
    for (let i = 0; i < 5; i++) streue(L.ziel + 1.5, BODEN - 4 - i, 26, 'schnipsel', BUNT, 11);
    setTimeout(zeigeZiel, 2600);
  }
  if (jubel) { st.links = st.rechts = false; }
}

function bewege(dt: number) {
  for (let i = 0; i < geloest.length; i++) if (geloest[i] !== null && geloest[i]! < 90) geloest[i]! += dt;
  for (let i = 0; i < stoss.length; i++) if (stoss[i] > 0) { stoss[i] += dt * 5; if (stoss[i] >= 1) stoss[i] = 0; }
  for (let i = 0; i < gewackelt.length; i++) gewackelt[i] += dt;
  quetschTempo += (-quetsch * 260 - quetschTempo * 17) * dt; quetsch += quetschTempo * dt;
  quetsch = Math.max(-0.3, Math.min(0.32, quetsch));
  for (let i = funken.length - 1; i >= 0; i--) {
    const p = funken[i];
    p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.art === 'schnipsel') { p.vx *= 1 - 1.5 * dt; p.vy = Math.min(p.vy, 3.5); }
    if (p.t >= p.dauer) funken.splice(i, 1);
  }
  kamera += (zielKamera() - kamera) * Math.min(1, dt * (raum >= 0 ? 6 : 4.2));
}

let zuletzt = 0, rest = 0, sicherIn = 0;
function bildlauf(jetzt: number) {
  const dt = Math.min(0.1, (jetzt - zuletzt) / 1000 || 0);
  zuletzt = jetzt;
  if (!pause) {
    rest += dt;
    while (rest >= DT) { tick(); rest -= DT; }
    sicherIn -= dt;
    if (ungespeichert && sicherIn <= 0 && figur.boden) { sichere(); sicherIn = 3; }
  }
  bewege(dt);
  const z: Szene = { welt, bild, l: L, t: zeit, figur, x: figur.x, y: figur.y, quetsch, geloest, raum, tropfen, sterne, stoss, gewackelt, funken, jubel };
  maler.zeichne(z, kamera);
  requestAnimationFrame(bildlauf);
}

/* ---------- Eingabe ---------- */

const zeiger = new Map<number, 'pad' | 'sprung'>();
function padRichtung(ev: PointerEvent) {
  const r = pad.getBoundingClientRect(), rechts = ev.clientX > r.left + r.width / 2;
  st.links = !rechts; st.rechts = rechts;
  pad.dataset.an = rechts ? 'r' : 'l';
}
function runter(ev: PointerEvent) {
  if (pause) return;
  ev.preventDefault();
  const r = pad.getBoundingClientRect();
  // Großzügige Zone links unten, alles andere springt
  if (ev.clientX < r.right + 24 && ev.clientY > r.top - 40) { zeiger.set(ev.pointerId, 'pad'); padRichtung(ev); return; }
  zeiger.set(ev.pointerId, 'sprung'); st.sprung = true; st.sprungNeu = true; sprungKnopf.dataset.an = '1';
}
function ziehe(ev: PointerEvent) { if (zeiger.get(ev.pointerId) === 'pad') padRichtung(ev); }
function hoch(ev: PointerEvent) {
  const art = zeiger.get(ev.pointerId);
  zeiger.delete(ev.pointerId);
  const rest = [...zeiger.values()];
  if (art === 'pad' && !rest.includes('pad')) { st.links = st.rechts = false; delete pad.dataset.an; }
  if (art === 'sprung' && !rest.includes('sprung')) { st.sprung = false; delete sprungKnopf.dataset.an; }
}
for (const el of [leinwand, pad, sprungKnopf] as HTMLElement[]) el.addEventListener('pointerdown', runter);
addEventListener('pointermove', ziehe);
addEventListener('pointerup', hoch); addEventListener('pointercancel', hoch);
for (const art of ['contextmenu', 'gesturestart', 'dblclick'] as const) document.addEventListener(art, (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => { if (!(e.target as Element).closest?.('.tafel')) e.preventDefault(); }, { passive: false });

const TASTATUR: Record<string, 'links' | 'rechts' | 'sprung'> = { ArrowLeft: 'links', a: 'links', ArrowRight: 'rechts', d: 'rechts', ArrowUp: 'sprung', w: 'sprung', ' ': 'sprung' };
addEventListener('keydown', (e) => {
  const k = TASTATUR[e.key];
  if (pause) return;
  if (k) { e.preventDefault(); if (k === 'sprung' && !e.repeat) st.sprungNeu = true; st[k] = true; }
  else if (/^\d$/.test(e.key)) taste(Number(e.key));
  else if (e.key === 'Backspace') taste(10);
  else if (e.key === 'Enter') taste(11);
});
addEventListener('keyup', (e) => { const k = TASTATUR[e.key]; if (k) st[k] = false; });
addEventListener('blur', () => { st.links = st.rechts = st.sprung = false; zeiger.clear(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { sichere(); st.links = st.rechts = st.sprung = false; } });
addEventListener('pagehide', sichere);
const passeAn = () => { maler.passeAn(); kamera = zielKamera(); maleHeft(); };
addEventListener('resize', passeAn);

passeAn(); maleAnzeige(); zeigeKarte();
void Promise.all([document.fonts.load('700 40px Andika'), document.fonts.load('800 40px Grandstander')]).catch(() => undefined);
requestAnimationFrame(bildlauf);

if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol.startsWith('http')) void navigator.serviceWorker.register('./sw.js').catch(() => undefined);
// Für Tests im Browser
if (import.meta.env.DEV || location.hash === '#test') Object.assign(window, { spiel: { get figur() { return figur; }, get lauf() { return lauf; }, get L() { return L; }, get welt() { return welt; }, rechnung, bloecke, springeZu, taste, betrete } });
