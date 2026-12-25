// When did a page's source last change, according to git? That date is the sitemap's <lastmod>: an honest
// one (a page edited today and a page untouched for a month must differ), never the time of the build.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const memo = new Map();

/**
 * The whole history in one git call: every commit's parents, its date, and for each parent the paths that differ from it (every
 * folder above a changed file counts as changed). The answer used to be one `git log -1 -- <path>` per source, about a hundred
 * processes and 11 of a generator's 12 seconds on a busy machine, in every generator, several rounds a release.
 * null when git cannot say (no git, no commit yet).
 */
let history;
function readHistory() {
  if (history !== undefined) return history;
  history = null;
  let raw;
  try { raw = execFileSync('git', ['-c', 'core.quotePath=false', 'log', '-m', '--no-renames', '--root', '--name-only', '--relative', '--format=%x01%H|%P|%ct|%cs|%T|', 'HEAD'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 2 ** 30, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return history; }
  const commits = new Map();
  let head = null;
  for (const part of raw.split('\x01').slice(1)) {          // a merge comes once per parent, in the parents' order
    const cut = part.indexOf('\n'), [hash, parents, at, day, tree] = part.slice(0, cut < 0 ? undefined : cut).split('|');
    let c = commits.get(hash);
    if (!c) commits.set(hash, c = { parents: parents.split(' ').filter(Boolean), at: +at, day, tree, changed: [] });
    head ||= c;
    const set = new Set();
    if (cut >= 0) for (const f of part.slice(cut + 1).split('\n')) {
      for (let p = f; p && !set.has(p); p = p.slice(0, Math.max(0, p.lastIndexOf('/')))) set.add(p);
    }
    c.changed.push(set);
  }
  // git leaves out the entry of a parent whose tree is the merge's own: nothing differs from that one, so an empty set in its place
  for (const c of commits.values()) if (c.changed.length < c.parents.length) {
    c.parents.forEach((x, i) => { if (commits.get(x)?.tree === c.tree) c.changed.splice(i, 0, new Set()); });
  }
  if (head) history = { commits, head };
  return history;
}

/** The day `git log -1 --format=%cs -- <path>` prints, by the rule git uses: newest first, and a merge that left the path as one of its parents had it is not a change (go on down that parent only). */
function lastCommitDay(rel) {
  const h = readHistory();
  if (!h) return '';
  const p = rel.replace(/^\.\//, '').replace(/\/+$/, '');
  const queue = [h.head], seen = new Set(queue);
  while (queue.length) {
    let k = 0;
    for (let i = 1; i < queue.length; i++) if (queue[i].at > queue[k].at) k = i;
    const [c] = queue.splice(k, 1);
    const same = c.changed.findIndex((set) => !set.has(p));
    if (same < 0) return c.day;
    const up = h.commits.get(c.parents[same]);
    if (up && !seen.has(up)) { seen.add(up); queue.push(up); }
  }
  return '';
}

/**
 * Date (YYYY-MM-DD) of the last commit that touched a file or directory, or the newest over a list.
 * '' when git cannot say: no git, or nothing committed yet (a new, uncommitted file gets no lastmod
 * rather than an invented one).
 */
export function lastmodOf(rel) {
  const list = Array.isArray(rel) ? rel : [rel];
  const dates = list.map((r) => {
    if (!memo.has(r)) memo.set(r, lastCommitDay(r));
    return memo.get(r);
  }).filter(Boolean);
  return dates.sort().pop() || '';
}
