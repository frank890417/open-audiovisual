// tools/site/git.mjs: the sitemap's <lastmod>. It reads the history once and works each path out itself, so it has to say what
// `git log -1 --format=%cs -- <path>` says, merges included. The history here is small and made for the hard cases: a file that
// came in on a branch, a merge that took one side of a conflict, a merge whose tree is one parent's (git log -m leaves that
// parent's entry out), a deleted file, a name that is not ASCII.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('lastmod: one read of the history gives the day git gives for every path, through merges', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oav-lastmod-'));
  try {
    let day = 0;
    const git = (...a) => {
      const at = new Date(Date.UTC(2026, 0, 1 + day, 12)).toISOString();
      return execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...a],
        { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, TZ: 'UTC', GIT_AUTHOR_DATE: at, GIT_COMMITTER_DATE: at } }).trim();
    };
    const put = (rel, text) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), text); };
    const commit = (m) => { day++; git('add', '-A'); git('commit', '-q', '-m', m); };
    git('init', '-q', '-b', 'main');
    fs.mkdirSync(path.join(dir, 'tools/site'), { recursive: true });
    fs.copyFileSync(path.join(ROOT, 'tools/site/git.mjs'), path.join(dir, 'tools/site/git.mjs'));
    put('a/one.txt', '1'); put('a/two.txt', '1'); put('b/中文.txt', '1'); put('gone.txt', '1'); commit('first');
    git('switch', '-q', '-c', 'side'); put('c/side.txt', '1'); put('a/two.txt', 'side'); commit('side');
    git('switch', '-q', 'main'); put('a/two.txt', 'main'); commit('main');
    day++; git('merge', '-q', '-X', 'ours', '--no-ff', '-m', 'takes our two.txt', 'side');
    git('switch', '-q', '-c', 'only'); put('d/only.txt', '1'); commit('only');
    git('switch', '-q', 'main'); day++; git('merge', '-q', '--no-ff', '-m', 'the tree of its second parent', 'only');
    git('switch', '-q', '-c', 'dropped'); put('a/one.txt', 'dropped'); commit('dropped');
    git('switch', '-q', 'main'); put('b/中文.txt', '2'); commit('chinese');
    day++; git('merge', '-q', '-s', 'ours', '--no-ff', '-m', 'keeps nothing of dropped', 'dropped');
    fs.rmSync(path.join(dir, 'gone.txt')); commit('delete');
    put('new.txt', 'not committed');

    const { lastmodOf } = await import(pathToFileURL(path.join(dir, 'tools/site/git.mjs')).href);
    const paths = ['a', 'a/one.txt', 'a/two.txt', 'b', 'b/中文.txt', 'c', 'c/side.txt', 'd', 'd/only.txt', 'gone.txt', 'tools/site', 'new.txt', 'no/such'];
    assert.deepEqual(paths.map((p) => [p, lastmodOf(p)]), paths.map((p) => [p, git('log', '-1', '--format=%cs', '--', p)]));
    assert.equal(lastmodOf('new.txt'), '', 'nothing committed: no date, not an invented one');
    assert.equal(lastmodOf(['a/one.txt', 'd']), lastmodOf('d'), 'a list: the newest');
    assert.ok(new Set(paths.map((p) => lastmodOf(p))).size >= 6, 'the days differ, so the comparison means something');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('lastmod: a whole generator run asks git a handful of times, not once per page', () => {
  const src = fs.readFileSync(path.join(ROOT, 'tools/site/git.mjs'), 'utf8');
  assert.equal((src.match(/execFileSync\(/g) || []).length, 1);
  assert.match(src, /if \(history !== undefined\) return history;/, 'read once, then remembered');
});
