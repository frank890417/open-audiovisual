// semiont/: OAV's own organs (BECOME_OAV.md, semiont/*.md) and its sensor, semiont/signals.mjs.
// Guards three things: every organ the wake file points at exists, the sensor answers offline, and nothing that only
// belongs in the author's private system (machine addresses, chat IDs) leaks into this public folder.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ORGANS, signals, uncheckedItems, othersCommits, summarizeScores } from '../semiont/signals.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('every organ exists, and the organ table and the wake file link to it', () => {
  const readme = read('semiont/README.md');
  const become = read('BECOME_OAV.md');
  for (const o of ORGANS) {
    assert.ok(fs.existsSync(path.join(ROOT, 'semiont', `${o}.md`)), `semiont/${o}.md exists`);
    if (o !== 'README') assert.ok(readme.includes(`(${o}.md)`), `semiont/README.md links ${o}.md`);
  }
  for (const o of ['PROGRAM-NOTE', 'CHASSIS', 'CUES', 'MONITOR', 'SOUNDCHECK', 'SIGNALS', 'SHOWLOG']) assert.ok(become.includes(`semiont/${o}.md`), `BECOME_OAV.md points at ${o}`);
});

test('relative links between organs resolve', () => {
  for (const f of ['BECOME_OAV.md', ...fs.readdirSync(path.join(ROOT, 'semiont')).filter((x) => x.endsWith('.md')).map((x) => `semiont/${x}`)]) {
    for (const [, href] of read(f).matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
      if (/^[a-z]+:/.test(href)) continue;
      assert.ok(fs.existsSync(path.resolve(path.dirname(path.join(ROOT, f)), href)), `${f} → ${href}`);
    }
  }
});

test('the public folder carries no private addresses or chat IDs', () => {
  const files = ['BECOME_OAV.md', ...fs.readdirSync(path.join(ROOT, 'semiont'), { recursive: true }).filter((x) => /\.(md|mjs)$/.test(x)).map((x) => `semiont/${x}`)];
  for (const f of files) {
    const t = read(f);
    assert.doesNotMatch(t, /\b100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}\b/, `${f}: a tailnet address`);
    assert.doesNotMatch(t, /\b\d{17,20}\b/, `${f}: a Discord or similar ID`);
    assert.doesNotMatch(t, /find-generic-password|BOT_TOKEN|\/Users\/[a-z]/i, `${f}: a credential or a home path`);
  }
});

test('roadmap candidates: unchecked items of the first checklist, wrapped lines joined, later sections left out', () => {
  const md = '## now\n- [x] done\n- [ ] next thing that\n  wraps here\n  - [ ] nested\n## v1.x\n- [ ] later';
  assert.deepEqual(uncheckedItems(md), ['next thing that wraps here', 'nested']);
});

test("the soundcheck's own commits are told apart from everyone else's", () => {
  const log = 'a1\t2026-12-02T06:10:00+08:00\t🎛️ fix the guide card\nb2\t2026-12-02T01:00:00+08:00\tcontrollers: a new page';
  assert.deepEqual(othersCommits(log).map((c) => c.sha), ['b2']);
});

test('a whole release by the soundcheck is all its own, including the commits release.sh adds by itself', () => {
  const release = ['s4\tT\tsitemap and llms: lastmod after the stamp commit', 's3\tT\tstamp module URLs for the deploy: 🎛️ fix the guide card',
    's2\tT\tsitemap and llms: lastmod after the release commit', 's1\tT\t🎛️ fix the guide card'].join('\n');
  assert.deepEqual(othersCommits(release), []);
  const someoneElse = ['h2\tT\tsitemap and llms: lastmod after the release commit', 'h1\tT\tcontrollers: a new page'].join('\n');
  assert.deepEqual(othersCommits(someoneElse).map((c) => c.sha), ['h2', 'h1']);
});

test('completeness: per kind, the rules missed most, from the page standard scores', () => {
  const s = summarizeScores([
    { kind: 'model', score: 90, must: true, failed: ['all.og-own'], never: [] },
    { kind: 'model', score: 80, must: false, failed: ['all.og-own', 'model.hardware'], never: [] },
    { kind: 'doc', score: 100, must: true, failed: [], never: ['never.zh-punct'] },
  ]);
  assert.deepEqual(s.byKind.model, { pages: 2, average: 85, passMust: 1 });
  assert.equal(s.topMissing[0].id, 'all.og-own');
  assert.equal(s.topMissing[0].pages, 2);
});

test('signals --offline answers from the checkout alone', async () => {
  const s = await signals({ offline: true });
  assert.match(s.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(s.body.version, JSON.parse(read('package.json')).version);
  assert.ok(s.body.packages > 0 && s.body.examples > 0 && s.body.profiles > 0);
  assert.deepEqual(s.semiont.missingOrgans, []);
  assert.equal(s.github, undefined);
  assert.ok(s.notes.some((n) => n.startsWith('offline')));
  if (fs.existsSync(path.join(ROOT, 'tools/check-pages.mjs'))) assert.ok(s.completeness && s.completeness.pages > 0, 'reads the page standard when it is there');
});
