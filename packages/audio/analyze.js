// analyzeSong: read a whole song BEFORE it plays, and keep what the picture needs as plain data.
//
// Why ahead of time: a live detector hears a kick after it happened, and guesses with no knowledge of what comes next. A song
// you already have can be read once: every beat and every hit then has a time in seconds, the picture can be on it, or reach
// for it a bar early. The map is JSON, so a show can ship it beside the song and skip the analysis on the night.
//
// Pure arithmetic: no DOM, no AudioContext. Runs in node, a Worker or the page.
//
//   const map = analyzeSong({ channels: [Float32Array, …], sampleRate });
//   const map = await analyzeSongAsync(audioBuffer, { onProgress });     // the same result, giving the page its frames back
//
//   map = { format, version, duration, bpm, confidence, beats: [s…], onsets: [{ t, strength, band }…],
//           rate, curves: { level, low, mid, high } }                   // curves: 0..1, `rate` values a second
//
// What it does not do: it finds beats, not bar lines (which beat is "one" is yours to say: `first`, `beatsPerBar`), and it
// assumes one tempo for the whole song. A song that changes tempo needs its beats given by hand.

import { fftReal } from './fft.js?v=623d46433';

export const SONG_MAP_FORMAT = 'openav-song-map';
const N = 1024, FPS = 100;                       // a 23 ms window every 10 ms: finer than any frame, still quick to compute
const BANDS = { low: [20, 150], mid: [150, 2000], high: [2000, 12000] };
const NAMES = Object.keys(BANDS);

const quantile = (a, q) => { const s = Float64Array.from(a).sort(); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0; };

/** An AudioBuffer, or { channels, sampleRate } → one mono Float32Array. */
function mono(audio) {
  const sr = audio?.sampleRate;
  const channels = audio?.channels || (typeof audio?.getChannelData === 'function' ? Array.from({ length: audio.numberOfChannels }, (_, c) => audio.getChannelData(c)) : null);
  if (!(sr > 0) || !channels?.length) throw new TypeError('[audio] analyzeSong: give an AudioBuffer, or { channels: [Float32Array, …], sampleRate }');
  if (channels.length === 1) return { x: channels[0], sr };
  const x = new Float32Array(channels[0].length);
  for (const c of channels) for (let i = 0; i < x.length; i++) x[i] += c[i] / channels.length;
  return { x, sr };
}

/** The work, as a generator that pauses every few frames, so one body serves the sync and the async form. */
function* work(audio, { bpm = null, first = null, minBpm = 60, maxBpm = 200, sensitivity = 1 } = {}) {
  if (bpm !== null && !(bpm > 0)) throw new RangeError(`[audio] analyzeSong: bpm must be above 0 (got ${bpm})`);
  if (!(minBpm > 0 && maxBpm > minBpm)) throw new RangeError(`[audio] analyzeSong: need 0 < minBpm < maxBpm (got ${minBpm}, ${maxBpm})`);
  if (!(sensitivity > 0)) throw new RangeError(`[audio] analyzeSong: sensitivity must be above 0 (got ${sensitivity})`);
  const { x, sr } = mono(audio);
  const duration = x.length / sr, frames = Math.max(1, Math.floor(duration * FPS) + 1);
  const win = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
  const re = new Float64Array(N), im = new Float64Array(N);
  const bins = NAMES.map((n) => [Math.max(1, Math.round(BANDS[n][0] * N / sr)), Math.min(N / 2, Math.max(2, Math.round(BANDS[n][1] * N / sr)))]);
  const prev = new Float64Array(N / 2 + 1), raw = NAMES.map(() => new Float32Array(frames)), flux = NAMES.map(() => new Float32Array(frames));
  const level = new Float32Array(frames);

  for (let f = 0; f < frames; f++) {
    // the window is centred on the frame's own time, so a hit at t shows at t and not half a window later
    const at = Math.round(f / FPS * sr) - N / 2;
    let sum = 0;
    for (let i = 0; i < N; i++) { const v = x[at + i] || 0; re[i] = v * win[i]; im[i] = 0; sum += v * v; }
    level[f] = Math.sqrt(sum / N);
    fftReal(re, im);
    for (let b = 0; b < NAMES.length; b++) {
      const [lo, hi] = bins[b]; let e = 0, d = 0;
      for (let k = lo; k <= hi; k++) {
        const m = Math.hypot(re[k], im[k]) * 4 / N, c = Math.log1p((b ? 1000 : 10) * m);     // log: a soft hit over silence counts like a loud one over a wall. Gentle on the lows, where a held bass ripples
        e += m * m; if (c > prev[k]) d += c - prev[k];
        prev[k] = c;
      }
      raw[b][f] = Math.sqrt(e); flux[b][f] = f ? d / (hi - lo + 1) : 0;
    }
    if (f % 64 === 63) yield 0.9 * f / frames;
  }

  // ── hits: a peak of the flux that stands out from the second around it ──
  const onsets = [];
  flux.forEach((o, b) => {
    const top = quantile(o, 0.995) || 1, floor = Math.max(0.01, (b ? 0.12 : 0.4) * top) / sensitivity;
    let last = -1e9;
    for (let f = 1; f < frames - 1; f++) {
      if (o[f] < floor || o[f] < o[f - 1] || o[f] < o[f + 1]) continue;
      let max = 0, sum = 0, n = 0;
      for (let j = Math.max(0, f - 50); j <= Math.min(frames - 1, f + 10); j++) { sum += o[j]; n++; if (Math.abs(j - f) <= 3 && o[j] > max) max = o[j]; }
      if (o[f] < max || o[f] < sum / n * 1.8 / sensitivity + floor * 0.5 || f - last < 6) continue;
      last = f;
      onsets.push({ t: f / FPS, strength: +Math.min(1, o[f] / top).toFixed(3), band: NAMES[b] });
    }
  });
  onsets.sort((a, b) => a.t - b.t);
  yield 0.93;

  // ── the beat: a tempo from what repeats, then the path of beats that lands on the most flux (Ellis 2007, dynamic programming) ──
  const env = new Float64Array(frames);
  for (let b = 0; b < flux.length; b++) { const q = quantile(flux[b], 0.99) || 1; for (let f = 0; f < frames; f++) env[f] += Math.min(1.5, flux[b][f] / q); }
  let mean = 0; for (const v of env) mean += v / frames;
  for (let f = 0; f < frames; f++) env[f] -= mean;
  const silent = onsets.length < 4 || duration < 2;
  let tempo = bpm, confidence = bpm ? 1 : 0;
  if (!bpm && !silent) {
    const top = Math.min(frames - 1, Math.ceil(4 * 60 * FPS / minBpm) + 2), ac = new Float64Array(top + 1);
    for (let lag = 0; lag <= top; lag++) { let s = 0; for (let f = lag; f < frames; f++) s += env[f] * env[f - lag]; ac[lag] = s / (frames - lag || 1); if (lag % 32 === 31) yield 0.95; }
    const read = (lag) => { const i = Math.floor(lag), k = lag - i; return i + 1 <= top ? ac[i] * (1 - k) + ac[i + 1] * k : 0; };
    let best = -Infinity;
    for (let v = minBpm; v <= maxBpm; v += 0.1) {
      const lag = 60 * FPS / v;
      const s = (read(lag) + read(2 * lag) + 0.5 * read(3 * lag) + read(4 * lag)) / 3.5 / (ac[0] || 1);     // a real tempo also repeats at 2 and 4 beats
      const w = s * Math.exp(-0.5 * (Math.log2(v / 120) / 0.9) ** 2);                                       // between half and double, people tap nearer 120
      if (w > best) { best = w; tempo = v; confidence = s; }
    }
    confidence = Math.min(1, Math.max(0, confidence));
  }
  let beats = [];
  if (tempo && Number.isFinite(first) && first !== null) {       // you said where beat 1 is: a plain grid, no guessing
    for (let i = Math.ceil(-first * tempo / 60), t; (t = first + i * 60 / tempo) < duration; i++) beats.push(t);
  } else if (tempo && !silent) {
    const P = 60 * FPS / tempo, score = new Float64Array(frames), from = new Int32Array(frames).fill(-1);
    for (let f = 0; f < frames; f++) {
      let s = 0, p = -1;
      for (let j = Math.max(0, Math.round(f - 1.6 * P)); j <= f - Math.round(P * 0.6); j++) { const v = score[j] - 100 * Math.log((f - j) / P) ** 2; if (v > s) { s = v; p = j; } }
      score[f] = env[f] + s; from[f] = p;
    }
    let end = frames - 1;
    for (let f = Math.max(0, Math.round(frames - 1.2 * P)); f < frames; f++) if (score[f] > score[end]) end = f;
    const path = []; for (let f = end; f >= 0; f = from[f]) path.unshift(f);
    // the path lives on a 10 ms grid; the straight line through it is where a steady tempo really puts each beat
    const n = path.length;
    if (n >= 8) {
      const mi = (n - 1) / 2; let mt = 0; for (const f of path) mt += f / n;
      let a = 0, d = 0; path.forEach((f, i) => { a += (i - mi) * (f - mt); d += (i - mi) ** 2; });
      const step = a / d, zero = mt - step * mi; let dev = 0; path.forEach((f, i) => { dev = Math.max(dev, Math.abs(f - zero - step * i)); });
      if (dev <= 4) { beats = path.map((_, i) => (zero + step * i) / FPS); if (!bpm) tempo = 60 * FPS / step; }
    }
    if (!beats.length) beats = path.map((f) => f / FPS);
    // the path runs on through silence: beats before the first hit or after the last are not in the music
    const a = onsets[0].t - 0.05, z = onsets[onsets.length - 1].t + 0.05;
    beats = beats.filter((t) => t >= a && t <= z);
  }

  const RATE = 50, out = Math.max(1, Math.ceil(frames / 2));
  const curve = (src) => { const top = quantile(src, 0.98) || 1; return Array.from({ length: out }, (_, i) => +Math.min(1, Math.max(src[2 * i], src[2 * i + 1] || 0) / top).toFixed(3)); };
  return {
    format: SONG_MAP_FORMAT, version: 1, duration: +duration.toFixed(4),
    bpm: tempo && beats.length ? +tempo.toFixed(2) : null, confidence: beats.length ? +confidence.toFixed(2) : 0,
    beats: beats.map((t) => +t.toFixed(4)), onsets,
    rate: RATE, curves: { level: curve(level), low: curve(raw[0]), mid: curve(raw[1]), high: curve(raw[2]) },
  };
}

/**
 * Read a whole song: tempo, beats, hits, loudness curves. Blocks until it is done (about 0.2 s for a minute of sound on a laptop).
 * @param {AudioBuffer|{channels:Float32Array[], sampleRate:number}} audio
 * @param {{bpm?:number, first?:number, minBpm?:number, maxBpm?:number, sensitivity?:number}} [options]  bpm: you know the tempo ·
 *   first: seconds of a beat you know (with bpm: a plain grid, nothing guessed) · sensitivity: above 1 finds softer hits
 */
export function analyzeSong(audio, options = {}) {
  const g = work(audio, options); let r;
  while (!(r = g.next()).done);
  return r.value;
}

/** The same result, handing the page back every `slice` ms so the picture keeps moving. `onProgress(0..1)`, `signal` (AbortSignal). */
export async function analyzeSongAsync(audio, { onProgress = null, slice = 8, signal = null, ...options } = {}) {
  const g = work(audio, options); let since = performance.now(), r;
  while (!(r = g.next()).done) {
    if (performance.now() - since < slice) continue;
    signal?.throwIfAborted();
    onProgress?.(r.value);
    await new Promise((ok) => setTimeout(ok, 0));
    since = performance.now();
  }
  onProgress?.(1);
  return r.value;
}

/** A map from a file: checks it is one, and says what is wrong with it if not. */
export function checkSongMap(m) {
  const bad = (why) => { throw new TypeError(`[audio] song map: ${why}`); };
  if (!m || typeof m !== 'object' || m.format !== SONG_MAP_FORMAT) bad(`"format" must be "${SONG_MAP_FORMAT}"`);
  if (m.version !== 1) bad(`version ${m.version} is not one this copy reads (1)`);
  if (!(m.duration > 0)) bad('"duration" must be seconds above 0');
  const rising = (a) => a.every((t, i) => Number.isFinite(t) && (i === 0 || t >= a[i - 1]));
  if (!Array.isArray(m.beats) || !rising(m.beats)) bad('"beats" must be seconds in rising order');
  if (!Array.isArray(m.onsets) || !rising(m.onsets.map((o) => o?.t))) bad('"onsets" must be [{ t, strength, band }] in rising order');
  if (!(m.rate > 0) || !m.curves || !['level', 'low', 'mid', 'high'].every((k) => Array.isArray(m.curves[k]))) bad('"rate" and "curves" { level, low, mid, high } are needed');
  return m;
}
