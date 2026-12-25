// The sketch at the top of every controller page (/controllers/<id>/, "in a p5.js sketch"), and the row that offers it after
// the first move on the faceplate. One complete p5.js sketch per device: the loader line asks for this device (?profile=<id>),
// and the names below it are ones this device really moves in oav-p5 (p5/oav-p5.js, tableOf() and the message handler).
// Copy and the downloaded file (assets/controllers/take.js) both read this one text off the page; tests/controller-take.test.js plays it.

import { SITE } from '../site/chrome.mjs';

/** The one line, for this device: its faceplate in the 🎹 panel, open. */
export const loaderFor = (id) => `document.head.prepend(Object.assign(document.createElement('script'), { src: '${SITE}p5/oav-p5.js?profile=${id}&panel=open' }));`;

const oneLine = (s) => String(s).replace(/\s+/g, ' ').trim();
/** The label as printed; one that is only a number says what kind of control it is ("knob 1"). */
const nameOfControl = (c) => { const l = oneLine(c.label || c.id); return /[a-z]/i.test(l) ? l : `${c.type} ${l}`; };

/**
 * What of this device moves a sketch, read off its profile:
 *   level   up to two 0..1 values: knobs and faders that send a CC (knob1, fader1 …). A fader that sends pitch bend (Mackie
 *           mode) has a number in the table but never moves faderN, so it is read in pitchBend(), and a unit with only
 *           encoders or CC buttons in controlChange()
 *   hits    padPressed for pads, notePressed for keys, or for buttons that send notes
 */
export function startParts(profile) {
  const n = { knob: 0, fader: 0, pad: 0 }, direct = [], cs = profile.controls, dch = profile.channel || 1;
  for (const c of cs) {
    if (!(c.type in n)) continue;
    n[c.type]++;
    if (c.type !== 'pad' && c.msg === 'cc') direct.push({ expr: n[c.type] <= 8 ? `${c.type}${n[c.type]}` : `${c.type}(${n[c.type]})`, what: `${nameOfControl(c)} · CC ${c.cc}`, c });
  }
  direct.sort((a, b) => (a.c.type === b.c.type ? 0 : a.c.type === 'knob' ? -1 : 1));   // knobs first, each kind in its own order
  const has = (type) => cs.some((c) => c.type === type);
  const hits = [];
  if (n.pad) hits.push('pads');
  if (has('keys')) hits.push('keys');
  if (!hits.length && cs.some((c) => c.msg === 'note')) hits.push('buttons');
  const via = direct.length ? null : cs.find((c) => c.msg === 'pitchbend' && c.type === 'fader') || (hits.length ? null : cs.find((c) => c.msg === 'cc')) || null;
  return { direct: direct.slice(0, 2), via: via && { c: via, ch: via.ch || dch }, hits, pads: n.pad };
}

/** The whole sketch, as pasted. It draws in the upper half: the open panel covers the lower one, and a hit behind it looks like nothing happened. */
export function startSketch(profile) {
  const { direct, via, hits, pads } = startParts(profile);
  const [size, light] = direct;
  const out = [loaderFor(profile.id), ''];
  if (via) out.push('let level = 0;');
  if (hits.length) out.push('let hits = [];');
  if (via || hits.length) out.push('');
  out.push('function setup() {', '  createCanvas(windowWidth, windowHeight);', '}', '');
  out.push('function draw() {');
  out.push(light ? `  background(${light.expr} * 120);   // ${light.what}` : '  background(20);');
  if (size) out.push(`  circle(width / 2, height / 4, 60 + ${size.expr} * 300);   // ${size.what}`);
  else if (via) out.push('  circle(width / 2, height / 4, 60 + level * 300);');
  else out.push('  circle(width / 2, height / 4, 60 + 20 * sin(frameCount * 0.05));');
  if (hits.length) out.push('  for (const h of hits) {', '    circle(h.x, h.y, h.size);', '    h.size *= 0.95;   // each hit fades', '  }', '  hits = hits.filter((h) => h.size > 1);');
  out.push('}');
  const hit = '  hits.push({ x: random(width), y: random(height / 2), size: 40 + velocity * 160 });';
  if (via && via.c.msg === 'pitchbend') out.push('', `function pitchBend(value, channel) {   // ${nameOfControl(via.c)}: value is -1 to 1`, `  if (channel === ${via.ch}) level = (value + 1) / 2;`, '}');
  else if (via) out.push('', `function controlChange(cc, value) {   // ${nameOfControl(via.c)}: value is 0 to 1`, `  if (cc === ${via.c.cc}) level = value;`, '}');
  if (hits.includes('pads')) out.push('', `function padPressed(n, velocity) {   // n = 1 to ${pads}`, hit, '}');
  if (hits.includes('keys')) out.push('', 'function notePressed(note, velocity) {   // a key goes down', hit, '}');
  if (hits.includes('buttons')) out.push('', 'function notePressed(note, velocity) {   // a button goes down', hit, '}');
  return out.join('\n');
}
