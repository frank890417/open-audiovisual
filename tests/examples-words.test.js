// The three things an example tells a student to do name the buttons and menus that are really on its page.
// Walked by hand and by script on 2026-12-25; the three that were wrong are held here:
//   14 said "Press Space and watch" on a page that plays by itself, so Space stopped it;
//   31 said "Press Align" in Chinese beside a button called 對位, and named a picture ("cells") the menu does not have.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PATTERN_SOURCES } from '../packages/align/pattern-texture.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const example = (num) => JSON.parse(read('examples/catalog.json')).examples.find((e) => e.num === num);

test('example 14 starts by itself, and its first step does not ask for Space to start it', () => {
  assert.match(read('examples/14-timeline/main.js'), /^tl\.play\(\);/m, 'the page still plays on load (if not, the words must change too)');
  const { en, zh } = example('14').tryThree;
  assert.doesNotMatch(en[0], /^Press Space/); assert.match(en[0], /Space pauses/);
  assert.doesNotMatch(zh[0], /^按空白鍵/); assert.match(zh[0], /空白鍵暫停/);
});

test('example 31: the buttons are called what the page calls them, in both languages', () => {
  const main = read('examples/31-align/main.js');
  const label = (lang, key) => new RegExp(`${lang === 'zh' ? '\\?' : '\\n  :'} \\{[^}]*\\b${key}: '([^']+)'`).exec(main)[1];
  const { en, zh } = example('31').tryThree;
  for (const [i, key] of [[0, 'align'], [2, 'gray']]) {
    assert.ok(en[i].startsWith(`Press ${label('en', key)} `), en[i]);
    assert.ok(zh[i].startsWith(`按「${label('zh', key)}」`), zh[i]);
  }
});

test('example 31: every picture its second step names is in the menu', () => {
  const { en, zh } = example('31').tryThree;
  const names = /\(([^)]+)\)/.exec(en[1])[1].split(', ');
  assert.equal(names.length, 4);
  for (const n of names) {
    assert.ok(PATTERN_SOURCES.includes(n), `"${n}" is not in the picture menu: ${PATTERN_SOURCES.join(', ')}`);
    assert.ok(zh[1].includes(n), `the Chinese step names ${n} too`);
  }
});

test('examples 17 and 22: 🥁 opens the drums stopped, and the step says which box to tick', async () => {
  assert.match(read('p5/oav-p5.js'), /startDrums\(null, null, true\)\.then\(keepDrums\)/, '🥁 still opens the grid quiet (if not, the words must change too)');
  const drums = read('packages/drums/index.js');
  const box = (lang) => new RegExp(`\\n  ${lang}: \\{ machine: '([^']+)'`).exec(drums)[1];
  for (const num of ['17', '22']) {
    const { en, zh } = example(num).tryThree;
    assert.ok(en[2].includes(`tick its “${box('en')}” box`), `${num}: ${en[2]}`);
    assert.ok(zh[2].includes(`勾「${box('zh')}」`), `${num}: ${zh[2]}`);
  }
});

test('example 23: with the 🎹 panel open, a note starts above it (it used to rise and fade behind the panel)', () => {
  const src = read('examples/23-p5-with-strudel/sketch.js');
  const play = (panel) => {
    const document = { head: { prepend() {} }, createElement: () => ({}), getElementById: () => panel };
    return new Function('window', 'document', 'width', 'height', 'map', 'min', `${src}\nnotePressed(64, 0.8); return drops[0];`)(
      {}, document, 1440, 900, (v, a, b, c, d) => c + ((v - a) / (b - a)) * (d - c), Math.min);
  };
  const panelAt = (top, h = 450) => ({ offsetHeight: h, getBoundingClientRect: () => ({ top }) });
  assert.equal(play(null).y, 675, 'no panel: where it always was');
  assert.equal(play(panelAt(0, 0)).y, 675, 'closed (display: none)');
  assert.ok(play(panelAt(450)).y < 450, 'docked at the bottom: above its edge');
  assert.equal(play(panelAt(0)).y, 675, 'docked at the top: the lower half is free');
});
