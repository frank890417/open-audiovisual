// Did somebody knock, or was that us? A microphone in a room hears the show's own piano as clearly as a hand on the table.
//
//   KnockDetector   compares what the microphone hears with what the show is playing, band by band. A band counts only when it
//                   jumped AND is louder than our own sound can explain there. A note is a few narrow peaks; a knock is wide, so
//                   it shows between them even while the piano plays. How loud we are in the room is learned while we play.
//   Together        how many are knocking together: different people in the last two seconds, not the number of knocks. One
//                   person drumming fast is one person.
//
// Pure logic: numbers in, numbers out. AudioAnalyzer feeds the first one (`knock: true`), your signals feed the second.

const LO = 150, HI = 9000, BANDS = 14;       // below 150 Hz a table, a truck and a bass drum are the same thing
const RISE = 5, NEED = 3, GATE = -78;        // dB a band must climb in 70 ms · how many bands at once · dB under which it is room noise
const MARGIN = 8;                            // dB over our own expected level before a band is somebody else's (up to 16 at 30 fps, where a short attack can fall between two looks)
const ROOM = 0.45;                           // seconds a sound of ours may take to arrive and ring: speakers, air, the input's delay
const LAG = 0.01, LAGS = 40, NEAR = 0.035;   // the delay is learned in 10 ms steps up to 0.4 s, and believed to within 35 ms, or a frame and a half when frames are longer
const RING = 60;                             // dB a second a room swallows after our sound stopped (a lively room of 1 s)

/** dB spectrum (AnalyserNode.getFloatFrequencyData) → the level of 14 bands from 150 Hz to 9 kHz, in dB. */
export function knockBands(db, hzPerBin, out = new Float32Array(BANDS)) {
  for (let b = 0; b < BANDS; b++) {
    const a = Math.max(1, Math.round(LO * (HI / LO) ** (b / BANDS) / hzPerBin)), z = Math.min(db.length - 1, Math.max(a, Math.round(LO * (HI / LO) ** ((b + 1) / BANDS) / hzPerBin) - 1));
    let e = 0; for (let k = a; k <= z; k++) e += 10 ** (Math.max(-140, db[k]) / 10);
    out[b] = 10 * Math.log10(e / (z - a + 1) + 1e-14);
  }
  return out;
}

export class KnockDetector {
  /** @param {{rest?:number}} [o] rest: seconds after a knock in which the same knock may still ring (default 0.12) */
  constructor({ rest = 0.12 } = {}) {
    this.rest = rest; this.last = -Infinity;
    this._mic = []; this._own = []; this._expected = []; this._gaps = [];
    this._gain = new Float32Array(BANDS).fill(6); this._seen = new Float32Array(BANDS); this._lag = new Float64Array(LAGS); this._delay = null;     // room gain per band, dB: starts careful, comes down as it is learned
  }
  /** We are about to sound at `t` (seconds, the clock of step()) for `dur` seconds, with no node to compare: hits in that window are ours. */
  expect(t, dur = 0) { this._expected.push({ from: t - 0.02, to: t + dur + ROOM }); if (this._expected.length > 200) this._expected.shift(); }
  /** Our level per band can be heard at `t` + its way through the room: feed it every frame while a node is watched. */
  own(t, bands) {
    const b = Float32Array.from(bands), r = new Float32Array(BANDS);
    let low = null; for (const o of this._own) if (t - o.t <= 0.07) low = low ? low.map((v, i) => Math.min(v, o.b[i])) : o.b;
    if (low) for (let i = 0; i < BANDS; i++) r[i] = b[i] > GATE ? Math.min(30, Math.max(0, b[i] - low[i])) : 0;
    this._own.push({ t, b, r });
    while (this._own.length && t - this._own[0].t > ROOM) this._own.shift();
  }
  /** Seconds our sound takes to come back through the microphone, once that is learned (null before). */
  get delay() { return this._delay; }
  _learnDelay(t, rise) {
    for (const o of this._own) {
      const k = Math.round((t - o.t) / LAG); if (k < 0 || k >= LAGS) continue;
      let s = 0; for (let b = 0; b < BANDS; b++) if (rise[b] > 3 && o.r[b] > 3) s += Math.min(rise[b], o.r[b]);
      this._lag[k] += s;
    }
    let best = 0, sum = 0; for (let k = 0; k < LAGS; k++) { this._lag[k] *= 0.9995; sum += this._lag[k]; if (this._lag[k] > this._lag[best]) best = k; }
    this._delay = this._lag[best] > 1500 && this._lag[best] > 1.5 * sum / LAGS ? best * LAG : null;
  }
  /** One frame of the microphone. → null, or { strength 0..1, bands } when somebody knocked. */
  step(t, mic) {
    const past = this._mic; while (past.length && t - past[0].t > 0.07) past.shift();
    let n = 0, sum = 0;
    const rises = new Float32Array(BANDS), d = this._delay;
    // the longest look-away while our sound could still be in the room: one dropped frame can hide the attack of a note, and an average hides the frame
    if (this._t !== undefined && t > this._t) this._gaps.push({ t, d: Math.min(0.1, t - this._t) });
    while (this._gaps.length && t - this._gaps[0].t > ROOM) this._gaps.shift();
    this._t = t; let gap = 0; for (const g of this._gaps) if (g.d > gap) gap = g.d;
    const margin = MARGIN + 8 * Math.min(1, Math.max(0, gap * 60 - 1.2) / 0.6);
    const near = Math.max(NEAR, 1.5 * gap);
    for (let b = 0; b < BANDS; b++) {
      let low = Infinity; for (const p of past) if (p.b[b] < low) low = p.b[b];
      let ours = -Infinity;
      for (const o of this._own) {
        const late = d === null ? 0 : (t - o.t) - d;           // not learned yet: anything of ours in the last half second may explain it
        if (late < -near) continue;
        const v = o.b[b] - RING * Math.max(0, late - near); if (v > ours) ours = v;
      }
      const rise = rises[b] = past.length ? mic[b] - low : 0;
      if (rise > RISE && mic[b] > GATE && mic[b] > ours + this._gain[b] + margin) { n++; sum += rise; }
      // learn the room from the moments we are clearly sounding: the gain settles where nine out of ten of them are explained
      if (ours > GATE && Number.isFinite(ours)) {
        const over = mic[b] - ours - this._gain[b], step = this._seen[b]++ < 60 ? 0.6 : 0.08;
        this._gain[b] = Math.max(-60, Math.min(20, this._gain[b] + (over > 0 ? 9 * step * Math.min(1, over / 6) : -step)));
      }
    }
    if (this._own.length) this._learnDelay(t, rises);
    past.push({ t, b: Float32Array.from(mic) });
    this._expected = this._expected.filter((e) => e.to >= t);
    if (n < NEED || t - this.last < this.rest || this._expected.some((e) => t >= e.from)) return null;
    this.last = t;
    return { strength: Math.min(1, sum / n / 40), bands: n };
  }
}

export class Together {
  /**
   * @param {object} [o]
   * @param {number} [o.window=2]   seconds a knock counts for
   * @param {number} [o.full=4]     how many different people make 1
   * @param {number} [o.tight=0.08] seconds apart that still sound like one knock, for `sync`
   * @param {number} [o.pitch=0]    0: only `who` tells people apart. Above 0: a hit without `who` belongs to the pitch it is within this many semitones of
   * @param {import('../core/src/signals.js?v=a5f77483f').Signals} [o.signals] publishes crowd/together, crowd/count, crowd/sync
   */
  constructor({ window = 2, full = 4, tight = 0.08, pitch = 0, signals = null } = {}) {
    if (!(window > 0) || !(full > 1) || !(tight > 0) || !(pitch >= 0)) throw new RangeError(`[audio] Together: window and tight must be above 0, full above 1, pitch 0 or more (got ${window}, ${tight}, ${full}, ${pitch})`);
    this.window = window; this.full = full; this.tight = tight; this.pitch = pitch; this.signals = signals; this._hits = []; this._pitches = [];
    if (signals) { signals.define('crowd/together', { source: 'crowd' }); signals.define('crowd/count', { max: full, source: 'crowd' }); signals.define('crowd/sync', { source: 'crowd' }); }
  }
  /** Somebody knocked at `t` seconds. `who`: any name for the source (a phone, a table, a sensor). `pitch`: a MIDI note, used when `pitch` is on. */
  hit({ t, who = null, pitch = null }) {
    if (!Number.isFinite(t)) throw new TypeError(`[audio] Together.hit: t must be seconds (got ${t})`);
    let id = who === null || who === undefined ? '?' : `w:${who}`;          // nobody said who: all of those are one source, never a crowd
    if (id === '?' && this.pitch > 0 && Number.isFinite(pitch)) {
      let k = this._pitches.findIndex((p) => Math.abs(p - pitch) <= this.pitch);
      if (k < 0) k = this._pitches.push(pitch) - 1;
      id = `p:${k}`;
    }
    this._hits.push({ t, id }); if (this._hits.length > 2000) this._hits.shift();
    return id;
  }
  /** At `t` seconds → { together 0..1, count, sync 0..1 }. One person is 0; `full` people are 1. */
  update(t) {
    this._hits = this._hits.filter((h) => t - h.t <= this.window);
    const by = new Map(); for (const h of this._hits) if (h.t <= t) { if (!by.has(h.id)) by.set(h.id, []); by.get(h.id).push(h.t); }
    // a person leaves over the last quarter of the window, so the value slides instead of dropping
    let n = 0; for (const ts of by.values()) n += Math.min(1, (this.window - (t - Math.max(...ts))) / (this.window * 0.25));
    let sync = 0;
    if (by.size > 1) for (const h of this._hits) {      // the moment most of them share
      let s = 0; for (const ts of by.values()) { let d = Infinity; for (const x of ts) d = Math.min(d, Math.abs(x - h.t)); s += Math.exp(-((d / this.tight) ** 2)); }
      sync = Math.max(sync, (s - 1) / (by.size - 1));
    }
    const out = { together: Math.min(1, Math.max(0, (n - 1) / (this.full - 1))), count: by.size, sync: Math.max(0, sync) };
    if (this.signals) { this.signals.set('crowd/together', out.together); this.signals.set('crowd/count', out.count); this.signals.set('crowd/sync', out.sync); }
    return out;
  }
}
