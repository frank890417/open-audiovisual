// A version tag has to stay under jsDelivr's 50 MB, or the address a show is pinned to can answer 403
// (tools/release-tree.mjs; v0.13.0 and v0.14.0 went over with the generated website inside).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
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

test('a slim tag is the newest tag: the pinned addresses are red until they name it, then green', () => {
  // the whole next release, walked in a throwaway clone; no tag is made in this repository
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oav-next-tag-'));
  try {
    const run = (cmd, args) => execFileSync(cmd, args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    const g = (...a) => run('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...a]);
    execFileSync('git', ['clone', '-q', '--shared', '--no-checkout', ROOT, dir], { stdio: 'ignore' });
    g('checkout', '-q', '--detach', git('rev-parse', 'HEAD'));
    for (const f of ['tools/release-tree.mjs', 'tests/starter.test.js']) fs.copyFileSync(path.join(ROOT, f), path.join(dir, f));
    const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
    const write = (f, s) => fs.writeFileSync(path.join(dir, f), s);
    const pkg = JSON.parse(read('package.json')), [major, minor] = pkg.version.split('.').map(Number);
    const taken = new Set(git('tag', '--list', 'v*').split('\n'));
    let bump = minor + 1;                                      // the next one that is not a tag yet
    while (taken.has(`v${major}.${bump}.0`)) bump += 1;
    const next = `${major}.${bump}.0`;
    write('package.json', JSON.stringify({ ...pkg, version: next }, null, 2) + '\n');
    g('commit', '-q', '-m', 'the next version', 'package.json');
    const sha = run(process.execPath, ['tools/release-tree.mjs', '--commit', 'HEAD']).match(/^commit ([0-9a-f]+)$/m)[1];
    g('tag', '-a', `v${next}`, sha, '-m', next);
    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT; delete env.OAV_PLAYWRIGHT;
    const pins = () => spawnSync(process.execPath, ['--test', '--test-name-pattern=pinned address', 'tests/starter.test.js'], { cwd: dir, env, encoding: 'utf8' });

    const before = pins();
    assert.notEqual(before.status, 0, 'addresses that still name the old version are red');
    assert.ok(before.stdout.includes(`the newest tag is v${next}`), before.stdout);

    const old = read('assets/starter/show.html').match(/@v(\d+\.\d+\.\d+)/)[1];
    for (const f of g('grep', '-l', `@v${old}`, '--', '*.md', 'assets/starter/show.html', 'packages/openav.js').split('\n').filter((f) => f && !f.endsWith('changelog.md') && f !== 'RELEASING.md')) {
      write(f, read(f).replaceAll(`@v${old}`, `@v${next}`).replaceAll(`open-audiovisual ${old}.`, `open-audiovisual ${next}.`)
        .replace(`| exactly ${old}, for good |`, `| exactly ${next}, for good |`).replace(`| 就是 ${old}，永遠是 |`, `| 就是 ${next}，永遠是 |`));
    }
    const after = pins();
    assert.equal(after.status, 0, after.stdout);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
