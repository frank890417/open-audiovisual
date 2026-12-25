#!/usr/bin/env node
// release-tree — what a version tag holds: the framework, without the generated website.
//
//   node tools/release-tree.mjs [ref=HEAD]        # sizes, and exit 1 when the tag would be over jsDelivr's limit or miss a file
//   node tools/release-tree.mjs --commit [ref]    # also write the commit to tag, and print the tag commands (creates no tag, pushes nothing)
//   node tools/release-tree.mjs --tag v0.12.0     # measure an existing tag as it is; exit 1 when it is over
//
// Why: a page outside this repository pins cdn.jsdelivr.net/gh/<repo>@<tag>/packages/openav.js, and jsDelivr refuses a
// GitHub version over 50 MB. The limit is decimal: on 2026-12-26 the root of v0.12.0 (48.8 MB) answered 200, and v0.13.0
// (51.5 MB, 49.2 MiB) and v0.14.0 (56.8 MB) answered 403. Most of that weight is generated pages, which nobody loads from
// a CDN (jsDelivr serves .html as plain text). main keeps them: GitHub Pages serves main, and no site address changes.
//
// The tagged commit is a child of the release commit with the same files minus the site. The same ref always gives the
// same commit (its dates are the parent's), so running it twice is safe.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { isMain } from './site/is-main.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = 'frank890417/open-audiovisual';
export const LIMIT = 50_000_000;

// A list of what goes in, not of what stays out: a new section of the site cannot make a tag heavy again.
const KEEP = [
  /^(packages|p5|examples|embed|LICENSES)\//,
  /^docs\/.*\.md$/,                                   // the handbook's sources; packages/mcp reads them
  /^assets\/(?!og\/|search\/)/,                       // not the social cards and the search index
  /^(LICENSE|NOTICE|README\.md|CONTRIBUTING\.md|AGENTS\.md|package\.json|serve\.js|\.mcp\.json|\.gitattributes|\.gitignore|favicon\.(ico|svg)|apple-touch-icon\.png|site\.webmanifest)$/,
];
export const keeps = (file) => KEEP.some((re) => re.test(file));

const git = (args, opts = {}) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, ...opts });

/** Every file of a ref: [{ mode, sha, size, file }]. */
export function filesOf(ref) {
  return git(['ls-tree', '-r', '-l', '-z', '--end-of-options', `${ref}^{tree}`]).split('\0').filter(Boolean).map((line) => {
    const [, mode, , sha, size, file] = line.match(/^(\d+) (\w+) (\w+) +(\d+|-)\t([\s\S]*)$/);
    return { mode, sha, size: Number(size) || 0, file };
  });
}
export const bytes = (files) => files.reduce((sum, f) => sum + f.size, 0);
export const fits = (size) => size <= LIMIT;

/** Relative imports and `new URL('…', import.meta.url)` files in packages/ and p5/oav-p5.js that the list does not hold. */
export function missingImports(files) {
  const have = new Set(files.map((f) => f.file)), missing = [];
  const js = files.filter((f) => /^(packages\/.*\.m?js|p5\/oav-p5\.js)$/.test(f.file) && !/\/test\/|reference\.mjs$/.test(f.file));
  const out = execFileSync('git', ['cat-file', '--batch'], { cwd: ROOT, input: js.map((f) => f.sha).join('\n') + '\n', maxBuffer: 1 << 28 });
  let at = 0;
  for (const f of js) {
    const start = out.indexOf(10, at) + 1;
    const code = out.toString('utf8', start, start + f.size).replace(/^\s*(\/\/|\*|\/\*).*$/gm, '');
    at = start + f.size + 1;
    for (const m of code.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\bnew URL\(\s*)(['"])(\.{1,2}\/[^'"\n]+\.[a-z0-9]+)(?:\?[^'"\n]*)?\1(\s*,\s*location)?/g)) {
      if (m[3]) continue;                             // relative to the page, not to the module
      const target = path.posix.join(path.posix.dirname(f.file), m[2]);
      if (!have.has(target)) missing.push(`${f.file} → ${target}`);
    }
  }
  return missing;
}

/** Write the commit a tag points at. No ref moves. */
export function writeCommit(ref) {
  const parent = git(['rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`]).trim();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oav-tree-'));
  try {
    const env = { ...process.env, GIT_INDEX_FILE: path.join(dir, 'index') };
    git(['update-index', '-z', '--index-info'], { env, input: filesOf(parent).filter((f) => keeps(f.file)).map((f) => `${f.mode} ${f.sha}\t${f.file}\0`).join('') });
    const tree = git(['write-tree'], { env }).trim();
    const [name, email, date] = git(['log', '-1', '--format=%cn%n%ce%n%cI', parent]).trim().split('\n');
    const who = { GIT_AUTHOR_NAME: name, GIT_AUTHOR_EMAIL: email, GIT_AUTHOR_DATE: date, GIT_COMMITTER_NAME: name, GIT_COMMITTER_EMAIL: email, GIT_COMMITTER_DATE: date };
    return git(['commit-tree', tree, '-p', parent, '-m', `the framework of ${parent.slice(0, 9)}, without the website (tools/release-tree.mjs)`], { env: { ...process.env, ...who } }).trim();
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

const mb = (n) => `${(n / 1e6).toFixed(1)} MB`;

function main(argv) {
  const known = argv.filter((a) => a === '--commit' || a === '--tag'), rest = argv.filter((a) => !known.includes(a));
  if (known.length > 1 || rest.length > 1 || rest.some((a) => a.startsWith('-')) || (known[0] === '--tag' && !rest.length)) {
    console.error('usage: node tools/release-tree.mjs [--commit] [ref] | --tag <tag>'); return 2;
  }
  const ref = rest[0] || 'HEAD';
  let all;
  try { all = filesOf(ref); } catch { console.error(`✗ no such ref: ${ref}`); return 2; }
  if (known[0] === '--tag') {
    const size = bytes(all);
    console.log(`${fits(size) ? '✓' : '✗'} ${ref}: ${mb(size)}, ${all.length} files (jsDelivr's limit is ${mb(LIMIT)})`);
    return fits(size) ? 0 : 1;
  }
  const kept = all.filter((f) => keeps(f.file)), size = bytes(kept), missing = missingImports(kept);
  console.log(`${ref}: the whole repository ${mb(bytes(all))}, ${all.length} files; a tag ${mb(size)}, ${kept.length} files (limit ${mb(LIMIT)})`);
  if (!fits(size)) console.error(`✗ a tag would be over jsDelivr's limit by ${mb(size - LIMIT)}`);
  if (missing.length) console.error(`✗ a tag would miss files the framework loads:\n  ${missing.join('\n  ')}`);
  if (!fits(size) || missing.length) return 1;
  if (known[0] === '--commit') {
    const version = JSON.parse(git(['show', `${ref}:package.json`])).version;
    if (git(['tag', '--list', `v${version}`]).trim()) { console.error(`✗ v${version} is already a tag, and a tag is never moved: release a new version number first`); return 1; }
    const sha = writeCommit(ref);
    console.log(`commit ${sha}\n\ngit tag -a v${version} ${sha} -m "open-audiovisual ${version}" && node tools/release-tree.mjs --tag v${version} && git push origin v${version}\ncurl -sI https://cdn.jsdelivr.net/gh/${REPO}@v${version}/ | head -1   # 200`);
  }
  return 0;
}

if (isMain(import.meta.url)) process.exitCode = main(process.argv.slice(2));
