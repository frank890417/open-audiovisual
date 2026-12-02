#!/usr/bin/env node
// make-og — draw the social cards (1200×630 PNG) that pages show when they are shared, into assets/og/.
//
//   PW=<path to node_modules/playwright> node tools/make-og.mjs              # every card
//   PW=… node tools/make-og.mjs controllers/akai-lpd8 docs                    # only these keys
//   PW=… node tools/make-og.mjs --list                                        # the keys it knows
//
// Not a build step: it needs a browser (Playwright's Chromium, the one the smoke tests use), so a person or an agent runs it
// when a card should change, commits the PNGs, and the generators pick them up through tools/site/og.mjs. A page without a
// card keeps the shared one. The look is the site's: ink, bone, one vermilion, Archivo and DM Mono, and the figure is the
// page's own material (a controller's faceplate, drawn by the same faceSvg the page uses), never a stock picture.

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { isMain } from './site/is-main.mjs';
import { OG_DIR, ogFile } from './site/og.mjs';
import { catalog, faceSvg, countsText, nameOf } from './controllers/page.mjs';
import { fullName } from './controllers/detail.mjs';
import ctlEn from './controllers/en.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Every card: key → { eyebrow, title, sub, foot, figure (HTML) }. */
export function cards() {
  const cat = catalog();
  const out = {};
  for (const d of cat.pages) {
    const p = d.p;
    out[`controllers/${p.id}`] = {
      eyebrow: p.kind === 'device' ? p.maker : 'Generic layout',
      title: fullName(p, 'en'),
      sub: 'MIDI map · 對照表',
      meta: countsText(ctlEn, d),
      foot: 'Play it · Send MIDI · Embed · p5.js',
      figure: `<div class="fig face">${faceSvg(p, nameOf(p, 'en'))}</div>`,
    };
  }
  const faces = cat.devices.slice(0, 6).map((d) => `<div class="mini">${faceSvg(d.p, '')}</div>`).join('');
  out['controllers'] = { eyebrow: 'Controller library · 控制器資料庫', title: 'MIDI controllers, modeled', sub: 'Every knob, pad and key with its exact message', meta: `${cat.pages.length} controllers`, foot: 'Play · Embed · Send MIDI · JSON', figure: `<div class="fig grid">${faces}</div>` };
  out['docs'] = { eyebrow: 'Handbook · 使用手冊', title: 'open-audiovisual docs', sub: 'Audiovisual performance in the browser', meta: 'signals → mapping → params → world', foot: 'Quick start · Concepts · MIDI · p5.js · Agents', figure: `<div class="fig flow">${['input', 'mapping', 'world', 'output'].map((x, i) => `<span class="l l${i + 1}">${x}</span>`).join('<i>→</i>')}</div>` };
  out['docs/reference'] = { eyebrow: 'API reference · 參考', title: 'Every name, with a sketch that runs', sub: 'oav-p5 and every package export', meta: 'micLevel · knob1 · padPressed · startDrums', foot: 'Variables · Functions · Events · Options', figure: `<div class="fig code"><pre>function draw() {\n  background(0);\n  circle(200, 150,\n    <b>micLevel</b> * 300);\n  rotate(<b>knob1</b> * TWO_PI);\n}</pre></div>` };
  return out;
}

function cardHtml(c) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="${pathToFileURL(path.join(ROOT, 'assets/home/home.css')).href}">
<link rel="stylesheet" href="${pathToFileURL(path.join(ROOT, 'assets/controllers/controllers.css')).href}">
<style>
  html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; background: var(--ink); }
  .ogc { position: relative; width: 1200px; height: 630px; }
  .txt { position: absolute; left: 64px; top: 64px; width: 500px; }
  .eb { font: 500 16px/1.4 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--sig); margin: 0 0 18px; }
  .t { font: 800 76px/.94 var(--sans); font-stretch: 112%; letter-spacing: -.04em; color: var(--fg); margin: 0; }
  .s { font: 500 26px/1.25 var(--sans); color: var(--fg); margin: 24px 0 0; }
  .m { font: 400 17px/1.5 var(--mono); color: var(--fg-2); margin: 14px 0 0; }
  .fig { position: absolute; left: 610px; top: 64px; width: 530px; height: 440px; border: 1px solid var(--line); background-color: var(--void);
    background-image: linear-gradient(to right, rgba(237,235,229,.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(237,235,229,.05) 1px, transparent 1px);
    background-size: 44px 44px; display: flex; align-items: center; justify-content: center; padding: 28px; box-sizing: border-box; }
  .fig svg { width: 100%; height: 100%; }
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
  .mini svg { width: 100%; height: 170px; }
  .flow { gap: 10px; font: 500 22px var(--mono); color: var(--fg-3); flex-wrap: wrap; }
  .flow .l { padding: 10px 14px; border: 1px solid currentColor; } .l1 { color: var(--l1); } .l2 { color: var(--l2); } .l3 { color: var(--l3); } .l4 { color: var(--l4); }
  .code { justify-content: flex-start; } .code pre { margin: 0; font: 400 25px/1.55 var(--mono); color: var(--fg-2); } .code b { color: var(--sig); font-weight: 500; }
  .cf { position: absolute; left: 64px; right: 64px; bottom: 50px; display: flex; gap: 22px; align-items: center;
    font: 500 15px var(--mono); color: var(--fg-3); letter-spacing: .06em; text-transform: uppercase; }
  .cf .led { width: 9px; height: 9px; background: var(--sig); box-shadow: 0 0 0 4px rgba(255,90,31,.18); }
  .cf span:first-of-type { color: var(--fg); }
</style></head><body><div class="ogc">
  <div class="txt"><p class="eb">${esc(c.eyebrow)}</p><p class="t" id="t">${esc(c.title)}</p><p class="s">${esc(c.sub)}</p><p class="m">${esc(c.meta)}</p></div>
  ${c.figure}
  <div class="cf"><i class="led"></i><span>openaudiovisual.com</span><span>${esc(c.foot)}</span></div>
</div><script>
  // the name fits in four lines: long model names step the size down instead of running into the figure
  const t = document.getElementById('t'); let s = 76;
  while ((t.scrollHeight > 4 * s * .94 + 4 || t.scrollWidth > t.clientWidth) && s > 36) { s -= 2; t.style.fontSize = s + 'px'; }
  document.fonts.ready.then(() => { document.body.dataset.ready = '1'; });
</script></body></html>`;
}

async function main(args) {
  const all = cards();
  if (args.includes('--list')) { console.log(Object.keys(all).join('\n')); return; }
  const keys = args.filter((a) => !a.startsWith('--'));
  const todo = keys.length ? keys : Object.keys(all);
  for (const k of todo) if (!all[k]) throw new Error(`no card ${k} (--list shows the keys)`);
  if (!process.env.PW) throw new Error('set PW to the path of a playwright module (npm install --prefix /tmp/pw playwright; PW=/tmp/pw/node_modules/playwright)');
  const { chromium } = createRequire(import.meta.url)(process.env.PW);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  const tmp = path.join(ROOT, OG_DIR, '.card.html');
  fs.mkdirSync(path.dirname(tmp), { recursive: true });
  try {
    for (const k of todo) {
      fs.writeFileSync(tmp, cardHtml(all[k]));
      await page.goto(pathToFileURL(tmp).href);
      await page.waitForSelector('body[data-ready]');
      const out = path.join(ROOT, ogFile(k));
      fs.mkdirSync(path.dirname(out), { recursive: true });
      await page.screenshot({ path: out, type: 'png' });
      console.log(`  ${ogFile(k)}  ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
    }
  } finally {
    fs.rmSync(tmp, { force: true });
    await browser.close();
  }
}

if (isMain(import.meta.url)) main(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exit(1); });
