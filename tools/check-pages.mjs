#!/usr/bin/env node
// check-pages — score every page of the site against the page standard (docs/design/page-standard.md) and hold the line.
//
//   node tools/check-pages.mjs                        # the table: score, kind and what is missing, worst first
//   node tools/check-pages.mjs controllers/akai-lpd8/ # one page (or several), every rule with ✓ ✗ –
//   node tools/check-pages.mjs --summary              # the average per kind, and how many pages pass every must
//   node tools/check-pages.mjs --json                 # everything, for a dashboard or another session
//   node tools/check-pages.mjs --check                # exit 1 when a page lost ground against the ledger (tests/page-standard.test.js)
//   node tools/check-pages.mjs --prune                # write the ledger again after pages got better (it only ever tightens)
//
// The ledger (tools/page-standard/ledger.json) is the ratchet, the same idea as tools/reference/undocumented.json: for every
// page, the rules it is still allowed to fail and the score it may not drop under. A page not in the ledger (a new page)
// must pass every `must` rule and break no `never` rule. A page in the ledger may fail what its entry lists and nothing
// more. When a page gets better, --check says so and --prune writes the new, tighter entry. Nobody adds to the ledger by hand.

import fs from 'node:fs';
import path from 'node:path';
import { isMain } from './site/is-main.mjs';
import { RULES, VERSION, ROOT, loadSite, scorePage } from './page-standard/rules.mjs';

export const LEDGER = path.join(ROOT, 'tools/page-standard/ledger.json');
export const readLedger = () => (fs.existsSync(LEDGER) ? JSON.parse(fs.readFileSync(LEDGER, 'utf8')) : { version: VERSION, pages: {} });

/** Compare scores with the ledger: { worse: [...lines], better: [...paths] }. */
export function compare(scores, ledger) {
  const worse = [], better = [];
  for (const s of scores) {
    const e = ledger.pages[s.path];
    const allowed = new Set(e ? e.failed : []);
    const now = [...s.never, ...s.failed];
    const newFails = now.filter((id) => !allowed.has(id));
    if (!e) {
      const must = s.failed.filter((id) => RULES.find((r) => r.id === id).level === 'must');
      if (must.length || s.never.length) worse.push(`${s.path}  (new page) ${[...s.never.map((x) => 'breaks ' + x), ...must.map((x) => 'fails ' + x)].join(', ')}`);
      continue;
    }
    if (newFails.length) worse.push(`${s.path}  now fails ${newFails.join(', ')}`);
    if (s.score < e.score) worse.push(`${s.path}  score ${e.score} → ${s.score}`);
    if (s.score > e.score || e.failed.some((id) => !now.includes(id))) better.push(s.path);
  }
  return { worse, better };
}

export function ledgerOf(scores) {
  const pages = {};
  for (const s of [...scores].sort((a, b) => a.path.localeCompare(b.path))) if (s.failed.length || s.never.length) pages[s.path] = { score: s.score, failed: [...s.never, ...s.failed] };
  return { version: VERSION, note: 'Written by node tools/check-pages.mjs --prune. Never edit by hand: fix the page, then prune. See docs/design/page-standard.md §7.', pages };
}
/** One page per line: the diff of a release shows which pages moved. */
const ledgerText = (l) => `{\n "version": ${JSON.stringify(l.version)},\n "note": ${JSON.stringify(l.note)},\n "pages": {\n`
  + Object.entries(l.pages).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n }\n}\n';

function main(args) {
  const site = loadSite();
  const scores = site.pages.map((p) => scorePage(p, site));
  const wanted = args.filter((a) => !a.startsWith('--'));
  if (args.includes('--json')) { console.log(JSON.stringify({ version: VERSION, scores }, null, 1)); return; }
  if (args.includes('--prune')) {
    const ledger = readLedger();
    const { worse } = compare(scores, ledger);
    if (worse.length && fs.existsSync(LEDGER) && !args.includes('--force')) { console.error('✗ not pruning: some pages lost ground (fix them, or --force to accept it on purpose):\n  ' + worse.join('\n  ')); process.exit(1); }
    fs.writeFileSync(LEDGER, ledgerText(ledgerOf(scores)));
    console.log(`✓ ledger written: ${Object.keys(ledgerOf(scores).pages).length} pages still below 100`);
    return;
  }
  if (args.includes('--check')) {
    const { worse, better } = compare(scores, readLedger());
    if (worse.length) { console.error(`✗ page standard ${VERSION}: ${worse.length} page(s) lost ground\n  ` + worse.slice(0, 40).join('\n  ') + '\n  (node tools/check-pages.mjs <path> shows one page rule by rule)'); process.exit(1); }
    if (better.length) { console.error(`✗ ${better.length} page(s) got better than the ledger says: run node tools/check-pages.mjs --prune and commit tools/page-standard/ledger.json\n  ` + better.slice(0, 20).join('\n  ')); process.exit(1); }
    console.log(`✅ page standard ${VERSION}: ${scores.length} pages, none lost ground`);
    return;
  }
  if (wanted.length) {
    for (const w of wanted) {
      const p = site.pages.find((x) => x.path === w.replace(/^\//, '').replace(/index\.html$/, ''));
      if (!p) { console.error(`no registered page ${w}`); process.exitCode = 1; continue; }
      const s = scorePage(p, site);
      console.log(`\n${s.path}  ${s.score}/100  ${s.kind} (${s.type})${s.must ? '' : '  · must rules missing'}`);
      for (const r of RULES) {
        if (r.kinds !== 'all' && r.kinds !== p.kind) continue;
        const v = r.test(p, site);
        const mark = v === null || v === undefined ? '–' : r.level === 'never' ? (v ? '✗' : '✓') : v ? '✓' : '✗';
        console.log(`  ${mark} ${r.level.padEnd(6)} ${r.id.padEnd(22)} ${r.en}`);
      }
    }
    return;
  }
  const kinds = ['model', 'collection', 'doc'];
  if (args.includes('--summary')) {
    console.log(`page standard ${VERSION}: ${scores.length} pages`);
    for (const k of kinds) {
      const ks = scores.filter((s) => s.kind === k);
      const avg = ks.reduce((a, s) => a + s.score, 0) / (ks.length || 1);
      console.log(`  ${k.padEnd(10)} ${String(ks.length).padStart(4)} pages  average ${avg.toFixed(1)}  pass every must: ${ks.filter((s) => s.must).length}`);
    }
    const count = {};
    for (const s of scores) for (const id of [...s.failed, ...s.never]) count[id] = (count[id] || 0) + 1;
    console.log('  most often missing:');
    for (const [id, n] of Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 14)) console.log(`    ${String(n).padStart(4)}  ${id}`);
    return;
  }
  for (const s of [...scores].sort((a, b) => a.score - b.score)) console.log(`${String(s.score).padStart(4)}  ${s.kind.padEnd(10)} ${s.path.padEnd(48)} ${[...s.never.map((x) => '!' + x), ...s.failed].join(' ')}`);
}

if (isMain(import.meta.url)) main(process.argv.slice(2));
