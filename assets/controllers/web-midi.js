// /controllers/web-midi/ — the page as a MIDI controller. A @openav/surface panel (faders, knobs, XY, pads) feeds a sink;
// web-midi-map.js says what MIDI each move means and what TouchDesigner will call it; @openav/midi's Midi engine sends it to
// the port the visitor picked (IAC Driver, loopMIDI). Nothing asks for MIDI until Connect is pressed.
// Nothing is sent to a port the visitor did not pick, or that is not a virtual cable: a page that sends notes into the first
// port it finds can make a hardware synth sound. The panic here releases this page's notes on its channel only: the engine's
// full panic() sends 2,000-odd messages on 16 channels, and TouchDesigner's MIDI In CHOP would grow a channel for each one.
// window.oavWebMidi is there for devtools and scripted checks, like window.openav in the examples.

import { Midi } from '../../packages/midi/index.js?v=2d88fbf74';
import { Surface } from '../../packages/surface/index.js?v=2d88fbf74';
import { isVirtualPort } from '../../packages/midi/embed.js?v=2d88fbf74';
import { normalizeConfig, configFromQuery, messageFor, bytesOf, tdName, tdValue, CcFilter, describeMessage, controlsOf } from './web-midi-map.js?v=2d88fbf74';

const T = JSON.parse(document.getElementById('ctl-i18n').textContent);
const S = T.s, N = T.names;
const $ = (id) => document.getElementById(id);
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));
const KEY = 'oav-web-midi';
const VIRTUAL = { test: isVirtualPort };   // a port that is a cable into other software (macOS IAC, loopMIDI, Windows MIDI Services), safe to pre-select

const stored = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
const store = () => { try { localStorage.setItem(KEY, JSON.stringify({ channel: cfg.channel, ccs: cfg.ccs, xy: cfg.xy, note: cfg.note, port: chosen })); } catch { /* private mode */ } };

const query = new URLSearchParams(location.search);
let cfg = normalizeConfig({ ...stored(), ...configFromQuery(location.search) });
const wantOut = query.get('out') || stored().port || '';
let midi = null, chosen = '';
const held = new Map();          // "ch:note" → the note on still sounding
const filter = new CcFilter();

// ------------------------------------------------------------------ status line
function status(text, bad = false) { $('wm-status').textContent = text; if (bad) $('wm-status').setAttribute('data-bad', ''); else $('wm-status').removeAttribute('data-bad'); }
const armed = () => !!(midi && chosen && midi.out && midi.out.name === chosen && midi.out.state !== 'disconnected');
function ready() { if (armed()) status(fill(S.ready, { port: chosen, ch: cfg.channel })); }

// ------------------------------------------------------------------ what was sent
const log = [];
function show(m, live) {
  const text = describeMessage(m, T.words);
  // a CC arrives in TD as its raw 0–127 (measured); a note's level there depends on the CHOP's settings, so only on / off is promised
  const td = m.type === 'cc' ? `${tdName(m)} = ${tdValue(m)}` : `${tdName(m)} ${m.type === 'noteon' ? T.words.held : T.words.released}`;
  $('wm-last').textContent = live ? text : `${text} ${S.notSent}`;
  $('wm-td').textContent = td;
  log.unshift([text, td]);
  log.length = Math.min(log.length, 10);
  $('wm-log').replaceChildren(...log.map(([a, b]) => {
    const li = document.createElement('li');
    li.append(Object.assign(document.createElement('span'), { textContent: a }), Object.assign(document.createElement('b'), { textContent: b }));
    return li;
  }));
}

function send(m) {
  const k = `${m.ch}:${m.note}`;
  if (m.type === 'noteon') held.set(k, m); else if (m.type === 'noteoff') held.delete(k);
  const live = armed();
  if (live) midi.send(bytesOf(m));
  show(m, live);
  return live;
}

// ------------------------------------------------------------------ the surface
function layout() {
  const [a, b, c, d] = cfg.ccs, [x, y] = cfg.xy, n = cfg.note;
  const cc = { min: 0, max: 127, step: 1, def: 0 };
  return { version: 1, title: 'Web MIDI', pages: [{
    id: 'main', title: 'MIDI', grid: { cols: 12, rows: 4 },
    widgets: [
      { id: 'f1', type: 'fader', label: `CC ${a}`, x: 0, y: 0, w: 1, h: 4, color: 'amber', orient: 'v', ...cc },
      { id: 'f2', type: 'fader', label: `CC ${b}`, x: 1, y: 0, w: 1, h: 4, color: 'amber', orient: 'v', ...cc },
      { id: 'f3', type: 'knob', label: `CC ${c}`, x: 2, y: 0, w: 2, h: 2, color: 'cyan', ...cc },
      { id: 'f4', type: 'knob', label: `CC ${d}`, x: 2, y: 2, w: 2, h: 2, color: 'cyan', ...cc },
      { id: 'xy', type: 'xy', label: `XY · CC ${x} / ${y}`, x: 4, y: 0, w: 4, h: 4, color: 'magenta' },
      { id: 'pads', type: 'pads', label: `${N.padsLabel} ${n}–${n + cfg.pads - 1}`, rows: 2, cols: 4, labels: Array.from({ length: cfg.pads }, (_, i) => String(n + i)), x: 8, y: 0, w: 4, h: 4, color: 'lime' },
    ],
    // a phone held upright: faders and knobs on top, the XY pad and the pads under them, nothing scrolls inside the panel
    portrait: { grid: { cols: 4, rows: 10 }, place: { f1: { x: 0, y: 0, w: 1, h: 4 }, f2: { x: 1, y: 0, w: 1, h: 4 }, f3: { x: 2, y: 0, w: 2, h: 2 }, f4: { x: 2, y: 2, w: 2, h: 2 }, xy: { x: 0, y: 4, w: 4, h: 3 }, pads: { x: 0, y: 7, w: 4, h: 3 } } },
  }] };
}

function sink(name, value, info = {}) {
  if (info.pulse || name.endsWith('/raw')) return;      // pads/hit (the same press as pads/<n>) and the raw twins carry nothing new
  const m = messageFor(name, value, cfg);
  if (!m || !filter.pass(m)) return;                   // an XY reports both axes on every move: only a new 7-bit value leaves
  send(m);
}

const surface = new Surface($('wm-surface'), { layout: layout(), sink, tabs: false });

// ------------------------------------------------------------------ the numbers (channel, CCs, notes)
const nameOf = (c) => (c.kind === 'pad' ? `${N.pad} ${Number(c.id.split('/')[1]) + 1}` : c.kind === 'xy-x' ? N.xyX : c.kind === 'xy-y' ? N.xyY
  : `${N[c.kind]} ${c.kind === 'fader' ? c.id.slice(1) : Number(c.id.slice(1)) - 2}`);
function table() {
  $('wm-table').replaceChildren(...controlsOf(cfg).map((c) => {
    const tr = document.createElement('tr');
    const cells = [nameOf(c), c.kind === 'pad' ? `${T.words.on} ${c.msg.note} · ${T.words.ch} ${c.msg.ch}` : `CC ${c.msg.cc} · ${T.words.ch} ${c.msg.ch}`, tdName(c.msg), c.kind === 'pad' ? T.table.noteValue : T.table.ccValue];
    cells.forEach((t, i) => {
      const td = document.createElement(i ? 'td' : 'th');
      if (!i) td.scope = 'row';
      if (i === 1 || i === 2) td.appendChild(Object.assign(document.createElement('code'), { textContent: t })); else td.textContent = t;
      tr.appendChild(td);
    });
    return tr;
  }));
}
function fields() {
  $('wm-ch').value = String(cfg.channel);
  cfg.ccs.forEach((v, i) => { $(`wm-cc${i + 1}`).value = v; });
  $('wm-xy1').value = cfg.xy[0]; $('wm-xy2').value = cfg.xy[1]; $('wm-note').value = cfg.note;
}
function releaseHeld() { for (const m of [...held.values()]) send({ type: 'noteoff', ch: m.ch, note: m.note }); }
function apply(next) {
  releaseHeld();                                          // a note must end on the channel and number it started on
  const was = JSON.stringify(layout());
  cfg = normalizeConfig(next);
  filter.clear();
  if (JSON.stringify(layout()) !== was) surface.setLayout(layout());   // a new channel keeps the faders where they are
  table(); fields(); store(); ready();
}
$('wm-ch').addEventListener('change', () => apply({ ...cfg, channel: $('wm-ch').value }));
$('wm-form').addEventListener('change', () => apply({
  ...cfg, ccs: [1, 2, 3, 4].map((i) => $(`wm-cc${i}`).value), xy: [$('wm-xy1').value, $('wm-xy2').value], note: $('wm-note').value,
}));
$('wm-form').addEventListener('submit', (e) => e.preventDefault());
$('wm-reset').addEventListener('click', () => apply({ channel: cfg.channel }));

// panic: every note this page started, plus every pad note on the current channel (a note on whose note off got lost)
$('wm-panic').addEventListener('click', () => {
  const notes = new Map(held);
  for (let i = 0; i < cfg.pads; i++) notes.set(`${cfg.channel}:${cfg.note + i}`, { ch: cfg.channel, note: cfg.note + i });
  for (const m of notes.values()) send({ type: 'noteoff', ch: m.ch, note: m.note });
  status(fill(S.released, { n: notes.size }));
  setTimeout(ready, 1500);
});
addEventListener('pagehide', releaseHeld);

// ------------------------------------------------------------------ MIDI out
function choose(name) {
  if (!midi || !name || !midi.outputs.some((o) => o.name === name)) return;
  chosen = name; filter.clear(); store();
  midi.selectOutput(name);
  ready();
}
// hot-plug and our own selectOutput() both report here; one redraw per turn of the event loop
let queued = false;
const refresh = () => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; fillPorts(); }); };
function fillPorts() {
  if (!midi) return;
  const sel = $('wm-port');
  const outs = midi.outputs.filter((o) => o.state !== 'disconnected');
  const opts = [Object.assign(document.createElement('option'), { value: '', textContent: S.pickOption })];
  for (const o of outs) opts.push(Object.assign(document.createElement('option'), { value: o.name, textContent: o.name }));
  sel.replaceChildren(...opts);
  sel.hidden = !outs.length;
  $('wm-connect').hidden = !!outs.length;
  if (!outs.length) { status(S.noPorts, true); return; }
  if (!chosen) {
    // the visitor's earlier choice or ?out=, else the first virtual cable; never a hardware port on our own
    const pick = (wantOut && (outs.find((o) => o.name === wantOut) || outs.find((o) => o.name.includes(wantOut)))) || outs.find((o) => VIRTUAL.test(o.name));
    if (pick) choose(pick.name);
  } else if (!outs.some((o) => o.name === chosen)) status(fill(S.portGone, { port: chosen }), true);
  else if (midi.out?.name !== chosen) midi.selectOutput(chosen);
  sel.value = outs.some((o) => o.name === chosen) ? chosen : '';
  if (!chosen) status(S.pick);
  else ready();
}
$('wm-port').addEventListener('change', () => { const v = $('wm-port').value; if (v) choose(v); else { chosen = ''; store(); status(S.pick); } });

async function connect() {
  if (midi) return fillPorts();
  status(S.asking);
  const m = new Midi({ prefer: ['IAC', 'loopMIDI'] });
  if (!(await m.enable())) { status(S.noMidi, true); return; }
  midi = m;
  midi.onDevices(refresh);
  midi.onOutput(refresh);
  fillPorts();
}
$('wm-connect').addEventListener('click', connect);

fields(); table();
window.oavWebMidi = { surface, get midi() { return midi; }, get config() { return cfg; }, get port() { return chosen; }, connect, choose, send };
