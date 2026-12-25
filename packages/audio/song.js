// Song: one piece of music, known before it plays. It gives the show two things:
//
//   1. its clock. drive(timeline, dt) hands the timeline the seconds the AUDIENCE has heard since the last frame, so the picture
//      stays on the sound through dropped frames, a hidden tab, a pause, a seek or a loop. The timeline stays in charge: Space,
//      scenes, holds and cues work as they always did, and the song follows them.
//   2. its map (analyze.js), as signals at the show's current second: beats and hits land on the frame they are heard in.
//
// No sound yet (no click, no output device) is not a reason to stop: the timeline runs on the frame clock, silent, and the
// song joins at the right second as soon as it can be heard.
//
// Signals (with `signals`): song/beat pulse {i, t, late} · song/beat/env · song/beat/phase · song/hit/low|mid|high pulse
// {t, strength, late} · song/hit/low|mid|high/env · song/level · song/low|mid|high. Every one is a function of the song's second,
// never of the frame rate: the same second gives the same value in rehearsal, on the night and in a frame-by-frame recording.

import { HeardClock } from './heard.js?v=623d46433';
import { analyzeSongAsync, checkSongMap } from './analyze.js?v=623d46433';

const HITS = ['low', 'mid', 'high'];
const FADE = 0.008;                  // seconds: a cut waveform clicks, 8 ms of ramp does not
/** index of the last value ≤ t in a rising array, −1 before the first */
const lastAt = (a, t) => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] <= t) lo = m + 1; else hi = m; } return lo - 1; };

export class Song {
  /**
   * @param {object} o
   * @param {object} o.map                 from analyzeSong() or a file
   * @param {AudioBuffer} [o.buffer]       the sound; without it (or without ctx) the song is only its map: silent, signals still run
   * @param {AudioContext} [o.ctx]
   * @param {import('../core/src/signals.js?v=623d46433').Signals} [o.signals]
   * @param {number} [o.at=0]              the show second at which the song starts
   * @param {number} [o.lead=0]            seconds the picture runs ahead of the sound: what your projector or screen delays it by
   * @param {number} [o.volume=1]
   * @param {number} [o.decay=0.12]        seconds for the /env signals to fall to 37 %
   * @param {boolean} [o.silent=false]     never sound and never drive the timeline (a follower page, a frame-by-frame recording)
   * @param {AudioNode} [o.output]         where the sound goes (default ctx.destination)
   */
  constructor({ map, buffer = null, ctx = null, signals = null, at = 0, lead = 0, volume = 1, decay = 0.12, silent = false, output = null, now } = {}) {
    for (const [k, v] of Object.entries({ at, lead, volume, decay })) if (!Number.isFinite(v)) throw new TypeError(`[audio] Song: ${k} must be a number (got ${v})`);
    if (!(decay > 0)) throw new RangeError(`[audio] Song: decay must be above 0 (got ${decay})`);
    this.signals = signals; this.ctx = ctx; this.at = at; this.lead = lead; this.decay = decay;
    this.silent = silent || !ctx || !buffer;
    this.clock = ctx ? new HeardClock(ctx, now ? { now } : {}) : null;
    this.gain = null; this._volume = volume;
    if (!this.silent) { this.gain = ctx.createGain(); this.gain.gain.value = volume; this.gain.connect(output || ctx.destination); }
    this._src = null; this._pos = 0; this._when = 0; this._rate = 1; this._T = null; this._last = null; this.starts = 0;
    this.use({ map, buffer });
    if (signals) {
      const cont = { source: 'song' }, pulse = { kind: 'pulse', source: 'song' };
      for (const n of ['level', 'low', 'mid', 'high', 'beat/phase', 'beat/env', ...HITS.map((b) => `hit/${b}/env`)]) signals.define(`song/${n}`, cont);
      for (const n of ['beat', ...HITS.map((b) => `hit/${b}`)]) signals.define(`song/${n}`, pulse);
    }
  }

  /** Another song in the same place: `use(await loadSong(file, { ctx }))`. It starts where the timeline is; set `timeline.total` to its length yourself. */
  use({ map, buffer = null }) {
    this.map = checkSongMap(map); this.duration = map.duration; this.buffer = buffer;
    this._hits = Object.fromEntries(HITS.map((b) => { const list = map.onsets.filter((o) => o.band === b); return [b, { list, t: list.map((o) => o.t) }]; }));
    if (this._src) this._stop();
    this._pos = 0; this._T = this._last = null;
    return this;
  }

  get playing() { return this._src !== null; }
  get volume() { return this._volume; }
  set volume(v) { this._volume = Math.max(0, +v || 0); if (this.gain) this.gain.gain.setTargetAtTime(this._volume, this.ctx.currentTime, 0.02); }
  /** The second of the song being heard now (where it stopped, when it is not playing). */
  get heard() {
    if (!this._src) return this._pos;
    return Math.min(this.duration, this._pos + Math.max(0, this.clock.heard - this._when) * this._rate);
  }
  /** Let the sound start: call it in a click or a key press. createShow() does this for you. */
  enable() { return this.silent ? Promise.resolve(false) : this.ctx.resume().then(() => true); }

  /** Play from second `pos`. A show does not call this: the timeline does, through drive(). */
  play(pos = this._pos, rate = 1) {
    if (this.silent) return this;
    this._stop();
    this._pos = Math.min(this.duration, Math.max(0, pos)); this._rate = rate;
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain(), t = this.ctx.currentTime + 0.005;
    src.buffer = this.buffer; src.playbackRate.value = rate; src.connect(g); g.connect(this.gain);
    g.gain.setValueAtTime(this._pos > 0 ? 0 : 1, t); if (this._pos > 0) g.gain.linearRampToValueAtTime(1, t + FADE);
    src.start(t, this._pos);
    this._src = { src, g }; this._when = t; this.starts++;
    return this;
  }
  pause() { this._pos = this.heard; this._stop(); return this; }
  _stop() {
    if (!this._src) return;
    const { src, g } = this._src, t = this.ctx.currentTime;
    this._src = null;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + FADE);
    src.stop(t + FADE); src.onended = () => g.disconnect();
  }

  /**
   * One frame: keep the song where the timeline is, and return the dt the timeline should advance by.
   *   timeline.advance(song.drive(timeline, dt));  song.update(timeline.t);
   */
  drive(timeline, dt) {
    if (this.silent || timeline.following) { if (this._src) this.pause(); return dt; }
    const T = timeline.t, s = T - this.at, rate = timeline.rate;
    const on = timeline.playing && !timeline.holding && rate > 0 && s >= 0 && s < this.duration && this.clock.live;
    if (!on) { if (this._src) this.pause(); this._T = null; return dt; }
    if (!this._src || rate !== this._rate || this._T === null || Math.abs(T - this._T) > 1e-6) {      // started, or somebody moved the playhead
      this.play(s - this.lead, rate); this._T = T;
      return 0;                                    // the picture waits for the sound to come out
    }
    // never backwards: the clock's estimate may wobble by a millisecond, a show must not
    const next = Math.max(T, this.at + this.heard + (s >= this.lead ? this.lead : Math.min(this.lead, s + dt * rate)));
    this._T = next;
    return (next - T) / rate;
  }

  /** Publish the map's signals for show second T (default: what is heard now). Returns what it published. */
  update(T) {
    const s = T === undefined ? this.heard + this.lead : T - this.at, m = this.map, S = this.signals;
    const inside = s >= 0 && s < this.duration;
    const i = Math.min(m.curves.level.length - 1, Math.floor(s * m.rate));
    const val = (k) => (inside ? m.curves[k][i] || 0 : 0);
    const env = (times, k) => (inside && k >= 0 ? Math.exp(-(s - times[k]) / this.decay) : 0);
    const b = lastAt(m.beats, s), next = m.beats[b + 1], here = m.beats[b];
    const out = { t: s, beat: b, phase: b >= 0 && next > here ? (s - here) / (next - here) : 0, beatEnv: env(m.beats, b), level: val('level'), low: val('low'), mid: val('mid'), high: val('high'), hits: {} };
    for (const n of HITS) { const h = this._hits[n], k = lastAt(h.t, s); out.hits[n] = env(h.t, k) * (k >= 0 ? h.list[k].strength : 0); }
    // pulses: what went by since the last frame. A jump (a seek, a loop) goes by nothing, as the timeline's cues do
    const from = this._last; this._last = s;
    if (S) {
      S.set('song/level', out.level); S.set('song/low', out.low); S.set('song/mid', out.mid); S.set('song/high', out.high);
      S.set('song/beat/phase', out.phase); S.set('song/beat/env', out.beatEnv);
      for (const n of HITS) S.set(`song/hit/${n}/env`, out.hits[n]);
      if (from !== null && s > from && s - from < 1) {
        for (let k = lastAt(m.beats, from) + 1; k <= b; k++) S.pulse('song/beat', { i: k, t: m.beats[k], late: s - m.beats[k] });
        for (const n of HITS) { const h = this._hits[n]; for (let k = lastAt(h.t, from) + 1; k < h.t.length && h.t[k] <= s; k++) S.pulse(`song/hit/${n}`, { t: h.t[k], strength: h.list[k].strength, late: s - h.t[k] }); }
      }
    }
    return out;
  }
  dispose() { if (!this.silent) { this._stop(); this.gain.disconnect(); } }
}

/**
 * Fetch, decode and read a song. `src`: an address, a File/Blob, an ArrayBuffer or an AudioBuffer. `map`: an address of a saved
 * map or the map itself (skips the analysis); left out, the song is analysed here. The rest goes to Song / analyzeSong.
 */
export async function loadSong(src, { map = null, ctx = null, onProgress = null, bpm, first, minBpm, maxBpm, sensitivity, ...rest } = {}) {
  const get = async (u, what) => {
    let r; try { r = await fetch(u); } catch (e) { throw new Error(`[audio] could not load the ${what} "${u}": ${e.message}`); }
    if (!r.ok) throw new Error(`[audio] could not load the ${what} "${u}": the server answered ${r.status}`);
    return r;
  };
  if (!ctx) { const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (AC) ctx = new AC({ latencyHint: 'playback' }); }
  let buffer = src;
  if (typeof src === 'string' || src instanceof URL) buffer = await (await get(src, 'song')).arrayBuffer();
  else if (typeof Blob !== 'undefined' && src instanceof Blob) buffer = await src.arrayBuffer();
  if (buffer instanceof ArrayBuffer) {
    if (!ctx) throw new Error('[audio] loadSong: this browser has no Web Audio');
    try { buffer = await ctx.decodeAudioData(buffer); } catch { throw new Error(`[audio] "${typeof src === 'string' ? src : src?.name || 'the file'}" is not a sound this browser can decode`); }
  }
  if (typeof buffer?.getChannelData !== 'function') throw new TypeError('[audio] loadSong: give an address, a File, an ArrayBuffer or an AudioBuffer');
  if (typeof map === 'string') map = await (await get(map, 'song map')).json();
  if (!map) map = await analyzeSongAsync(buffer, { onProgress, ...Object.fromEntries(Object.entries({ bpm, first, minBpm, maxBpm, sensitivity }).filter(([, v]) => v !== undefined)) });
  return new Song({ ...rest, map, buffer, ctx });
}
