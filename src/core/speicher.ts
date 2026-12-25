import type { Stand } from './spiel';

const SCHLUESSEL = 'mathe-fussball';

export function lade(): Stand | null {
  try {
    const s = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? 'null') as Stand | null;
    return s?.version === 1 && Array.isArray(s.vereine) ? s : null;
  } catch {
    return null;
  }
}

/** Liefert false, wenn das Gerät nicht speichern kann, z. B. im privaten Modus. */
export function speichere(s: Stand): boolean {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}

export function loesche() {
  try { localStorage.removeItem(SCHLUESSEL); } catch { /* nichts gespeichert */ }
}
