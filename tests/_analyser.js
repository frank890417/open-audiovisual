// A fake AnalyserNode for node: the Web Audio spec's steps (Blackman window, FFT, smoothing over time, dB → bytes) over a
// Float32Array and a clock the test moves. So the analysis can be run at 24, 60 or 144 frames a second over the SAME sound.
import { fftReal } from '../packages/audio/fft.js';

export class FakeAnalyser {
  constructor(ctx) { this.ctx = ctx; this.fftSize = 2048; this.smoothingTimeConstant = 0.8; this.minDecibels = -100; this.maxDecibels = -30; this._prev = null; this._at = -1; }
  get frequencyBinCount() { return this.fftSize / 2; }
  getFloatTimeDomainData(out) {
    const end = Math.floor(this.ctx.currentTime * this.ctx.sampleRate), d = this.ctx.sound;
    for (let i = 0; i < out.length; i++) out[i] = d[end - out.length + i] || 0;
  }
  getByteFrequencyData(out) {
    this._run();
    for (let k = 0; k < out.length; k++) {
      const db = 20 * Math.log10(this._prev[k] || 1e-12);
      out[k] = Math.max(0, Math.min(255, Math.floor(255 / (this.maxDecibels - this.minDecibels) * (db - this.minDecibels))));
    }
  }
  getFloatFrequencyData(out) { this._run(); for (let k = 0; k < out.length; k++) out[k] = 20 * Math.log10(this._prev[k] || 1e-12); }
  _run() {
    const N = this.fftSize, n = N / 2;
    if (!this._prev) { this._prev = new Float64Array(n); this._x = new Float32Array(N); this._re = new Float64Array(N); this._im = new Float64Array(N);
      this._w = Float64Array.from({ length: N }, (_, i) => 0.42 - 0.5 * Math.cos(2 * Math.PI * i / N) + 0.08 * Math.cos(4 * Math.PI * i / N)); }
    if (this._at !== this.ctx.currentTime) {         // one smoothing step per block, as the spec says
      this._at = this.ctx.currentTime;
      this.getFloatTimeDomainData(this._x);
      for (let i = 0; i < N; i++) { this._re[i] = this._x[i] * this._w[i]; this._im[i] = 0; }
      fftReal(this._re, this._im);
      const s = this.smoothingTimeConstant;
      for (let k = 0; k < n; k++) this._prev[k] = s * this._prev[k] + (1 - s) * Math.hypot(this._re[k], this._im[k]) / N;
    }
  }
}

/** Install a fake AudioContext as window.AudioContext, playing `sound`. Returns the context; move `ctx.currentTime` yourself. */
export function fakeContext(sound, sampleRate) {
  const ctx = { sampleRate, currentTime: 0, state: 'running', sound, resumes: 0, resume() { this.resumes++; return Promise.resolve(); }, createAnalyser() { return new FakeAnalyser(ctx); } };
  return ctx;
}

const HARMONIC = Array.from({ length: 9 }, (_, h) => (h ? 1 / h ** 1.2 : 0));
/**
 * A room: the show's own piano-like notes reach the microphone late, coloured and with an echo; people knock on wood; the room hums.
 * → { mic, own, sampleRate, knocks, notes }. `own` is what the show sends to its speakers.
 */
export function knockRoom({ seconds = 60, notesPerSecond = 2, knockCount = 0, delay = 0.07, gain = 0.5, knock = 0.25, sampleRate = 44100, seed = 5 } = {}) {
  const n = seconds * sampleRate, own = new Float32Array(n), mic = new Float32Array(n), rnd = noise(seed), u = () => (rnd() + 1) / 2, notes = [], knocks = [];
  for (let t = 0.6; t < seconds - 1; t += (0.4 + 1.2 * u()) / notesPerSecond) {
    notes.push(t); const f = 440 * 2 ** ((45 + Math.floor(u() * 36) - 69) / 12), v = 0.08 + 0.22 * u(), a = Math.round(t * sampleRate);
    // eight harmonics, each fading faster: Σ sin(hθ)·e^(−x(2 + 1.5h)) / h^1.2. One sin, one cos and one exp a sample; the other harmonics
    // follow from sin(hθ) = 2cosθ·sin((h−1)θ) − sin((h−2)θ) (the 16 calls a sample were most of tests/song.test.js's time)
    for (let i = 0; i < 1.2 * sampleRate && a + i < n; i++) {
      const x = i / sampleRate, th = 2 * Math.PI * f * x, c2 = 2 * Math.cos(th), fall = Math.exp(-x * 1.5);
      let y = 0, s0 = 0, s1 = Math.sin(th), e = Math.exp(-x * 2);
      for (let h = 1; h <= 8; h++) { e *= fall; y += s1 * e * HARMONIC[h]; const s2 = c2 * s1 - s0; s0 = s1; s1 = s2; }
      own[a + i] += v * y * Math.min(1, x * 400) + (x < 0.012 ? v * 0.25 * rnd() * (1 - x / 0.012) : 0);
    }
  }
  const d = Math.round(delay * sampleRate), taps = [[0, 1], [0.011, 0.45], [0.029, 0.35], [0.053, 0.22], [0.09, 0.12]].map(([t, g]) => [d + Math.round(t * sampleRate), g * gain]);
  let lp = 0; for (let i = 0; i < n; i++) { let y = 0; for (const [k, g] of taps) if (i >= k) y += own[i - k] * g; lp += (y - lp) * 0.55; mic[i] = lp + 0.0008 * rnd(); }
  for (let k = 0; k < knockCount; k++) {
    const t = 1.5 + (seconds - 3) * (k + 0.2 + 0.6 * u()) / knockCount; knocks.push(t); const f = 260 + 240 * u(), v = knock * (0.5 + u()), a = Math.round(t * sampleRate);
    for (let i = 0; i < 0.12 * sampleRate; i++) { const x = i / sampleRate; mic[a + i] += v * (Math.sin(2 * Math.PI * f * x) * Math.exp(-x * 45) + 0.5 * Math.sin(2 * Math.PI * f * 2.7 * x) * Math.exp(-x * 80) + 0.6 * rnd() * Math.exp(-x * 220)); }
  }
  return { mic, own, sampleRate, knocks, notes };
}

const noise = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 31 - 1);

/**
 * A synthesized song whose truth is known: kick on every beat, snare on 2 and 4, hats on the eighths, a bass note per bar.
 * Returns { sound, sampleRate, beats, kicks, snares, hats } (seconds). `first` = when beat 1 sounds.
 */
export function drumSong({ bpm = 120, seconds = 20, sampleRate = 44100, first = 0.5, pad = 0.05, hum = 0, seed = 7 } = {}) {
  const sound = new Float32Array(Math.round(seconds * sampleRate)), rnd = noise(seed), beat = 60 / bpm;
  const add = (t, len, f) => { const a = Math.round(t * sampleRate); for (let i = 0; i < len * sampleRate && a + i < sound.length; i++) sound[a + i] += f(i / sampleRate); };
  const beats = [], kicks = [], snares = [], hats = [];
  for (let b = 0, t; (t = first + b * beat) < seconds - 0.4; b++) {
    beats.push(t); kicks.push(t);
    add(t, 0.22, (x) => 0.7 * Math.sin(2 * Math.PI * (50 * x + 4 * (1 - Math.exp(-x * 40)))) * Math.exp(-x * 18));
    if (b % 2) { snares.push(t); add(t, 0.16, (x) => (0.28 * rnd() + 0.2 * Math.sin(2 * Math.PI * 190 * x)) * Math.exp(-x * 24)); }
    for (const h of [0, 0.5]) { hats.push(t + h * beat); let p = 0; add(t + h * beat, 0.05, (x) => { const v = rnd(), y = v - p; p = v; return 0.12 * y * Math.exp(-x * 80); }); }
    if (b % 4 === 0) { const f = [55, 65.4, 49, 73.4][(b / 4) % 4]; add(t, beat * 3.8, (x) => pad * (Math.sin(2 * Math.PI * f * 2 * x) + 0.5 * Math.sin(2 * Math.PI * f * 3 * x))); }
  }
  if (hum) for (let i = 0; i < sound.length; i++) sound[i] += hum * rnd();
  return { sound, sampleRate, beats, kicks, snares, hats };
}

/** Match found times to true ones, each used once. → { precision, recall, f, delays: found − true (seconds) } */
export function score(found, truth, tol = 0.07) {
  const free = found.map((t) => ({ t, used: false })), delays = [];
  for (const t of truth) {
    let best = null;
    for (const c of free) if (!c.used && Math.abs(c.t - t) <= tol && (!best || Math.abs(c.t - t) < Math.abs(best.t - t))) best = c;
    if (best) { best.used = true; delays.push(best.t - t); }
  }
  const precision = found.length ? delays.length / found.length : 0, recall = truth.length ? delays.length / truth.length : 0;
  return { precision, recall, f: precision + recall ? 2 * precision * recall / (precision + recall) : 0, delays };
}
export const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; };
