// HeardClock: which second of the sound is the audience hearing NOW?
//
// AudioContext.currentTime is the second being computed, not the one leaving the speakers. The difference is the output latency:
// about 10–30 ms on a laptop's own speakers, 100–300 ms on Bluetooth. A picture drawn against currentTime is early by that much.
// It also moves in blocks, so two frames can read the same value. The browser can say which second left the output and when
// (getOutputTimestamp); a pair is sometimes stale, so the median of the recent ones is kept (the idea is audiorective's TimeMap,
// MIT; this is our own code). Without usable pairs: currentTime minus the browser's latency estimate.
//
// What it cannot know: the way after the browser's own estimate (a projector's delay, a PA's processor, 3 ms per metre of air).
// Measure that in the room and give it as `lead` (see Song).

const KEEP = 15, STEP = 0.05;        // pairs kept; a jump past 50 ms is a new device, not a stale pair

export class HeardClock {
  /** @param {AudioContext} ctx   @param {{now?:()=>number}} [o] now: page milliseconds (default performance.now) */
  constructor(ctx, { now = () => performance.now() } = {}) {
    if (!ctx || typeof ctx !== 'object' || !('currentTime' in ctx)) throw new TypeError('[audio] HeardClock: give the AudioContext the sound plays in');
    this.ctx = ctx; this._now = now; this._off = []; this._pair = ''; this._ct = -1; this._ctAt = 0;
  }
  /** Context seconds minus page seconds at the output, or null when the browser gives no usable pair. */
  _offset() {
    let ts = null;
    try { ts = this.ctx.getOutputTimestamp?.(); } catch { /* not in this browser */ }
    if (ts && ts.contextTime > 0 && ts.performanceTime > 0) {
      const id = ts.contextTime + '/' + ts.performanceTime, o = ts.contextTime - ts.performanceTime / 1000;
      if (id !== this._pair) {
        this._pair = id;
        if (this._off.length && Math.abs(o - this._off[this._off.length - 1]) > STEP) this._off = [];
        this._off.push(o); if (this._off.length > KEEP) this._off.shift();
      }
    }
    if (!this._off.length) return null;
    return [...this._off].sort((a, b) => a - b)[this._off.length >> 1];
  }
  /** The sound's clock is moving: the context runs and its time advanced in the last half second (no output device: it does not). */
  get live() {
    const p = this._now(), ct = this.ctx.currentTime;
    if (ct !== this._ct) { this._ct = ct; this._ctAt = p; }
    return this.ctx.state === 'running' && ct > 0 && p - this._ctAt < 500;
  }
  /** Context time, seconds, being heard now. Compare it with the time you gave start(when). */
  get heard() { return this.heardAt(this._now()); }
  /** Context time heard at a page time (ms): pass `event.timeStamp` to know what a player heard when they pressed. */
  heardAt(ms) {
    const ct = this.ctx.currentTime, o = this._offset(), ago = (this._now() - ms) / 1000;
    if (o !== null) { const h = o + ms / 1000; if (h <= ct - ago + 0.05 && h > ct - ago - 1) return h; }
    const l = +this.ctx.outputLatency || +this.ctx.baseLatency || 0;
    return ct - (l < 1 ? l : 0) - ago;
  }
  /** Page time (ms, as performance.now()) at which a sound started at context time `t` is heard. */
  pageTime(t) { const p = this._now(); return p + (t - this.heardAt(p)) * 1000; }
  /** Seconds from "computed" to "heard", now. */
  get latency() { return Math.max(0, this.ctx.currentTime - this.heard); }
}
