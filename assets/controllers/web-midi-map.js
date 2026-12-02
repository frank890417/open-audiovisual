// /controllers/web-midi/ — the part that decides what goes out, kept free of the DOM so tests/web-midi.test.js can run it.
// A @openav/surface widget says "surface/main/f1 = 0.5"; this file turns that into MIDI bytes and into the channel name
// TouchDesigner's MIDI In CHOP will show for it (ch1ctrl20, ch1n36), so a student sees on the page the name to look for in TD.

import { tdChannel } from '../../packages/midi/embed.js?v=e516f9f76';

/** What the page sends unless the visitor changes it. CC 20–23 and notes 36–43 are free on most synths and DAWs;
 *  CC 74 is the one TouchDesigner tutorials (and the Hahow lesson 8 demo) already listen to. */
export const DEFAULTS = Object.freeze({ channel: 1, ccs: [20, 21, 22, 23], xy: [74, 71], note: 36, pads: 8 });

const int7 = (n) => Math.max(0, Math.min(127, Math.round(n)));
const isInt7 = (n) => Number.isInteger(n) && n >= 0 && n <= 127;

/**
 * A settings object from anything (URL params, storage, form fields): every number clamped into MIDI's range,
 * anything unreadable replaced by its default. Never throws.
 * @param {object} [o] { channel, ccs: [4], xy: [2], note }
 */
export function normalizeConfig(o = {}) {
  const num = (v, d) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
  const list = (v, d) => (Array.isArray(v) ? v : typeof v === 'string' ? v.split(',') : []).slice(0, d.length);
  const ccs = DEFAULTS.ccs.map((d, i) => int7(num(list(o.ccs, DEFAULTS.ccs)[i], d)));
  const xy = DEFAULTS.xy.map((d, i) => int7(num(list(o.xy, DEFAULTS.xy)[i], d)));
  const channel = Math.max(1, Math.min(16, Math.round(num(o.channel, DEFAULTS.channel))));
  const note = Math.max(0, Math.min(127 - (DEFAULTS.pads - 1), Math.round(num(o.note, DEFAULTS.note))));
  return { channel, ccs, xy, note, pads: DEFAULTS.pads };
}

/** Settings from a query string: ?ch=2&cc=20,21,22,23&xy=74,71&note=36 (what the course notes link to). */
export function configFromQuery(search = '') {
  const q = new URLSearchParams(search);
  const o = {};
  if (q.has('ch')) o.channel = q.get('ch');
  if (q.has('cc')) o.ccs = q.get('cc');
  if (q.has('xy')) o.xy = q.get('xy');
  if (q.has('note')) o.note = q.get('note');
  return o;
}

/**
 * The name a TouchDesigner MIDI In CHOP gives this message, with "1 Based Index" off (the lesson 8 demo files have it off).
 * Measured on TD 2025.33230: a CC arrives as ch1ctrl20 with its raw value 0–127, a note as ch1n36.
 * @param {{type:'cc'|'noteon'|'noteoff', ch:number, cc?:number, note?:number}} m
 */
export function tdName(m) {
  return tdChannel(m.type === 'cc' ? m : { ...m, type: 'noteon' });   // one rule for the whole site: @openav/midi embed.js
}

/** The value the TD channel holds after this message: the CC value, the velocity of a note on, 0 after a note off. */
export const tdValue = (m) => (m.type === 'cc' ? m.value : m.type === 'noteon' ? m.vel : 0);

/** Bytes for one message (channel 1–16). */
export function bytesOf(m) {
  const s = m.ch - 1;
  if (m.type === 'cc') return [0xb0 | s, m.cc & 127, m.value & 127];
  if (m.type === 'noteon') return [0x90 | s, m.note & 127, Math.max(1, m.vel & 127)];
  return [0x80 | s, m.note & 127, 0];
}

/**
 * The page's controls, in order: what each one is called on the surface and what it sends.
 * @returns {{id:string, kind:'fader'|'knob'|'xy-x'|'xy-y'|'pad', msg:object}[]}  msg as for tdName (a pad's is its note on)
 */
export function controlsOf(cfg) {
  const c = normalizeConfig(cfg), ch = c.channel;
  return [
    ...c.ccs.map((cc, i) => ({ id: `f${i + 1}`, kind: i < 2 ? 'fader' : 'knob', msg: { type: 'cc', ch, cc } })),
    { id: 'xy/x', kind: 'xy-x', msg: { type: 'cc', ch, cc: c.xy[0] } },
    { id: 'xy/y', kind: 'xy-y', msg: { type: 'cc', ch, cc: c.xy[1] } },
    ...Array.from({ length: c.pads }, (_, i) => ({ id: `pads/${i}`, kind: 'pad', msg: { type: 'noteon', ch, note: c.note + i } })),
  ];
}

/**
 * One surface signal → the MIDI message it means, or null for the ones that carry nothing new
 * (`…/raw` twins, the pads' `hit` pulse, the XY's `down`).
 * @param {string} name   e.g. 'surface/main/f1', 'surface/main/xy/x', 'surface/main/pads/3'
 * @param {number} value  0..1 (a pad: its velocity while held, 0 when let go)
 */
export function messageFor(name, value, cfg) {
  const c = normalizeConfig(cfg), ch = c.channel;
  const m = /^surface\/[\w-]+\/(.+)$/.exec(name);
  if (!m || typeof value !== 'number') return null;
  const id = m[1];
  let r;
  if ((r = /^f([1-4])$/.exec(id))) return { type: 'cc', ch, cc: c.ccs[+r[1] - 1], value: int7(value * 127) };
  if (id === 'xy/x') return { type: 'cc', ch, cc: c.xy[0], value: int7(value * 127) };
  if (id === 'xy/y') return { type: 'cc', ch, cc: c.xy[1], value: int7(value * 127) };
  if ((r = /^pads\/(\d+)$/.exec(id))) {
    const i = +r[1];
    if (i >= c.pads) return null;
    const note = c.note + i;
    return value > 0 ? { type: 'noteon', ch, note, vel: Math.max(1, int7(value * 127)) } : { type: 'noteoff', ch, note };
  }
  return null;
}

/**
 * Drops a CC whose 7-bit value has not changed: an XY sends x and y on every move, a fader 100 steps a second,
 * and TD only needs to hear a number when it is a new number. Notes always pass.
 */
export class CcFilter {
  constructor() { this.last = new Map(); }
  pass(m) {
    if (m.type !== 'cc') return true;
    const k = `${m.ch}:${m.cc}`;
    if (this.last.get(k) === m.value) return false;
    this.last.set(k, m.value);
    return true;
  }
  clear() { this.last.clear(); }
}

/** Short text for the log: "CC 20 = 64 · ch 1", "Note on 36 · vel 100 · ch 1", "Note off 36 · ch 1". */
export function describeMessage(m, words = { on: 'Note on', off: 'Note off', vel: 'vel', ch: 'ch' }) {
  if (m.type === 'cc') return `CC ${m.cc} = ${m.value} · ${words.ch} ${m.ch}`;
  if (m.type === 'noteon') return `${words.on} ${m.note} · ${words.vel} ${m.vel} · ${words.ch} ${m.ch}`;
  return `${words.off} ${m.note} · ${words.ch} ${m.ch}`;
}

export { isInt7 };
