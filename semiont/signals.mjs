#!/usr/bin/env node
// semiont/signals.mjs — what OAV senses about itself this morning, as one JSON object.
//
//   node semiont/signals.mjs              # everything: repo, git, GitHub (needs `gh`), the live site, the usage row, the traffic
//   node semiont/signals.mjs --offline    # only what the checkout itself can answer (the tests run this)
//   node semiont/signals.mjs --out f.json # also write it to a file
//
// It reads and never writes (except --out). Each section that cannot be reached says so in `notes` instead of
// guessing: a sense that is missing today is reported as missing (semiont/CHASSIS.md, gene 6).
// Not part of the framework, the site build or the release. The daily soundcheck (semiont/SOUNDCHECK.md) runs it
// first. The traffic numbers come from the author's analytics: semiont/traffic.mjs asks for them when the environment
// carries the key (OAV_GA_KEY, OAV_GA_PROPERTY), and `traffic` is null with a line in `notes` when it does not.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { isMain } from '../tools/site/is-main.mjs';
import { traffic } from './traffic.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = 'frank890417/open-audiovisual';
const SITE = 'https://openaudiovisual.com';
export const PROBES = ['/', '/zh/controllers/', '/p5/oav-p5.js'];
export const ORGANS = ['README', 'PROGRAM-NOTE', 'RIG', 'CHASSIS', 'CUES', 'TEMPO', 'SOUNDCHECK', 'SIGNALS', 'MONITOR',
  'TIMELINE', 'SHOWLOG', 'WISHES', 'TBD', 'LEARN'];
// the page-standard check another line of work is building (2026-12-02); found by name until SIGNALS.md names it
export const UPSTREAM_CHECK = /(page[-_]?standard|completeness|page[-_]?score|check[-_]?pages)/i;

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 60_000, ...opts }).trim();
const lines = (s) => (s ? s.split('\n').filter(Boolean) : []);
const ls = (dir, test = () => true) => { try { return fs.readdirSync(path.join(ROOT, dir)).filter(test); } catch { return []; } };

/**
 * Unchecked `- [ ]` items of the first checklist in a Markdown file (roadmap: the "now" section), with their wrapped
 * continuation lines joined back. Reading stops at the first heading after the checklist began, so later versions'
 * items (v1.x, v2.x) are not candidates for today.
 */
export function uncheckedItems(md) {
  const out = []; let inList = false; let cur = null;
  for (const l of md.split('\n')) {
    if (/^#{1,6} /.test(l)) { if (inList) break; continue; }
    const box = l.match(/^\s*- \[( |x)\]\s*(.*)$/i);
    if (box) { inList = true; cur = box[1] === ' ' ? { text: box[2] } : null; if (cur) out.push(cur); continue; }
    if (cur && /^\s{2,}\S/.test(l) && !/^\s*- /.test(l)) { cur.text += ' ' + l.trim(); continue; }
    cur = null;
  }
  return out.map((c) => c.text.slice(0, 600));
}

// The soundcheck's own commits: its message starts with 🎛️; release.sh then adds a stamp commit that carries the same
// message after "stamp module URLs for the deploy: ", and one or two housekeeping commits with a fixed subject.
const OWN = /^(stamp module URLs for the deploy: )?🎛/u;
const HOUSE = /^sitemap and llms: lastmod after the (release|stamp) commit$/;

/** Commits that were not written by the soundcheck itself. A housekeeping commit belongs to the release before it. */
export function othersCommits(log) {
  const cs = lines(log).map((l) => { const [sha, when, ...s] = l.split('\t'); return { sha, when, subject: s.join('\t').slice(0, 140) }; });
  let owner = false;
  for (let i = cs.length - 1; i >= 0; i--) { const c = cs[i]; c.own = HOUSE.test(c.subject) ? owner : (owner = OWN.test(c.subject)); }
  return cs.filter((c) => !c.own).map(({ own, ...c }) => c);
}

export function body() {
  const profiles = [...ls('packages/midi/profiles', (f) => f.endsWith('.json')).map((f) => `packages/midi/profiles/${f}`),
    ...ls('packages/midi/profiles/imported', (f) => f.endsWith('.json')).map((f) => `packages/midi/profiles/imported/${f}`)];
  let verified = 0;
  for (const p of profiles) {
    try { const j = JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8')); if ((j.verifications || []).some((v) => v.method === 'hardware')) verified++; } catch { /* a broken profile is the tests' job */ }
  }
  const sitemap = fs.existsSync(path.join(ROOT, 'sitemap.xml')) ? (fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8').match(/<loc>/g) || []).length : null;
  let undocumented = null;
  try { const u = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/reference/undocumented.json'), 'utf8')); undocumented = Array.isArray(u) ? u.length : Array.isArray(u.names) ? u.names.length : (u.names ?? null); } catch { /* absent */ }
  const roadmap = fs.existsSync(path.join(ROOT, 'docs/roadmap.md')) ? uncheckedItems(fs.readFileSync(path.join(ROOT, 'docs/roadmap.md'), 'utf8')) : [];
  return {
    version: JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version,
    packages: ls('packages', (f) => fs.statSync(path.join(ROOT, 'packages', f)).isDirectory()).length,
    examples: ls('examples', (f) => fs.statSync(path.join(ROOT, 'examples', f)).isDirectory()).length,
    profiles: profiles.length, verified, sitemap, undocumented,
    testFiles: ls('tests', (f) => f.endsWith('.test.js')).length,
    roadmapOpen: roadmap,
  };
}

export function git() {
  const out = { head: null, branchesLocal: null, branchesRemote: null, worktrees: null, dirtyWorktrees: [], branches24h: [], others24h: [], semiont24h: 0 };
  try {
    out.head = run('git', ['rev-parse', '--short', 'HEAD']);
    out.branchesLocal = lines(run('git', ['branch', '--format=%(refname:short)'])).length;
    out.branchesRemote = lines(run('git', ['branch', '-r', '--format=%(refname:short)'])).filter((b) => !/\/(HEAD|main)$/.test(b) && b !== 'origin').length;
    const trees = lines(run('git', ['worktree', 'list', '--porcelain'])).filter((l) => l.startsWith('worktree ')).map((l) => l.slice(9));
    out.worktrees = trees.length;
    // someone working right now leaves uncommitted changes, not commits: C1 looks at these too (names only, no paths)
    for (const t of trees) {
      try { if (run('git', ['-C', t, 'status', '--porcelain']).length) out.dirtyWorktrees.push(path.basename(t)); } catch { /* a missing worktree */ }
    }
    // work in progress on another machine shows up as a pushed branch: any origin branch but main moved in 24 hours
    const since = Date.now() / 1000 - 86400;
    out.branches24h = lines(run('git', ['for-each-ref', 'refs/remotes/origin', '--format=%(refname:short)%09%(committerdate:unix)']))
      .map((l) => l.split('\t')).filter(([b, t]) => !/\/(HEAD|main)$/.test(b) && b !== 'origin' && Number(t) > since).map(([b]) => b);
    const ref = lines(run('git', ['branch', '-r', '--format=%(refname:short)'])).includes('origin/main') ? 'origin/main' : 'HEAD';
    const log = run('git', ['log', ref, '--since=24 hours ago', '--format=%h%x09%cI%x09%s']);
    out.others24h = othersCommits(log);
    out.semiont24h = lines(log).length - out.others24h.length;
  } catch (e) { out.error = String(e.message || e).split('\n')[0]; }
  return out;
}

export function semiont() {
  const missing = ORGANS.filter((o) => !fs.existsSync(path.join(ROOT, 'semiont', `${o}.md`)));
  const inventories = ls('semiont/inventory', (f) => /^\d{4}-\d{2}-\d{2}\.md$/.test(f)).sort();
  const upstream = [...ls('tools').map((f) => `tools/${f}`), ...ls('docs').map((f) => `docs/${f}`)].filter((f) => UPSTREAM_CHECK.test(f));
  return { missingOrgans: missing, lastInventory: inventories.at(-1)?.slice(0, 10) ?? null, upstreamCheck: upstream };
}

/**
 * Page completeness from the page standard (docs/design/page-standard.md, tools/check-pages.mjs; another line of work
 * wrote it, the semiont only reads it). Per kind: pages, average score, how many pass every `must`; the rules missed
 * most often; and whether any page lost ground against the ledger (--check, the ratchet).
 */
export function summarizeScores(scores) {
  const kinds = {}; const missing = {};
  for (const s of scores) {
    const k = (kinds[s.kind] ||= { pages: 0, sum: 0, passMust: 0 });
    k.pages++; k.sum += s.score; if (s.must) k.passMust++;
    for (const id of [...(s.failed || []), ...(s.never || [])]) missing[id] = (missing[id] || 0) + 1;
  }
  const byKind = Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, { pages: v.pages, average: Math.round((v.sum / v.pages) * 10) / 10, passMust: v.passMust }]));
  const top = Object.entries(missing).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, n]) => ({ id, pages: n }));
  return { pages: scores.length, byKind, topMissing: top };
}

export function completeness(notes) {
  if (!fs.existsSync(path.join(ROOT, 'tools/check-pages.mjs'))) { notes.push('completeness: tools/check-pages.mjs is not on this branch'); return null; }
  try {
    const j = JSON.parse(run('node', ['tools/check-pages.mjs', '--json'], { timeout: 120_000, maxBuffer: 256 * 1024 * 1024 }));
    let ratchet = 'holds';
    try { run('node', ['tools/check-pages.mjs', '--check'], { timeout: 120_000, maxBuffer: 64 * 1024 * 1024 }); } catch { ratchet = 'lost ground'; }
    return { standard: j.version, ratchet, ...summarizeScores(j.scores || []) };
  } catch (e) { notes.push(`completeness: ${String(e.message || e).split('\n')[0]}`); return null; }
}

function gh(args) { return JSON.parse(run('gh', args)); }

export function github(notes) {
  try {
    const runs = gh(['run', 'list', '-R', REPO, '--branch', 'main', '--workflow', 'checks.yml', '--status', 'completed', '--limit', '1', '--json', 'conclusion,status,headSha,createdAt']);
    const issues = gh(['issue', 'list', '-R', REPO, '--state', 'open', '--json', 'number,title,createdAt,author']);
    const prs = gh(['pr', 'list', '-R', REPO, '--state', 'open', '--json', 'number,title,createdAt,author']);
    const r = runs[0] || {};
    return {
      ci: { conclusion: r.conclusion || null, sha: (r.headSha || '').slice(0, 8), at: r.createdAt || null },
      openIssues: issues.map((i) => ({ n: i.number, title: i.title, by: i.author?.login, at: i.createdAt?.slice(0, 10) })),
      openPRs: prs.map((p) => ({ n: p.number, title: p.title, by: p.author?.login, at: p.createdAt?.slice(0, 10) })),
    };
  } catch (e) { notes.push(`github: ${String(e.message || e).split('\n')[0]}`); return null; }
}

export async function live(notes) {
  const out = {};
  for (const p of PROBES) {
    try {
      const res = await fetch(SITE + p, { method: 'GET', redirect: 'manual', signal: AbortSignal.timeout(15_000), headers: { 'user-agent': 'oav-semiont-soundcheck' } });
      out[p] = res.status;
    } catch (e) { out[p] = null; notes.push(`live ${p}: ${e.name}`); }
  }
  return out;
}

export function usage(notes) {
  try { return JSON.parse(run('node', ['tools/usage-ledger.mjs'], { timeout: 120_000 })); } catch (e) { notes.push(`usage: ${String(e.message || e).split('\n')[0]}`); return null; }
}

export async function signals({ offline = false } = {}) {
  const notes = [];
  const s = { date: new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Taipei' }), body: body(), git: git(), semiont: semiont() };
  s.completeness = completeness(notes);
  if (offline) { notes.push('offline: github, live site, usage and traffic skipped'); } else {
    s.github = github(notes);
    s.live = await live(notes);
    s.usage = usage(notes);
    s.traffic = await traffic(notes);
  }
  s.notes = notes;
  return s;
}

if (isMain(import.meta.url)) {
  const argv = process.argv.slice(2);
  const outAt = argv.indexOf('--out');
  const s = await signals({ offline: argv.includes('--offline') });
  const json = JSON.stringify(s, null, 2);
  if (outAt >= 0 && argv[outAt + 1]) fs.writeFileSync(argv[outAt + 1], json + '\n');
  console.log(json);
}
