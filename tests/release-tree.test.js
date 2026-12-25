// A version tag has to stay under jsDelivr's 50 MB, or the address a show is pinned to can answer 403
// (tools/release-tree.mjs; v0.13.0 and v0.14.0 went over with the generated website inside).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { LIMIT, bytes, filesOf, fits, keeps, missingImports, writeCommit } from '../tools/release-tree.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }).trim();
const kept = filesOf('HEAD').filter((f) => keeps(f.file));

test('the next version tag fits jsDelivr', () => {
  assert.ok(fits(bytes(kept)), `a tag would hold ${bytes(kept)} bytes, the limit is ${LIMIT}: look at KEEP in tools/release-tree.mjs`);
});

test('the limit is 50 MB, decimal', () => {
  assert.equal(fits(50_000_000), true);
  assert.equal(fits(50_000_001), false);
  assert.equal(fits(51_540_000), false, 'v0.13.0: under 50 MiB and still refused');
});

test('a tag holds what the framework loads, and not the website', () => {
  const have = new Set(kept.map((f) => f.file));
  for (const f of ['packages/openav.js', 'packages/sound/samples/salamander/A1.mp3', 'p5/oav-p5.js', 'assets/starter/show.html', 'docs/writing-a-world.md', 'LICENSE', 'NOTICE', 'package.json', 'serve.js']) assert.ok(have.has(f), f);
  for (const f of ['zh/docs/reference/index.html', 'docs/reference/reference.json', 'controllers/index.html', 'assets/search/text.json', 'sitemap.xml', 'some-new-section/index.html']) assert.equal(keeps(f), false, f);
  assert.deepEqual(missingImports(kept), []);
});

test('a file the framework imports cannot go missing unnoticed', () => {
  assert.ok(missingImports(kept.filter((f) => f.file !== 'packages/core/index.js')).some((m) => m.startsWith('packages/openav.js → ')));
});

test('the commit to tag: a child of the release, the same every time, and no tag, HEAD or index moves', () => {
  // only the tags and this checkout's own HEAD: another worktree of the same repository may commit to its branch meanwhile
  const state = () => [git('for-each-ref', 'refs/tags'), git('rev-parse', 'HEAD'), git('ls-files', '-s')].join('\n');
  const before = state();
  const sha = writeCommit('HEAD');
  assert.equal(writeCommit('HEAD'), sha);
  assert.equal(git('rev-parse', `${sha}^`), git('rev-parse', 'HEAD'));
  assert.deepEqual(filesOf(sha), kept);
  assert.equal(state(), before);
});

test('every version tag after 0.14.0 is under the limit', () => {
  // 0.13.0 and 0.14.0 are over and stay as they are: a tag is never moved
  const later = git('tag', '--list', 'v*').split('\n').filter((t) => {
    const m = t.match(/^v(\d+)\.(\d+)\.(\d+)$/); return m && (+m[1] > 0 || +m[2] > 14 || (+m[2] === 14 && +m[3] > 0));
  });
  assert.deepEqual(later.filter((t) => !fits(bytes(filesOf(t)))), [], 'tag the commit from `node tools/release-tree.mjs --commit`, not the release commit');
});
