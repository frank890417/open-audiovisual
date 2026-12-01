// Every controller page, and every embed, as a Web MIDI controller into TouchDesigner (2026-12-01).
// /controllers/web-midi/ was the first page that sent MIDI into a virtual cable on purpose; this is the same feature for every
// device: the rules live in @openav/midi (embed.js: VIRTUAL_PORTS, isVirtualPort, virtualPort, tdChannel, tdMap, rechannel,
// SentNotes; ControllerHost: setOutputChannel, releaseSent, the `sent` event), the device pages and the iframe only wire them.
// "Red before" on each test says what the code of the day before did. The bytes leaving a real IAC Driver Port2 were read with
// mido in a real Chromium (the release notes have them); here they leave a fake MIDIAccess.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as embed from '../packages/midi/embed.js';
import { createController, parseMessage, PROFILES } from '../packages/midi/index.js';
import { normalizeProfile } from '../packages/midi/profiles.js';

const { VIRTUAL_PORTS, isVirtualPort, virtualPort, tdChannel, tdMap, rechannel, SentNotes, parseEmbedOptions, findPort, EMBED_ATTRS, EMBED_EVENTS } = embed;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const noStore = { getItem: () => null, setItem: () => {} };
const port = (name, type = 'output') => ({ id: `${name}-${type}`, name, type, state: 'connected', connection: 'open', manufacturer: 'fake', onmidimessage: null, sent: [],
  send(b) { this.sent.push(Array.from(b)); } });
const access = (outs) => ({ inputs: new Map(), outputs: new Map(outs.map((p) => [p.id, p])), onstatechange: null, sysexEnabled: false });
const lpd8 = () => normalizeProfile(PROFILES.find((p) => p.id === 'akai-lpd8'));

test('virtual cables: IAC (as Chrome lists it, and on a Mac in Chinese), loopMIDI, a loopback; never a controller', () => {
  // red before: no such rule in @openav/midi (only a private regex inside /controllers/web-midi/)
  for (const n of ['IAC DriverPort2', 'IAC Driver Bus 1', 'IAC 驅動程式 匯流排 1', 'loopMIDI Port', 'MIDI Loopback']) assert.ok(isVirtualPort(n), n);
  for (const n of ['LPD8 mk2', 'Minilab3 MIDI', 'Launchpad Mini MK3 LPMiniMK3 MIDI', '', null]) assert.ok(!isVirtualPort(n), String(n));
  const ports = [{ name: 'Minilab3 MIDI' }, { name: 'IAC DriverPort2' }];
  assert.equal(findPort(ports, VIRTUAL_PORTS).name, 'IAC DriverPort2', 'VIRTUAL_PORTS is a port query: the hardware listed first is passed over');
});

test('virtualPort: the remembered or named port, else the first virtual cable, else none: a hardware port only by name', () => {
  // red before: the embed's midi-out="ask" opened nothing after the click, and a page that picks "the first port" picks hardware
  const names = ['LPD8 mk2', 'IAC DriverBus 1', 'IAC DriverPort2'];
  assert.equal(virtualPort(names), 'IAC DriverBus 1');
  assert.equal(virtualPort(names, 'IAC DriverPort2'), 'IAC DriverPort2', 'exact');
  assert.equal(virtualPort(names, 'port2'), 'IAC DriverPort2', 'substring, any case (?out=port2)');
  assert.equal(virtualPort(['LPD8 mk2', 'Minilab3 MIDI']), null, 'no virtual cable: nothing is chosen for the visitor');
  assert.equal(virtualPort(['LPD8 mk2'], 'LPD8'), 'LPD8 mk2', 'named: a choice, so it is allowed');
  assert.equal(virtualPort(names, 'gone port'), 'IAC DriverBus 1', 'a remembered port that is not there falls back to a virtual one');
  assert.equal(virtualPort([], 'IAC'), null);
});

test('TouchDesigner names: ch<ch>ctrl<cc> and ch<ch>n<note> (MIDI In CHOP, 1 Based Index off); null where nothing was measured', () => {
  // red before: tdName lived only in assets/controllers/web-midi-map.js, and called anything that was not a CC a note
  assert.equal(tdChannel(parseMessage([0xb0, 74, 100])), 'ch1ctrl74');
  assert.equal(tdChannel(parseMessage([0x99, 36, 90])), 'ch10n36');
  assert.equal(tdChannel(parseMessage([0x89, 36, 0])), 'ch10n36', 'a note off has its note on\'s name');
  assert.equal(tdChannel(parseMessage([0x90, 36, 0])), 'ch1n36', 'velocity 0 = note off');
  assert.equal(tdChannel(parseMessage([0xe0, 0, 64])), null, 'pitch bend: not measured in TD, so no name is made up');
  assert.equal(tdChannel(parseMessage([0xd0, 64])), null, 'channel pressure');
  assert.equal(tdChannel(null), null);
});

test('tdMap: a profile → each control\'s message and TD channel, on the unit\'s own channels (LPD8: knobs ch 1, pads ch 10) or all on one', () => {
  // red before: a device page showed no TouchDesigner name, and nothing turned a profile into them
  const p = lpd8(), m = tdMap(p), by = Object.fromEntries(m.map((r) => [r.id, r]));
  assert.equal(m.length, p.controls.length);
  assert.deepEqual(by.k1, { id: 'k1', type: 'knob', msg: 'cc', ch: 1, number: 70, to: null, td: 'ch1ctrl70' });
  assert.deepEqual(by.pad1, { id: 'pad1', type: 'pad', msg: 'note', ch: 10, number: 36, to: null, td: 'ch10n36' });
  const one = Object.fromEntries(tdMap(p, { channel: 2 }).map((r) => [r.id, r.td]));
  assert.equal(one.k1, 'ch2ctrl70'); assert.equal(one.pad1, 'ch2n36');
  assert.equal(tdMap(p, { channel: 17 })[0].td, m[0].td, 'an impossible channel changes nothing');
  // keys are a range, pitch bend has no measured name
  const keys = tdMap({ controls: [{ id: 'keys', type: 'keys', from: 48, to: 72, ch: 1 }, { id: 'pb', type: 'wheel', msg: 'pitchbend', ch: 1 }] });
  assert.equal(keys[0].td, 'ch1n48–ch1n72'); assert.equal(keys[1].td, null);
  // every shipped profile: a name for every CC and note control, on the channel the profile says
  for (const raw of PROFILES) {
    const q = normalizeProfile(raw);
    for (const [i, r] of tdMap(q).entries()) {
      const c = q.controls[i];
      if (c.type !== 'keys' && (c.msg === 'cc' || c.msg === 'note')) assert.equal(r.td, c.msg === 'cc' ? `ch${c.ch}ctrl${c.cc}` : `ch${c.ch}n${c.note}`, `${q.id}/${c.id}`);
    }
  }
});

test('rechannel: only the status byte\'s channel changes; system messages and bad channels leave it alone', () => {
  // red before: no way to send a device's messages on another channel without rebuilding the controller
  assert.deepEqual(rechannel([0x99, 36, 100], 1), [0x90, 36, 100]);
  assert.deepEqual(rechannel([0xb0, 70, 64], 16), [0xbf, 70, 64]);
  assert.deepEqual(rechannel([0xf8], 3), [0xf8]);
  assert.deepEqual(rechannel([0xb0, 70, 64], 0), [0xb0, 70, 64]);
  assert.deepEqual(rechannel(Uint8Array.of(0x80, 1, 0), null), [0x80, 1, 0]);
});

test('SentNotes: Release all ends the notes that were sent, each on its own channel, and nothing else', () => {
  // red before: the element had no Release all; the engine's panic() is 16 × 128 note-offs + 48 CCs = 2,096 messages
  const s = new SentNotes();
  s.track([0x99, 36, 100]).track([0x99, 38, 90]).track([0x99, 36, 80]).track([0x89, 36, 0]).track([0xb0, 70, 64]).track([0x90, 60, 0]);
  assert.equal(s.size, 2, 'two notes, once each; a CC and a velocity-0 note on are not notes that sound');
  assert.deepEqual(s.releaseBytes(), [[0x89, 36, 0], [0x89, 38, 0]]);
  assert.equal(s.size, 0);
  assert.deepEqual(s.releaseBytes(), [], 'released once: a second press sends nothing');
});

test('ControllerHost: an LPD8 into IAC DriverPort2 with its own numbers, a `sent` event with the TD name, nothing to the hardware port', async () => {
  // red before: no `sent` event, no setOutputChannel / releaseSent
  const iac = port('IAC DriverPort2'), hw = port('LPD8 mk2');
  const host = createController('akai-lpd8', { storage: noStore, requestAccess: async () => access([hw, iac]) });
  const sent = []; host.on('sent', (d) => sent.push(d));
  assert.equal(await host.setOutput(VIRTUAL_PORTS), 'IAC DriverPort2', 'the first virtual cable, past the LPD8 listed first');
  host.set('k1', 0.5);
  host.set('pad1', 0.8); host.set('pad1', 0);
  assert.deepEqual(iac.sent, [[0xb0, 70, 64], [0x99, 36, 102], [0x89, 36, 0]], 'the LPD8\'s own CC 70 on ch 1 and note 36 on ch 10');
  assert.deepEqual(sent.map((d) => d.td), ['ch1ctrl70', 'ch10n36', 'ch10n36']);
  assert.equal(sent[0].port, 'IAC DriverPort2'); assert.deepEqual(sent[0].message, { type: 'cc', ch: 1, cc: 70, value: 64 });
  assert.equal(hw.sent.length, 0, 'a hardware port nobody chose hears nothing');

  // everything on channel 1: a held pad is let go on channel 10 first
  iac.sent.length = 0;
  host.set('pad2', 1);
  assert.equal(host.setOutputChannel(1), 1);
  host.set('pad3', 1); host.set('k2', 1);
  assert.deepEqual(iac.sent, [[0x99, 37, 127], [0x89, 37, 0], [0x90, 38, 127], [0xb0, 71, 127]]);
  assert.equal(sent.at(-1).td, 'ch1ctrl71');

  // Release all: pad3 (held) is let go, then one note-off per note sent since the last release, each where it went out
  iac.sent.length = 0;
  const n = host.releaseSent();
  assert.equal(n, 3, 'notes 36 and 37 on ch 10, 38 on ch 1');
  assert.deepEqual(iac.sent.slice(0, 1), [[0x80, 38, 0]], 'the held pad first, by the hand that holds it');
  assert.deepEqual(iac.sent.slice(1).sort(), [[0x89, 36, 0], [0x89, 37, 0], [0x80, 38, 0]].sort());
  assert.ok(iac.sent.length <= 4, `a handful of messages, not a 16-channel sweep (${iac.sent.length})`);
  assert.equal(host.releaseSent(), 0, 'nothing sent since: nothing to release');

  // back to the unit's channels; closing the output ends what is held there
  assert.equal(host.setOutputChannel(null), null);
  host.set('pad4', 1);
  iac.sent.length = 0;
  await host.setOutput(null);
  assert.ok(iac.sent.some((b) => b[0] === 0x89 && b[1] === 39), 'turning the output off let go of pad 4');
  host.set('pad5', 1);
  assert.ok(!iac.sent.some((b) => b[1] === 40), 'off: nothing leaves');
  host.dispose();
});

test('switching the output ends the notes on the port they went to, then forgets them', async () => {
  // red before: a note held into one port was let go on the new one, and the old port kept it sounding
  const a = port('IAC DriverBus 1'), b = port('loopMIDI Port');
  const host = createController('akai-lpd8', { storage: noStore, requestAccess: async () => access([a, b]) });
  await host.setOutput('IAC DriverBus 1');
  host.set('pad1', 1); host.set('pad1', 0); host.set('pad2', 1);
  a.sent.length = 0;
  await host.setOutput('loopMIDI Port');
  assert.ok(a.sent.some((x) => x[0] === 0x89 && x[1] === 36) && a.sent.some((x) => x[0] === 0x89 && x[1] === 37), 'both notes ended on IAC');
  assert.equal(b.sent.length, 0, 'the new port hears no note-off for a note it never got');
  assert.equal(host.releaseSent(), 0);
  host.dispose();
});

test('embed options: midi-out="virtual" (also on, auto), and `out` as a short name, for ?out=iac on the iframe', () => {
  // red before: `out` was not read, and midi-out="on" asked setOutput(null), which opened nothing
  const q = (s) => parseEmbedOptions(new URLSearchParams(s)).midiOut;
  assert.deepEqual(q('out=iac'), { mode: 'on', port: 'iac' });
  assert.deepEqual(q('out=virtual'), { mode: 'on', port: null });
  assert.deepEqual(q('out=ask'), { mode: 'ask', port: null });
  assert.deepEqual(q('out'), { mode: 'ask', port: null }, 'bare: a button');
  assert.deepEqual(q('midi-out=IAC&out=loopMIDI'), { mode: 'on', port: 'IAC' }, 'midi-out wins');
  assert.deepEqual(q(''), { mode: 'off', port: null }, 'nothing given: nothing is sent and nothing is asked');
  assert.ok(EMBED_ATTRS.includes('out'), 'frame.js copies every EMBED_ATTRS query parameter onto the element');
  assert.ok(EMBED_EVENTS.includes('sent'), 'the iframe posts `sent` to its page');
  const el = read('packages/midi/element.js');
  assert.ok(/m\.port \|\| VIRTUAL_PORTS/.test(el), 'the element opens the first virtual cable for a port-less midi-out');
  assert.ok(/virtualPort\(core\.outputs\(\)/.test(el), 'after the ask click, a virtual cable is chosen');
  assert.ok(/releaseSent\(\)/.test(el), 'the toolbar has Release all');
});

test('every device page has Send MIDI (off), a channel menu with the unit\'s own channels, Release all and a TouchDesigner column', async () => {
  // red before: a device page only played on screen; its MIDI table had no TouchDesigner column
  const { catalog } = await import('../tools/controllers/page.mjs');
  const cat = catalog();
  assert.ok(cat.pages.length >= 50);
  for (const d of cat.pages) for (const lang of ['en', 'zh']) {
    const rel = `${lang === 'zh' ? 'zh/' : ''}controllers/${d.p.id}/index.html`, s = read(rel);
    assert.ok(s.includes('id="send-midi"') && s.includes('id="wo-on" aria-pressed="false"') && s.includes('id="wo-panic"'), `${rel}: the Send MIDI panel, off`);
    assert.ok(/<select id="wo-ch"><option value="">[^<]+<\/option>(<option value="\d+">\d+<\/option>){16}<\/select>/.test(s), `${rel}: the unit's channels, then 1–16`);
    assert.ok(!/<oav-controller id="d-ctl"[^>]*midi-out/.test(s), `${rel}: the element itself never sends (the panel does, after a click)`);
    const first = tdMap(d.p).find((r) => r.td);
    if (first) assert.ok(s.includes(`<code class="td" data-td="${first.msg}:${first.number}${first.to != null ? ':' + first.to : ''}" data-ch="${first.ch}">${first.td}</code>`), `${rel}: TD column ${first.td}`);
  }
  const lp = read('controllers/akai-lpd8/index.html');
  assert.ok(lp.includes('>ch10n36</code>') && lp.includes('>ch1ctrl70</code>') && lp.includes('As the unit (1, 10)'));
  assert.ok(read('zh/controllers/akai-lpd8/index.html').includes('照機器（1、10）'));
  assert.ok(read('controllers/behringer-bcf2000-mackie-mode/index.html').includes('class="td-none"'), 'pitch-bend faders: no made-up name');
  // the page wires it with the package's rules, not its own copy
  const js = read('assets/controllers/web-out.js');
  assert.ok(/from '\.\.\/\.\.\/packages\/midi\/embed\.js/.test(js) && /virtualPort\(/.test(js) && /releaseSent\(\)/.test(js) && /setOutputChannel\(/.test(js));
  assert.ok(read('assets/controllers/detail.js').includes('mountWebOut('));
});

test('stamps: the iframe embed and the verify page import the element under the same stamp as everything else', () => {
  // red before: frame.js imported element.js?v=32849c5 (and verify.js ?v=dd4a4d59) while the rest said ?v=40df065c: a side-effect
  // `import '…'` has no `from`, and tools/stamp-version.mjs only stamped `from '…'`
  const stamp = (rel) => [...read(rel).matchAll(/\.js\?v=([\w]+)['"]/g)].map((m) => m[1]);
  const want = stamp('packages/midi/element.js')[0];
  assert.ok(want);
  for (const rel of ['embed/controller/frame.js', 'assets/controllers/verify.js', 'assets/controllers/web-out.js'])
    assert.deepEqual([...new Set(stamp(rel))], [want], rel);
  assert.ok(/\^\[ \\t\]\*import\\s\+\['"\]/.test(read('tools/stamp-version.mjs')), 'the stamp tool knows a side-effect import');
});
