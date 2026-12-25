import { f, mitVorzeichen, wortUnter100, zahlwortTeile } from './format';
import { rundungsLoesung, runde } from './torchancen';
import type { Aufgabe, BerichtTyp, Block } from './typen';
import { Zufall } from './zufall';

/** Zahlen des Spiels, aus denen der Spielbericht entsteht. */
export interface BerichtDaten {
  zuschauer: number;
  tore: number;
  gegentore: number;
  /** Saisonwerte vor diesem Spiel. Fehlt bei Freundschaftsspielen. */
  vorher?: { tore: number; gegentore: number; punkte: number };
}

type Roh = Omit<Aufgabe, 'startwert' | 'typ' | 'schuss'>;
const text = (t: string): Block => ({ art: 'text', text: t });
const eine = (wert: number, vorzeichen = false): Pick<Aufgabe, 'eingabe' | 'antwort'> => ({
  eingabe: { art: 'zahlen', felder: [{ vorzeichen }] }, antwort: { art: 'zahlen', werte: [{ wert }] },
});

/** Größere Zahl minus kleinere Zahl, das Vorzeichen kommt aus dem Vergleich. */
function differenz(t: number, g: number): Block[] {
  const gross = Math.max(t, g), klein = Math.min(t, g);
  return [
    { art: 'rechnung', links: `${f(gross)} − ${f(klein)}`, ergebnis: gross - klein },
    text(t > g ? `Mehr Tore als Gegentore: ${mitVorzeichen(t - g)}` : t < g ? `Mehr Gegentore als Tore: ${mitVorzeichen(t - g)}` : 'Gleich viele Tore und Gegentore: 0'),
  ];
}

const punkteFuer = (t: number, g: number) => (t > g ? 3 : t === g ? 1 : 0);

export function berichtAufgabe(typ: BerichtTyp, d: BerichtDaten, z: Zufall): Roh {
  const n = d.zuschauer;
  const v = d.vorher ?? { tore: 0, gegentore: 0, punkte: 0 };
  switch (typ) {
    case 'rundeH':
      return { titel: 'Zuschauerzahl', text: [`${f(n)} Zuschauer waren im Stadion. Runde auf Hunderter.`], ...eine(runde(n, 100)), loesung: rundungsLoesung(n, 100) };
    case 'rundeT':
      return { titel: 'Zuschauerzahl', text: [`${f(n)} Zuschauer waren im Stadion. Runde auf Tausender.`], ...eine(runde(n, 1000)), loesung: rundungsLoesung(n, 1000) };
    case 'differenzSpiel':
      return { titel: 'Tordifferenz', text: [`Tore: ${d.tore}. Gegentore: ${d.gegentore}. Wie groß ist die Tordifferenz dieses Spiels?`], ...eine(d.tore - d.gegentore, true), loesung: differenz(d.tore, d.gegentore) };
    case 'saisonTore':
      return { titel: 'Saisontore', text: [`Bisher hatte dein Team ${v.tore} Tore, heute kommen ${d.tore} dazu. Wie viele Saisontore sind es jetzt?`], ...eine(v.tore + d.tore), loesung: [{ art: 'rechnung', links: `${v.tore} + ${d.tore}`, ergebnis: v.tore + d.tore }] };
    case 'saisonDifferenz': {
      const t = v.tore + d.tore, g = v.gegentore + d.gegentore;
      return { titel: 'Saison-Tordifferenz', text: [`Tore in der Saison: ${t}. Gegentore in der Saison: ${g}. Wie groß ist die neue Tordifferenz?`], ...eine(t - g, true), loesung: differenz(t, g) };
    }
    case 'punkte': {
      const p = punkteFuer(d.tore, d.gegentore);
      const was = p === 3 ? 'einen Sieg' : p === 1 ? 'ein Unentschieden' : 'eine Niederlage';
      return { titel: 'Punkte', text: [`Vor dem Spiel hatte dein Team ${v.punkte} Punkte. Heute gab es ${was}. Wie viele Punkte sind es jetzt?`], ...eine(v.punkte + p), loesung: [text(`Für ${was} gibt es ${p === 1 ? '1 Punkt' : p + ' Punkte'}.`), { art: 'rechnung', links: `${v.punkte} + ${p}`, ergebnis: v.punkte + p }] };
    }
    case 'bStrahl': {
      // Vier Pfeile, einer steht an der richtigen Stelle (auf Zehner genau)
      const von = Math.floor(n / 1000) * 1000;
      const teil = Math.round((n - von) / 10);
      const teile = new Set([teil]);
      while (teile.size < 4) {
        const t = z.zahl(4, 96);
        if ([...teile].every((x) => Math.abs(x - t) >= 12)) teile.add(t);
      }
      const sortiert = [...teile].sort((a, b) => a - b);
      const namen = ['A', 'B', 'C', 'D'];
      return {
        titel: 'Zahlenstrahl', text: [`Welcher Pfeil zeigt ungefähr auf ${f(n)}?`],
        strahl: { von, bis: von + 1000, teile: 100, beschriftet: [von, von + 500, von + 1000], pfeile: sortiert.map((t, i) => ({ teil: t, name: namen[i] })) },
        eingabe: { art: 'wahl', optionen: namen, mehrfach: false }, antwort: { art: 'wahl', idx: [sortiert.indexOf(teil)] },
        loesung: [text(`Von einem langen Strich zum nächsten sind es 100. ${f(n)} liegt zwischen ${f(Math.floor(n / 100) * 100)} und ${f(Math.floor(n / 100) * 100 + 100)}.`), text(`Richtig ist Pfeil ${namen[sortiert.indexOf(teil)]}.`)],
      };
    }
    case 'bNachbarn': {
      const u = Math.floor(n / 100) * 100;
      return {
        titel: 'Nachbarhunderter', text: [`Zwischen welchen Nachbarhundertern liegt ${f(n)}?`],
        eingabe: { art: 'zahlen', felder: [{ label: 'kleiner' }, { label: 'größer' }] }, antwort: { art: 'zahlen', werte: [{ wert: u }, { wert: u + 100 }] },
        loesung: [text(`${f(u)} < ${f(n)} < ${f(u + 100)}`)],
      };
    }
    case 'bStellen': {
      const s = String(n).split('').map(Number);
      return {
        titel: 'Stellenwert', text: [`Zerlege ${f(n)} in Tausender, Hunderter, Zehner und Einer.`],
        eingabe: { art: 'zahlen', felder: ['T', 'H', 'Z', 'E'].map((x) => ({ label: x })) }, antwort: { art: 'zahlen', werte: s.map((wert) => ({ wert })) },
        loesung: [text(`${f(n)} = ${s[0]}T ${s[1]}H ${s[2]}Z ${s[3]}E`)],
      };
    }
    case 'bZahlwort': {
      const richtig = zahlwortTeile(n);
      const t = Math.floor(n / 1000), h = Math.floor(n / 100) % 10, r = n % 100;
      const verdreht = (r % 10) * 10 + Math.floor(r / 10);
      const extra = new Set<string>([
        zahlwortTeile((h || (t % 9) + 1) * 1000)[0], zahlwortTeile(t * 100)[0],
        wortUnter100(verdreht && verdreht !== r ? verdreht : r === 57 ? 75 : 57),
      ]);
      richtig.forEach((x) => extra.delete(x));
      return {
        titel: 'Zahlwort', text: [`Schreibe ${f(n)} als Zahlwort. Tippe die Bausteine in der richtigen Reihenfolge an.`],
        eingabe: { art: 'bausteine', teile: z.mische([...richtig, ...extra]) }, antwort: { art: 'bausteine', wort: richtig.join('') },
        loesung: [text(`${f(n)} heißt ${richtig.join('')}.`)],
      };
    }
  }
}

const WECHSEL: BerichtTyp[] = ['bStrahl', 'bNachbarn', 'bStellen', 'bZahlwort'];

export function berichtTypen(spielNummer: number, saison: boolean): BerichtTyp[] {
  const extra = WECHSEL[spielNummer % WECHSEL.length];
  return saison
    ? ['rundeH', 'rundeT', 'differenzSpiel', 'saisonTore', 'saisonDifferenz', 'punkte', extra]
    : ['rundeH', 'rundeT', 'differenzSpiel', extra];
}
