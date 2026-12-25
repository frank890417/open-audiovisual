// The code in the handbook and the package READMEs: every block parses, and every name it imports from @openav/* is there.
// (An outdated name in the docs costs a reader, or their coding agent, an evening. The idea is audiorective's check-doc-examples.)
//
// Most blocks are fragments on purpose: `{ source: 'a', target: 'b' }`, or two options of createShow. So a block passes when it
// reads as a module, as the inside of an object, or as a list. `…` stands for "the rest" and is taken out first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const FILES = [
  ...['docs', 'docs/zh'].flatMap((d) => fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith('.md') && f !== 'changelog.md').map((f) => `${d}/${f}`)),
  ...fs.readdirSync(path.join(ROOT, 'packages')).map((p) => `packages/${p}/README.md`).filter((f) => fs.existsSync(path.join(ROOT, f))), 'README.md'];
const BLOCKS = FILES.flatMap((f) => { const s = read(f); return [...s.matchAll(/^```(?:js|javascript|mjs)\b[^\n]*\n([\s\S]*?)^```/gm)].map((m) => ({ at: `${f}:${s.slice(0, m.index).split('\n').length}`, code: m[1] })); });
const IMPORT = /^\s*import\s[\s\S]*?from\s*['"][^'"]+['"];?/gm;
const AsyncFunction = (async () => {}).constructor;
const parses = (code) => { try { new AsyncFunction(code); return true; } catch { return false; } };

/** Why a block does not read as code, or null. */
export function broken(code) {
  const c = code.replace(IMPORT, '').replace(/^\s*import\s*['"][^'"]+['"];?/gm, '').replace(/^(\s*)export\s+(default\s+)?/gm, (m, a, d) => (d ? `${a}_ = ` : a)).replace(/import\.meta/g, '_meta')
    .replace(/,\s*…/g, '').replace(/…\s*,/g, '').replace(/…/g, '0');
  const open = c.trim().replace(/;$/, ''), row = open.replace(/^\}(?=\s*(\/\/.*)?\n)/gm, '},').replace(/\}(\s*\/\/.*)?\n(?=\{)/g, '},$1\n').replace(/^\s*sync:/gm, (m, i) => (i ? `'${i}':` : m));
  return parses(c) || parses(`({${open}\n})`) || parses(`[${open}\n]`) || parses(`({${row}\n})`) || parses(`[${row}\n]`) ? null : 'does not parse';
}

test('docs: the check sees the blocks, and knows a broken one', () => {
  assert.ok(BLOCKS.length > 300, `${BLOCKS.length} blocks`);
  assert.ok(broken('const a = ;')); assert.ok(broken('foo(')); assert.equal(broken("score: { cuts: [] },\nloop: 'manual'"), null); assert.equal(broken('const x = f(a, …);'), null);
});
test('docs: every js block parses', () => {
  assert.deepEqual(BLOCKS.filter((b) => broken(b.code)).map((b) => b.at), []);
});
test('docs: every name imported from @openav/* is exported by the file it names', async () => {
  const wrong = []; let names = 0;
  for (const { at, code } of BLOCKS) for (const m of code.matchAll(/import\s*(?:\{([^}]*)\}|\*\s*as\s+\w+)\s*from\s*['"]@openav\/([^'"]+)['"]/g)) {
    const [pkg, ...sub] = m[2].split('/'), dir = path.join(ROOT, 'packages', pkg);
    if (!fs.existsSync(path.join(dir, 'package.json'))) { wrong.push(`${at} there is no package ${m[2]}`); continue; }
    const pj = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')), key = sub.length ? `./${sub.join('/')}` : '.';
    let file = typeof pj.exports === 'string' && key === '.' ? pj.exports : pj.exports?.[key];
    if (!file && key === '.') file = pj.main;
    if (!file) { wrong.push(`${at} ${pj.name} does not export "${key}"`); continue; }
    const src = exportsOf(path.join(dir, file));
    for (const n of (m[1] || '').replace(/\/\/.*$/gm, '').split(',').map((x) => x.trim().split(/\s+as\s+/)[0]).filter(Boolean)) { names++; if (!src.has(n)) wrong.push(`${at} ${m[2]} has no ${n}`); }
  }
  assert.ok(names > 200, `${names} names`); assert.deepEqual(wrong, []);
});

/** The names a module exports, read from its source: importing it would run browser code. */
function exportsOf(file, seen = new Set()) {
  const out = new Set(); if (seen.has(file) || !fs.existsSync(file)) return out; seen.add(file);
  const s = fs.readFileSync(file, 'utf8').replace(/^\s*\/\/.*$/gm, '');
  for (const m of s.matchAll(/^export\s+(?:async\s+)?(?:class|function\s*\*?|const|let|var)\s+([\w$]+)/gm)) out.add(m[1]);
  for (const m of s.matchAll(/^export\s*\{([^}]*)\}/gm)) for (const p of m[1].replace(/\/\/.*$/gm, '').split(',')) { const n = p.trim().split(/\s+as\s+/).pop(); if (n) out.add(n); }
  for (const m of s.matchAll(/^export\s*\*\s*from\s*['"]([^'"?]+)/gm)) for (const n of exportsOf(path.resolve(path.dirname(file), m[1]), seen)) out.add(n);
  return out;
}
