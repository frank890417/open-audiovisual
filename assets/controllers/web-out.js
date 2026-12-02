// /controllers/<id>/#send-midi — every device page as a Web MIDI controller for TouchDesigner, the way /controllers/web-midi/ is
// one: what a hand plays on the faceplate leaves through a virtual MIDI cable (IAC Driver, loopMIDI) with the real unit's
// channels and numbers. This file is only the page's buttons; the rules live in @openav/midi, the same ones the iframe and
// <oav-controller midi-out> use: ControllerHost.setOutput / setOutputChannel / releaseSent, embed.js virtualPort / tdChannel.
//   Off until Send MIDI is pressed (the browser's prompt answers a click). Only a virtual cable, or the port this visitor
//   picked before, is chosen for them; a hardware port only from the menu. Release all ends the notes this page sent, on
//   the channel each went out on, and nothing else (the engine's panic() would grow TouchDesigner 2,000-odd channels).

import { virtualPort, tdChannel, rechannel, describeMessage } from '../../packages/midi/embed.js?v=b950c899b';
import { parseMessage } from '../../packages/midi/parse.js?v=b950c899b';

const KEY = 'oav-web-midi-out', WEB_MIDI_KEY = 'oav-web-midi';   // the port picked here, else the one picked on /controllers/web-midi/
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));
const remembered = () => {
  for (const k of [KEY, WEB_MIDI_KEY]) { try { const p = JSON.parse(localStorage.getItem(k) || '{}')?.port; if (p) return p; } catch { /* private mode */ } }
  return '';
};
const remember = (port) => { try { localStorage.setItem(KEY, JSON.stringify({ port })); } catch { /* private mode */ } };

/** The TouchDesigner name a table cell shows on channel `ch` (null: the unit's own, in data-ch). */
function cellName(code, ch) {
  const [msg, a, b] = code.dataset.td.split(':'), c = ch || Number(code.dataset.ch);
  const one = (n) => tdChannel(msg === 'cc' ? { type: 'cc', ch: c, cc: Number(n) } : { type: 'noteon', ch: c, note: Number(n) });
  return b !== undefined ? `${one(a)}–${one(b)}` : one(a);
}

/**
 * @param {HTMLElement} el  the page's <oav-controller>
 * @param {object} O        strings: detail.out.run plus on / stop / pickOption (tools/controllers/en.mjs, zh.mjs)
 */
export function mountWebOut(el, O) {
  const $ = (id) => document.getElementById(id);
  const on = $('wo-on'), sel = $('wo-port'), chSel = $('wo-ch');
  if (!on || !el) return null;
  let sending = false, timer = 0, watching = false;

  const status = (text, bad = false) => { const s = $('wo-status'); s.textContent = text; s.toggleAttribute('data-bad', bad); };
  const open = () => sending && el.status?.outputState === 'open';
  const chWords = () => (el.core?.outChannel ? fill(O.chOne, { ch: el.core.outChannel }) : O.chOwn);
  const ready = () => { if (open()) status(fill(O.ready, { port: el.status.output, ch: chWords() })); };

  // what left (or would leave), and the channel TouchDesigner's MIDI In CHOP shows for it
  function show(m, sent) {
    if (!m) return;
    const td = tdChannel(m);
    $('wo-last').textContent = `${describeMessage(m)} · ch ${m.ch}${sent ? '' : ' ' + O.notSent}`;
    $('wo-td').textContent = !td ? O.tdNone : m.type === 'cc' ? `${td} = ${m.value}` : `${td} ${m.type === 'noteon' ? O.held : O.let}`;
  }
  el.addEventListener('sent', (e) => show(e.detail.message, true));
  el.addEventListener('control', (e) => {
    if (open() || e.detail.source !== 'ui' || !e.detail.bytes) return;
    const ch = el.core?.outChannel;
    show(parseMessage(ch ? rechannel(e.detail.bytes, ch) : e.detail.bytes), false);
  });

  function fillPorts() {
    const names = el.outputs();
    const opts = [Object.assign(document.createElement('option'), { value: '', textContent: O.pickOption })];
    for (const n of names) opts.push(Object.assign(document.createElement('option'), { value: n, textContent: n }));
    sel.replaceChildren(...opts);
    sel.value = el.status?.output && names.includes(el.status.output) ? el.status.output : '';
    sel.hidden = !sending;
  }
  el.addEventListener('status', () => {
    if (!sending) return;
    if (sel.options.length - 1 !== el.outputs().length || sel.value !== (el.status.output || '')) fillPorts();   // hot-plug, or the host moved
    const s = el.status;
    if (s.outputState === 'missing') status(fill(O.portGone, { port: sel.dataset.want || '' }), true);
    else if (s.outputState === 'open') ready();
  });

  async function start() {
    on.disabled = true;
    status(O.asking);
    await el.ready;
    const names = await el.requestMidi();
    on.disabled = false;
    if (!el.midi) { status(O.noMidi, true); return; }
    sending = true;
    on.setAttribute('aria-pressed', 'true'); on.textContent = O.stop;
    const pick = virtualPort(names, remembered());
    if (pick) { sel.dataset.want = pick; await el.setOutput(pick); }
    fillPorts();
    if (!names.length) status(O.noPorts, true);
    else if (!open()) status(O.pick);
    else ready();
    if (!watching && el.midi.onDevices) {
      watching = true;
      el.midi.onDevices(() => { if (sending && sel.options.length - 1 !== el.outputs().length) { fillPorts(); if (!open()) status(el.outputs().length ? O.pick : O.noPorts, !el.outputs().length); } });
    }
  }
  function stop() {
    el.releaseSent();                 // the notes end before the port closes
    el.setOutput(null);
    sending = false;
    on.setAttribute('aria-pressed', 'false'); on.textContent = O.on;
    sel.hidden = true;
    status(O.off);
  }
  on.addEventListener('click', () => (sending ? stop() : start()));

  sel.addEventListener('change', async () => {
    const v = sel.value;
    if (!v) { el.setOutput(null); status(O.pick); return; }
    sel.dataset.want = v; remember(v);
    await el.setOutput(v);
    ready();
  });

  // the channel: the unit's own (each control's), or everything on one; the table's TouchDesigner column follows
  chSel.addEventListener('change', () => {
    const ch = el.setOutputChannel(chSel.value ? Number(chSel.value) : null);
    for (const code of document.querySelectorAll('code.td[data-td]')) code.textContent = cellName(code, ch);
    ready();
  });

  $('wo-panic').addEventListener('click', () => {
    const n = el.releaseSent();
    status(fill(O.released, { n }));
    clearTimeout(timer); timer = setTimeout(ready, 1500);
  });

  return { start, stop, get sending() { return sending; } };
}
