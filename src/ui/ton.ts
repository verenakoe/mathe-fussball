let ctx: AudioContext | null = null;
let an = true;
export const tonAn = (x: boolean) => { an = x; };

function klang(freq: number, start: number, dauer: number, art: OscillatorType = 'triangle', laut = 0.12) {
  const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + start;
  o.type = art; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(laut, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, t + dauer);
  o.connect(g).connect(ctx!.destination);
  o.start(t); o.stop(t + dauer);
}
function rauschen(dauer: number, laut: number) {
  const n = Math.floor(ctx!.sampleRate * dauer), puffer = ctx!.createBuffer(1, n, ctx!.sampleRate), d = puffer.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / n);
  const q = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain();
  q.buffer = puffer; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.6; g.gain.value = laut;
  q.connect(f).connect(g).connect(ctx!.destination); q.start();
}
export function ton(art: 'tor' | 'daneben' | 'tipp' | 'pfiff' | 'gegentor' | 'stern') {
  if (!an) return;
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
    if (art === 'tor') { rauschen(1.5, 0.5); klang(523, 0, 0.2); klang(659, 0.12, 0.2); klang(784, 0.24, 0.45); }
    if (art === 'daneben') klang(196, 0, 0.3);
    if (art === 'gegentor') { klang(233, 0, 0.25); klang(175, 0.18, 0.4); }
    if (art === 'tipp') klang(880, 0, 0.05, 'sine', 0.05);
    if (art === 'stern') { klang(784, 0, 0.15); klang(1047, 0.1, 0.3); }
    if (art === 'pfiff') { klang(2300, 0, 0.35, 'square', 0.03); klang(2350, 0, 0.35, 'square', 0.03); }
  } catch { /* kein Ton verfügbar */ }
}
