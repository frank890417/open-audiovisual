#!/usr/bin/env node
// starter-smoke.cjs — assets/starter/show.html in a real Chromium, on a page of its own, the way someone who saved the file
// opens it. Not part of `npm test` (needs a browser and, for the CDN, a network).
//
//   PW=<path to playwright> node packages/show/test/starter-smoke.cjs                  # the version the starter pins, from jsDelivr
//   PW=… VERSION=0.15.0 node packages/show/test/starter-smoke.cjs                      # another published version, from jsDelivr
//   PW=… REF=<commit> node packages/show/test/starter-smoke.cjs                        # before a tag exists: that commit answers for jsDelivr
//   CHROME=<path> uses that browser binary; SHOT=<file.png> keeps a picture
//
// Red when: a request fails or answers 400 and up, the console has an error, the page throws, the version running is not the
// one in the address, or playing a note draws nothing. The backstage monitor (ws://…7457) is not running here: its
// reconnect message is the one expected line.
const fs = require('fs'), path = require('path'), http = require('http');
const { spawnSync } = require('child_process');
const { chromium } = require(process.env.PW || 'playwright');
const ROOT = path.resolve(__dirname, '../../..');
const { VERSION, REF, SHOT, CHROME } = process.env;
const BASE = /https:\/\/cdn\.jsdelivr\.net\/gh\/frank890417\/open-audiovisual@v([\d.]+)\//;
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.mp3': 'audio/mpeg' };

(async () => {
  let html = fs.readFileSync(path.join(ROOT, 'assets/starter/show.html'), 'utf8');
  if (VERSION) html = html.replace(BASE, (all, v) => all.replace(v, VERSION));
  const [base, pinned] = html.match(BASE);
  const srv = http.createServer((q, r) => {
    if (q.url === '/favicon.ico') { r.statusCode = 204; return r.end(); }
    r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html);
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch(CHROME ? { executablePath: CHROME } : {});
  const bad = []; let loaded = 0;
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 750 } });
    const monitor = (s) => /:7457/.test(s);
    page.on('console', (m) => { if (m.type() === 'error' && !monitor(m.text() + m.location().url)) bad.push(`console: ${m.text()} ${m.location().url}`); });
    page.on('pageerror', (e) => bad.push(`page error: ${e.message}`));
    page.on('requestfailed', (q) => bad.push(`failed: ${q.url()} ${q.failure()?.errorText}`));
    page.on('response', (s) => { if (s.status() >= 400) bad.push(`${s.status()}: ${s.url()}`); else if (s.url().startsWith(base)) loaded++; });
    if (REF) await page.route((u) => u.href.startsWith(base), (route) => {
      const file = decodeURIComponent(new URL(route.request().url()).pathname.split('/').slice(4).join('/'));
      const got = spawnSync('git', ['cat-file', 'blob', `${REF}:${file}`], { cwd: ROOT, maxBuffer: 1 << 28 });
      return route.fulfill(got.status === 0
        ? { body: got.stdout, contentType: TYPES[path.extname(file)] || 'text/plain', headers: { 'Access-Control-Allow-Origin': '*' } }
        : { status: 404, body: '' });
    });
    await page.goto(`http://127.0.0.1:${srv.address().port}/`);
    await page.waitForFunction(() => window.openav?.version, null, { timeout: 30000 }).catch(() => bad.push('the show did not start in 30 s'));
    const running = await page.evaluate(() => window.openav?.version);
    // the drawn pixels, brightest channel: the background is near black, a ring is not
    const light = () => page.evaluate(() => {
      let best = 0;
      for (const c of document.querySelectorAll('canvas')) {
        if (c.width < 600 || !c.width || !c.height) continue;
        const d = c.getContext('2d')?.getImageData(0, 0, c.width, c.height).data; let n = 0;
        if (d) for (let i = 0; i < d.length; i += 4) if (Math.max(d[i], d[i + 1], d[i + 2]) > 90) n++;
        best = Math.max(best, n);
      }
      return best;
    });
    if (running) {
      await page.mouse.click(600, 250);               // a gesture: sound may start, and the piano samples load
      const before = await light();
      await page.evaluate(() => { for (const note of [60, 64, 67]) window.openav.signals.pulse('midi/note/on', { note, vel: 0.9 }); });
      await page.waitForTimeout(500);
      const after = await light();
      console.log(`lit pixels: ${before} before three notes, ${after} after`);
      if (after <= before) bad.push('three notes drew nothing');
      if (!REF && running !== pinned) bad.push(`the address says ${pinned}, the page runs ${running}`);
      await page.waitForTimeout(3000);                // the piano samples load after the first frame
    }
    if (SHOT) await page.screenshot({ path: SHOT });
    console.log(`running ${running}, ${loaded} files from ${REF ? `${REF} (standing in for ${base})` : base}`);
  } catch (e) { bad.push(e.message.split('\n')[0]); } finally { await browser.close(); srv.close(); }
  for (const b of bad) console.error(`✗ ${b}`);
  console.log(bad.length ? 'red' : 'green');
  process.exitCode = bad.length ? 1 : 0;
})();
