// An example page hands over what it runs (tools/examples/page.mjs exampleGuide(), assets/examples/guide.js): a p5 example's guide
// card copies its sketch.js or saves it as one file, any other example's card links to its source. And the way on from the
// example and controller pages to /p5/ and the handbook.
//   1. in Node: what every card and page holds.
//   2. in a browser (Playwright with a Chromium; without it these skip): every sketch runs as copied into a bare page with p5,
//      and as the downloaded file; what is counted; a refused clipboard; both screen sizes.
//        OAV_PLAYWRIGHT=/path/to/playwright-core/index.mjs   OAV_BROWSER_EXEC=/path/to/chrome (optional)   OAV_SHOTS=<dir> screenshots
//      No page ever gets Web MIDI: requestMIDIAccess refuses.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const { EXAMPLES } = await import('../tools/examples/catalog.mjs');
const { catalog } = await import('../tools/controllers/page.mjs');
const SKETCHES = EXAMPLES.filter((e) => e.sketch);
const guideOf = (e) => read(`${e.dir}index.html`).match(/<!-- oav:guide -->[\s\S]*?<!-- \/oav:guide -->/)[0];
const nextLinks = (s) => [...s.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*data-oav-event="next_step" data-oav-to="(\w+)"/g)].map((m) => ({ href: m[1], to: m[2] }));
const count = (s, x) => s.split(x).length - 1;

test('a p5 example\'s card copies its sketch and saves it as one file, any other example\'s links to its source', () => {
  assert.equal(SKETCHES.length, 11);
  for (const e of EXAMPLES.filter((x) => x.guide !== false)) {
    const g = guideOf(e), p5 = !!e.sketch;
    assert.equal(count(g, 'class="g-copy" data-oav-copy="loader" hidden'), p5 ? 1 : 0, `${e.id}: copy, shown by guide.js`);
    assert.equal(count(g, `class="g-file" data-oav-event="export_download" data-oav-format="p5" data-oav-id="${e.id}" hidden`), p5 ? 1 : 0, `${e.id}: one file`);
    assert.equal(count(g, `class="g-source" href="https://github.com/frank890417/open-audiovisual/tree/main/examples/${e.id}" rel="noopener" data-oav-link="github"`), p5 ? 0 : 1, `${e.id}: source`);
    assert.ok(g.indexOf('g-take') < g.indexOf('g-try'), `${e.id}: before the things to try`);
    if (p5) {
      assert.match(g, /<a href="\.\/sketch\.js">/, `${e.id}: the file itself, without JavaScript`);
      assert.match(read(`${e.dir}sketch.js`), /https:\/\/openaudiovisual\.com\/p5\/oav-p5\.js/, `${e.id}: the sketch loads oav-p5 from the site, so it runs anywhere`);
    }
  }
  const p15 = read('examples/15-p5-one-line/index.html');
  for (const id of ['copy-line', 'copy-all']) assert.match(p15, new RegExp(`<button type="button" id="${id}"[^>]*data-oav-copy="loader"`), `15: ${id} is counted`);
});

test('what a p5 example page says without JavaScript is about that example', () => {
  for (const e of SKETCHES) {
    const s = read(`${e.dir}index.html`);
    assert.ok(s.match(/<noscript>([\s\S]*?)<\/noscript>/)[1].startsWith(`${e.title.en}:`), `${e.id}: noscript`);
    assert.ok(s.includes(`<!-- sketch.js is ${e.sketch},`), `${e.id}: names its own source`);
  }
});

test('every example card and every controller page leads to /p5/ and to the handbook', () => {
  for (const e of EXAMPLES.filter((x) => x.guide !== false)) {
    const l = nextLinks(guideOf(e));
    for (const [href, to] of [['../../p5/', 'p5'], ['../../zh/p5/', 'p5'], ['../../docs/', 'docs'], ['../../zh/docs/', 'docs']])
      assert.equal(l.filter((x) => x.href === href && x.to === to).length, 1, `${e.id}: ${href}`);
  }
  for (const d of catalog().pages) for (const lang of ['en', 'zh']) {
    const zh = lang === 'zh', rel = `${zh ? 'zh/' : ''}controllers/${d.p.id}/`, s = read(rel + 'index.html'), up = zh ? '../../../zh/' : '../../';
    const top = s.slice(s.indexOf('id="p5-start"'), s.indexOf('class="hero-facts"')), end = s.slice(s.indexOf('id="next-step"'), s.indexOf('</main>'));
    assert.deepEqual(nextLinks(top), [{ href: `${up}p5/`, to: 'p5' }], `${rel}: under the sketch at the top`);
    assert.deepEqual(nextLinks(end).filter((x) => x.to !== 'example'), [{ href: `${up}p5/`, to: 'p5' }, { href: `${up}docs/controllers/`, to: 'docs' }, { href: `${up}docs/`, to: 'docs' }], `${rel}: at the end`);
    for (const x of nextLinks(end)) assert.ok(fs.existsSync(path.join(ROOT, rel, x.href, 'index.html')), `${rel}: ${x.href}`);
  }
});

// ---------------------------------------------------------------------------- browser
let pw = null;
for (const p of [process.env.OAV_PLAYWRIGHT, '/opt/node-tools/node_modules/playwright-core/index.mjs'].filter(Boolean)) {
  try { pw = await import(p); pw = pw.chromium ? pw : pw.default; break; } catch { /* try the next */ }
}
const SKIP = pw ? false : 'Playwright not available (set OAV_PLAYWRIGHT)';
const SIZES = {
  desktop: { viewport: { width: 1440, height: 900 } },
  phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
};
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
// Web MIDI refuses, gtag writes down what would be counted, and the clipboard is the page's own (a headless one asks for a permission)
const SPY = `window.__midi = 0; window.__sent = []; window.__copied = null;
  try { Object.defineProperty(Navigator.prototype, 'requestMIDIAccess', { configurable: true, value() { window.__midi++; return Promise.reject(new DOMException('no MIDI in tests', 'SecurityError')); } }); } catch (e) {}
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window.__copied = t; return Promise.resolve(); } } });
  window.gtag = (...a) => { if (a[0] === 'event') window.__sent.push([a[1], a[2]]); };`;

async function withPages(fn) {
  const extra = {};
  const fileOf = (p) => { const f = path.join(ROOT, p.endsWith('/') ? p + 'index.html' : p); return f.startsWith(ROOT) && fs.existsSync(f) && !fs.statSync(f).isDirectory() ? f : null; };
  const srv = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p in extra) { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(extra[p]); }
    const f = fileOf(p);
    if (!f) { res.writeHead(404); return res.end('nf'); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'max-age=600' });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await pw.chromium.launch({ executablePath: process.env.OAV_BROWSER_EXEC || undefined });
  const open = async (size, url, { locale = 'en-US' } = {}) => {
    const ctx = await browser.newContext({ ...SIZES[size], locale, acceptDownloads: true });   // no permissions
    await ctx.addInitScript(SPY);
    await ctx.route(/^https:\/\/openaudiovisual\.com\//, (r) => {   // the loader line loads this working copy, not the live site
      const f = fileOf(new URL(r.request().url()).pathname);
      return f ? r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' });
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
const running = (page) => page.waitForFunction(() => window.frameCount > 10 && document.querySelector('canvas') && window.OAVp5, null, { timeout: 30000 });

test('browser: every p5 example runs as copied into a bare page with p5, and as the downloaded file, and both are counted', { skip: SKIP, timeout: 400000 }, async () => {
  await withPages(async ({ open, extra }) => {
    const one = async (e) => {
      const { ctx, page, errors } = await open('desktop', `/${e.dir}`);
      await running(page);
      await page.click('.g-copy');
      await page.waitForFunction(() => document.querySelector('.g-said').textContent === 'Copied');
      const code = await page.evaluate(() => window.__copied);
      assert.equal(code, read(`${e.dir}sketch.js`), `${e.id}: the file, as it is`);
      const [dl] = await Promise.all([page.waitForEvent('download'), page.click('.g-file')]);
      assert.equal(dl.suggestedFilename(), `oav-${e.id}.html`);
      extra[`/file-${e.id}.html`] = fs.readFileSync(await dl.path(), 'utf8');
      extra[`/copied-${e.id}.html`] = `<!DOCTYPE html><meta charset="utf-8"><body><script src="https://cdn.jsdelivr.net/npm/p5@1.11.11/lib/p5.min.js"></script><script>${code}</script>`;
      const sent = await page.evaluate(() => window.__sent);
      assert.deepEqual(sent, [['oav_copy', { kind: 'loader', page_type: 'example' }], ['oav_export_download', { format: 'p5', controller: e.id, page_type: 'example' }]], `${e.id}: counted, and the card is not the example being played`);
      assert.deepEqual(errors, [], e.id);
      await ctx.close();
      for (const url of [`/copied-${e.id}.html`, `/file-${e.id}.html`]) {
        const r = await open('desktop', url);
        await running(r.page);
        assert.deepEqual(r.errors, [], `${e.id} ${url}`);
        if (url.startsWith('/file-')) await shot(r.page, `file-${e.id}-desktop`);
        await r.ctx.close();
      }
    };
    const todo = [...SKETCHES];   // three at a time: eleven examples, three pages each
    await Promise.all([1, 2, 3].map(async () => { while (todo.length) await one(todo.shift()); }));
  });
});

test('browser: the buttons are in view on the open card, fit a phone, and speak the card\'s language', { skip: SKIP, timeout: 180000 }, async () => {
  await withPages(async ({ open }) => {
    for (const id of ['16-p5-sound', '25-p5-chop', '28-dmx-lights']) for (const size of ['desktop', 'phone']) for (const locale of ['en-US', 'zh-TW']) {
      const { ctx, page, errors } = await open(size, `/examples/${id}/`, { locale });
      if (size === 'phone') await page.click('.g-toggle');
      await page.waitForTimeout(600);
      const m = await page.evaluate(() => {
        const body = document.querySelector('.g-body').getBoundingClientRect();
        return { w: document.documentElement.scrollWidth - document.documentElement.clientWidth, body: document.querySelector('.g-body').scrollWidth - document.querySelector('.g-body').clientWidth,
          seen: [...document.querySelectorAll('.g-take button, .g-take .g-source')].every((b) => { const r = b.getBoundingClientRect(); return r.height > 0 && r.top >= body.top && r.bottom <= Math.min(body.bottom, innerHeight) && r.right <= innerWidth; }) };
      });
      await shot(page, `guide-${id}-${locale.slice(0, 2)}-${size}`);
      assert.deepEqual(m, { w: 0, body: 0, seen: true }, `${id} ${size} ${locale}`);
      if (id !== '28-dmx-lights') {
        await page.click('.g-copy');
        await page.waitForFunction((w) => document.querySelector('.g-said').textContent === w, locale === 'zh-TW' ? '已複製' : 'Copied');
      }
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  });
});

test('browser: a refused clipboard falls back to a selection, and when that fails too the card says what to do', { skip: SKIP, timeout: 60000 }, async () => {
  await withPages(async ({ open }) => {
    const { ctx, page } = await open('desktop', '/examples/16-p5-sound/');
    await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('no')); document.execCommand = () => { window.__sel = document.activeElement.value; return window.__ok; }; window.__ok = true; });
    await page.click('.g-copy');
    await page.waitForFunction(() => document.querySelector('.g-said').textContent === 'Copied');
    assert.equal(await page.evaluate(() => window.__sel), read('examples/16-p5-sound/sketch.js'));
    await page.evaluate(() => { window.__ok = false; });
    await page.click('.g-copy');
    await page.waitForFunction(() => /by hand/.test(document.querySelector('.g-said').textContent));
    assert.equal(await page.locator('.oav-guide textarea').count(), 0, 'nothing left behind');
    await ctx.close();
  });
});
