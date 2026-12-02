// The page standard (docs/design/page-standard.md): every registered page is scored by tools/page-standard/rules.mjs, and the
// ledger (tools/page-standard/ledger.json) says how far each page may still be from finished. A page may get better,
// never worse; a new page must pass every `must` rule. When a page gets better, prune the ledger:
//   node tools/check-pages.mjs --prune
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RULES, VERSION, loadSite, scorePage, readPage, width } from '../tools/page-standard/rules.mjs';
import { compare, readLedger } from '../tools/check-pages.mjs';

const site = loadSite();
const scores = site.pages.map((p) => scorePage(p, site));

test('rule ids are unique and every rule names a level and the kinds it applies to', () => {
  const ids = RULES.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const r of RULES) {
    assert.ok(['must', 'should', 'never'].includes(r.level), r.id);
    assert.ok(['all', 'model', 'collection', 'doc'].includes(r.kinds), r.id);
    assert.ok(r.en && r.en.length > 10, r.id + ' says what it asks');
  }
});

test('the standard document lists every rule id the checker knows, and the same version', async () => {
  const fs = await import('node:fs');
  const doc = fs.readFileSync(new URL('../docs/design/page-standard.md', import.meta.url), 'utf8');
  for (const r of RULES) assert.ok(doc.includes('`' + r.id + '`'), `${r.id} is not in docs/design/page-standard.md`);
  assert.ok(doc.includes(`Version ${VERSION}`), `the document is not at version ${VERSION}`);
});

test('every page of the three kinds is scored', () => {
  assert.ok(scores.length > 600, `${scores.length} pages`);
  for (const k of ['model', 'collection', 'doc']) assert.ok(scores.some((s) => s.kind === k), k);
});

test('no page lost ground against the ledger, and the ledger is not behind the pages', () => {
  const { worse, better } = compare(scores, readLedger());
  assert.deepEqual(worse, [], 'pages that got worse (node tools/check-pages.mjs <path> shows why)');
  assert.deepEqual(better, [], 'pages that got better: run node tools/check-pages.mjs --prune and commit the ledger');
});

test('the checker sees what it should on a small fake page', () => {
  const entry = { id: 'x', path: 'x/', langs: ['en'] };
  const html = `<!DOCTYPE html><html lang="en"><head><title>A page about one thing — open-audiovisual</title>
<meta name="description" content="${'word '.repeat(20)}"><meta name="oav-page-type" content="docs_chapter">
<link rel="stylesheet" href="../assets/home/home.css"></head><body><header class="top"></header><main id="main"><h1>One</h1>
<p style="color:#ff0000">red</p><img src="a.png"></main><footer class="foot"></footer></body></html>`;
  const p = readPage(entry, 'en', html);
  const s = scorePage(p, { titles: new Map([['en\u0000' + p.title, 1]]), childrenOf: () => null });
  assert.equal(p.kind, 'doc');
  assert.ok(s.never.includes('never.inline-color'));
  assert.ok(s.never.includes('never.img-alt'));
  assert.ok(s.failed.includes('all.canonical'));
  assert.ok(!s.failed.includes('all.frame'));
  assert.equal(width('控制器 MIDI'), 11);
});
