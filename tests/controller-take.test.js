// A controller page hands its p5.js sketch over near the top (#p5-start, tools/controllers/start.mjs), and offers it again in a
// row under the faceplate after the first move on it (#take, assets/controllers/take.js).
//   1. in Node: every page has both, and every sketch really follows its device: the names it reads are moved by that device's
//      own messages through p5/oav-p5.js.
//   2. in a browser (Playwright with a Chromium; without it these skip): where the sketch sits, that it runs as copied, the row
//      before and after a move, what is counted, the downloaded file, the phone.
//        OAV_PLAYWRIGHT=/path/to/playwright-core/index.mjs   OAV_BROWSER_EXEC=/path/to/chrome (optional)
//        OAV_SHOTS=<dir>   also write screenshots there
//      No page ever gets Web MIDI: requestMIDIAccess refuses, and the test fails if anything asked for it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const unhtml = (x) => x.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const OAV = read('p5/oav-p5.js');
const { catalog } = await import('../tools/controllers/page.mjs');
const PAGES = catalog().pages;
const pageOf = (id, lang) => `${lang === 'zh' ? 'zh/' : ''}controllers/${id}/index.html`;
const sketchOf = (html) => { const m = html.match(/<pre id="snip-p5-start"><code>([\s\S]*?)<\/code><\/pre>/); return m ? unhtml(m[1]) : null; };

// ---------------------------------------------------------------------------- the pages
test('every controller page: the sketch comes right after the instrument, before Connect; the old chapter and its anchors stay', () => {
  for (const d of PAGES) for (const lang of ['en', 'zh']) {
    const rel = pageOf(d.p.id, lang), s = read(rel), at = (x) => { const i = s.indexOf(x); assert.ok(i > 0, `${rel}: ${x}`); return i; };
    const start = at('id="p5-start"');
    assert.ok(start > at('id="d-ctl"') && start < at('id="connect"'), `${rel}: between the faceplate and Connect`);
    for (const id of ['use', 'p5', 'snip-p5', 'snip-p5-sketch', 'snip-next-p5', 'midi-map', 'send-midi', 'related', 'report', 'next-step']) assert.equal(s.split(`id="${id}"`).length, 2, `${rel}: #${id} still there, once`);
    const code = sketchOf(s);
    assert.ok(code, `${rel}: the sketch`);
    assert.equal(code.split('\n')[0], `document.head.prepend(Object.assign(document.createElement('script'), { src: 'https://openaudiovisual.com/p5/oav-p5.js?profile=${d.p.id}&panel=open' }));`, `${rel}: the one line, with this device`);
    assert.doesNotThrow(() => new vm.Script(code), `${rel}: the sketch parses`);
  }
});

test('every controller page: the row is in the HTML, hidden, under the faceplate, and each button is counted', () => {
  for (const d of PAGES) for (const lang of ['en', 'zh']) {
    const rel = pageOf(d.p.id, lang), s = read(rel), row = (s.match(/<div class="take" id="take"[\s\S]*?<\/div>/) || [''])[0];
    assert.match(row, /^<div class="take" id="take"[^>]* hidden>/, `${rel}: hidden until something is played`);
    assert.ok(s.indexOf('id="take"') > s.indexOf('</oav-controller>'), `${rel}: after the faceplate, not over it`);
    assert.match(row, /data-copy="snip-p5-start" data-oav-copy="loader"/, `${rel}: copy`);
    assert.match(row, new RegExp(`data-oav-event="export_download" data-oav-format="p5" data-oav-id="${d.p.id}"`), `${rel}: download`);
    assert.match(row, /href="(\.\.\/)+examples\/15-p5-one-line\/" data-oav-event="next_step" data-oav-to="example"/, `${rel}: example 15`);
    assert.match(row, /class="take-send"/, `${rel}: the phone's button`);
    assert.match(row, /class="take-x" aria-label="[^"]+"/, `${rel}: it can be closed`);
  }
});

// ---------------------------------------------------------------------------- the sketch follows the device
/** oav-p5 as this sketch's loader line loads it, then the sketch, with a p5 that only writes down what was drawn. */
function run(code, profile) {
  const drawn = { bg: 0, circles: [], low: 0 };
  const win = {
    console: { info() {}, warn() {}, error() {} }, navigator: {}, location: { search: '' }, URL, URLSearchParams, Promise, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    OAV_P5: { profile }, windowWidth: 800, windowHeight: 600, width: 800, height: 600, frameCount: 0,
    createCanvas() {}, background(v) { drawn.bg = v; drawn.circles = []; }, circle(x, y, d) { drawn.circles.push(d); drawn.low = Math.max(drawn.low, y); }, random: (n) => n * 0.999, sin: Math.sin,
  };
  win.window = win; win.globalThis = win;
  vm.createContext(win);
  vm.runInContext(OAV, win);
  vm.runInContext(code.split('\n').slice(1).join('\n'), win);
  win.setup();
  const frame = () => { win.frameCount++; win.draw(); assert.ok([drawn.bg, ...drawn.circles].every(Number.isFinite), 'only numbers are drawn'); return JSON.stringify([drawn.bg, drawn.circles]); };
  return { win, frame, drawn };
}
const bytesOf = (c, ch, v) => (c.msg === 'pitchbend' ? [0xe0 | (ch - 1), v, v] : [(c.msg === 'cc' ? 0xb0 : 0x90) | (ch - 1), c.msg === 'cc' ? c.cc : c.note ?? c.from, v]);

test('every sketch moves when its own device is played: each knob, fader, pad or key it names', async () => {
  const { startParts, startSketch } = await import('../tools/controllers/start.mjs');
  let n = 0;
  for (const d of PAGES) {
    const p = d.p, id = p.id, code = startSketch(p), parts = startParts(p), dch = p.channel || 1;
    assert.equal(sketchOf(read(pageOf(id, 'en'))), code, `${id}: the page shows this sketch`);
    // a browser fetches the profile; here it is put with the ones oav-p5 carries itself, and everything after that is the real code
    const { win, frame, drawn } = run(code, id);
    win.OAVp5._builtin.splice(0, Infinity, p);
    const play = (c, v) => win.midi.input(bytesOf(c, c.ch || dch, v), 'hardware', id);
    const moves = [...parts.direct.map((x) => x.c), ...(parts.via ? [parts.via.c] : []), ...(parts.hits.length ? [p.controls.find((c) => (parts.hits[0] === 'pads' ? c.type === 'pad' : parts.hits[0] === 'keys' ? c.type === 'keys' : c.msg === 'note'))] : [])];
    assert.ok(moves.length, `${id}: something to play`);
    for (const c of moves) { play(c, 0); const before = frame(); play(c, 127); assert.notEqual(frame(), before, `${id}: ${c.id} (${c.msg}) moves the drawing`); n++; }
    assert.ok(drawn.low <= win.height / 2, `${id}: drawn above the open panel, which covers the lower half`);
  }
  assert.ok(n >= PAGES.length, `${n} controls played`);
});

test('a pitch-bend fader is read in pitchBend(), never as faderN (oav-p5 numbers it but no message moves that number)', () => {
  const code = sketchOf(read(pageOf('m-vave-smc-mixer', 'en')));
  assert.match(code, /function pitchBend\(value, channel\)/);
  assert.doesNotMatch(code, /\bfader\d|\bfader\(/);
});

// ---------------------------------------------------------------------------- the file and the counting
test('the downloaded file: one page with p5, this device\'s id and the sketch as it is on the page', async () => {
  const { standalonePage, fileNameOf } = await import('../assets/controllers/take.js');
  const code = sketchOf(read(pageOf('novation-launchpad-mk2', 'en')));
  const html = standalonePage(code, { title: 'A <b> & c', page: 'https://openaudiovisual.com/controllers/novation-launchpad-mk2/', lang: 'en' });
  assert.ok(html.includes(code) && html.includes('?profile=novation-launchpad-mk2'));
  assert.ok(html.indexOf('p5.min.js') < html.indexOf(code), 'p5 first');
  assert.ok(html.includes('<title>A &lt;b&gt; &amp; c</title>'));
  assert.equal((html.match(/<\/script>/g) || []).length, 2);
  assert.equal(fileNameOf('akai-lpd8'), 'oav-akai-lpd8.html');
  const track = {};
  vm.runInNewContext(read('assets/track.js'), { __OAV_TRACK_TEST__: track, URL });
  assert.equal(track.fromClick({ pageType: 'controller', event: 'export_download', format: 'p5', id: 'akai-lpd8' }).params.format, 'p5', 'a sketch download has its own name');
});

// ---------------------------------------------------------------------------- browser
let pw = null;
for (const p of [process.env.OAV_PLAYWRIGHT, '/opt/node-tools/node_modules/playwright-core/index.mjs'].filter(Boolean)) {
  try { pw = await import(p); pw = pw.chromium ? pw : pw.default; break; } catch { /* try the next */ }
}
const SKIP = pw ? false : 'Playwright not available (set OAV_PLAYWRIGHT)';
const THREE = ['arturia-minilab3', 'm-vave-smc-mixer', 'novation-launchpad-mk2'];
const SIZES = {
  desktop: { viewport: { width: 1440, height: 900 } },
  phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
};
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };

function serve(extra) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p in extra) { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(extra[p]); }
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, base: `http://127.0.0.1:${srv.address().port}` }));
  });
}
// Web MIDI is there but refuses (so the page is laid out as in Chrome) and says so; gtag writes down what would be counted
const SPY = `window.__midi = 0; window.__sent = [];
  try { Object.defineProperty(Navigator.prototype, 'requestMIDIAccess', { configurable: true, value() { window.__midi++; return Promise.reject(new DOMException('no MIDI in tests', 'SecurityError')); } }); } catch (e) {}
  window.gtag = (...a) => { if (a[0] === 'event') window.__sent.push([a[1], a[2]]); };`;

async function withPages(fn) {
  const extra = {}, { srv, base } = await serve(extra);
  const browser = await pw.chromium.launch({ executablePath: process.env.OAV_BROWSER_EXEC || undefined });
  const open = async (size, url) => {
    const ctx = await browser.newContext({ ...SIZES[size], acceptDownloads: true });   // no permissions
    await ctx.addInitScript(SPY);
    // the loader line loads this working copy, not the live site
    await ctx.route('https://openaudiovisual.com/**', (r) => {
      const f = path.join(ROOT, new URL(r.request().url()).pathname);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
      return r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) });
    });
    await ctx.route(/googletagmanager|google-analytics|cloudflareinsights/, (r) => r.abort());
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + url);
    return { ctx, page, errors };
  };
  try { await fn({ open, extra }); } finally { await browser.close(); srv.close(); }
}
const shot = async (page, name) => { if (process.env.OAV_SHOTS) { fs.mkdirSync(process.env.OAV_SHOTS, { recursive: true }); await page.screenshot({ path: path.join(process.env.OAV_SHOTS, name + '.png') }); } };
/** One drag (or tap) on the middle of a control of the live faceplate, by hand, as a visitor does. */
async function playOne(page) {
  await page.waitForFunction(() => { const c = document.getElementById('d-ctl'); return c && c.shadowRoot && c.profileData; });
  await page.evaluate(() => document.getElementById('d-ctl').ready);
  // a reload restores the scroll position of the visit before, which can leave the faceplate above the window: start at the top, as a new visit does
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.evaluate(() => { window.__moved = 0; document.getElementById('d-ctl').addEventListener('control', (e) => { if (e.detail.source === 'ui') window.__moved++; }); });
  const controls = page.locator('#d-ctl .mcv-c.t-fader, #d-ctl .mcv-c.t-knob, #d-ctl .mcv-c.t-pad'), size = page.viewportSize();
  for (let i = 0, n = Math.min(await controls.count(), 12); i < n; i++) {
    const b = await controls.nth(i).boundingBox();
    if (!b || b.x < 0 || b.y < 0 || b.x + b.width > size.width || b.y + b.height / 2 > size.height) continue;   // on another page of the phone layout
    const x = b.x + b.width / 2, y = b.y + b.height / 2;
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y - 20, { steps: 4 }); await page.mouse.up();
    if (await page.evaluate(() => window.__moved)) return;
  }
  assert.fail(`nothing on the faceplate answered (scrollY ${await page.evaluate(() => scrollY)})`);
}

test('browser: the sketch starts within a screen and a half, desktop and phone, and nothing overflows', { skip: SKIP, timeout: 180000 }, async () => {
  await withPages(async ({ open }) => {
    for (const id of THREE) for (const lang of ['en', 'zh']) for (const size of ['desktop', 'phone']) {
      const { ctx, page, errors } = await open(size, `/${pageOf(id, lang).replace('index.html', '')}`);
      await page.waitForTimeout(500);
      const m = await page.evaluate(() => ({ top: document.getElementById('snip-p5-start').getBoundingClientRect().top + scrollY, h: innerHeight, w: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
      console.log(`  ${id} ${lang} ${size}: the code starts at ${(m.top / m.h).toFixed(2)} screens`);
      assert.ok(m.top / m.h <= 1.5, `${id} ${lang} ${size}: ${(m.top / m.h).toFixed(2)} screens down`);
      assert.ok(m.w <= 0, `${id} ${lang} ${size}: ${m.w}px wider than the screen`);
      assert.deepEqual(errors, []);
      if (process.env.OAV_SHOTS) { await page.evaluate(() => document.getElementById('p5-start').scrollIntoView({ block: 'center', behavior: 'instant' })); await page.waitForTimeout(200); }
      await shot(page, `sketch-${id}-${lang}-${size}`);
      await ctx.close();
    }
  });
});

test('browser: no row before the first move, a row after it, copy and next step are counted, × closes it for the visit', { skip: SKIP, timeout: 180000 }, async () => {
  await withPages(async ({ open }) => {
    for (const id of THREE) {
      const { ctx, page, errors } = await open('desktop', `/controllers/${id}/`);
      assert.equal(await page.locator('#take').isVisible(), false, `${id}: nothing before`);
      const place = () => page.evaluate(() => { const r = document.getElementById('d-ctl').getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, width: r.width, height: r.height }; });
      await page.waitForFunction(() => document.querySelector('#d-ctl').profileData);
      const before = await place();
      await playOne(page);
      assert.equal(await page.locator('#take').isVisible(), true, `${id}: the row after the first move`);
      const ctl = await place(), row = await page.evaluate(() => ({ y: document.getElementById('take').getBoundingClientRect().y + scrollY }));
      assert.deepEqual(ctl, before, `${id}: the instrument did not move under the hand`);
      assert.ok(row.y >= ctl.y + ctl.height, `${id}: the row is under it`);
      assert.equal(await page.locator('.take-send').isVisible(), false, `${id}: the phone's button is only on a phone`);
      await page.evaluate(() => document.getElementById('take').scrollIntoView({ block: 'center', behavior: 'instant' }));
      if (process.env.OAV_SHOTS) await page.waitForTimeout(400);   // let the scrolled-in part paint
      await shot(page, `take-${id}-desktop`);
      await page.click('.take-main');
      await page.evaluate(() => document.querySelector('.take-ex').addEventListener('click', (e) => e.preventDefault()));
      await page.click('.take-ex');
      const sent = await page.evaluate(() => window.__sent);
      assert.deepEqual(sent.map((x) => x[0]), ['oav_controller_play', 'oav_copy', 'oav_next_step'], `${id}: counted`);
      assert.deepEqual(sent[2][1], { from: 'controller', to: 'example' });
      await page.click('.take-x');
      assert.equal(await page.locator('#take').isVisible(), false);
      await page.reload();
      await playOne(page);
      assert.equal(await page.locator('#take').isVisible(), false, `${id}: closed stays closed for the visit`);
      assert.equal(await page.evaluate(() => window.__midi), 0, 'nothing asked for MIDI');
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  });
});

test('browser: the sketch as copied and the downloaded file both run on a static server, with this device on screen', { skip: SKIP, timeout: 240000 }, async () => {
  await withPages(async ({ open, extra }) => {
    for (const id of THREE) {
      const { ctx, page } = await open('desktop', `/controllers/${id}/`);
      await playOne(page);
      const [dl] = await Promise.all([page.waitForEvent('download'), page.click('.take-file')]);
      assert.equal(dl.suggestedFilename(), `oav-${id}.html`);
      assert.ok((await page.evaluate(() => window.__sent)).some(([n, p]) => n === 'oav_export_download' && p.format === 'p5' && p.controller === id), `${id}: the download is counted`);
      extra['/__file.html'] = fs.readFileSync(await dl.path(), 'utf8');
      const code = await page.evaluate(() => document.getElementById('snip-p5-start').textContent);
      extra['/__copied.html'] = `<!DOCTYPE html><meta charset="utf-8"><body><script src="https://cdn.jsdelivr.net/npm/p5@1.11.11/lib/p5.min.js"></script><script>${code}</script>`;
      await ctx.close();
      for (const url of ['/__file.html', '/__copied.html']) {
        const r = await open('desktop', url);
        await r.page.waitForFunction(() => window.frameCount > 20 && document.querySelector('canvas'), null, { timeout: 30000 });
        await r.page.waitForFunction((pid) => { const v = document.querySelector('oav-controller'); return v && v.profileData && v.profileData.id === pid; }, id, { timeout: 30000 });
        assert.deepEqual(r.errors, [], `${id} ${url}`);
        if (url === '/__file.html') await shot(r.page, `file-${id}-desktop`);
        await r.ctx.close();
      }
    }
  });
});

test('browser: on a phone the row sends the sketch to the computer, fits the screen, and the phone bar steps aside', { skip: SKIP, timeout: 180000 }, async () => {
  await withPages(async ({ open }) => {
    for (const id of THREE) for (const lang of ['en', 'zh']) {
      const { ctx, page, errors } = await open('phone', `/${pageOf(id, lang).replace('index.html', '')}`);
      await playOne(page);
      assert.equal(await page.locator('.take-send').isVisible(), true, `${id} ${lang}: send`);
      for (const c of ['.take-main', '.take-file']) assert.equal(await page.locator(c).isVisible(), false, `${id} ${lang}: ${c}`);
      await page.evaluate(() => document.getElementById('take').scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.waitForFunction(() => document.documentElement.hasAttribute('data-take-seen'));
      assert.equal(await page.evaluate(() => { const b = document.querySelector('.oav-send'); return b ? getComputedStyle(b).visibility : 'hidden'; }), 'hidden', 'one offer at a time');
      const w = await page.evaluate(() => { const r = document.getElementById('take'); return [document.documentElement.scrollWidth - document.documentElement.clientWidth, r.scrollWidth - r.clientWidth]; });
      assert.ok(w[0] <= 0 && w[1] <= 0, `${id} ${lang}: overflow ${w}`);
      await shot(page, `take-${id}-${lang}-phone`);
      await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window.__copied = t; return Promise.resolve(); } } }); });
      if (await page.getAttribute('.take-send', 'data-oav-method') === 'copy') {
        await page.click('.take-send');
        assert.match(await page.evaluate(() => window.__copied), /\/controllers\/[\w-]+\/#p5-start$/);
        assert.ok((await page.evaluate(() => window.__sent)).some(([n]) => n === 'oav_send_to_desktop'), 'counted');
      }
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  });
});
