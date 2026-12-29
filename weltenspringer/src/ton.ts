/** Kurze, selbst erzeugte Töne. */
let ctx: AudioContext | null = null;
let an = true;
export const tonAn = (x: boolean) => { an = x; };

function klang(von: number, bis: number, start: number, dauer: number, art: OscillatorType, laut: number) {
  const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + start;
  o.type = art;
  o.frequency.setValueAtTime(von, t);
  o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(laut, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dauer);
  o.connect(g).connect(ctx!.destination);
  o.start(t); o.stop(t + dauer);
}
const REIHE = [523, 587, 659, 784, 880, 1047];
let folge = 0, zuletzt = 0;

export type Ton = 'sprung' | 'hopp' | 'tropfen' | 'stern' | 'block' | 'falsch' | 'richtig' | 'wolke' | 'tor' | 'ziel';
export function ton(art: Ton) {
  if (!an) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state !== 'running') void ctx.resume();
    switch (art) {
      case 'sprung': klang(300, 560, 0, 0.13, 'sine', 0.09); break;
      case 'hopp': klang(170, 720, 0, 0.26, 'sine', 0.16); break;
      case 'tropfen': {
        // Rasch gesammelte Tropfen steigen die Tonleiter hoch
        folge = ctx.currentTime - zuletzt < 0.9 ? Math.min(folge + 1, REIHE.length - 1) : 0;
        zuletzt = ctx.currentTime;
        klang(REIHE[folge] * 1.5, REIHE[folge] * 1.52, 0, 0.16, 'sine', 0.09); break;
      }
      case 'stern': [784, 988, 1175, 1568].forEach((f, i) => klang(f, f, i * 0.07, 0.28, 'triangle', 0.1)); break;
      case 'block': klang(210, 150, 0, 0.08, 'triangle', 0.2); klang(740, 740, 0.03, 0.1, 'sine', 0.07); break;
      case 'falsch': klang(260, 200, 0, 0.28, 'triangle', 0.12); break;
      case 'richtig': [523, 659, 784, 1047].forEach((f, i) => klang(f, f, i * 0.09, 0.35, 'triangle', 0.12)); break;
      case 'wolke': klang(620, 330, 0, 0.5, 'sine', 0.07); break;
      case 'tor': klang(400, 1200, 0, 0.5, 'sine', 0.09); break;
      case 'ziel': [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => klang(f, f, i * 0.13, 0.4, 'triangle', 0.12)); break;
    }
  } catch { /* kein Ton verfügbar */ }
}
