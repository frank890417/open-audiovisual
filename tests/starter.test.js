// The one-file starter (assets/starter/show.html) and the pinned address it is written with.
//   1. every address pinned to a version names the newest tag (RELEASING.md, "A version of the framework");
//   2. in a real page: it draws; a module that fails once is fetched again; one that keeps failing is named on the screen.
// The browser part serves the framework from this checkout under the pinned address, so it needs no network.
//   OAV_PLAYWRIGHT=/path/to/playwright-core/index.mjs   OAV_BROWSER_EXEC=/path/to/chrome (optional)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const STARTER = 'assets/starter/show.html';
const PINNED = [STARTER, 'packages/openav.js', 'docs/getting-started.md', 'docs/zh/getting-started.md'];

// only tags this checkout contains: a newer tag elsewhere must not turn an older branch red. A version tag sits one commit
// beside the history (tools/release-tree.mjs tags a child of the release commit), so its parent counts as well.
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const inHistory = (rev) => { try { git('merge-base', '--is-ancestor', rev, 'HEAD'); return true; } catch { return false; } };   // false too when a shallow clone has no parent
const tags = git('tag', '--list', 'v*', '--sort=-v:refname').split('\n')
  .filter((t) => /^v\d+\.\d+\.\d+$/.test(t) && (inHistory(t) || inHistory(`${t}^1`)));

test('every pinned address names the newest tag', { skip: tags.length ? false : 'no tags in this clone (git fetch --unshallow --tags)' }, () => {
  const docs = ['README.md', ...['docs', 'docs/zh'].flatMap((d) => fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith('.md') && f !== 'changelog.md').map((f) => `${d}/${f}`)),
    ...fs.readdirSync(path.join(ROOT, 'packages')).map((p) => `packages/${p}/README.md`).filter((f) => fs.existsSync(path.join(ROOT, f)))];
  for (const f of new Set([...PINNED, ...docs])) {
    const found = [...read(f).matchAll(/@v(\d+\.\d+\.\d+)/g)].map((m) => `v${m[1]}`);
    if (PINNED.includes(f)) assert.ok(found.length, `${f} pins a version`);
    for (const v of found) assert.equal(v, tags[0], `${f} pins ${v}, the newest tag is ${tags[0]}`);
  }
  const v = tags[0].slice(1);
  assert.ok(read(STARTER).includes(`open-audiovisual ${v}.`), 'the comment in the starter says the same version');
  assert.ok(read('docs/getting-started.md').includes(`| exactly ${v}, for good |`));
  assert.ok(read('docs/zh/getting-started.md').includes(`| 就是 ${v}，永遠是 |`));
});

let pw = null;
for (const p of [process.env.OAV_PLAYWRIGHT, '/opt/node-tools/node_modules/playwright-core/index.mjs'].filter(Boolean)) {
  try { pw = await import(p); break; } catch { /* try the next */ }
}
const opts = { skip: pw ? false : 'Playwright not available (set OAV_PLAYWRIGHT)', timeout: 60000 };

/** The starter in a page; `answer(path, nth)` → a status to refuse that request with, 'abort', or nothing to serve the file. */
async function open(answer, fn) {
  const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(read(STARTER)); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const browser = await pw.chromium.launch({ executablePath: process.env.OAV_BROWSER_EXEC || undefined });
  try {
    const page = await browser.newPage(), seen = {};
    let loads = 0;
    page.on('domcontentloaded', () => loads++);
    await page.routeWebSocket(/:7457/, () => {});
    await page.route(/^https:/, (route) => {      // a pattern, not the glob 'https://**': that one let every request through to the real CDN
      const m = new URL(route.request().url()).pathname.match(/@v[\d.]+\/(packages\/.+)$/);
      if (!m) return route.abort();
      const no = answer(m[1], (seen[m[1]] = (seen[m[1]] || 0) + 1));
      if (no === 'abort') return route.abort();
      const headers = { 'access-control-allow-origin': '*', 'timing-allow-origin': '*', 'content-type': 'text/javascript' };
      if (m[1].endsWith('.json')) headers['content-type'] = 'application/json';      // the controller profiles are JSON modules
      return no ? route.fulfill({ status: no, headers, body: '' }) : route.fulfill({ headers, body: fs.readFileSync(path.join(ROOT, m[1])) });
    });
    await page.goto(`http://127.0.0.1:${srv.address().port}/show.html`);
    await page.waitForSelector('canvas, #load-error', { timeout: 30000 });
    if (!Object.keys(seen).length) assert.fail('the framework did not come from this checkout');
    await fn(page, () => loads);
  } finally { await browser.close(); srv.close(); }
}
const STAGE = 'packages/stage/index.js';

test('starter: with every file there, it draws, and says nothing', opts, () => open(() => 0, async (page, loads) => {
  assert.ok(await page.locator('canvas').count() > 0);
  assert.equal(await page.locator('#load-error').count(), 0);
  assert.equal(loads(), 1);
}));
test('starter: a module refused once is fetched again, and the show runs', opts, () => open((f, n) => (f === STAGE && n === 1 ? 403 : 0), async (page, loads) => {
  assert.ok(await page.locator('canvas').count() > 0);
  assert.equal(loads(), 2, 'one reload');
}));
for (const [how, no] of [['refused with 403', 403], ['with no network', 'abort']]) {
  test(`starter: a module ${how} every time is named on the page, after one retry`, opts, () => open((f) => (f === STAGE ? no : 0), async (page, loads) => {
    const text = await page.locator('#load-error').innerText();
    assert.match(text, /did not load/); assert.match(text, /重新整理/);
    assert.ok(text.includes(STAGE), `names the file that failed: ${text}`);
    await page.waitForTimeout(1500);
    assert.equal(loads(), 2, 'it does not reload for ever');
  }));
}
const SOUND = 'packages/sound/index.js';   // fetched by createShow(), after the address in the file has already arrived

test('starter: a later part refused once is fetched again, and the show runs', opts, () => open((f, n) => (f === SOUND && n === 1 ? 403 : 0), async (page, loads) => {
  for (let i = 0; i < 60 && loads() < 2; i++) await page.waitForTimeout(250);
  await page.waitForTimeout(2000);
  assert.equal(loads(), 2, 'one reload');
  assert.equal(await page.locator('#load-error').count(), 0);
}));
test('starter: a later part refused every time is named on the page, after one retry', opts, () => open((f) => (f === SOUND ? 403 : 0), async (page, loads) => {
  await page.waitForSelector('#load-error', { timeout: 30000 });
  assert.ok((await page.locator('#load-error').innerText()).includes(SOUND));
  await page.waitForTimeout(1500);
  assert.equal(loads(), 2, 'it does not reload for ever');
}));
