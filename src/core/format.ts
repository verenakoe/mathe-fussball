export const SCHMAL = '\u202f';

/** 10000 wird zu "10 000" mit schmalem Abstand. */
export function f(n: number): string {
  const s = String(Math.abs(n));
  const t = s.length > 3 ? s.slice(0, -3) + SCHMAL + s.slice(-3) : s;
  return n < 0 ? '−' + t : t;
}

/** Für Tordifferenzen: +3, −2, 0. */
export function mitVorzeichen(n: number): string {
  return n > 0 ? '+' + n : n < 0 ? '−' + -n : '0';
}

const EINER = ['', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun'];
const BIS19 = ['zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
const ZEHNER = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];

export function wortUnter100(n: number): string {
  if (n === 0) return '';
  if (n === 1) return 'eins';
  if (n < 10) return EINER[n];
  if (n < 20) return BIS19[n - 10];
  const e = n % 10;
  return (e ? EINER[e] + 'und' : '') + ZEHNER[Math.floor(n / 10)];
}

/** Bausteine des Zahlworts, z. B. 5943: fünftausend, neunhundert, dreiundvierzig. */
export function zahlwortTeile(n: number): string[] {
  const t = Math.floor(n / 1000), h = Math.floor(n / 100) % 10, r = n % 100;
  const teile: string[] = [];
  if (t) teile.push(EINER[t] + 'tausend');
  if (h) teile.push(EINER[h] + 'hundert');
  if (r) teile.push(wortUnter100(r));
  return teile;
}
