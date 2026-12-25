// @openav/audio: the analysis at any frame rate, a song read before it plays, and a timeline on the seconds the audience hears.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AudioAnalyzer, KnockDetector, Together, Song, HeardClock, analyzeSong, analyzeSongAsync, checkSongMap } from '../packages/audio/index.js';
import { Signals } from '../packages/core/index.js';
import { Timeline } from '../packages/timeline/index.js';
import { songOptions } from '../packages/show/options.js';
import { fakeContext, drumSong, knockRoom, score, median } from './_analyser.js';

const P = [{ key: 'x', min: 0, max: 1, def: 0 }];
const near = (a, b, e, m = '') => assert.ok(Math.abs(a - b) <= e, `${m} ${a} ≉ ${b} (±${e})`);

// ───────────── the live analyser ─────────────
/** Run the analyser over a sound at `fps`; the page's clock and window are faked for the run. */
function listen(song, fps, opts = {}) {
  const ctx = fakeContext(song.sound, song.sampleRate), w = globalThis.window, now = performance.now;
  let ms = 0;
  globalThis.window = { AudioContext: function () { return ctx; } }; performance.now = () => ms;
  try {
    const a = new AudioAnalyzer(opts), kicks = [], falls = []; a.input();
    let hit = null;
    for (let i = 1; i / fps < song.sound.length / song.sampleRate; i++) {
      ctx.currentTime = i / fps; ms = ctx.currentTime * 1000;
      const f = a.update();
      if (f.kick.hit) { kicks.push(ctx.currentTime); hit = { at: ctx.currentTime, env: f.kick.env }; }
      else if (hit && f.kick.env <= hit.env * 0.1) { falls.push(ctx.currentTime - hit.at); hit = null; }
    }
    return { kicks, fall: median(falls) };
  } finally { globalThis.window = w; performance.now = now; }
}
const live = drumSong({ bpm: 96, seconds: 12, hum: 0.002 });

test('analyser: a kick envelope takes the same time to fall at 30, 60 and 144 frames a second', () => {
  const f = [30, 60, 144].map((fps) => listen(live, fps).fall);
  for (const v of f) near(v, 0.317, 0.02, `falls ${f}`);
});
test('analyser: a fast screen still finds the hits it always found over a held bass', () => {
  const s = drumSong({ bpm: 128, seconds: 12, hum: 0.002 }), n = (fps) => listen(s, fps).kicks.length;
  assert.ok(n(144) >= 0.55 * s.kicks.length && n(144) >= n(60), `144 Hz: ${n(144)}, 60 Hz: ${n(60)}, of ${s.kicks.length}`);
});
test("analyser: hits: 'rise' finds kicks over a held bass that 'floor' misses", () => {
  const F = (hits) => score(listen(live, 60, { hits }).kicks, live.kicks, 0.1).f;
  const was = F('floor'), is = F('rise');
  assert.ok(is > 0.85 && is > was + 0.15, `floor ${was}, rise ${is}`);
  assert.throws(() => new AudioAnalyzer({ hits: 'magic' }), /'floor' or 'rise'/);
});
test('analyser: a suspended context is asked to resume once, then on a gesture, not on every frame', () => {
  const ctx = fakeContext(new Float32Array(44100), 44100), w = globalThis.window, on = {}; ctx.state = 'suspended';
  globalThis.window = { AudioContext: function () { return ctx; }, addEventListener: (n, f) => { on[n] = f; }, removeEventListener() {} };
  try { const a = new AudioAnalyzer(); a.input(); for (let i = 0; i < 100; i++) a.update(); assert.equal(ctx.resumes, 1); on.keydown(); assert.equal(ctx.resumes, 2); } finally { globalThis.window = w; }
});

// ───────────── a knock, or us ─────────────
function room(o, tell = true) {
  const r = knockRoom(o), mic = fakeContext(r.mic, r.sampleRate), own = fakeContext(r.own, r.sampleRate), w = globalThis.window, now = performance.now;
  let ms = 0; globalThis.window = { AudioContext: function () { return mic; } }; performance.now = () => ms;
  try {
    const a = new AudioAnalyzer({ knock: true }), at = [], onsets = []; a.input(); if (tell) a.own({ context: own, connect() {}, disconnect() {} });
    let s = o.seed; const u = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32), uneven = o.uneven || 0;      // uneven 0.5: frames from 8 to 25 ms
    for (let i = 1, t = 1 / 60; t < o.seconds; t = uneven ? t + (1 + uneven * (2 * u() - 1)) / 60 : ++i / 60) { mic.currentTime = own.currentTime = t; ms = t * 1000; const f = a.update(); if (f.knock) at.push(t); if (f.onset) onsets.push(t); }
    return { at, onsets, delay: a.knock.delay, ...score(at, r.knocks, 0.12) };
  } finally { globalThis.window = w; performance.now = now; }
}
test("knock: a minute of the show's own notes is at most one knock, where audio/onset counts dozens", () => {
  const r = room({ seconds: 60, seed: 61 }); assert.ok(r.at.length <= 1, `${r.at.length} false`); assert.ok(r.onsets.length > 20, `${r.onsets.length} onsets`); near(r.delay, 0.07, 0.011);
});
test('knock: nine of ten real knocks are found while the show plays', () => {
  const r = room({ seconds: 60, seed: 62, knockCount: 40 }); assert.ok(r.recall >= 0.9 && r.precision >= 0.9, `recall ${r.recall}, precision ${r.precision}`);
});
test('knock: frames of uneven length do not turn our own notes into knocks', () => {
  let n = 0; for (const [delay, seed] of [[0.05, 201], [0.12, 202], [0.2, 203], [0.07, 204]]) n += room({ seconds: 30, notesPerSecond: 3, delay, seed, uneven: 0.5 }).at.length;
  assert.ok(n <= 1, `${n} false in two minutes`);          // sized by the average frame it was 5
});
test('knock: expect() covers a sound with no node; off unless asked', () => {
  const k = new KnockDetector(), q = new Float32Array(14).fill(-90), l = new Float32Array(14).fill(-40);
  k.step(0, q); assert.ok(k.step(0.02, l)); k.expect(1); k.step(0.99, q); assert.equal(k.step(1.01, l), null); k.step(1.6, q); assert.ok(k.step(1.62, l));
  const s = new Signals(); new AudioAnalyzer({ signals: s }); assert.ok(!s.meta.has('audio/knock'));
});
test('together: people, not knocks; it fades as they leave; sync is how close they are', () => {
  const s = new Signals(), c = new Together({ full: 3, signals: s });
  for (let i = 0; i < 20; i++) c.hit({ t: i * 0.1, who: 'a' }); assert.deepEqual(c.update(1.95), { together: 0, count: 1, sync: 0 });
  c.hit({ t: 2, who: 'a' }); c.hit({ t: 2.01, who: 'b' }); c.hit({ t: 2.02, who: 'c' }); let r = c.update(2.1); assert.equal(r.together, 1); assert.ok(r.sync > 0.9); assert.equal(s.get('crowd/count'), 3);
  assert.ok(c.update(3.8).together < 1 && c.update(3.8).together > 0); assert.equal(c.update(5).together, 0);
  const far = new Together(); far.hit({ t: 0, who: 1 }); far.hit({ t: 0.6, who: 2 }); assert.ok(far.update(0.7).sync < 0.1);
  const p = new Together({ pitch: 1 }); p.hit({ t: 0, pitch: 60 }); p.hit({ t: 0, pitch: 60.4 }); p.hit({ t: 0, pitch: 67 }); assert.equal(p.update(0.1).count, 2);
  const un = new Together(); un.hit({ t: 0 }); un.hit({ t: 0, pitch: 60 }); assert.equal(un.update(0.1).count, 1); assert.throws(() => un.hit({}), /seconds/);
});

// ───────────── the song map ─────────────
const s120 = drumSong({ bpm: 128, seconds: 16, first: 0.37 });
const map = analyzeSong({ channels: [s120.sound], sampleRate: s120.sampleRate });

test('song map: tempo within 0.1 bpm, every beat found, 5 ms from where it is', () => {
  for (const bpm of [84, 96, 110, 140]) {
    const s = drumSong({ bpm, seconds: 20 }), m = analyzeSong({ channels: [s.sound], sampleRate: s.sampleRate }), r = score(m.beats, s.beats);
    near(m.bpm, bpm, 0.1); assert.ok(r.f > 0.97, `${bpm}: F ${r.f}`); near(median(r.delays), 0, 0.005);
  }
});
test('song map: a tempo and a beat you know make a plain grid', () => {
  const m = analyzeSong({ channels: [s120.sound], sampleRate: s120.sampleRate }, { bpm: 64, first: 1 });
  near(m.beats[0], 0.0625, 1e-3); near(m.beats[2] - m.beats[1], 60 / 64, 1e-3); assert.equal(m.bpm, 64);
});
test('song map: silence and a click have no beats; bad input says what is wrong', () => {
  const quiet = analyzeSong({ channels: [new Float32Array(44100 * 3)], sampleRate: 44100 });
  assert.deepEqual([quiet.bpm, quiet.beats, quiet.onsets], [null, [], []]);
  assert.throws(() => analyzeSong({}), /AudioBuffer/); assert.throws(() => analyzeSong({ channels: [new Float32Array(9)], sampleRate: 9 }, { bpm: -1 }), /bpm/);
});
test('song map: the async form gives the same map, and it survives JSON', async () => {
  const seen = [], m = await analyzeSongAsync({ channels: [s120.sound], sampleRate: s120.sampleRate }, { slice: 0, onProgress: (p) => seen.push(p) });
  assert.deepEqual(m, map); assert.equal(seen.at(-1), 1); assert.ok(seen.length > 5);
  checkSongMap(JSON.parse(JSON.stringify(m)));
  assert.throws(() => checkSongMap({ ...m, beats: [2, 1] }), /rising/); assert.throws(() => checkSongMap({}), /format/);
});

// ───────────── on time ─────────────
/** A context whose sound leaves the speakers `latency` seconds late, on a page clock the test moves. */
function rig({ latency = 0.03, stamp = true, ...opts } = {}) {
  let ms = 5000; const ctx = {
    state: 'running', destination: {}, outputLatency: latency, get currentTime() { return Math.floor((ms / 1000 - 4) * 375) / 375; },
    param: () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {} }),
    createGain() { return { gain: ctx.param(), connect() {}, disconnect() {} }; }, createBufferSource() { return { playbackRate: { value: 1 }, connect() {}, start(when, pos) { ctx.started.push({ when, pos }); }, stop() {} }; },
    resume: async () => {}, started: [], ...(stamp ? { getOutputTimestamp: () => ({ contextTime: ms / 1000 - 4 - latency, performanceTime: ms }) } : {}),
  };
  const signals = new Signals(), song = new Song({ map, buffer: {}, ctx, signals, now: () => ms, ...opts });
  const tl = new Timeline({ params: P, total: 100, ...(opts.tl || {}) });
  const truth = () => { const s = ctx.started.at(-1); return s.pos + (ms / 1000 - 4 - latency - s.when) * tl.rate; };   // the second of the song in the air
  return { ctx, song, tl, signals, truth, step(real = 1 / 60) { ms += real * 1000; tl.advance(song.drive(tl, Math.min(0.1, real))); song.update(tl.t); } };
}
test('HeardClock: reads the output, ignores one stale pair, follows a new device, falls back to outputLatency', () => {
  let ms = 1000, late = 0.2, glitch = 0; const ctx = { state: 'running', get currentTime() { return ms / 1000; }, getOutputTimestamp: () => ({ contextTime: ms / 1000 - late - glitch, performanceTime: ms }) };
  const c = new HeardClock(ctx, { now: () => ms });
  for (let i = 0; i < 20; i++) { ms += 16; c.heard; } near(c.latency, 0.2, 1e-6);
  glitch = 0.02; ms += 16; near(c.latency, 0.2, 1e-6); glitch = 0;
  late = 0.05; ms += 16; near(c.latency, 0.05, 1e-6); near(c.pageTime(ctx.currentTime), ms + 50, 1e-6);
  near(new HeardClock({ state: 'running', currentTime: 3, outputLatency: 0.1 }, { now: () => 0 }).heard, 2.9, 1e-9);
});
test('song: the timeline is on the sound, through Bluetooth latency, a stall, a pause, a seek and a loop', () => {
  for (const latency of [0.01, 0.25]) for (const stamp of [true, false]) {
    const r = rig({ latency, stamp }); r.tl.play();
    const ok = (what) => near(r.tl.t, r.truth(), 0.004, `${what} at latency ${latency}:`);
    for (let i = 0; i < 90; i++) r.step(); ok('plain');
    r.step(0.8); ok('after a 0.8 s stall');                     // the loop clamps dt to 0.1: without the song 0.7 s would be gone
    const at = r.tl.t; r.tl.pause(); for (let i = 0; i < 30; i++) r.step(); assert.equal(r.tl.t, at); assert.equal(r.song.playing, false);
    r.tl.play(); for (let i = 0; i < 60; i++) r.step(); ok('after a pause'); near(r.ctx.started.at(-1).pos, at, 1e-9);
    r.tl.seek(9); for (let i = 0; i < 60; i++) r.step(); ok('after a seek'); assert.equal(r.ctx.started.at(-1).pos, 9);
    r.tl.loop = { from: 9, to: 11 }; const n = r.ctx.started.length; for (let i = 0; i < 180; i++) r.step(); assert.equal(r.ctx.started.length, n + 1, 'one restart per lap'); ok('after a loop');
  }
});
test('song: a hold parks the sound, a standby waits for `at`, a muted page still runs', () => {
  const r = rig({ at: 2, tl: { start: -1, scenes: [{ id: 'standby', t: -1 }, { id: 'a', t: 0, hold: true }, { id: 'b', t: 4 }] } });
  r.tl.seek(-1); r.tl.play();
  for (let i = 0; i < 160; i++) r.step(); assert.equal(r.ctx.started.length, 0, 'silent before second 2');
  for (let i = 0; i < 400; i++) r.step(); assert.ok(r.tl.holding); assert.equal(r.song.playing, false); near(r.ctx.started[0].pos, 0, 0.03);
  r.tl.release(); for (let i = 0; i < 30; i++) r.step(); assert.ok(r.song.playing); near(r.tl.t - 2, r.truth(), 0.004);
  const m = rig(); m.ctx.state = 'suspended'; m.tl.play(); for (let i = 0; i < 60; i++) m.step(); near(m.tl.t, 1, 0.02); assert.equal(m.ctx.started.length, 0);
  m.ctx.state = 'running'; for (let i = 0; i < 60; i++) m.step(); near(m.tl.t, m.truth(), 0.004);
});
test('song: `lead` runs the picture ahead by what the projector takes', () => {
  const r = rig({ lead: 0.06 }); r.tl.play(); for (let i = 0; i < 120; i++) r.step(); near(r.tl.t - r.truth(), 0.06, 0.004);
});
test('song signals: every beat once, on the frame it is heard, the same at any frame rate; a seek fires none', () => {
  for (const fps of [24, 60, 144]) {
    const r = rig(), late = []; r.signals.on('song/beat', (b) => late.push(b.late)); r.tl.play();
    for (let i = 0; i < 10 * fps; i++) r.step(1 / fps);
    assert.equal(late.length, map.beats.filter((t) => t <= r.tl.t).length); assert.ok(Math.max(...late) <= 1 / fps + 0.004, `${fps}: ${Math.max(...late)}`);
    const n = late.length; r.tl.seek(1); r.step(1 / fps); assert.equal(late.length, n);
  }
  const s = new Song({ map }); near(s.update(map.beats[3]).beatEnv, 1, 1e-9); near(s.update(map.beats[3] + 0.12).beatEnv, Math.exp(-1), 1e-6); assert.equal(s.silent, true);
});
test('modules.song: an address or { url, … }; a typo stops the show with a sentence', () => {
  assert.equal(songOptions(undefined), null); assert.deepEqual(songOptions('a.mp3'), { url: 'a.mp3' }); assert.equal(songOptions({ url: 'a', lead: 0.1 }).lead, 0.1);
  assert.throws(() => songOptions(true), /address/); assert.throws(() => songOptions({ url: 'a', tempo: 3 }), /modules\.song\.tempo is not an option/);
});
