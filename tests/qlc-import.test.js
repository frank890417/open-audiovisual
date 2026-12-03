// QLC+'s input profiles coming in: what becomes a new file, what only fills a gap, and the rules that hold for every one of them.
// The conversion is run on real .qxi files (tests/fixtures/qlc, Apache-2.0) and the committed output is read as it stands.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateProfile, normalizeProfile, matchProfile } from '../packages/midi/profiles.js';
import { PROFILES, profileById } from '../packages/midi/profiles/index.js';
import { IMPORTED, importedUrl } from '../packages/midi/profiles/imported.js';
import { resolveProfile } from '../packages/midi/embed.js';
import { MidiController } from '../packages/midi/controller.js';
import { MidiControllers } from '../packages/midi/manager.js';
import { profileFromQxi, enrichFromQxi, autoLayout, SKIP, EXISTING, QLC_REPO } from '../tools/qlc/import.mjs';
import { toQxi, toMixxx } from '../packages/midi/export.js';
import { parseQxi } from '../tools/qlc/qxi.mjs';
import { FACES } from '../tools/qlc/faces.mjs';
// a profile whose faceplate somebody drew from the unit (tools/qlc/faces.mjs) is not generated
const drawnByHand = (p) => Object.keys(FACES).some((f) => p.origin.file === `resources/inputprofiles/${f}`);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const fixture = (n) => read(`tests/fixtures/qlc/${n}`);
const COMMIT = '6ed78ed0a697aaa48b1428271e004b22327e5be3';
const dir = 'packages/midi/profiles/imported';
const files = fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.json'));
const all = files.map((f) => JSON.parse(read(`${dir}/${f}`)));

test('the list and the folder agree, and nothing collides with what ships', () => {
  assert.equal(files.length, 27, '28 converted, one since checked on a unit and moved out (m-vave-smc-mixer)');
  assert.deepEqual(IMPORTED.map((p) => p.id).sort(), all.map((p) => p.id).sort());
  const shipped = new Set(PROFILES.flatMap((p) => [p.id, p.short]));
  for (const p of all) { assert.ok(!shipped.has(p.id), p.id); assert.ok(!shipped.has(p.short), p.short); }
  assert.equal(new Set(all.map((p) => p.short)).size, all.length);
  assert.equal(all.length + Object.keys(SKIP).length + Object.keys(EXISTING).length, 41, 'every .qxi of the folder is accounted for');
});

test('every imported file passes the validator and keeps the rules of the import', () => {
  for (const p of all) {
    assert.deepEqual(validateProfile(p), [], p.id);
    assert.ok(p.controls.every((c) => c.verified === false), `${p.id}: every control unverified`);
    assert.ok(!p.verifications, `${p.id}: nobody checked it`);
    assert.equal(p.license, 'Apache-2.0', p.id);
    assert.equal(p.face.auto, drawnByHand(p) ? undefined : true, `${p.id}: the layout says whether it is generated`);
    assert.equal(p.origin.commit, COMMIT); assert.equal(p.origin.repo, QLC_REPO); assert.match(p.origin.file, /^resources\/inputprofiles\/.+\.qxi$/);
    assert.ok(p.origin.author, `${p.id}: the author is kept`);
    assert.ok(p.sources[0].url.includes(`/blob/${COMMIT}/resources/inputprofiles/`), p.id);
    assert.match(p.sources[0].title, /non-official/);
    assert.ok(new MidiController(p, { sink: () => {} }).profile.controls.length, p.id);
  }
});

test('a new profile keeps the messages of the .qxi', () => {
  const p = profileFromQxi(fixture('KORG-nanoKONTROL2.qxi'), { file: 'KORG-nanoKONTROL2.qxi', commit: COMMIT, date: '2026-11-04' });
  const q = parseQxi(fixture('KORG-nanoKONTROL2.qxi'));
  assert.equal(p.controls.length, q.channels.length);
  const s1 = p.controls.find((c) => c.label === 'Slider 1');
  assert.deepEqual([s1.type, s1.msg, s1.cc, s1.ch], ['fader', 'cc', 0, 1]);
  assert.match(p.notes, /placeholder/, 'numbers with no channel say the channel is a guess');
  assert.deepEqual(validateProfile(p), []);
  const a = profileFromQxi(fixture('Akai-APC40-mkII.qxi'), { file: 'Akai-APC40-mkII.qxi', commit: COMMIT, date: '2026-11-04' });
  const s2 = a.controls.find((c) => c.label === 'Slider 2');
  assert.deepEqual([s2.msg, s2.cc, s2.ch], ['cc', 7, 2], 'number 4103 is CC 7 on channel 2');
  assert.equal(a.maker, 'AKAI Professional', 'one spelling of a maker');
  assert.ok(a.palette.colors.every((c) => c.value <= 127), 'colour values are MIDI values, not the 8-bit ones in the file');
  assert.equal(a.palette.colors.find((c) => c.name === 'Red').value, 5);
  const led = a.controls.find((c) => c.led);
  assert.ok(led.led.on <= 127 && led.led.off <= 127);
});

test('an existing profile only gains: numbers are never changed', () => {
  for (const [file, id] of [['Akai-APC40-mkII.qxi', 'akai-apc40-mk2'], ['KORG-nanoKONTROL2.qxi', 'korg-nanokontrol2']]) {
    const before = JSON.parse(read(`packages/midi/profiles/${id}.json`));
    const { profile } = enrichFromQxi(before, fixture(file), { file, commit: COMMIT });
    assert.equal(profile.controls.length, before.controls.length);
    for (const [i, c] of profile.controls.entries()) {
      const b = before.controls[i];
      assert.deepEqual([c.id, c.msg, c.ch, c.cc, c.note], [b.id, b.msg, b.ch, b.cc, b.note], `${id} ${c.id}`);
      assert.ok(!(b.led && JSON.stringify(c.led) !== JSON.stringify(b.led)), `${id} ${c.id}: an LED it had stays`);
      assert.equal(c.verified, b.verified, `${id} ${c.id}: a mark it had stays`);
    }
    assert.deepEqual(validateProfile(profile), [], id);
  }
});

test('the three enriched files carry the palette with its source, and say whose it is', () => {
  for (const id of ['akai-apc40-mk2', 'akai-apc-mini-mk2', 'novation-launchpad-mini-mk3']) {
    const p = profileById(id), s = p.sources[p.palette.cite.source];
    assert.match(s.title, /QLC\+ input profile/); assert.equal(s.license, 'Apache-2.0'); assert.ok(s.url.includes(COMMIT), id);
    assert.ok(p.palette.colors.length > 50, id);
  }
  // the Launchpad palette agrees with Novation's manual: 5 is red, 13 yellow, 21 green, 45 blue
  const rgb = (v) => profileById('novation-launchpad-mini-mk3').palette.colors.find((c) => c.value === v)?.rgb;
  assert.ok(rgb(5) && rgb(13) && rgb(21) && rgb(45));
  assert.equal(profileById('novation-launchpad-mini-mk3').palette.channels.length, 3);
});

test('a file a check on a unit corrected leaves imported/, keeps where it came from, and a new import cannot undo it', () => {
  const id = 'm-vave-smc-mixer', p = profileById(id), raw = JSON.parse(read(`packages/midi/profiles/${id}.json`));
  assert.ok(!files.includes(`${id}.json`) && !IMPORTED.some((r) => r.id === id), 'not in imported/ nor in its list');
  assert.ok(!fs.existsSync(path.join(ROOT, dir, `${id}.json`)), 'the merge of PR #9, made against imported/, did not bring the old file back');
  assert.equal(EXISTING['M-VAVE-SMC-Mixer.qxi'], id, 'the importer only enriches it now');
  assert.equal(raw.license, 'Apache-2.0'); assert.equal(raw.origin.commit, COMMIT); assert.equal(raw.origin.file, 'resources/inputprofiles/M-VAVE-SMC-Mixer.qxi');
  assert.match(raw.sources[0].title, /QLC\+ input profile M-VAVE-SMC-Mixer\.qxi/);
  assert.equal(raw.face.auto, undefined, 'its owner drew the faceplate from the unit (PR #9): not a generated layout any more');
  assert.deepEqual(validateProfile(raw), []);
  // three sittings with one unit, firmware 012 (issue #7): a MIDI monitor on 2026-11-23 (posted in PR #9), the verification
  // page on 2026-11-24 (it skipped encoders 2-8, typed as buttons then), and the page again on 2026-11-27, asked for after PR #9
  const tally = (v) => { const r = Object.values(v.results).map((x) => (typeof x === 'string' ? x : x.result)); return [r.filter((x) => x === 'match').length, r.filter((x) => x === 'corrected').length, r.length]; };
  assert.deepEqual(raw.verifications.map((v) => [v.date, v.by, v.method, v.firmware]), [['2026-11-23', 'jcguevarap', 'hardware', 'V012'], ['2026-11-24', 'jcguevarap', 'hardware', 'V012'], ['2026-11-27', 'jcguevarap', 'hardware', '012']]);
  const mon = raw.verifications.find((v) => v.date === '2026-11-23'), page = raw.verifications.find((v) => v.date === '2026-11-24');
  const again = raw.verifications.find((v) => v.date === '2026-11-27');
  assert.match(mon.tool, /MIDI monitor/); assert.deepEqual(tally(mon), [52, 7, 59], 'every control; encoders 2-8 corrected from buttons');
  assert.equal(page.tool, 'openaudiovisual.com/controllers/verify/'); assert.match(page.note, /issues\/7/);
  assert.deepEqual(tally(page), [51, 1, 52], 'Match 51 · corrected 1, as the issue says; it skipped encoders 2-8, typed as buttons then');
  assert.equal(again.tool, 'openaudiovisual.com/controllers/verify/'); assert.match(again.note, /pull\/9/);
  assert.deepEqual(tally(again), [59, 0, 59], 'every control matched, encoders 2-8 included');
  const lit = Object.values(again.results).filter((x) => typeof x === 'object' && x.led === 'match').length;
  assert.equal(lit, p.controls.filter((c) => c.led).length, 'and every light the file can reach came on');
  const enc = p.controls.filter((c) => /^encoder-/.test(c.id));
  assert.equal(enc.length, 8); assert.ok(enc.every((c) => c.type === 'encoder' && c.relative === 'signbit'), 'all eight are relative encoders (1 one way, 65 the other)');
  assert.equal(enc[0].verified, true, 'encoder 1: corrected on the verification page');
  for (const c of enc.slice(1)) {
    assert.equal(c.verified, true, `${c.id}: matched on the verification page on 2026-11-27`);
    assert.ok(!(c.id in page.results)); assert.equal(mon.results[c.id].result, 'corrected'); assert.equal(again.results[c.id], 'match');
    assert.match(c.note, /2026-11-27/); assert.match(c.note, new RegExp(`CC ${c.cc} on channel 1`));
  }
  const marked = p.controls.filter((c) => c.verified === true);
  assert.equal(marked.length, 59);
  assert.deepEqual(marked.map((c) => c.id).sort(), Object.keys(again.results).sort(), 'the marks are exactly what the verification page confirmed');
  for (const [lang, base] of [['en', ''], ['zh', 'zh/']]) assert.match(read(`${base}controllers/${id}/index.html`), /Apache-2\.0/, `${lang}: the page says whose data it is`);
});

test('the SMC-Mixer as its owner drew it (PR #9): the faceplate, the labels of the manual, the lights', () => {
  const id = 'm-vave-smc-mixer', raw = profileById(id), p = normalizeProfile(raw);
  const byId = new Map(p.controls.map((c) => [c.id, c]));
  const strip = (row) => Array.from({ length: 8 }, (_, i) => `${row}-${i + 1}`);
  // the faceplate, top to bottom: encoders, the M S R □ rows, faders, the bottom row of 11; BT and SHIFT send nothing, so they are drawn, not controls
  assert.deepEqual(p.sections.map((s) => [s.id, s.cols, s.rows]), [['encoders', 8, 1], ['strip-buttons', 8, 4], ['faders', 8, 1], ['transport', 11, 1]]);
  assert.deepEqual(p.sections[1].controls, [...strip('mute'), ...strip('solo'), ...strip('record'), ...strip('stop')]);
  assert.deepEqual(p.sections[3].controls, ['play', 'pause', 'record', 'rewind', 'forward', 'previous', 'next', 'up', 'down', 'left', 'right']);
  assert.deepEqual(raw.face.deco.flatMap((d) => d.items), ['BT', 'SHIFT']);
  assert.ok(raw.sources.some((s) => /user manual/.test(s.title) && /m-vave\.com/.test(s.url)), 'the manual is a source');
  // labels from the manual; the ids (and so the signals midi/smcmixer/<id>) are QLC+'s and stay
  assert.deepEqual([1, 8].map((n) => byId.get(`stop-${n}`).label), ['Select 1', 'Select 8']);
  assert.deepEqual([1, 8].map((n) => byId.get(`record-${n}`).label), ['Rec 1', 'Rec 8']);
  assert.deepEqual(['pause', 'previous', 'next'].map((x) => byId.get(x).label), ['Stop', 'Bank −', 'Bank +']);
  // the lights: the 32 strip buttons and five transport buttons answer a Note On on their own note; bank, arrows, encoders and faders have none
  const lit = [...strip('mute'), ...strip('solo'), ...strip('record'), ...strip('stop'), 'play', 'pause', 'record', 'rewind', 'forward'];
  assert.deepEqual(p.controls.filter((c) => c.led).map((c) => c.id).sort(), [...lit].sort());
  const colour = (ids) => [...new Set(ids.map((x) => byId.get(x).color))];
  assert.deepEqual([colour(strip('mute')), colour(strip('solo')), colour(strip('record')), colour(strip('stop')), colour(['play']), colour(['pause', 'record'])], [['amber'], ['cyan'], ['coral'], ['white'], ['lime'], ['coral']]);
  const ctl = new MidiController(raw, { sink: () => {} });
  for (const x of lit) {
    const c = ctl.profile.controls.find((y) => y.id === x);
    assert.deepEqual(c.led, { msg: 'note', on: 127, off: 0 }, x);
    assert.deepEqual([...ctl.ledBytes(c, { held: true })], [0x90, c.note, 127], `${x}: lit`);
    assert.deepEqual([...ctl.ledBytes(c, { held: false })], [0x90, c.note, 0], `${x}: dark`);
  }
  assert.equal(ctl.ledSnapshot().length, 37, 'all 37 sent dark when the unit connects');
  // where the lights come from: the owner's monitor sitting, which logged each one; nobody else has seen them
  const mon = raw.verifications.find((v) => v.date === '2026-11-23');
  for (const c of p.controls) assert.equal(mon.results[c.id]?.led, c.led ? 'match' : undefined, c.id);
  assert.match(raw.notes, /as the owner reports them \(this project has not checked them\)/);
  // the exports carry the lights: QLC+ feedback on each, Mixxx outputs for the ones it gives a job
  assert.equal((toQxi(raw).match(/<Feedback /g) || []).length, 37);
  assert.ok((toMixxx(raw).xml.match(/<output>/g) || []).length > 0);
  // the page draws that faceplate and no longer calls it generated, while still saying the data is QLC+'s
  for (const base of ['', 'zh/']) {
    const s = read(`${base}controllers/${id}/index.html`);
    assert.match(s, /viewBox="0 0 100 57"/, `${base}: the drawn faceplate`);
    assert.ok(!s.includes('class="auto-note"'), `${base}: no "layout generated" note`);
    assert.ok(!/class="b-gen"/.test((s.match(/<ul class="badges">.*?<\/ul>/) || [''])[0]), `${base}: no generated-layout badge`);
    assert.match(s, /<li class="b-comm">(From QLC\+|來自 QLC\+)<\/li>/, `${base}: still from QLC+`);
    assert.ok(!/b-tool/.test((s.match(/<ul class="badges">.*?<\/ul>/) || [''])[0]), `${base}: QLC+ is a project, not the artist's tool`);
    assert.ok(s.includes('>Select 1 <code class="cid">stop-1</code>') && s.includes('>Bank − <code class="cid">previous</code>'), `${base}: the manual's labels in the MIDI table`);
    assert.ok(s.includes('>SHIFT</text>') && s.includes('>BT</text>'), `${base}: the two buttons that send nothing, drawn`);
  }
  // and a file still imported keeps its generated-layout note
  assert.match(read('controllers/m-vave-smc-pad/index.html'), /class="auto-note"/);
});

test('a generated layout shows every control once and fits its faceplate', () => {
  const controls = Array.from({ length: 70 }, (_, i) => ({ id: `b${i}`, type: i < 8 ? 'fader' : i < 12 ? 'knob' : 'button' }));
  const { face, sections } = autoLayout(controls, 'Test');
  assert.equal(face.auto, true);
  assert.equal(sections.flatMap((s) => s.controls).length, 70);
  for (const s of sections) { assert.ok(s.y + s.h <= face.h, s.id); assert.ok(s.cols * s.rows >= s.controls.length, s.id); }
});

test('an imported id resolves by fetching its one file, and nothing else is fetched', async () => {
  assert.match(importedUrl('behringer-bcf2000'), /profiles\/imported\/behringer-bcf2000\.json$/);
  assert.equal(importedUrl('bcf2000'), importedUrl('behringer-bcf2000'), 'by short name too');
  assert.equal(importedUrl('nope'), null);
  const asked = [];
  const p = await resolveProfile('behringer-bcf2000', { profiles: PROFILES, fetch: async (url) => { asked.push(url); return { ok: true, json: async () => JSON.parse(read(`${dir}/behringer-bcf2000.json`)) }; } });
  assert.equal(p.id, 'behringer-bcf2000'); assert.equal(asked.length, 1);
  await assert.rejects(resolveProfile('nope', { profiles: PROFILES }), /unknown MIDI profile/);
  assert.equal(PROFILES.length, 28, 'PROFILES stays what every embed loads (27, and the SMC-Mixer since its check on a unit)');
  assert.ok(!read('packages/midi/profiles/index.js').includes('imported/'), 'imported files are not imported statically');
});

test('they export like any other, and every one has its pages', () => {
  for (const p of all) {
    assert.deepEqual(parseQxi(toQxi(p)).channels.length >= p.controls.length, true, p.id);
    assert.doesNotThrow(() => new Function(toMixxx(p).js), p.id);
    for (const [lang, base] of [['en', ''], ['zh', 'zh/']]) {
      const page = read(`${base}controllers/${p.id}/index.html`);
      if (!drawnByHand(p)) assert.match(page, lang === 'en' ? /generated automatically/ : /自動產生/, `${lang} ${p.id}: the page says the layout is generated`);
      else assert.doesNotMatch(page, lang === 'en' ? /generated automatically/ : /自動產生/, `${lang} ${p.id}: drawn by hand, not called generated`);
      assert.match(page, /Apache-2\.0/, `${lang} ${p.id}: and whose data it is`);
      assert.doesNotMatch(page, /Artist's QLC|作者的 QLC/, `${lang} ${p.id}: QLC+ is not the artist's tool`);
      assert.ok(page.includes(`controllers/verify/?profile=${p.id}`), `${lang} ${p.id}: and how to check it`);
      assert.ok(page.includes(`?profile=${p.id}`), `${lang} ${p.id}: oav-p5 takes this id`);
    }
  }
  for (const f of ['controllers/index.html', 'zh/controllers/index.html']) { const s = read(f); for (const p of all) assert.ok(s.includes(`href="${p.id}/"`), `${f}: ${p.id}`); }
});

test('licences: the notice names what came from where, and nothing GPL or share-alike came in', () => {
  const n = read('NOTICE');
  assert.ok(n.includes(COMMIT)); assert.match(n, /Apache License 2\.0/); assert.match(n, /Massimo Callegari/);
  assert.match(read('LICENSES/Apache-2.0.txt'), /Apache License\s+Version 2\.0/);
  for (const f of [...PROFILES.map((p) => JSON.stringify(p.sources)), ...all.map((p) => JSON.stringify(p.sources))]) assert.doesNotMatch(f, /midi\.guide|mixxxdj\/mixxx/);
});

// ------------------------------------------------------------------ plugged in
/** What a port would become: a shipped profile wins, an imported one only if none claims it. */
const who = (n) => matchProfile(n, PROFILES)?.profile.id ?? matchProfile(n, IMPORTED)?.profile.id ?? null;

test('each model answers to its own port name, with the endings operating systems add', () => {
  const table = {
    'behringer-bcf2000': ['BCF2000', 'BCF2000 Port 2', 'BCF2000 MIDI 1', 'bcf2000'],
    'behringer-bcr2000': ['BCR2000', 'BCR2000 Port 1'],
    'behringer-x-touch-compact': ['X-TOUCH COMPACT', 'X-Touch Compact 1'],
    'behringer-x-touch-extender': ['X-Touch-Ext', 'X-TOUCH EXTENDER'],
    'akai-apc40': ['APC40', 'Akai APC40', 'APC40 1'], 'akai-apc20': ['APC20', 'Akai APC20'], 'akai-apc-mini': ['APC MINI', 'APC mini', 'Akai APC Mini'],
    'korg-nanokontrol': ['nanoKONTROL', 'nanoKONTROL SLIDER/KNOB'], 'korg-nanokontrol-studio': ['nanoKONTROL Studio', 'nanoKONTROL Studio CTRL'],
    'korg-nanopad': ['nanoPAD', 'nanoPAD PAD'], 'korg-nanopad2': ['nanoPAD2', 'nanoPAD2 PAD'],
    'novation-launchpad': ['Launchpad', 'Launchpad 1'], 'novation-launchpad-mk2': ['Launchpad MK2'], 'novation-launchpad-pro': ['Launchpad Pro', 'Launchpad Pro Standalone Port'],
    'novation-launch-control': ['Launch Control', 'Launch Control 1'], 'elation-midicon': ['MIDIcon'],
    'm-vave-smc-mixer': ['SMC-Mixer'], 'm-vave-smc-pad': ['SMC-PAD'], 'zoom-r16': ['ZOOM R16_R24'],
  };
  for (const [id, names] of Object.entries(table)) for (const n of names) assert.equal(who(n), id, n);
  assert.equal(who('MIDICON-2'), 'adj-midicon-2');
});

test('a neighbour keeps its own port: shipped profiles win, and a near name is no match', () => {
  const shipped = { 'APC40 mkII': 'akai-apc40-mk2', 'APC mini mk2 Control': 'akai-apc-mini-mk2', nanoKONTROL2: 'korg-nanokontrol2', 'nanoKONTROL2 SLIDER/KNOB': 'korg-nanokontrol2', nanoKEY2: 'korg-nanokey2', 'X-TOUCH MINI': 'behringer-x-touch-mini', 'Launch Control XL': 'novation-launch-control-xl-mk2', 'LPMiniMK3 MIDI': 'novation-launchpad-mini-mk3', 'LPProMK3 MIDI': 'novation-launchpad-pro-mk3', 'Launchkey MK4 37 MIDI': 'novation-launchkey-37-mk4' };
  for (const [n, id] of Object.entries(shipped)) assert.equal(who(n), id, n);
  for (const n of ['Launchpad S', 'Launchpad X LPX MIDI', 'LPX MIDI', 'Launchpad Pro Live Port', 'Launchpad Pro MIDI Port', 'LPProMK3 DAW', 'LPMiniMK3 DAW', 'IAC Driver Bus 1', 'Scarlett 2i2 USB', 'USB MIDI Interface', 'MIDI', 'Generic MIDI', 'BCF', 'BCF2000X', 'APC', 'APC Key 25', 'SMC', 'nanoSERIES', 'Launch', 'Pad', 'Zoom']) assert.equal(who(n), null, n);
});

test('what has no name to go by is never picked: DIN-only devices, and the second mode of one unit', () => {
  for (const id of ['behringer-bcf2000-mackie-mode', 'behringer-lc2412', 'pmj-9-faders-controller', 'pmj-circus', 'pmj-midikey', 'showtec-showmaster-24']) {
    const row = IMPORTED.find((p) => p.id === id);
    assert.deepEqual(row.match.ports, [], id);
    assert.match(all.find((p) => p.id === id).notes, /assign it by hand/, id);
  }
  for (const r of IMPORTED) {
    assert.deepEqual(r.match.ports, all.find((p) => p.id === r.id).match.ports, `${r.id}: the list and the file say the same`);
    for (const re of r.match.ports) { assert.match(re, /^\^/, `${r.id}: starts at the start`); assert.match(re, /\$$/, `${r.id}: ends at the end`); }
  }
});

function fakeMidi(names) {
  const subs = new Set();
  return {
    enabled: true, outputs: [], list: names.map((n) => ({ slug: n.toLowerCase().replace(/\W+/g, '-'), name: n, listening: true })),
    devices() { return this.list; }, listen: () => () => {}, onDevices(fn) { subs.add(fn); return () => subs.delete(fn); },
    plug(name) { this.list = [...this.list, { slug: name.toLowerCase().replace(/\W+/g, '-'), name, listening: true }]; for (const f of subs) f(this.list); },
  };
}
const fileOf = async (id) => JSON.parse(read(`${dir}/${id}.json`));
const settle = () => new Promise((r) => setTimeout(r, 0));

test('plug in an imported model: its one file is fetched, and it comes on screen like any other', async () => {
  const asked = [];
  const c = new MidiControllers({ profiles: PROFILES, storage: null, loadImported: (id) => { asked.push(id); return fileOf(id); } });
  const midi = fakeMidi([]); c.attach(midi);
  midi.plug('BCF2000');
  await settle(); await settle();
  assert.deepEqual(asked, ['behringer-bcf2000']);
  assert.equal(c.current.id, 'behringer-bcf2000', 'it takes the stage');
  assert.equal(c.devices()[0].profileId, 'behringer-bcf2000');
  assert.equal(c.devices()[0].auto, true);
  midi.plug('BCR2000'); await settle(); await settle();
  midi.plug('BCF2000 Port 2'); await settle(); await settle();
  assert.deepEqual(asked, ['behringer-bcf2000', 'behringer-bcr2000'], 'each file once, however many ports');
});

test('it stays out of the way: shipped ports, unknown ports, a chosen layout, and when turned off', async () => {
  const asked = [], loadImported = (id) => { asked.push(id); return fileOf(id); };
  const a = new MidiControllers({ profiles: PROFILES, storage: null, loadImported });
  a.attach(fakeMidi(['LPProMK3 DAW', 'nanoKONTROL2', 'USB MIDI Interface', 'Launchpad X LPX MIDI']));
  await settle();
  assert.deepEqual(asked, [], 'nothing fetched for a port a shipped profile answers or refuses, or nobody knows');
  const off = new MidiControllers({ profiles: PROFILES, storage: null, imported: [], loadImported });
  off.attach(fakeMidi(['BCF2000'])); await settle();
  assert.deepEqual(asked, [], 'imported: [] turns it off');
  // a port someone assigned by hand keeps that assignment
  const store = new Map([['openav.midi.assign', JSON.stringify({ BCF2000: 'generic-8f' })]]), storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  const m = new MidiControllers({ profiles: PROFILES, storage, loadImported });
  m.attach(fakeMidi(['BCF2000'])); await settle();
  assert.deepEqual(asked, []); assert.equal(m.devices()[0].profileId, 'generic-8f');
  // …and an imported model chosen by hand comes back after a reload
  const back = new Map([['openav.midi.assign', JSON.stringify({ 'Some Box': 'pmj-circus' })]]);
  const n = new MidiControllers({ profiles: PROFILES, loadImported, storage: { getItem: (k) => back.get(k) ?? null, setItem: (k, v) => back.set(k, v) } });
  n.attach(fakeMidi(['Some Box'])); await settle(); await settle();
  assert.deepEqual(asked, ['pmj-circus']); assert.equal(n.devices()[0].profileId, 'pmj-circus');
});

test('a file that does not arrive leaves the port unknown, and it can try again', async () => {
  let fail = true; const errs = []; const warn = console.warn; console.warn = (...a) => errs.push(a.join(' '));
  const c = new MidiControllers({ profiles: PROFILES, storage: null, loadImported: async (id) => { if (fail) throw new Error('offline'); return fileOf(id); } });
  const midi = fakeMidi(['BCR2000']); c.attach(midi);
  await settle(); await settle();
  assert.equal(c.devices()[0].profileId, null); assert.match(errs.join(), /could not load behringer-bcr2000/);
  fail = false; midi.plug('Something else'); await settle(); await settle();
  assert.equal(c.devices()[0].profileId, 'behringer-bcr2000');
  console.warn = warn;
});

test('a faceplate drawn by hand (tools/qlc/faces.mjs) is the one in the profile, and the page no longer calls it generated', async () => {
  const { FACES } = await import('../tools/qlc/faces.mjs');
  const fsm = await import('node:fs');
  const dir = new URL('../packages/midi/profiles/imported/', import.meta.url);
  const all = fsm.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fsm.readFileSync(new URL(f, dir), 'utf8')));
  for (const [file, drawn] of Object.entries(FACES)) {
    const p = all.find((x) => x.origin && x.origin.file === `resources/inputprofiles/${file}`);
    assert.ok(p, `${file}: an imported profile comes from it`);
    assert.deepEqual(p.face, drawn.face, `${p.id}: face is the hand-drawn one`);
    assert.deepEqual(p.sections, drawn.sections, `${p.id}: sections are the hand-drawn ones`);
    assert.ok(!p.face.auto, `${p.id}: not marked generated`);
    assert.ok(p.notes.includes(drawn.drawnFrom), `${p.id}: the notes say which picture it was drawn from`);
    const ids = new Set(p.controls.map((c) => c.id));
    for (const s of drawn.sections) for (const id of s.controls) assert.ok(ids.has(id), `${p.id}: ${id} is a control`);
  }
});
