// A phone plays into TouchDesigner by way of the computer: phone → relay → /controllers/web-midi/ → a virtual MIDI port.
//   1. in Node: packages/remote/phone-midi.js, signals in and MIDI bytes out, and `from` on the relay's messages.
//   2. in a browser (Playwright with a Chromium; without it these skip): the computer page and the phone page as two real tabs
//      over a real relay. The port is a fake object that writes down its bytes: no test ever gets real Web MIDI.
//        OAV_PLAYWRIGHT=/path/to/playwright-core/index.mjs   OAV_SHOTS=<dir> also writes screenshots there
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PhoneMidi, channelMessage } from '../packages/remote/phone-midi.js';
import { phoneUrl } from '../packages/remote/relay-pick.js';
import { RelayClient } from '../packages/relay/index.js';
import { attachRelay } from '../packages/relay/server.js';
import { DEFAULTS, messageFor, bytesOf } from '../assets/controllers/web-midi-map.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const control = (name, value) => { const m = messageFor(name, value, DEFAULTS); return m && bytesOf(m); };
const make = (o = {}) => { const clock = { t: 0 }; return { clock, p: new PhoneMidi({ control, now: () => clock.t, ...o }) }; };
const A = { from: 'aaaaa' }, B = { from: 'bbbbb' }, again = (m) => ({ ...m, again: true });
const raw = (p, data, msg = A, device = 'surface') => p.receive('midi/virtual', { data, device }, msg);

test('panel: a fader, a knob and the XY pad become the CCs the computer page would send', () => {
  const { p } = make();
  assert.deepEqual(p.receive('surface/main/f1', 0.5, A), [[0xb0, 20, 64]]);
  assert.deepEqual(p.receive('surface/main/f4', 1, A), [[0xb0, 23, 127]]);
  assert.deepEqual(p.receive('surface/main/xy/x', 0, A), [[0xb0, 74, 0]]);
  for (const [n, v] of [['surface/main/f1/raw', 64], ['surface/main/xy/down', 1], ['surface/main/f9', 0.3], ['phone/aaaaa/tilt/x', 0.4], ['surface/main/f1', 'x'], ['surface/main/f1', 7], ['surface/main/f1', NaN]])
    assert.deepEqual(p.receive(n, v, A), [], `${n} ${v}`);
});

test('the once-a-second repeat moves nothing, and two phones do not pull one fader back and forth', () => {
  const moves = [], { p } = make({ onMove: (n, v) => moves.push(v) });
  assert.equal(p.receive('surface/main/f1', 0.5, A).length, 1);
  assert.equal(p.receive('surface/main/f1', 0.2, B).length, 1);
  for (let i = 0; i < 5; i++) { assert.deepEqual(p.receive('surface/main/f1', 0.5, again(A)), []); assert.deepEqual(p.receive('surface/main/f1', 0.2, again(B)), []); }
  assert.deepEqual(p.receive('surface/main/f1', 0.5, A), [[0xb0, 20, 64]], 'pushed back to where it was: a move, not a repeat');
  assert.deepEqual(moves, [0.5, 0.2, 0.5], 'the page is told of moves only');
  // a phone page from before the marks: the value is all there is to go by
  assert.equal(p.receive('surface/main/f2', 0.5, {}).length, 1); assert.deepEqual(p.receive('surface/main/f2', 0.5, {}), []);
});

test('a repeat ends a pad whose release got lost, and starts nothing', () => {
  const { p } = make();
  p.receive('surface/main/pads/hit', { pad: 0, vel: 0.8 }, A);
  assert.deepEqual(p.receive('surface/main/pads/0', 0.8, again(A)), []);
  assert.deepEqual(p.receive('surface/main/pads/0', 0, again(A)), [[0x80, 36, 0]]);
  assert.deepEqual(p.receive('surface/main/pads/0', 0, again(A)), []);
});

test('under the rate: a value still waiting gives way to the computer\'s newer one, and Release all does not lose it', () => {
  const { p, clock } = make({ rate: 1 });
  assert.equal(p.receive('surface/main/f1', 0.1, A).length, 1);
  p.receive('surface/main/f1', 0.9, A); p.receive('surface/main/f2', 0.7, A);
  p.overtake([0xb0, 20, 38]);
  assert.deepEqual(p.release(), []);
  clock.t += 5000;
  assert.deepEqual(p.flush(), [[0xb0, 21, 89]]);
});

test('relay: the repeat is marked, a move is not, and a value the show has overruled can be sent again', () => {
  const c = new RelayClient({ role: 'controller', id: 'ab12', url: 'ws://x' }), out = []; c._ws = { readyState: 1, send: (s) => out.push(JSON.parse(s)) };
  const take = () => out.splice(0).map((m) => [!!m.again, m.items.map((i) => [i.name, i.value])]);
  c.set('a', 1); c._flush(false); c.set('b', 0.5); c._flush(true);
  assert.deepEqual(take(), [[false, [['a', 1]]], [false, [['b', 0.5]]], [true, [['a', 1]]]]);
  c.set('a', 1); c._flush(false); assert.deepEqual(take(), [], 'nothing new');
  c._onMessage('{"type":"feedback","name":"a","value":0}');
  c.set('a', 1); c._flush(false); assert.deepEqual(take(), [[false, [['a', 1]]]], 'back to the top after the show pulled it down');
  c._onMessage('{"type":"feedback","name":"a","value":1}');
  c.set('a', 1); c._flush(false); assert.deepEqual(take(), []);
  const got = [], show = new RelayClient({ role: 'runner', id: 's', url: 'ws://x', onSignal: (n, v, m) => got.push(m.again) });
  show._onMessage('{"type":"batch","from":"x","again":true,"items":[{"name":"a","value":1}]}'); show._onMessage('{"type":"batch","from":"x","items":[{"name":"a","value":1}]}');
  assert.deepEqual(got, [true, undefined]);
});

test('pads: the hit starts the note, its level at 0 ends it; a tap shorter than one batch still plays; the repeat never restarts it', () => {
  const { p } = make(), hit = (pad, vel) => p.receive('surface/main/pads/hit', { pad, row: 0, col: pad, vel }, A);
  assert.deepEqual(hit(0, 0.8), [[0x90, 36, 102]]);
  assert.deepEqual(p.receive('surface/main/pads/0', 0.8, A), [], 'the level is the same press');
  assert.deepEqual(p.receive('surface/main/pads/0', 0, A), [[0x80, 36, 0]]);
  assert.deepEqual(p.receive('surface/main/pads/0', 0, A), [], 're-sent');
  assert.deepEqual(hit(1, 0.5), [[0x90, 37, 64]]);                         // a quick tap: only the 0 is left when the batch goes
  assert.deepEqual(p.receive('surface/main/pads/1', 0, A), [[0x80, 37, 0]]);
  assert.deepEqual(hit(2, 0.5), [[0x90, 38, 64]]);
  assert.deepEqual(hit(2, 0.6), [[0x80, 38, 0], [0x90, 38, 76]], 'hit again before the release arrived');
  assert.deepEqual(p.release(), [[0x80, 38, 0]]);
  assert.deepEqual(p.receive('surface/main/pads/2', 0.6, A), [], 'after Release all, a level does not bring the note back');
  assert.deepEqual(hit(99, 1), []); assert.deepEqual(hit(1.5, 1), []);
});

test('keys: midi/virtual is played once, on the page\'s channel; its twin names are not read; a device keeps its own channels', () => {
  const { p } = make({ channel: 3 });
  assert.deepEqual(raw(p, [0x90, 60, 100]), [[0x92, 60, 100]]);
  assert.deepEqual(p.receive('midi/note/on', { note: 60, velocity: 100, ch: 1 }, A), []);
  assert.deepEqual(p.receive('midi/cc/64', 1, A), []);
  p.channel = 5;                                                            // the page's channel moved while the key was down
  assert.deepEqual(raw(p, [0x80, 60, 0]), [[0x82, 60, 0]], 'the note ends where it began');
  assert.deepEqual(raw(p, [0x99, 36, 90], A, 'lpd8'), [[0x99, 36, 90]]);
  assert.deepEqual(raw(p, [0xb0, 70, 65], A, 'lpd8'), [[0xb0, 70, 65]]);
  assert.deepEqual(raw(p, [0xb0, 70, 65], A, 'lpd8'), [[0xb0, 70, 65]], 'an endless encoder sends the same step again');
  assert.deepEqual(raw(p, [0xe0, 0, 64], A, 'lpd8'), [[0xe0, 0, 64]]);
  assert.deepEqual(raw(p, [0x80, 99, 0]), [], 'a note off for a note that did not start here');
  assert.deepEqual(raw(p, [0x99, 36, 0], A, 'lpd8'), [[0x89, 36, 0]], 'velocity 0 is a note off');
});

test('no SysEx, no system message, nothing malformed', () => {
  const { p } = make();
  const bad = [[0xf0, 0x7e, 0x7f], [0xf0, 1, 0xf7], [0xf8], [0xff], [0x90, 60], [0x90, 60, 200], [0x90, -1, 5], [0x90, 60.5, 5], ['144', 60, 1], [0xb0, 1, 2, 3], [0x10, 1, 2], [], null, 'x', { 0: 0x90 }];
  for (const d of bad) assert.deepEqual(raw(p, d), [], JSON.stringify(d));
  assert.equal(p.stats.refused, bad.length);
  for (const v of [null, undefined, 5, 'x']) assert.deepEqual(p.receive('midi/virtual', v, A), []);
  assert.deepEqual(p.receive(null, 1), []); assert.deepEqual(p.receive('surface/main/pads/hit', null, A), []);
  assert.deepEqual(channelMessage([0xc0, 5]), [0xc0, 5]);
});

test('the rate: a flood is cut, each control keeps its newest value, and a note off always leaves', () => {
  const { p, clock } = make({ rate: 100 });
  assert.equal(raw(p, [0x90, 60, 100]).length, 1);
  let sent = 0;
  for (let i = 0; i < 5000; i++) sent += raw(p, [0xb0, i % 4, i % 128], A, 'x').length;
  assert.ok(sent <= 100, `${sent} left in no time at all`);
  assert.deepEqual(raw(p, [0x90, 61, 100]), [], 'a new note is dropped'); assert.equal(p.stats.dropped, 1);
  assert.deepEqual(raw(p, [0x80, 60, 0]), [[0x80, 60, 0]], 'the old one ends');
  assert.deepEqual(raw(p, [0x80, 61, 0]), [], 'and the dropped one has nothing to end');
  clock.t += 1000;
  const late = p.flush();
  assert.deepEqual(late.map((b) => b.join()).sort(), [4996, 4997, 4998, 4999].map((i) => [0xb0, i % 4, i % 128].join()).sort());
  assert.deepEqual(p.flush(), []);
});

test('release: one note off per sounding note, the pedal up; a note two phones hold ends with the last finger', () => {
  const { p } = make();
  raw(p, [0x90, 60, 100]); raw(p, [0x90, 60, 90], B); raw(p, [0x90, 64, 90], B);
  assert.deepEqual(raw(p, [0x80, 60, 0]), [], 'phone B still holds it');
  assert.deepEqual(raw(p, [0x80, 60, 0], B), [[0x80, 60, 0]]);
  raw(p, [0xb0, 64, 127]);
  assert.deepEqual(p.release(), [[0x80, 64, 0], [0xb0, 64, 0]]);
  assert.deepEqual(p.release(), []);
});

test('relay: a phone signs its signals and batches with its id; the show does not; the runner sees it on every item', () => {
  const sent = (role) => { const c = new RelayClient({ role, id: 'ab12', url: 'ws://x' }), out = []; c._ws = { readyState: 1, send: (s) => out.push(JSON.parse(s)) }; c.set('surface/main/f1', 0.5); c._flush(false); c.send('knock', 1, true); return out; };
  assert.deepEqual(sent('controller').map((m) => m.from), ['ab12', 'ab12']);
  assert.deepEqual(sent('runner').map((m) => 'from' in m), [false, false]);
  const got = [], show = new RelayClient({ role: 'runner', id: 's', url: 'ws://x', onSignal: (n, v, m) => got.push([n, v, m.from]) });
  for (const m of sent('controller')) show._onMessage(JSON.stringify(m));
  show._onMessage(JSON.stringify({ type: 'batch', items: [{ type: 'signal', name: 'old', value: 1 }] }));   // a phone page from before
  assert.deepEqual(got, [['surface/main/f1', 0.5, 'ab12'], ['knock', 1, 'ab12'], ['old', 1, undefined]]);
});

test('the phone link can name the tab to open; without one it is the link it was', () => {
  assert.equal(phoneUrl({ base: 'https://x.org/r/', room: 'a' }), 'https://x.org/r/?room=a');
  assert.equal(phoneUrl({ base: 'https://x.org/r/', room: 'a', relay: 'wss://y/relay', tab: 'control' }), 'https://x.org/r/?room=a&relay=wss%3A%2F%2Fy%2Frelay&tab=control');
});

test('the page and the handbook say how, in both languages, and the relay waits for the button', () => {
  const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
  for (const z of ['', 'zh/']) {
    const s = read(`${z}controllers/web-midi/index.html`);
    for (const id of ['wm-phone', 'wm-phone-go', 'wm-phone-live', 'wm-qr', 'wm-phone-url', 'wm-phone-stop', 'wm-phone-status']) assert.equal(s.split(`id="${id}"`).length, 2, `${z}#${id}`);
    assert.match(s, /docs\/phones\/#phones-phone-to-touchdesigner"/);
    assert.match(read(`${z}docs/phones/index.html`), /id="phones-phone-to-touchdesigner"/, `${z}the chapter's section`);
  }
  const js = read('assets/controllers/web-midi.js');
  assert.match(js, /\$\('wm-phone-go'\)\.addEventListener\('click', startPhone\)/);
  assert.ok(!/^import .*packages\/(relay|remote)\//m.test(js), 'the relay code is loaded by the button');
});

// ---------------------------------------------------------------------------- two tabs, a real relay, a fake port
let pw = null;
for (const p of [process.env.OAV_PLAYWRIGHT, '/opt/node-tools/node_modules/playwright-core/index.mjs'].filter(Boolean)) {
  try { pw = await import(p); pw = pw.chromium ? pw : pw.default; break; } catch { /* try the next */ }
}
const SKIP = pw ? false : 'Playwright not available (set OAV_PLAYWRIGHT)';
const DESKTOP = { viewport: { width: 1440, height: 900 } }, PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
// requestMIDIAccess is replaced before any script runs: a hardware port first, then a virtual cable; both only write down
const FAKE = `window.__bytes = []; window.__asked = 0;
  { const port = (name) => ({ id: name, name, type: 'output', state: 'connected', connection: 'open', manufacturer: 'fake', open() { return Promise.resolve(this); }, close() { return Promise.resolve(this); },
      send(b) { window.__bytes.push([name, ...b]); } });
    const outs = [port('Real Synth'), port('IAC Driver Bus 1')];
    Object.defineProperty(Navigator.prototype, 'requestMIDIAccess', { configurable: true, value() { window.__asked++; return Promise.resolve({ inputs: new Map(), outputs: new Map(outs.map((o) => [o.id, o])), onstatechange: null, sysexEnabled: false }); } }); }`;

async function world(fn) {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/__info') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end('{"lan":[]}'); }
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  });
  const relay = attachRelay(srv);
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await pw.chromium.launch({ executablePath: process.env.OAV_BROWSER_EXEC || undefined });
  const errors = [];
  const open = async (size, url) => {
    const ctx = await browser.newContext(size);                     // no permissions
    await ctx.addInitScript(FAKE);
    await ctx.route((u) => u.hostname !== '127.0.0.1', (r) => r.abort());
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(url.startsWith('http') ? url : base + url);
    return page;
  };
  try { await fn({ open, relay, base }); assert.deepEqual(errors, []); } finally { await browser.close(); relay.close(); srv.close(); }
}
const shot = async (page, name) => { if (process.env.OAV_SHOTS) { fs.mkdirSync(process.env.OAV_SHOTS, { recursive: true }); await page.screenshot({ path: path.join(process.env.OAV_SHOTS, name + '.png') }); } };
const bytes = (page) => page.evaluate(() => window.__bytes);
const until = (page, want, what) => page.waitForFunction((w) => window.__bytes.some((b) => b.slice(1).join() === w), want.join(), { timeout: 8000 }).catch(async () => assert.fail(`${what}: ${want} never left; ${JSON.stringify((await bytes(page)).slice(-8))}`));
const middle = async (loc) => { const b = await loc.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2, b]; };
// the panel is laid out sideways for its first frame, then upright: a place measured before that is somewhere else
const upright = (page) => page.waitForSelector('.rm-page.on .oav-surface[data-orientation="portrait"] .oav-pads .pd');
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('browser: scan, play on the phone, and the bytes leave the computer\'s virtual port', { skip: SKIP, timeout: 90000 }, async () => {
  await world(async ({ open, relay }) => {
    const pc = await open(DESKTOP, '/controllers/web-midi/');
    await pc.waitForFunction(() => window.oavWebMidi);
    assert.equal(relay.hub.rooms.size, 0, 'nothing joins a room on load');
    await pc.click('#wm-phone-go');
    await pc.waitForSelector('#wm-qr svg');
    assert.deepEqual([await pc.isVisible('#wm-phone-go'), await pc.isVisible('#wm-phone-stop')], [false, true], 'one button at a time');
    const href = await pc.getAttribute('#wm-phone-url', 'href');
    assert.match(href, /\/packages\/remote\/\?room=web-midi&tab=control$/);

    const phone = await open(PHONE, href);
    await upright(phone);                                           // the page's own panel, not the generic one: that has no pads
    await pc.waitForFunction(() => /1/.test(document.getElementById('wm-phone-status').textContent));
    assert.ok(await pc.evaluate(() => document.getElementById('wm-phone-status').hasAttribute('data-bad')), 'no output yet: it says so');
    await pc.click('#wm-connect');
    await pc.waitForFunction(() => /IAC Driver Bus 1/.test(document.getElementById('wm-phone-status').textContent));

    // a fader, by hand
    const [fx, fy, fb] = await middle(phone.locator('.oav-fader').first());
    await phone.mouse.move(fx, fy); await phone.mouse.down(); await phone.mouse.move(fx, fb.y + 2, { steps: 6 }); await phone.mouse.up();
    await pc.waitForFunction(() => window.__bytes.some((b) => b[1] === 0xb0 && b[2] === 20 && b[3] >= 120), null, { timeout: 8000 });
    const at = await phone.evaluate(() => document.querySelector('.oav-fader').parentElement.textContent);
    await pc.waitForFunction((t) => document.querySelector('#wm-surface .oav-fader').parentElement.textContent === t, at, { timeout: 8000 });
    // a pad: the shortest tap there is
    const [px, py] = await middle(phone.locator('.oav-pads .pd').nth(1));
    await phone.touchscreen.tap(px, py);
    await until(pc, [0x80, 37, 0], 'pad 2 released');
    const pad = (await bytes(pc)).filter((b) => b[2] === 37);
    assert.deepEqual(pad.map((b) => b[1]), [0x90, 0x80], 'one note on, one note off');
    await shot(phone, 'phone-panel');
    assert.ok(await overflow(phone) <= 0);

    // two and a half seconds of repeats: silence
    const quiet = (await bytes(pc)).length;
    await phone.waitForTimeout(2500);
    assert.equal((await bytes(pc)).length, quiet, 'the once-a-second repeat sends nothing');

    // the keys tab: once per key, on the page's channel
    await pc.selectOption('#wm-ch', '2');
    await phone.locator('.rm-tab').nth(1).dispatchEvent('pointerdown');
    const key = phone.locator('.rm-page.on .pk-key').first();
    await key.waitFor();
    const [kx, , kb] = await middle(key);
    await phone.mouse.move(kx, kb.y + kb.height * 0.85); await phone.mouse.down();
    await pc.waitForFunction(() => window.__bytes.some((b) => b[1] === 0x91));
    await pc.evaluate(() => document.getElementById('wm-phone').scrollIntoView({ block: 'start', behavior: 'instant' }));
    await shot(pc, 'web-midi-phone-en-desktop');

    // the phone goes away with the key down: the note ends
    const on = (await bytes(pc)).find((b) => b[1] === 0x91);
    await phone.context().close();
    await until(pc, [0x81, on[2], 0], 'the held key');
    const all = await bytes(pc);
    assert.equal(all.filter((b) => b[1] === 0x91).length, 1);
    assert.deepEqual([...new Set(all.map((b) => b[0]))], ['IAC Driver Bus 1'], 'never the hardware port');
    assert.ok(all.every((b) => b.length === 4 && b[1] >= 0x80 && b[1] < 0xf0));
    console.log(`  bytes at the fake port: ${all.length}; pad ${JSON.stringify(pad.map((b) => b.slice(1)))}; key ${JSON.stringify(all.slice(-2).map((b) => b.slice(1)))}`);

    await pc.click('#wm-phone-stop');
    await pc.waitForFunction(() => document.getElementById('wm-phone-live').hidden && !document.getElementById('wm-phone-go').hidden);
    await pc.waitForTimeout(700);
    assert.equal(relay.hub.rooms.size, 0, 'it left the room and stays out');
    assert.match(await pc.textContent('#wm-phone-status'), /No phone yet/);
  });
});

// where a panel shows a control (0..127, or the XY's two), read off the screen; and the last value of a CC at the fake port
const shown = (page, root) => page.evaluate((r) => { const w = (id) => document.querySelector(`${r} [data-widget="${id}"]`); return { f1: +w('f1').querySelector('.oav-val').textContent, f3: +w('f3').querySelector('.bigval').textContent, xy: w('xy').querySelector('.oav-val').textContent }; }, root);
const PC = '#wm-surface', PH = '.rm-page.on .oav-surface';
const lastCc = async (page, cc) => (await bytes(page)).filter((b) => b[1] === 0xb0 && b[2] === cc).at(-1)?.[3];
const drag = async (page, root, id, to) => {                        // to: how high on the control, 0..1
  const b = await page.locator(`${root} [data-widget="${id}"] .oav-body`).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height * (1 - to);
  await page.mouse.move(x, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(x, Math.max(b.y + 1, Math.min(b.y + b.height - 1, y)), { steps: 5 }); await page.mouse.up();
};
const agree = async (pc, phones, what) => {                         // two and a half seconds: two rounds of repeats and the half second a touched control is deaf
  await pc.waitForTimeout(2500);
  const seen = [await shown(pc, PC)]; for (const p of phones) seen.push(await shown(p, PH));
  for (const s of seen.slice(1)) assert.deepEqual(s, seen[0], `${what}: every panel shows the same`);
  const out = [await lastCc(pc, 20), await lastCc(pc, 22)];
  if (out[0] !== undefined) assert.equal(seen[0].f1, out[0], `${what}: and it is what the port heard last (CC 20)`);
  if (out[1] !== undefined) assert.equal(seen[0].f3, out[1], `${what}: and it is what the port heard last (CC 22)`);
  return seen[0];
};
const stage = async (open, phones) => {
  const pc = await open(DESKTOP, '/controllers/web-midi/');
  await pc.waitForFunction(() => window.oavWebMidi);
  await pc.click('#wm-connect'); await pc.click('#wm-phone-go'); await pc.waitForSelector('#wm-qr svg');
  const href = await pc.getAttribute('#wm-phone-url', 'href'), list = [];
  for (let i = 0; i < phones; i++) { const p = await open(PHONE, href); await upright(p); list.push(p); }
  await pc.waitForFunction((n) => window.oavWebMidi.phone.relay.peers.controllers === n, phones);
  await pc.locator(PC).scrollIntoViewIfNeeded();
  return [pc, ...list];
};

test('browser: phone and computer take turns on the same controls; nothing springs back, and the next move starts where the last one ended', { skip: SKIP, timeout: 90000 }, async () => {
  await world(async ({ open }) => {
    const [pc, phone] = await stage(open, 1), log = [];
    await drag(phone, PH, 'f1', 0.9); log.push((await agree(pc, [phone], 'phone first')).f1);
    await drag(pc, PC, 'f1', 0.3); log.push((await agree(pc, [phone], 'then the computer')).f1);
    await drag(phone, PH, 'f1', 0.9); log.push((await agree(pc, [phone], 'then the phone again')).f1);
    assert.ok(log[0] > 100 && log[1] < 60 && log[2] > 100, log.join());
    // a knob is relative: turned on the phone, it goes on from where the computer left it
    await drag(pc, PC, 'f3', 1); const k = (await agree(pc, [phone], 'knob on the computer')).f3;
    assert.ok(k > 20, `knob ${k}`);
    const before = (await bytes(pc)).length;
    await drag(phone, PH, 'f3', 0.6); await agree(pc, [phone], 'knob on the phone');
    const steps = (await bytes(pc)).slice(before).filter((b) => b[2] === 22).map((b) => b[3]);
    assert.ok(steps.length && steps[0] >= k && steps[0] - k < 20, `from ${k}: ${steps}`);
    console.log(`  CC 20 after phone, computer, phone: ${log}; knob from ${k}: ${steps}`);
  });
});

test('browser: the same value again after the other side moved it is sent; new numbers start a new panel', { skip: SKIP, timeout: 90000 }, async () => {
  await world(async ({ open }) => {
    const [pc, phone] = await stage(open, 1);
    // the top, pulled down on the computer, the top again: the same value from the same phone, and it is sent
    await drag(phone, PH, 'f1', 1); await agree(pc, [phone], 'top');
    const top = await lastCc(pc, 20);
    await drag(pc, PC, 'f1', 0); await agree(pc, [phone], 'bottom');
    assert.ok(await lastCc(pc, 20) < 5);
    await drag(phone, PH, 'f1', 1); await agree(pc, [phone], 'top again');
    assert.equal(await lastCc(pc, 20), top);
    await drag(phone, PH, 'xy', 0.8); await drag(pc, PC, 'xy', 0.2); await agree(pc, [phone], 'xy');
    // other numbers: a new panel, at rest on both sides
    await pc.evaluate(() => { const i = document.getElementById('wm-cc1'); i.value = '30'; i.dispatchEvent(new Event('change', { bubbles: true })); });
    await pc.waitForTimeout(2500);
    assert.deepEqual([(await shown(pc, PC)).f1, (await shown(phone, PH)).f1], [0, 0], 'a new panel starts at rest and stays there');
    await drag(phone, PH, 'f1', 1); await pc.waitForTimeout(400);
    assert.equal(await lastCc(pc, 30), top, 'and the phone\'s old value is a move on it');
  });
});

test('browser: two phones and the computer share one fader; all three end on the last move', { skip: SKIP, timeout: 90000 }, async () => {
  await world(async ({ open }) => {
    const [pc, a, b] = await stage(open, 2);
    await drag(a, PH, 'f1', 0.5); await drag(b, PH, 'f1', 0.2); const one = (await agree(pc, [a, b], 'A then B')).f1;
    const quiet = (await bytes(pc)).length, frames = new Set();
    for (let i = 0; i < 25; i++) { frames.add((await shown(pc, PC)).f1); await pc.waitForTimeout(100); }
    assert.deepEqual([[...frames], (await bytes(pc)).length], [[one], quiet], 'the computer\'s fader stands still and the port is silent');
    await drag(a, PH, 'f1', 0.5); const two = (await agree(pc, [a, b], 'A again, to the value it had')).f1;
    assert.ok(two > one, `${one} ${two}`);
    await drag(pc, PC, 'f1', 0.8); const three = (await agree(pc, [a, b], 'the computer')).f1;
    assert.ok(three > two);
    await shot(pc, 'mixed-desktop'); await shot(a, 'mixed-phone-a'); await shot(b, 'mixed-phone-b');
    const late = await open(PHONE, await pc.getAttribute('#wm-phone-url', 'href')); await upright(late);
    await agree(pc, [a, b, late], 'a phone that joins late');
    console.log(`  B ${one}, A ${two}, computer ${three}`);
  });
});

test('browser: the page open twice in one room says so; relay=off says so; the relay going down ends the notes', { skip: SKIP, timeout: 90000 }, async () => {
  await world(async ({ open, relay }) => {
    const [a, b, off] = await Promise.all(['', '', '?relay=off'].map((q) => open(DESKTOP, '/controllers/web-midi/' + q)));
    for (const p of [a, b, off]) { await p.waitForFunction(() => window.oavWebMidi); await p.click('#wm-phone-go'); }
    await a.waitForFunction(() => /open twice/.test(document.getElementById('wm-phone-status').textContent));
    await off.waitForFunction(() => /relay=off/.test(document.getElementById('wm-phone-status').textContent));
    assert.equal(await off.isVisible('#wm-phone-live'), false);
    await b.context().close();
    await a.click('#wm-connect');
    const phone = await open(PHONE, await a.getAttribute('#wm-phone-url', 'href'));
    await upright(phone);
    const pad = phone.locator('.oav-pads .pd').first();
    const [x, y] = await middle(pad);
    await phone.mouse.move(x, y); await phone.mouse.down();
    await a.waitForFunction(() => window.__bytes.some((m) => m[1] === 0x90));
    relay.close();                                                  // every socket at once: the relay restarted
    await until(a, [0x80, 36, 0], 'the held pad');
  });
});

test('browser: the phone section fits a phone and a desktop, in both languages', { skip: SKIP, timeout: 90000 }, async () => {
  await world(async ({ open }) => {
    await Promise.all([['en', DESKTOP, 'desktop'], ['zh', DESKTOP, 'desktop'], ['en', PHONE, 'phone'], ['zh', PHONE, 'phone']].map(async ([lang, size, name]) => {
      const p = await open(size, `/${lang === 'zh' ? 'zh/' : ''}controllers/web-midi/?room=fit-${lang}-${name}`);
      await p.waitForFunction(() => window.oavWebMidi);
      await p.click('#wm-phone-go');
      await p.waitForSelector('#wm-qr svg');
      await p.evaluate(() => document.getElementById('wm-phone').scrollIntoView({ block: 'start', behavior: 'instant' }));
      await p.waitForTimeout(300);
      assert.ok(await overflow(p) <= 0, `${lang} ${name}`);
      await shot(p, `section-${lang}-${name}`);
    }));
  });
});
