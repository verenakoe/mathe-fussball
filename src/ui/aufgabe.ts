import type { Antwort, Aufgabe, Block } from '../core/typen';
import { f } from '../core/format';
import { h, knopf, svg } from './dom';
import { zeichneRaster, zeichneStrahl } from './raster';
import { ton } from './ton';

export interface AufgabenOptionen {
  kopf?: string;
  hinweis?: string;
  knopfText?: string;
  formelOk?: boolean;
  formelAntwort?: (richtig: boolean) => void;
  fertig: (a: Antwort) => void;
}

/** Eine Aufgabe: links das Heftblatt, rechts Ziffernblock oder Auswahl. */
export function zeigeAufgabe(a: Aufgabe, o: AufgabenOptionen): HTMLElement {
  const blatt = h('section', { class: 'blatt' });
  const seite = h('aside', { class: 'bedienung' });
  const wurzel = h('div', { class: 'aufgabe' }, blatt, seite);
  const e = a.eingabe;

  let formelOffen = !!a.formel && !o.formelOk;
  let formelMeldung = '';
  let feld = 0;
  const felder = e.art === 'zahlen' ? e.felder.map((x) => ({ text: '', einheit: x.einheiten?.length === 1 ? 0 : undefined as number | undefined, minus: undefined as boolean | undefined })) : [];
  const kleckse = new Map<number, string>(e.art === 'klecks' ? e.kleckse.map((k) => [k, '']) : []);
  let zelle: number | null = e.art === 'klecks' ? e.kleckse[0] : null;
  const wahl = new Set<number>();
  const bau: number[] = [];

  const antwort = (): Antwort | null => {
    switch (e.art) {
      case 'zahlen': {
        const ok = felder.every((x, i) => x.text !== '' && (!e.felder[i].einheiten || x.einheit !== undefined) && (!e.felder[i].vorzeichen || x.minus !== undefined || Number(x.text) === 0));
        return ok ? { art: 'zahlen', werte: felder.map((x) => ({ wert: x.minus && Number(x.text) ? -Number(x.text) : Number(x.text), ...(x.einheit === undefined ? {} : { einheit: x.einheit }) })) } : null;
      }
      case 'klecks': return [...kleckse.values()].every((x) => x !== '') ? { art: 'klecks', ziffern: e.kleckse.map((k) => Number(kleckse.get(k))) } : null;
      case 'var': return zelle === null ? null : { art: 'var', zelle };
      case 'wahl': return wahl.size ? { art: 'wahl', idx: [...wahl].sort((x, y) => x - y) } : null;
      case 'bausteine': return bau.length ? { art: 'bausteine', wort: bau.map((i) => e.teile[i]).join('') } : null;
    }
  };
  const ab = () => { const x = formelOffen ? null : antwort(); if (x) o.fertig(x); };

  const taste = (t: string) => {
    if (formelOffen) return;
    ton('tipp');
    if (e.art === 'zahlen') {
      const x = felder[feld];
      if (t === 'weg') x.text = x.text.slice(0, -1);
      else if (x.text.length < 5) x.text = (x.text === '0' ? '' : x.text) + t;
    } else if (e.art === 'klecks' && zelle !== null) {
      kleckse.set(zelle, t === 'weg' ? '' : t);
      if (t !== 'weg') zelle = e.kleckse.find((k) => kleckse.get(k) === '') ?? zelle;
    }
    male();
  };

  const ziffernblock = () => h('div', { class: 'ziffernblock' },
    ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => knopf(n, () => taste(n), 'taste')),
    knopf('⌫', () => taste('weg'), 'taste neben', { 'aria-label': 'Löschen' }), knopf('0', () => taste('0'), 'taste'),
    knopf('OK', ab, 'taste ok', { disabled: !antwort() }));

  function zahlenfelder(): HTMLElement {
    if (e.art !== 'zahlen') throw new Error();
    return h('div', { class: 'felder' }, e.felder.map((x, i) => {
      const s = felder[i];
      return h('div', { class: 'feld' },
        x.label && h('span', { class: 'label' }, x.label),
        x.vorzeichen && h('span', { class: 'wechsel' }, ['+', '−'].map((v, k) => knopf(v, () => { s.minus = k === 1; male(); }, 'chip' + (s.minus === (k === 1) ? ' an' : ''), { 'aria-pressed': s.minus === (k === 1), 'aria-label': k ? 'minus' : 'plus' }))),
        knopf(s.text ? f(Number(s.text)) : '\u00a0', () => { feld = i; male(); }, 'zahlfeld' + (feld === i ? ' aktiv' : ''), { 'aria-label': `Eingabe ${x.label ?? ''} ${s.text || 'leer'}` }),
        x.nach && h('span', { class: 'einheit' }, x.nach),
        x.einheiten && h('span', { class: 'wechsel' }, x.einheiten.map((u, k) => knopf(u.name, () => { s.einheit = k; feld = i; male(); }, 'chip' + (s.einheit === k ? ' an' : ''), { 'aria-pressed': s.einheit === k }))));
    }));
  }

  function male() {
    blatt.replaceChildren(
      h('p', { class: 'kopfzeile' }, o.kopf ?? a.titel, a.papier || a.formel ? h('span', { class: 'papier' }, 'Papier erlaubt') : null),
      ...a.text.map((t) => h('p', { class: 'angabe' + (a.typ === 'laengen' || a.typ === 'kopf' ? ' gross' : '') }, t)),
    );
    if (a.skizze) blatt.append(skizze(a.skizze));
    if (a.gleichung) blatt.append(h('p', { class: 'gleichung' }, a.gleichung.teile.map((t, i) => h('span', { class: i === a.gleichung!.markiert ? 'markiert' : '' }, t))));
    if (a.strahl) blatt.append(h('div', { class: 'strahlbox' }, zeichneStrahl(a.strahl)));
    if (a.raster) blatt.append(zeichneRaster(a.raster, {
      kleckse: e.art === 'klecks' ? kleckse : undefined, gewaehlt: zelle,
      tippe: (i) => { ton('tipp'); zelle = i; male(); },
    }));
    if (e.art === 'bausteine') blatt.append(h('p', { class: 'zahlwort' + (bau.length ? '' : ' leer') }, bau.map((i) => e.teile[i]).join('') || 'Zahlwort'));
    if (e.art === 'zahlen' && !formelOffen) blatt.append(zahlenfelder());
    if (o.hinweis && !formelMeldung) blatt.append(h('p', { class: 'hinweis', role: 'status' }, o.hinweis));
    if (formelMeldung) blatt.append(h('p', { class: 'hinweis', role: 'status' }, formelMeldung));

    seite.replaceChildren();
    if (formelOffen) {
      seite.append(h('p', { class: 'frage' }, 'Welche Formel passt?'), h('div', { class: 'auswahl' }, a.formel!.optionen.map((t, i) => knopf(t, () => {
        const ok = a.formel!.richtig.includes(i);
        o.formelAntwort?.(ok);
        if (ok) { formelOffen = false; formelMeldung = `Formel passt: ${t}. Rechne auf Papier und gib das Ergebnis ein.`; } else formelMeldung = 'Diese Formel passt nicht. Schau auf die Skizze und wähle neu.';
        male();
      }, 'option'))));
      return;
    }
    if (e.art === 'zahlen' || e.art === 'klecks') { seite.append(ziffernblock()); return; }
    if (e.art === 'var') {
      seite.append(h('p', { class: 'frage' }, zelle === null ? 'Kästchen antippen' : 'Kästchen gewählt'),
        knopf('Hier entsteht der Fehler', ab, 'knopf haupt breit', { disabled: zelle === null }),
        e.keinFehler ? knopf('Kein Fehler', () => o.fertig({ art: 'var', zelle: null }), 'knopf breit') : '');
      return;
    }
    const antippen = (i: number) => {
      ton('tipp');
      if (e.art === 'bausteine') bau.push(i);
      else if (e.art === 'wahl' && e.mehrfach) { if (!wahl.delete(i)) wahl.add(i); } else { wahl.clear(); wahl.add(i); }
      male();
    };
    const liste = e.art === 'wahl' ? e.optionen : e.teile;
    seite.append(
      h('div', { class: 'auswahl' + (e.art === 'wahl' && liste.length > 4 ? ' eng' : '') }, liste.map((t, i) => knopf(t, () => antippen(i), 'option' + (wahl.has(i) ? ' an' : ''), { 'aria-pressed': wahl.has(i), disabled: bau.includes(i) }))),
      e.art === 'bausteine' ? knopf('Letzten Baustein löschen', () => { bau.pop(); male(); }, 'knopf breit', { disabled: !bau.length }) : '',
      knopf(o.knopfText ?? 'Fertig', ab, 'knopf haupt breit', { disabled: !antwort() }));
  }
  male();
  tastatur = (k) => { if (/^\d$/.test(k)) taste(k); else if (k === 'Backspace') taste('weg'); else if (k === 'Enter') ab(); };
  return wurzel;
}

/** Ziffern auf einer angeschlossenen Tastatur gelten auch. */
let tastatur: ((k: string) => void) | null = null;
export const ohneTastatur = () => { tastatur = null; };
document.addEventListener('keydown', (ev) => {
  if (!tastatur || ev.target instanceof HTMLInputElement) return;
  if (ev.key === 'Enter' && ev.target instanceof HTMLButtonElement) return;
  if (/^(\d|Backspace|Enter)$/.test(ev.key)) { ev.preventDefault(); tastatur(ev.key); }
});

function skizze(s: NonNullable<Aufgabe['skizze']>): SVGElement {
  const quadrat = s.oben === s.seite;
  const b = quadrat ? 120 : 200, x = 70, y = 12, hoehe = 112;
  return svg('svg', { viewBox: '0 0 400 160', class: 'skizze', role: 'img', 'aria-label': `Skizze: ${s.oben} und ${s.seite}` },
    svg('path', { d: `M${x} ${y}V${y + hoehe}H${x + b}V${y}` + (s.offen ? '' : 'Z'), class: 'rand' }),
    s.offen ? svg('path', { d: `M${x} ${y}H${x + b}`, class: 'offen' }) : null,
    s.offen ? svg('text', { x: x + b / 2, y: y + 24 }, 'Tribüne') : null,
    svg('text', { x: x + b / 2, y: y + hoehe + 28 }, s.oben), svg('text', { x: x + b + 12, y: y + hoehe / 2 + 7, class: 'links' }, s.seite));
}

export function zeigeLoesung(bloecke: Block[]): HTMLElement {
  return h('div', { class: 'loesung' }, bloecke.map((b) => {
    if (b.art === 'text') return h('p', {}, b.text);
    if (b.art === 'rechnung') return h('p', { class: 'rechenzeile' }, b.vor ? b.vor + ' ' : '', `${b.links} = `, h('strong', {}, f(b.ergebnis)), b.einheit ? ' ' + b.einheit : '');
    return zeichneRaster(b.raster, { markiert: b.markiert, klein: true });
  }));
}
