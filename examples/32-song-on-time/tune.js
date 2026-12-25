// The example's own song, computed here: no file to download, nobody's rights to clear. 48 s at 112 bpm, 24 bars:
// 4 bars of chords alone, kick and bass in, hats and snare in, a bar where everything stops, all of it, an ending.
export const BPM = 112, BARS = 24;
const CHORDS = [[57, 60, 64, 71], [53, 57, 60, 67], [48, 55, 64, 67], [55, 59, 62, 69]];     // Am9 · Fmaj9 · C · G9, two bars each
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

export function renderTune(ctx) {
  const sr = ctx.sampleRate, beat = 60 / BPM, bar = beat * 4, len = Math.round((BARS * bar + 1.5) * sr);
  const buf = ctx.createBuffer(2, len, sr), L = buf.getChannelData(0), R = buf.getChannelData(1);
  let s = 11; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 31 - 1);
  const add = (t, dur, f, pan = 0) => { const a = Math.round(t * sr), n = Math.min(len - a, Math.round(dur * sr)); for (let i = 0; i < n; i++) { const v = f(i / sr); L[a + i] += v * (1 - pan); R[a + i] += v * (1 + pan); } };
  const kick = (t) => add(t, 0.3, (x) => 0.55 * Math.sin(2 * Math.PI * (48 * x + 4.5 * (1 - Math.exp(-x * 38)))) * Math.exp(-x * 14));
  const snare = (t) => add(t, 0.2, (x) => (0.16 * rnd() + 0.14 * Math.sin(2 * Math.PI * 190 * x)) * Math.exp(-x * 20));
  const hat = (t, v, pan) => { let p = 0; add(t, 0.06, (x) => { const n = rnd(), y = n - p; p = n; return v * y * Math.exp(-x * 70); }, pan); };
  for (let b = 0; b < BARS; b++) {
    const T = b * bar, chord = CHORDS[(b >> 1) % 4], gap = b === 13, end = b === BARS - 1, drums = b >= 4 && !gap && !end, full = b >= 8 && !gap && !end;
    if (b % 2 === 0 || gap) chord.forEach((n, i) => { const f = hz(n), d = bar * (end ? 1 : 2);
      add(T, d, (x) => 0.035 * (Math.sin(2 * Math.PI * f * x) + 0.4 * Math.sin(2 * Math.PI * f * 2.003 * x)) * Math.min(1, x * 5) * Math.min(1, (d - x) * 5), (i - 1.5) * 0.4); });
    if (full) for (let i = 0; i < 8; i++) { const f = hz(chord[[0, 2, 1, 3, 2, 1, 3, 2][i]] + 12); add(T + i * beat / 2, 0.4, (x) => 0.05 * Math.sin(2 * Math.PI * f * x + 1.5 * Math.sin(2 * Math.PI * f * 2 * x) * Math.exp(-x * 12)) * Math.exp(-x * 8), i % 2 ? 0.5 : -0.5); }
    for (let i = 0; i < 4; i++) {
      const t = T + i * beat;
      if (drums) { kick(t); const f = hz(chord[0] - 24); add(t + beat / 2, beat * 0.45, (x) => 0.16 * Math.sin(2 * Math.PI * f * x + 0.5 * Math.sin(2 * Math.PI * f * 2 * x)) * Math.exp(-x * 5)); }
      if (full && i % 2) snare(t);
      if (full) { hat(t, 0.05, 0.3); hat(t + beat / 2, 0.09, -0.3); }
    }
  }
  return buf;
}
