// /controllers/web-midi/: the page as a MIDI controller. The bytes and the TouchDesigner channel names come from
// assets/controllers/web-midi-map.js (pure, tested here); the page itself is read from the committed files, so a generator
// that was not rerun shows up too. A run in a real browser through a real IAC port is in the release notes, not here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULTS, normalizeConfig, configFromQuery, tdName, tdValue, bytesOf, messageFor, controlsOf, CcFilter, describeMessage } from '../assets/controllers/web-midi-map.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('TouchDesigner names: a CC is ch<ch>ctrl<cc>, a note ch<ch>n<note> (MIDI In CHOP, 1 Based Index off)', () => {
  assert.equal(tdName({ type: 'cc', ch: 1, cc: 20 }), 'ch1ctrl20');
  assert.equal(tdName({ type: 'noteon', ch: 1, note: 36 }), 'ch1n36');
  assert.equal(tdName({ type: 'noteoff', ch: 16, note: 43 }), 'ch16n43');
  assert.equal(tdValue({ type: 'cc', value: 64 }), 64);
  assert.equal(tdValue({ type: 'noteon', vel: 100 }), 100);
  assert.equal(tdValue({ type: 'noteoff' }), 0);
});

test('bytes: status byte carries the channel, data bytes stay 7-bit, a note on never has velocity 0', () => {
  assert.deepEqual(bytesOf({ type: 'cc', ch: 1, cc: 20, value: 64 }), [0xb0, 20, 64]);
  assert.deepEqual(bytesOf({ type: 'cc', ch: 16, cc: 74, value: 127 }), [0xbf, 74, 127]);
  assert.deepEqual(bytesOf({ type: 'noteon', ch: 1, note: 36, vel: 0 }), [0x90, 36, 1]);
  assert.deepEqual(bytesOf({ type: 'noteoff', ch: 2, note: 36 }), [0x81, 36, 0]);
});

test('surface signals → messages with the defaults (CC 20–23, XY on 74 / 71, notes 36–43, channel 1)', () => {
  assert.deepEqual(messageFor('surface/main/f1', 0.5, DEFAULTS), { type: 'cc', ch: 1, cc: 20, value: 64 });
  assert.deepEqual(messageFor('surface/main/f4', 1, DEFAULTS), { type: 'cc', ch: 1, cc: 23, value: 127 });
  assert.deepEqual(messageFor('surface/main/xy/x', 0, DEFAULTS), { type: 'cc', ch: 1, cc: 74, value: 0 });
  assert.deepEqual(messageFor('surface/main/xy/y', 1, DEFAULTS), { type: 'cc', ch: 1, cc: 71, value: 127 });
  assert.deepEqual(messageFor('surface/main/pads/0', 0.8, DEFAULTS), { type: 'noteon', ch: 1, note: 36, vel: 102 });
  assert.deepEqual(messageFor('surface/main/pads/7', 0, DEFAULTS), { type: 'noteoff', ch: 1, note: 43 });
  for (const quiet of ['surface/main/xy/down', 'surface/main/pads/hit', 'surface/main/pads/8', 'midi/cc/20', 'surface/main/f5'])
    assert.equal(messageFor(quiet, 1, DEFAULTS), null, quiet);
  assert.equal(messageFor('surface/main/pads/hit', { pad: 0, vel: 1 }, DEFAULTS), null, 'the hit pulse carries an object, not a level');
});

test('settings: clamped into MIDI, unreadable values fall back, a query string sets them', () => {
  assert.deepEqual(normalizeConfig({}), { ...DEFAULTS, ccs: [...DEFAULTS.ccs], xy: [...DEFAULTS.xy] });
  const c = normalizeConfig({ channel: 99, ccs: ['1', 'x', 300, -4], xy: '10,11', note: 125 });
  assert.equal(c.channel, 16);
  assert.deepEqual(c.ccs, [1, 21, 127, 0]);
  assert.deepEqual(c.xy, [10, 11]);
  assert.equal(c.note, 120, 'eight pads still fit under 127');
  const q = normalizeConfig(configFromQuery('?ch=2&cc=30,31,32,33&xy=1,2&note=48'));
  assert.deepEqual([q.channel, q.ccs, q.xy, q.note], [2, [30, 31, 32, 33], [1, 2], 48]);
  assert.deepEqual(messageFor('surface/main/pads/1', 1, q), { type: 'noteon', ch: 2, note: 49, vel: 127 });
});

test('the CC filter lets a new 7-bit value through once, and every note', () => {
  const f = new CcFilter();
  assert.ok(f.pass({ type: 'cc', ch: 1, cc: 74, value: 10 }));
  assert.ok(!f.pass({ type: 'cc', ch: 1, cc: 74, value: 10 }));
  assert.ok(f.pass({ type: 'cc', ch: 2, cc: 74, value: 10 }), 'another channel is another control');
  assert.ok(f.pass({ type: 'noteon', ch: 1, note: 36, vel: 9 }) && f.pass({ type: 'noteon', ch: 1, note: 36, vel: 9 }));
  f.clear();
  assert.ok(f.pass({ type: 'cc', ch: 1, cc: 74, value: 10 }));
});

test('the control list and the log text', () => {
  const list = controlsOf(DEFAULTS);
  assert.equal(list.length, 4 + 2 + 8);
  assert.deepEqual(list.map((c) => tdName(c.msg)).slice(0, 6), ['ch1ctrl20', 'ch1ctrl21', 'ch1ctrl22', 'ch1ctrl23', 'ch1ctrl74', 'ch1ctrl71']);
  assert.equal(describeMessage({ type: 'cc', ch: 1, cc: 20, value: 64 }), 'CC 20 = 64 · ch 1');
  assert.equal(describeMessage({ type: 'noteon', ch: 1, note: 36, vel: 100 }, { on: 'Note On', off: 'Note Off', vel: '力度', ch: '頻道' }), 'Note On 36 · 力度 100 · 頻道 1');
});

test('both languages exist with the same controls, the table and the TouchDesigner names, and the gallery leads to it', () => {
  const PAGES = { en: 'controllers/web-midi/index.html', zh: 'zh/controllers/web-midi/index.html' };
  const ids = (s) => [...s.matchAll(/ id="(wm-[\w-]+)"/g)].map((m) => m[1]).sort();
  const en = read(PAGES.en), zh = read(PAGES.zh);
  for (const [lang, s] of Object.entries({ en, zh })) {
    assert.match(s, /assets\/controllers\/web-midi\.js/, lang);
    assert.ok(/<title>/.test(s) && /rel="canonical"/.test(s), `${lang}: has its head`);
    for (const name of ['ch1ctrl20', 'ch1ctrl23', 'ch1ctrl74', 'ch1ctrl71', 'ch1n36', 'ch1n43']) assert.ok(s.includes(`<code>${name}</code>`), `${lang}: ${name} in the table`);
    assert.match(s, /<meta name="oav-page-type" content="controller" data-oav-id="web-midi">/, `${lang}: page type`);
  }
  assert.match(en, /<html lang="en"/); assert.match(zh, /<html lang="zh/);
  assert.deepEqual(ids(en), ids(zh));
  assert.ok(!/[；]|——/.test(zh.replace(/<script[\s\S]*?<\/script>/g, '')), 'zh: no full-width semicolon, no double dash');
  for (const f of ['controllers/index.html', 'zh/controllers/index.html']) assert.ok(read(f).includes('href="web-midi/"'), f);
});

test('the page asks for nothing on load: MIDI behind Connect, never the 16-channel panic, never a port the visitor did not pick', () => {
  const js = read('assets/controllers/web-midi.js');
  assert.ok(!/requestMIDIAccess/.test(js), 'it goes through the Midi engine');
  assert.equal(js.match(/\.enable\(/g).length, 1, 'one call to enable()');
  const i = js.indexOf('async function connect()');
  assert.ok(i >= 0 && js.slice(i, js.indexOf('\n}', i)).includes('.enable('), 'inside connect()');
  assert.match(js, /\$\('wm-connect'\)\.addEventListener\('click', connect\)/, 'connect() runs from the button');
  assert.ok(!/\.panic\(/.test(js), 'the engine panic would grow 2,000-odd channels in a TouchDesigner MIDI In CHOP');
  assert.match(js, /if \(live\) midi\.send\(/, 'bytes leave only when armed');
});
