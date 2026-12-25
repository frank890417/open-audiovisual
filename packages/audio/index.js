// @openav/audio — realtime audio analysis → signals.
//
// Wraps Web Audio AnalyserNode. Sources: microphone, an <audio> element, or any
// AudioNode you already have (e.g. from Tone.js — we are neighbors, not rivals).
//
// Published signals (all 0..1 unless noted):
//   audio/rms          loudness (smoothed)
//   audio/peak         instantaneous peak
//   audio/band/low     energy 20–250 Hz
//   audio/band/mid     energy 250–2k Hz
//   audio/band/high    energy 2k–8k Hz
//   audio/centroid     spectral centroid (brightness), normalized
//   audio/onset        pulse — fires on transient (energy jump over adaptive floor)
//
// Drum separation (the TD audioAnalysis idiom, band-limited onsets — no ML):
//   audio/kick         pulse {level} — 20–120 Hz transient
//   audio/snare        pulse {level} — 150–800 Hz + broadband transient
//   audio/hat          pulse {level} — 6–14 kHz transient
//   audio/kick/env .snare/env .hat/env   0..1 continuous decay envelopes —
//   map these straight onto params (a kick that thumps a world is one route)
//
// Call update() once per frame (cheap: one getByteFrequencyData + one time-domain read). The smoothing and the decay
// envelopes are tuned at 60 frames a second and corrected for the time that really passed, so a kick fades in the same time on a
// 120 Hz screen and in a sketch that drops to 30 fps. The adaptive floors that find a hit are corrected on slow screens only.
//
// A song you already have does not need a detector: loadSong() (song.js) reads it before it plays.

export { Song, loadSong } from './song.js?v=bac705389';
export { analyzeSong, analyzeSongAsync, checkSongMap, SONG_MAP_FORMAT } from './analyze.js?v=bac705389';
export { HeardClock } from './heard.js?v=bac705389';
export { KnockDetector, Together } from './knock.js?v=bac705389';

import { KnockDetector, knockBands } from './knock.js?v=bac705389';

const HIT_RISE = 5, HIT_GATE = 0.12;   // hits: 'rise'. How many dB a band must climb, and the level (of the byte scale) below which it is only noise

export class AudioAnalyzer {
  /**
   * @param {object} opts
   * @param {import('../core/src/signals.js?v=bac705389').Signals} [opts.signals]
   * @param {number} [opts.fftSize=2048]
   * @param {number} [opts.smooth=0.7] rms smoothing 0..1 (higher = smoother)
   * @param {'floor'|'rise'} [opts.hits='floor'] how kick, snare and hat are found. 'floor': louder than the band's recent average (what
   *   it always did). 'rise': the band climbed several dB in the last moment, so a kick is found over a bass that never stops
   * @param {boolean} [opts.knock=false] also publish audio/knock {strength}: a hit in the room that is not the show's own sound. Tell
   *   it what is yours with own(node) or expect()
   */
  constructor({ signals = null, fftSize = 2048, smooth = 0.7, hits = 'floor', knock = false } = {}) {
    if (hits !== 'floor' && hits !== 'rise') throw new TypeError(`[audio] AudioAnalyzer: hits must be 'floor' or 'rise' (got ${JSON.stringify(hits)})`);
    this.hits = hits; this._at = null; this._armed = false;
    this.knock = knock ? new KnockDetector() : null; this._ownTaps = [];
    this.signals = signals;
    this.fftSize = fftSize;
    this.smooth = smooth;
    this.ctx = null; this.analyser = null; this.source = null;
    this._freq = null; this._time = null;
    this._rms = 0;
    this._onsetFloor = 0; this._lastOnsetAt = 0;
    // per-drum adaptive floors, refractory clocks, and decay envelopes
    this._drum = {
      kick:  { lo: 20,   hi: 120,   floor: 0, at: 0, env: 0, refract: 90 },
      snare: { lo: 150,  hi: 800,   floor: 0, at: 0, env: 0, refract: 90 },
      hat:   { lo: 6000, hi: 14000, floor: 0, at: 0, env: 0, refract: 60 },
    };
    if (signals && knock) signals.define('audio/knock', { kind: 'pulse', source: 'audio' });
    if (signals) {
      for (const n of ['audio/rms', 'audio/peak', 'audio/band/low', 'audio/band/mid', 'audio/band/high', 'audio/centroid',
        'audio/kick/env', 'audio/snare/env', 'audio/hat/env'])
        signals.define(n, { source: 'audio' });
      for (const n of ['audio/onset', 'audio/kick', 'audio/snare', 'audio/hat'])
        signals.define(n, { kind: 'pulse', source: 'audio' });
    }
  }

  async enableMic() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    this._setup();
    this.source = this.ctx.createMediaStreamSource(stream);
    this.source.connect(this.analyser);
    return true;
  }

  /** Analyze an <audio>/<video> element (it keeps playing to speakers). */
  enableElement(el) {
    this._setup();
    this.source = this.ctx.createMediaElementSource(el);
    this.source.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
    return true;
  }

  /** Bring your own node (Tone.js etc.): node.connect(analyzer.input()). */
  input() { this._setup(); return this.analyser; }

  _setup() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = this.fftSize;
    this.analyser.smoothingTimeConstant = 0.5;
    this._freq = new Uint8Array(this.analyser.frequencyBinCount);
    // float samples where the browser has them: bytes are 1/128 a step (≈ −42 dBFS), so a soft voice or a quiet room
    // reads 0 or jumps a whole step; floats keep the loudness honest down to the noise floor
    this._float = typeof this.analyser.getFloatTimeDomainData === 'function';
    this._time = this._float ? new Float32Array(this.fftSize) : new Uint8Array(this.fftSize);
  }

  /** This node is the show's own sound (a Song's gain, a master bus, any AudioContext): what it plays is not a knock. Returns a function that forgets it. */
  own(node) {
    if (typeof node?.connect !== 'function' || !node.context) throw new TypeError('[audio] own(): give the AudioNode your sound goes through');
    const an = node.context.createAnalyser(); an.fftSize = this.fftSize; node.connect(an);
    const tap = { an, db: new Float32Array(an.frequencyBinCount), hz: node.context.sampleRate / an.fftSize };
    this._ownTaps.push(tap);
    return () => { this._ownTaps = this._ownTaps.filter((t) => t !== tap); try { node.disconnect(an); } catch { /* already gone */ } };
  }
  /** No node to give (a synthesizer over MIDI, a lamp that clacks): say when it sounds. `at`: page ms (default now) · `dur`: seconds. */
  expect({ at = performance.now(), dur = 0 } = {}) { this.knock?.expect(at / 1000, dur); }

  _listenForKnock(t) {
    let ours = null;
    for (const tap of this._ownTaps) {
      tap.an.smoothingTimeConstant = this.analyser.smoothingTimeConstant; tap.an.getFloatFrequencyData(tap.db);
      const b = knockBands(tap.db, tap.hz);
      if (!ours) ours = b; else for (let i = 0; i < b.length; i++) ours[i] = Math.max(ours[i], b[i]) + 3 * (Math.abs(ours[i] - b[i]) < 6);
    }
    if (ours) this.knock.own(t, ours);
    this._db ??= new Float32Array(this.analyser.frequencyBinCount);
    this.analyser.getFloatFrequencyData(this._db);
    return this.knock.step(t, knockBands(this._db, this.ctx.sampleRate / this.fftSize, (this._kb ??= new Float32Array(14))));
  }

  /** The browser starts sound after a click or a key: ask once now (the page may already have had one), then on the next gesture. */
  _wake() {
    if (this._armed) return;
    this._armed = true;
    const go = () => { this.ctx.resume()?.catch?.(() => {}); };
    go();
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    const kinds = ['pointerdown', 'keydown', 'touchend'];
    for (const n of kinds) window.addEventListener(n, go, true);
    this.ctx.addEventListener?.('statechange', () => {       // running: stop listening. Suspended again (a phone call): the next update() arms it again
      if (this.ctx.state !== 'running') return;
      for (const n of kinds) window.removeEventListener(n, go, true);
      this._armed = false;
    });
  }

  /** Call once per frame. Returns the features object (also published as signals). */
  update() {
    if (!this.analyser) return null;
    if (this.ctx.state === 'suspended') this._wake();
    // frames of 1/60 s since the last update: every per-frame constant below is raised to this power
    const now = performance.now();
    const k = this._at === null ? 1 : Math.min(15, Math.max(0, (now - this._at) * 0.06));
    this._at = now;
    const keep = (c) => c ** k;
    // finding a hit: slower screens are corrected, faster ones keep the constants per frame, as always. Stretched to 1/60 s they would
    // lose hits over a held bass (128 bpm at 144 Hz: 27 found, 6 stretched)
    const seek = (c) => c ** Math.max(1, k);
    this.analyser.smoothingTimeConstant = seek(0.5);
    this.analyser.getByteFrequencyData(this._freq);
    if (this._float) this.analyser.getFloatTimeDomainData(this._time);
    else this.analyser.getByteTimeDomainData(this._time);

    // rms + peak from time domain (-1..1 either way)
    let sum = 0, peak = 0;
    for (let i = 0; i < this._time.length; i++) {
      const v = this._float ? this._time[i] : (this._time[i] - 128) / 128;
      sum += v * v; const a = Math.abs(v); if (a > peak) peak = a;
    }
    const rmsNow = Math.sqrt(sum / this._time.length);
    const sm = keep(this.smooth);
    this._rms = this._rms * sm + rmsNow * (1 - sm);

    // bands + centroid from frequency domain
    const nyquist = this.ctx.sampleRate / 2, n = this._freq.length;
    const hzPerBin = nyquist / n;
    const bandEnergy = (lo, hi) => {
      const a = Math.max(0, Math.floor(lo / hzPerBin)), b = Math.min(n - 1, Math.ceil(hi / hzPerBin));
      let s = 0; for (let i = a; i <= b; i++) s += this._freq[i];
      return b >= a ? s / ((b - a + 1) * 255) : 0;
    };
    const low = bandEnergy(20, 250), mid = bandEnergy(250, 2000), high = bandEnergy(2000, 8000);
    let wsum = 0, esum = 0;
    for (let i = 0; i < n; i++) { wsum += i * this._freq[i]; esum += this._freq[i]; }
    const centroid = esum > 0 ? (wsum / esum) / n : 0;

    // onset: energy jump over an adaptive floor, refractory 100ms
    let onset = false;
    if (rmsNow > this._onsetFloor * 1.6 + 0.02 && now - this._lastOnsetAt > 100) {
      onset = true; this._lastOnsetAt = now;
    }
    const of = seek(0.95);
    this._onsetFloor = this._onsetFloor * of + rmsNow * (1 - of);

    // drum separation: per-band transient over adaptive floor + refractory,
    // each with a decay envelope (τ≈120ms) published as a continuous signal
    const drums = {};
    for (const name of Object.keys(this._drum)) {
      const d = this._drum[name];
      const e = bandEnergy(d.lo, d.hi);
      let hit = false, jump = e > d.floor * 1.7 + 0.03;
      if (this.hits === 'rise') {
        // the lowest the band has been in the last 70 ms; a byte is 70/255 dB, so a level of 1 is 70 dB
        d.past = (d.past || []).filter((p) => now - p.at <= 70);
        const low = d.past.length ? Math.min(...d.past.map((p) => p.e)) : e;
        d.past.push({ at: now, e });
        jump = e > HIT_GATE && (e - low) * 70 > HIT_RISE;
      }
      if (jump && now - d.at > d.refract) { hit = true; d.at = now; d.env = Math.min(1, e * 2); }
      const df = seek(0.92);
      d.floor = d.floor * df + e * (1 - df);
      d.env *= keep(0.88);                // ~130 ms to fall to 37 %, at any frame rate
      drums[name] = { hit, level: e, env: d.env };
    }

    const knock = this.knock ? this._listenForKnock(now / 1000) : null;

    const f = { rms: this._rms, peak, low, mid, high, centroid, onset,
      kick: drums.kick, snare: drums.snare, hat: drums.hat, ...(this.knock ? { knock } : {}) };
    if (this.signals) {
      this.signals.set('audio/rms', f.rms);
      this.signals.set('audio/peak', f.peak);
      this.signals.set('audio/band/low', f.low);
      this.signals.set('audio/band/mid', f.mid);
      this.signals.set('audio/band/high', f.high);
      this.signals.set('audio/centroid', f.centroid);
      if (knock) this.signals.pulse('audio/knock', knock);
      if (onset) this.signals.pulse('audio/onset', { rms: rmsNow });
      for (const name of ['kick', 'snare', 'hat']) {
        this.signals.set(`audio/${name}/env`, drums[name].env);
        if (drums[name].hit) this.signals.pulse(`audio/${name}`, { level: drums[name].level });
      }
    }
    return f;
  }
}
