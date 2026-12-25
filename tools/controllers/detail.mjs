// One page per controller: /controllers/<id>/ and /zh/controllers/<id>/, rendered by
// tools/build-controllers.mjs next to the gallery. Same rules as the gallery (page.mjs):
// every device fact is read from packages/midi/profiles/*.json at build time, strings live
// in en.mjs / zh.mjs under `detail`, and the core content (title, text, the whole MIDI table,
// sources) is in the HTML itself so crawlers and language models read it without running
// JavaScript. assets/controllers/detail.js only makes the faceplate playable and wires the copy buttons.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, REPO, BLOB, PERSON_ID, SOFTWARE_ID, pathCtx, headBasics, pageNode, breadcrumbNode, homeUrl, topBar, siteFooter, guardEmail, esc, attr } from '../site/chrome.mjs';
import { lastmodOf } from '../site/git.mjs';
export { lastmodOf };
import { snippets, hl } from '../../assets/controllers/snippets.js';
import { verificationSummary } from '../../packages/midi/verify.js';
import { LOADER } from '../reference/model.mjs';
import { byId as exampleById, L as pick } from '../examples/catalog.mjs';
import { nextLink } from '../site/next-step.mjs';
import { chapterTitle } from '../docs/anchors.mjs';
import { startSketch } from './start.mjs';
import { ISSUE_NEW, CONTRIBUTING, noMidiStrip, catalog, faceSvg, specParts, nameOf, countsText, detailPath, detailUrl, fill, noteName, TYPE_ORDER, PROFILE_DIR } from './page.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
import { ogImageOf } from '../site/og.mjs';
const P5_SRC = SITE + 'p5/oav-p5.js';

// ------------------------------------------------------------------ context
/** Where /controllers/<id>/ sits: two levels deeper than /controllers/ (so the top-bar nav still marks "controllers"). */
export function detailCtx(id, locale) {
  return pathCtx(`controllers/${id}/`, locale, { page: 'controllers' });
}

// ------------------------------------------------------------------ words from data
/** "AKAI LPD8 (mk2)" stays; "OP-1 field" by "teenage engineering" becomes "teenage engineering OP-1 field". */
export function fullName(p, locale) {
  const n = nameOf(p, locale);
  if (p.kind !== 'device' || !p.maker) return n;
  const first = String(p.maker).split(/\s+/)[0].toLowerCase();
  return n.toLowerCase().startsWith(first) ? n : `${p.maker} ${n}`;
}
/** The model without the brand in front of it ("LPD8 (mk2)"), for schema.org `model`. */
export function modelName(p) {
  const n = p.name;
  if (!p.maker) return n;
  const first = String(p.maker).split(/\s+/)[0];
  return n.toLowerCase().startsWith(first.toLowerCase()) ? n.slice(first.length).trim() || n : n;
}

const list = (t, arr) => (t.lang === 'zh' ? arr.join(t.detail.sep) : arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(t.detail.sep) + t.detail.and + arr[arr.length - 1]);
const typeWords = (t, d, max = 99) => TYPE_ORDER.filter((k) => d.counts.has(k)).slice(0, max).map((k) => { const n = d.counts.get(k); return fill(t.types[k][n === 1 ? 0 : 1], { n }); });
const msgKinds = (t, d) => [...new Set(d.p.controls.map((c) => (c.type === 'keys' ? 'note' : c.msg)))].map((m) => t.specs.msg[m] || m);
const channels = (d) => [...new Set(d.p.controls.map((c) => c.ch))].sort((a, b) => a - b);

/** Numbers as runs: [1,2,3,9] → "1–3, 9". */
export function runs(t, nums) {
  const out = [];
  for (const n of [...new Set(nums)].sort((a, b) => a - b)) { const r = out[out.length - 1]; if (r && n === r[1] + 1) r[1] = n; else out.push([n, n]); }
  return out.map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`)).join(t.detail.sep);
}
/** What the strings in `detail.search` may name: every number is counted from the profile, none is typed there. */
const searchWords = (t, d, locale) => {
  const of = (msg) => runs(t, d.p.controls.filter((c) => c.type !== 'keys' && c.msg === msg).map((c) => c[msg]));
  return { name: fullName(d.p, locale), maker: d.p.maker, counts: list(t, typeWords(t, d)), total: d.total, cc: of('cc'), notes: of('note') };
};
/** The <title>: the one written for what people search (`detail.search`), or the pattern every controller has. */
export function titleOf(t, d, locale) {
  const D = t.detail, own = D.search[d.p.id];
  return own ? fill(own.title, searchWords(t, d, locale)) : fill(D.title[d.p.kind === 'device' ? 'device' : 'generic'], { name: fullName(d.p, locale) });
}

/** meta description: the one written for what people search, or as many of the sentences as fit the budget (en ~158 chars, zh ~80). */
export function descriptionOf(t, d, locale) {
  if (t.detail.search[d.p.id]) return fill(t.detail.search[d.p.id].desc, searchWords(t, d, locale));
  const D = t.detail, p = d.p, name = fullName(p, locale), head = D.desc.head[p.kind === 'device' ? 'device' : 'generic'];
  let out = '';
  for (let take = 99; take >= 1; take = take > 3 ? 3 : take - 1) {
    out = fill(head, { name, counts: list(t, typeWords(t, d, take)) });
    if (out.length <= D.desc.max) break;
  }
  for (const tail of D.desc.tails) {
    const next = out + (locale === 'zh' ? '' : ' ') + tail;
    if (next.length <= D.desc.max) out = next;
  }
  return out;
}

// ------------------------------------------------------------------ related controllers
export function related(cat, d, n = 6) {
  const all = cat.pages;
  return all.filter((x) => x !== d).map((x) => {
    const shared = x.has.filter((h) => d.has.includes(h)).length, union = new Set([...x.has, ...d.has]).size;
    return { x, score: (d.p.maker && x.p.maker === d.p.maker ? 10 : 0) + (6 * shared) / union + (x.p.kind === d.p.kind ? 0.5 : 0) };
  }).sort((a, b) => b.score - a.score || all.indexOf(a.x) - all.indexOf(b.x)).slice(0, n).map((s) => s.x);
}

// ------------------------------------------------------------------ p5.js names (the rule is p5/oav-p5.js tableOf())
const P5_LIMIT = { knob: 8, fader: 8, pad: 16 };   // knob1…knob8, fader1…fader8, pad1…pad16; knob(n) for any n
/** Knobs, faders and pads numbered in the order the profile lists them — the same count oav-p5 does. */
export function p5Names(d) {
  const rows = { knob: [], fader: [], pad: [] };
  for (const c of d.p.controls) if (rows[c.type]) rows[c.type].push({ n: rows[c.type].length + 1, c });
  const name = (kind, n) => (n <= P5_LIMIT[kind] ? `${kind}${n}` : `${kind}(${n})`);
  return { rows, name };
}

function p5Sketch(d, names) {
  const { rows, name } = names, first = (r) => r[0] && r[0].c;
  const cont = [...rows.knob.map((r) => ['knob', r]), ...rows.fader.map((r) => ['fader', r])];
  const cm = (kind, r) => `${r.c.label || r.c.id} · ${r.c.msg === 'cc' ? 'CC ' + r.c.cc : 'note ' + r.c.note}`;
  const draw = [];
  if (cont[0]) draw.push(`  background(${name(cont[0][0], cont[0][1].n)} * 255);   // ${cm(...cont[0])}`); else draw.push('  background(20);');
  if (cont[1]) draw.push(`  circle(width / 2, height / 2, 50 + ${name(cont[1][0], cont[1][1].n)} * 300);   // ${cm(...cont[1])}`);
  let out = `function draw() {\n${draw.join('\n')}\n}`;
  if (rows.pad.length) out += `\n\nfunction padPressed(n, velocity) {      // n = 1…${rows.pad.length}, as in the table\n  circle(random(width), random(height), velocity * 100);\n}`;
  if (d.p.controls.some((c) => c.type === 'keys')) out += `\n\nfunction notePressed(note, velocity) {   // a key goes down\n  circle(random(width), random(height), velocity * 100);\n}`;
  return out;
}

function p5Table(t, d, names) {
  const U = t.detail.use, S = t.specs, { rows, name } = names;
  const msg = (c) => (c.msg === 'cc' ? `CC ${c.cc}` : c.msg === 'note' ? `${S.msg.note} ${c.note} · ${noteName(c.note)}` : S.msg[c.msg] || c.msg);
  const out = [];
  for (const kind of ['knob', 'fader', 'pad']) {
    const rs = rows[kind];
    for (const { n, c } of rs.slice(0, 16)) out.push(`<tr><th scope="row"><code>${name(kind, n)}</code></th><td>${esc(c.label && c.label !== c.id ? c.label + ' ' : '')}<code class="cid">${esc(c.id)}</code></td><td>${esc(msg(c))} · ${S.cols.ch} ${c.ch}</td></tr>`);
    if (rs.length > 16) out.push(`<tr><td colspan="3">${fill(U.p5More, { n: rs.length - 16, kind, last: rs.length })}</td></tr>`);
  }
  const keys = d.p.controls.find((c) => c.type === 'keys');
  if (keys) out.push(`<tr><th scope="row"><code>notePressed(note, velocity)</code></th><td>${esc(fill(t.specs.keysRange, { from: keys.from, to: keys.to, a: noteName(keys.from), b: noteName(keys.to) }))}</td><td>${U.p5KeysRow}</td></tr>`);
  if (!out.length) return '';
  return `<div class="table-scroll" role="region" aria-label="${attr(U.p5Title)}" tabindex="0">
      <table class="p5">
        <thead><tr><th scope="col">${U.p5Cols.read}</th><th scope="col">${U.p5Cols.control}</th><th scope="col">${U.p5Cols.message}</th></tr></thead>
        <tbody>
        ${out.join('\n        ')}
        </tbody>
      </table>
      </div>`;
}

// ------------------------------------------------------------------ the next step: this controller in p5.js
/**
 * The sketch the next-step block hands over: the form the reference documents for oav-p5's `profile` option
 * (`window.OAV_P5 = { profile, panel: 'open' }` above the loader line, as the reference's Copy button pastes it), with
 * this device's id, then setup() and the page's own p5 sketch. p5/test/reference-smoke.cjs runs it for a shipped device,
 * a keyboard, a fader box, a generic layout and an imported profile.
 */
export function p5NextSketch(d, names = p5Names(d)) {
  return `window.OAV_P5 = { profile: '${d.p.id}', panel: 'open' };\n${LOADER}\n\nfunction setup() {\n  createCanvas(400, 300);\n}\n\n${p5Sketch(d, names)}`;
}

/** The example a device page points to next, by what the device has most of. A rule on the profile, not a list per device. */
export const NEXT_EXAMPLE = { keys: '16-p5-sound', pads: '18-p5-drums', controls: '09-midi-controllers' };
/** The example the row after the first move points to: a whole p5 sketch played by one line. */
export const TAKE_EXAMPLE = '15-p5-one-line';
export function nextExampleOf(d) {
  const n = (k) => d.counts.get(k) || 0;
  if (n('keys')) return exampleById.get(NEXT_EXAMPLE.keys);                                  // a keybed: play it with sound
  if (n('pad') && n('pad') >= n('knob') + n('fader')) return exampleById.get(NEXT_EXAMPLE.pads);   // mostly pads: drums
  return exampleById.get(NEXT_EXAMPLE.controls);                                             // knobs, faders, the rest
}

// ------------------------------------------------------------------ JSON-LD
/** The page's own nodes; the shared graph (WebSite, Person, software) is added by headBasics. */
function jsonLd(t, home, c, d, locale, { title, description, file }) {
  const D = t.detail, p = d.p, self = c.self, name = fullName(p, locale);
  const galleryUrl = SITE + (locale === 'zh' ? 'zh/' : '') + 'controllers/';
  const jsonUrl = `${SITE}${PROFILE_DIR}/${file}`;
  const thing = p.kind === 'device'
    ? { '@type': 'Product', '@id': self + '#product', name: p.name, model: modelName(p), brand: { '@type': 'Brand', name: p.maker }, category: D.ld.category, description }
    : { '@type': 'Thing', '@id': self + '#product', name: nameOf(p, locale), alternateName: p.name === nameOf(p, locale) ? undefined : p.name, description: D.ld.categoryGeneric };
  return [
    breadcrumbNode(c, [[D.crumbs.home, homeUrl(c)], [D.crumbs.controllers, galleryUrl], [name, self]]),
    pageNode(c, home, { name: title, description, image: ogImageOf('controllers/' + d.p.id), breadcrumb: { '@id': self + '#breadcrumb' }, about: { '@id': self + '#product' }, mainEntity: { '@id': self + '#dataset' } }),
    thing,
    {
      '@type': 'Dataset', '@id': self + '#dataset', name: fill(D.ld.dataset, { name }), description: fill(D.ld.datasetDesc, { name }), url: self, inLanguage: home.ldLanguage,
      license: p.license === 'Apache-2.0' ? 'https://www.apache.org/licenses/LICENSE-2.0' : 'https://opensource.org/licenses/MIT', isAccessibleForFree: true,
      creator: { '@id': PERSON_ID },
      isPartOf: { '@id': galleryUrl + '#dataset' },
      about: { '@id': self + '#product' },
      keywords: ['MIDI', 'MIDI controller', 'MIDI implementation chart', 'Web MIDI', name, ...(p.maker ? [p.maker] : [])],
      distribution: [{ '@type': 'DataDownload', name: file, encodingFormat: 'application/json', contentUrl: jsonUrl }],
      ...((p.sources || []).length ? { citation: p.sources.map((s) => ({ '@type': 'CreativeWork', name: s.title, ...(s.url ? { url: s.url } : {}) })) } : {}),
    },
    // the gallery's dataset this one belongs to: named here so the reference resolves inside this page's graph
    { '@type': 'Dataset', '@id': galleryUrl + '#dataset', name: t.meta.ldName, url: galleryUrl, isPartOf: { '@id': SOFTWARE_ID } },
  ];
}

// ------------------------------------------------------------------ SysEx: the data is HTML, the buttons need a browser and a device
const canSend = (m) => m.dir !== 'in' && (m.args || []).every((a) => a.default !== undefined);
/** What a message can change, in words beside the bytes: its arguments and their named values. */
function argsText(t, m) {
  return (m.args || []).map((a) => `<code>{${esc(a.name)}}</code> ${a.min ?? 0}–${a.max ?? 127}${a.default !== undefined ? ` (${t.detail.sysex.dflt} ${a.default})` : ''}${a.values ? `: ${Object.entries(a.values).map(([k, v]) => `${k} ${esc(v)}`).join(', ')}` : ''}`).join('<br>');
}
export function sysexSection(t, d, sec) {
  const p = d.p, X = t.detail.sysex, list = p.sysex?.messages;
  if (!list?.length) return '';
  const rgb = list.some((m) => m.purpose === 'led' && (m.args || []).some((a) => a.name === 'r')) && p.controls.some((c) => c.ledIndex !== undefined);
  const row = (m) => {
    const s = p.sources[m.cite.source], where = m.cite.where ? ` · ${esc(m.cite.where)}` : '';
    return `<tr${m.verified === false ? ' class="unv"' : ''}>
          <th scope="row">${esc(m.label)}${m.verified === false ? ` <span class="tag-unv">${t.specs.unverified}</span>` : ''}${m.note ? `<small>${esc(m.note)}</small>` : ''}</th>
          <td>${esc(X.purposes[m.purpose] || m.purpose)}${m.dir === 'in' ? ` ${X.fromDevice}` : ''}</td>
          <td><code class="sx-bytes">${esc(m.bytes)}</code>${m.args?.length ? `<small>${argsText(t, m)}</small>` : ''}</td>
          <td>${s.url ? `<a href="${attr(s.url)}" rel="noopener">${esc(s.title)}</a>` : esc(s.title)}${where}</td>
          <td class="js-only">${canSend(m) ? `<button type="button" class="vf-btn sx-send" data-sysex="${attr(m.id)}" disabled>${X.send}</button>` : ''}</td>
        </tr>`;
  };
  return `<!-- ═════ what it accepts beyond notes and CCs ═════ -->
  <section class="sec" id="sysex" aria-labelledby="sysex-title">
    ${sec('sysex', 'SysEx', fill(X.title, { name: esc(fullName(p, t.lang)) }), X.lede)}
    <div class="table-scroll" role="region" aria-label="${attr(X.title.replace('{name}', p.name))}" tabindex="0">
      <table class="sx">
        <thead><tr><th scope="col">${X.cols.what}</th><th scope="col">${X.cols.purpose}</th><th scope="col">${X.cols.bytes}</th><th scope="col">${X.cols.source}</th><th scope="col" class="js-only"><span class="sr-only">${X.send}</span></th></tr></thead>
        <tbody>
        ${list.map(row).join('\n        ')}
        </tbody>
      </table>
    </div>
    ${p.sysex.connect?.length ? `<p class="note">${fill(X.connect, { list: p.sysex.connect.map((id) => `<code>${esc(id)}</code>`).join(' ') })}</p>` : ''}
    <div class="sx-try js-only">
      <p class="note">${X.warn}</p>
      <div class="vf-row">
        <button type="button" class="vf-btn vf-go" id="sx-on">${X.on}</button>
        ${rgb ? `<label class="sx-color"><span>${X.color}</span> <input type="color" id="sx-color" value="#ff5a1f" disabled></label><button type="button" class="vf-btn" id="sx-paint" disabled>${X.paint}</button>` : ''}
        <span class="vf-note" id="sx-status" role="status"></span>
      </div>
    </div>
  </section>
`;
}

// ------------------------------------------------------------------ the same device for other software
export function exportSection(t, c, d, sec) {
  const X = t.detail.exports, id = d.p.id, base = `${c.root}controllers/${id}/`;
  const omni = (() => { const ch = new Set(d.p.controls.map((x) => x.ch)); return ch.size > 1 || !ch.has(1); })();
  // data-oav-*: assets/track.js counts a download as oav_export_download (format, controller)
  const file = (f, label, format) => `<a class="vf-btn" href="${base}${f}" download="${f}" data-oav-event="export_download" data-oav-format="${format}" data-oav-id="${id}">${label}</a>`;
  return `<!-- ═════ other software ═════ -->
  <section class="sec" id="other-software" aria-labelledby="other-software-title">
    ${sec('other-software', X.eyebrow, X.title, X.lede)}
    <div class="spec-grid">
      <div>
        <h3>QLC+</h3>
        <p>${X.qlc}${omni ? ` ${X.qlcOmni}` : ''}</p>
        <div class="vf-row">${file(`${id}.qxi`, `${id}.qxi`, 'qlc')}</div>
      </div>
      <div>
        <h3>Mixxx</h3>
        <p>${X.mixxx}</p>
        <div class="vf-row">${file(`${id}.midi.xml`, `${id}.midi.xml`, 'mixxx')}${file(`${id}.scripts.js`, `${id}.scripts.js`, 'mixxx')}</div>
      </div>
      <div>
        <h3>${X.jsonTitle}</h3>
        <p>${X.json}</p>
        <div class="vf-row"><a class="vf-btn" href="${c.root}${PROFILE_DIR}/${d.file}" data-oav-event="export_download" data-oav-format="json" data-oav-id="${id}">${d.file}</a></div>
      </div>
    </div>
  </section>
`;
}

// ------------------------------------------------------------------ plugging the unit in: steps, the driver question, cited facts
/** The facts about the physical unit, read off its maker's pages: packages/midi/profiles/hardware/<id>.json, or null.
 *  Kept beside the profiles, not in them: tools/import-qlc.mjs rewrites imported profiles whole, and a profile is the
 *  messages a unit sends, not the box it comes in. Every fact cites a source with the day it was read; what could not be
 *  read is listed in `tbd` and shown as "not confirmed yet" (AGENTS.md: never guess). */
export function hardwareOf(id) {
  const f = path.join(ROOT, PROFILE_DIR, 'hardware', `${id}.json`);
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
}
export const HW_FIELDS = ['connector', 'power', 'dimensions', 'weight', 'editor'];

export function connectSection(t, c, d, sec, ports) {
  const K = t.detail.connect, p = d.p, name = esc(fullName(p, t.lang)), device = p.kind === 'device';
  const hw = device ? hardwareOf(p.id) : null;
  const src = (hw && hw.sources) || [];
  const cite = (i = 0) => (src[i] ? { url: attr(src[i].url), title: esc(src[i].title), date: esc(src[i].read) } : null);
  const connector = hw && hw.connector ? fill(K.connectorText, { connector: esc(hw.connector) }) : '';
  const steps = K.steps.map((s, i) => `<li><strong>${fill(s.t, { name })}</strong>${fill(s.x, { name, connector, ports: ports || K.portsNone })}</li>`).join('\n      ');
  let driver = '';
  if (device) {
    const c0 = hw && hw.driverSource != null ? cite(hw.driverSource) : null;
    const said = hw && hw.driverQuote && c0 ? fill(hw.classCompliant === true ? K.driverClass : K.driverSaid, { maker: esc(p.maker), quote: esc(hw.driverQuote), ...c0 }) : fill(K.driverUnknown, { maker: esc(p.maker) });
    driver = `<h3>${fill(K.driverTitle, { name })}</h3>
      <p>${said}</p>
      <p>${fill(K.driverTest, { name })}</p>`;
  }
  let facts = '';
  if (hw) {
    const rows = HW_FIELDS.filter((k) => hw[k]).map((k) => {
      const v = k === 'editor' ? (hw.editor.url ? `<a href="${attr(hw.editor.url)}">${esc(hw.editor.name)}</a>` : esc(hw.editor.name)) : k === 'power' ? (K.power[hw.power] || esc(hw.power)) : esc(hw[k]);
      return `<div><dt>${K.hw[k]}</dt><dd>${v}</dd></div>`;
    });
    const srcList = src.map((s) => `<a href="${attr(s.url)}">${esc(s.title)}</a> (${fill(K.read, { date: esc(s.read) })})`).join(t.lang === 'zh' ? '、' : ', ');
    const tbd = (hw.tbd || []).filter((k) => K.hw[k]).map((k) => K.hw[k]);
    facts = `<h3>${fill(K.hwTitle, { name })}</h3>
      ${rows.length ? `<dl class="d-facts hw-facts">\n        ${rows.join('\n        ')}\n      </dl>` : ''}
      ${src.length ? `<p class="hw-src">${fill(K.sources, { list: srcList })}</p>` : ''}
      ${tbd.length ? `<p class="hw-src">${fill(K.tbd, { list: tbd.join(t.lang === 'zh' ? '、' : ', ') })}</p>` : ''}`;
  }
  const noUnit = `<p class="hw-src">${fill(K.noUnit, { name, href: `${c.root}${t.lang === 'zh' ? 'zh/' : ''}controllers/web-midi/` })}</p>`;
  return `<!-- ═════ plug it in: cable, browser, the driver question, the unit's own facts ═════ -->
  <section class="sec" id="connect" aria-labelledby="connect-title"${src.length && HW_FIELDS.some((k) => hw[k]) ? ' data-hw="cited"' : ''}>
    ${sec('connect', K.eyebrow, fill(K.title, { name }), fill(K.lede, { name }))}
    <ol class="steps">
      ${steps}
    </ol>
    <div class="hw-cols">
      <div>
      ${driver || `<p>${fill(K.genericNote, { name })}</p>`}
      ${noUnit}
      </div>
      <div>
      ${facts || (device ? `<h3>${fill(K.hwTitle, { name })}</h3>\n      <p class="hw-src">${fill(K.none, { href: '#report' })}</p>` : '')}
      </div>
    </div>
  </section>
`;
}

// ------------------------------------------------------------------ the faceplate as a Web MIDI controller (into TouchDesigner)
/** Send MIDI (off until pressed), the output, the channel (the unit's own by default), Release all, and what left with its
 *  TouchDesigner name. assets/controllers/web-out.js wires it to the <oav-controller> above; the logic is packages/midi's. */
export function outSection(t, c, d, sec, chs) {
  const O = t.detail.out, name = esc(fullName(d.p, t.lang));
  const own = fill(O.channelOwn, { list: chs.join(t.lang === 'zh' ? '、' : ', ') });
  const opts = [`<option value="">${own}</option>`, ...Array.from({ length: 16 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`)].join('');
  const link = `<a href="${c.root}${t.lang === 'zh' ? 'zh/' : ''}controllers/web-midi/#wm-in-td">${O.link}</a>`;
  return `<!-- ═════ play it into TouchDesigner: Web MIDI out ═════ -->
  <section class="sec wm wo js-only" id="send-midi" aria-labelledby="send-midi-title">
    ${sec('send-midi', O.eyebrow, fill(O.title, { name }), fill(O.lede, { name }))}
    <div class="wm-bar">
      <div class="vf-f wm-port"><span>${O.port}</span>
        <div class="vf-row">
          <button type="button" class="vf-btn vf-go" id="wo-on" aria-pressed="false">${O.on}</button>
          <select id="wo-port" hidden aria-label="${attr(O.port)}"></select>
        </div>
      </div>
      <label class="vf-f wm-ch"><span>${O.channel}</span><select id="wo-ch">${opts}</select></label>
      <div class="vf-f wm-panic-f"><span>${O.panicLabel}</span><button type="button" class="vf-btn" id="wo-panic">${O.panic}</button></div>
    </div>
    <p class="vf-status" id="wo-status" role="status">${O.run.off}</p>
    <div class="wm-out wo-out" aria-live="polite">
      <div><p class="wm-k">${O.sent}</p><p class="wm-last" id="wo-last">–</p></div>
      <div><p class="wm-k">${O.td}</p><p class="wm-td" id="wo-td">–</p></div>
    </div>
    <p class="vf-note">${fill(O.note, { link })}</p>
  </section>
`;
}

// ------------------------------------------------------------------ the page
export function renderDetail(t, home, locale, d, cat) {
  const D = t.detail, p = d.p, id = p.id, c = detailCtx(id, locale);
  const name = fullName(p, locale), device = p.kind === 'device';
  const title = titleOf(t, d, locale);
  const description = descriptionOf(t, d, locale);
  const file = d.file, jsonRel = `${PROFILE_DIR}/${file}`;
  const ld = jsonLd(t, home, c, d, locale, { title, description, file });
  const all = cat.pages, at = all.indexOf(d);
  const prev = all[(at - 1 + all.length) % all.length], next = all[(at + 1) % all.length];
  const rel = related(cat, d);
  const sp = specParts(t, d, c, locale);
  const names = p5Names(d);
  const nextEx = nextExampleOf(d), takeEx = exampleById.get(TAKE_EXAMPLE);

  // copy: data-oav-copy says what assets/track.js counts it as (a block without one is classified from its code)
  const copyBtn = (cid, kind) => `<button type="button" class="copy" data-copy="${cid}"${kind ? ` data-oav-copy="${kind}"` : ''}>${home.ui.copy}</button>`;
  const term = (label, cid, code, kind) => `<div class="term"><div class="term-bar"><span>${label}</span>${copyBtn(cid, kind)}</div><pre id="${cid}"><code>${hl(code)}</code></pre></div>`;
  const sec = (sid, eyebrow, ttl, lede = '') => `
    <header class="sec-head">
      <p class="eyebrow">${eyebrow}</p>
      <h2 id="${sid}-title">${ttl}</h2>${lede ? `\n      <p class="sec-lede">${lede}</p>` : ''}
    </header>`;
  const href = (x) => `../${x.p.id}/`;

  // text from data
  const counts = list(t, typeWords(t, d));
  const chs = channels(d);
  const chText = fill(D.channelWord[chs.length === 1 ? 0 : 1], { list: chs.join(t.lang === 'zh' ? '、' : ', ') });
  const nSrc = (p.sources || []).length;
  const srcText = fill(D.sourcesN[nSrc === 1 ? 0 : 1], { n: nSrc });
  const lede1 = device ? fill(D.ledeDevice, { name: esc(name), maker: esc(p.maker), counts }) : fill(D.ledeGeneric, { name: esc(name), counts });
  const lede2 = device ? `${fill(D.ledeData, { messages: list(t, msgKinds(t, d)), channels: chText, sources: srcText })} ${d.prov.unverified ? fill(D.unvSome, { n: d.prov.unverified }) : D.unvNone}` : '';
  // does it need a driver: answered in the first paragraphs when the maker says so, or when the description raises the question
  const hw = device ? hardwareOf(id) : null, classCompliant = !!(hw && hw.classCompliant === true && hw.driverQuote);
  const ledeDriver = classCompliant ? fill(D.ledeDriver.none, { maker: esc(p.maker) }) : D.search[id] ? fill(D.ledeDriver.ask, { maker: esc(p.maker) }) : '';
  const F = D.facts;
  const checked = verificationSummary(p);
  const ports = ((p.match && p.match.ports) || []).map((r) => `<code>/${esc(r)}/i</code>`).join(' ');
  const facts = [
    [F.kind, device ? F.kindDevice : F.kindGeneric],
    ...(device ? [[F.maker, esc(p.maker)]] : []),
    [F.controls, fill(t.hero.controlsN, { n: d.total })],
    [F.messages, esc(msgKinds(t, d).join(' · '))],
    [F.channels, chs.join(', ')],
    [F.led, d.prov.led ? F.ledYes : F.ledNo],
    ...(d.prov.auto ? [[F.layout, F.layoutAuto]] : []),
    ...(d.prov.imported ? [[F.license, fill(F.licenseQlc, { notice: `${BLOB}NOTICE` })]] : []),
    ...(device ? [[F.checked, checked.hardware ? fill(F.checkedSome, { n: checked.hardware, total: checked.controls, date: esc(checked.latest.date) }) : F.checkedNone]] : []),
    [F.signals, `<code>midi/${esc(p.short)}/…</code>`],
    [F.port, ports || F.portNone],
  ];
  const badgeLi = [];
  const B = t.catalog.badges;
  if (d.prov.maker) badgeLi.push(`<li class="b-maker">${B.maker}</li>`);
  if (d.prov.tool) badgeLi.push(`<li class="b-tool">${fill(B.tool, { tool: esc(d.prov.tool) })}</li>`);
  if (d.prov.community) badgeLi.push(`<li class="b-comm">${B.community}</li>`);
  if (d.prov.generic) badgeLi.push(`<li class="b-gen">${B.generic}</li>`);
  if (d.prov.led) badgeLi.push(`<li class="b-led">${B.led}</li>`);
  if (d.prov.sysex) badgeLi.push(`<li class="b-led"><a href="#sysex">SysEx</a></li>`);
  if (d.prov.imported) badgeLi.push(`<li class="b-comm">${B.fromQlc}</li>`);
  if (d.prov.auto) badgeLi.push(`<li class="b-gen">${B.auto}</li>`);
  if (d.prov.unverified) badgeLi.push(`<li class="b-unv">${fill(B.unverified, { n: d.prov.unverified })}</li>`);

  // snippets
  const base = { profile: id, layout: 'auto', readout: true };
  const sn = snippets(base, p), snOut = snippets({ ...base, midiOut: 'IAC' }, p);
  const inject = `document.head.prepend(Object.assign(document.createElement('script'), { src: '${P5_SRC}?profile=${id}' }));`;
  const issueUrl = `${REPO}/issues/new?title=${encodeURIComponent(fill(D.report.issueTitle, { name, id }))}`;
  const runtime = { lang: locale, copy: home.ui.copy, copied: home.ui.copied, profile: id, imported: d.prov.imported, sysex: p.sysex ? D.sysex.status : null, take: { fileTitle: fill(D.take.fileTitle, { name }), sent: D.take.sent }, out: { ...D.out.run, on: D.out.on, stop: D.out.stop, pickOption: D.out.pickOption } };

  const head = headBasics(home, c, { title, description, ogDescription: description, ogImage: ogImageOf('controllers/' + id), ogImageAlt: title, robots: 'index, follow, max-image-preview:large, max-snippet:-1', ld, pageType: 'controller', pageId: id, sendBar: { [c.locale]: home.ui.send } });
  return guardEmail(`<!DOCTYPE html>
<html lang="${t.htmlLang}">
<head>
${head}
<link rel="alternate" type="application/json" href="${c.root}${jsonRel}" title="${attr(name)} MIDI profile (JSON)">
<link rel="stylesheet" href="${c.root}assets/controllers/controllers.css">
<noscript><style>.js-only { display: none !important; }</style></noscript>
</head>
<body class="page-controllers page-controller">
${topBar(home, c)}

<main id="main">
  ${noMidiStrip(t, c)}

  <!-- ═════ the instrument first, then the words ═════ -->
  <section class="ch-hero" id="play" aria-labelledby="play-title">
    <nav class="crumbs" aria-label="${attr(D.crumbs.label)}">
      <ol>
        <li><a href="${c.to('home')}">${D.crumbs.home}</a></li>
        <li><a href="${c.to('controllers')}">${D.crumbs.controllers}</a></li>
        <li aria-current="page">${esc(name)}</li>
      </ol>
    </nav>
    <p class="eyebrow">${device ? esc(p.maker) : D.eyebrowGeneric}</p>
    <h1 id="play-title">${esc(name)}</h1>
    <div class="hero-cols">
      <div class="lede d-lede">
        <p>${lede1}${ledeDriver ? ` <span class="lede-driver">${ledeDriver}</span>` : ''}</p>${lede2 ? `\n        <p>${lede2}</p>` : ''}
      </div>
      <ul class="badges">${badgeLi.join('')}</ul>
    </div>

    <div class="stage">
      <oav-controller id="d-ctl" profile="${id}" hardware="ask" readout data-oav-event="controller_play">${faceSvg(p, fill(t.catalog.faceLabel, { name }))}</oav-controller>
    </div>
    <div class="take" id="take" role="region" aria-labelledby="take-title" hidden>
      <p class="take-title" id="take-title">${fill(D.take.title, { name: esc(name) })}</p>
      <button type="button" class="copy take-main" data-copy="snip-p5-start" data-oav-copy="loader">${D.take.copy}</button>
      <button type="button" class="take-file" data-oav-event="export_download" data-oav-format="p5" data-oav-id="${id}">${D.take.file}</button>
      <button type="button" class="take-send">${D.take.send}</button>
      ${nextLink(`${c.root}${takeEx.dir}`, 'example', `${esc(fill(D.take.example, { num: takeEx.num }))} →`, 'take-ex')}
      <button type="button" class="take-x" aria-label="${attr(D.take.close)}">×</button>
    </div>
    <div class="stage-foot">
      <p class="stage-meta"><b>${fill(D.play.title, { name: esc(name) })}</b> <a class="js-only" href="#send-midi">${D.out.jump} ↓</a> ${d.prov.imported ? '' : `<a href="${c.root}examples/09-midi-controllers/?view=controller&amp;profile=${id}">${D.play.full} ↗</a> `}<a href="${c.root}${jsonRel}">${D.report.raw} ↗</a> <a href="${c.to('controllers')}">${D.play.back}</a></p>
    </div>
    ${d.prov.auto ? `<p class="auto-note">${D.play.autoNote}</p>` : ''}
    <p class="hint js-only">${D.play.hint}</p>
    <noscript><p class="noscript">${D.play.noscript}</p></noscript>

    <div class="hero-use">
      <div class="p5-start" id="p5-start">
        <h2>${fill(D.start.title, { name: esc(name) })}</h2>
        <p>${fill(D.start.text, { name: esc(name) })}</p>
        ${term(D.use.p5Sketch, 'snip-p5-start', startSketch(p), 'loader')}
        <p><a class="more" href="#p5">${D.start.names} ↓</a> · ${nextLink(c.to('p5'), 'p5', `${home.footer.p5} →`)}</p>
      </div>
      <div class="hero-facts">
        <dl class="d-facts">
          ${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('\n          ')}
        </dl>
      </div>
    </div>
  </section>

  ${connectSection(t, c, d, sec, ports)}

  ${outSection(t, c, d, sec, chs)}

  <!-- ═════ the full MIDI implementation ═════ -->
  <section class="sec" id="midi-map" aria-labelledby="midi-map-title">
    ${sec('midi-map', D.spec.eyebrow, fill(D.spec.title, { name: esc(name) }), D.spec.lede)}
    ${sp.table}
    ${device ? `<p class="verify-cta">${D.verifyCta.text} <a href="${c.root}${locale === 'zh' ? 'zh/' : ''}controllers/verify/?profile=${id}">${fill(D.verifyCta.link, { name: esc(name) })} →</a></p>` : ''}
    <p class="led-line" data-led="${d.prov.led ? 'yes' : 'no'}">${d.prov.led ? fill(D.spec.ledYes, { n: d.p.controls.filter((x) => x.led).length }) : D.spec.ledNo}</p>
    ${sp.controlNotes ? `<h3>${D.spec.notesTitle}</h3>\n    ${sp.controlNotes}` : ''}
    <div class="spec-grid">
      <div>
        <h3>${t.specs.sources}</h3>
        ${sp.sources}
        ${sp.origin ? `<h3>${t.specs.origin}</h3>${sp.origin}` : ''}
      </div>
      <div>
        ${sp.notes ? `<h3>${t.specs.notes}</h3>${sp.notes}` : ''}
        <h3>${t.specs.ports}</h3>
        ${sp.ports}
      </div>
      <div>
        <h3>${t.specs.signals}</h3>
        ${sp.signals}
      </div>
    </div>
  </section>

  ${sysexSection(t, d, sec)}

  <!-- ═════ use it ═════ -->
  <section class="sec" id="use" aria-labelledby="use-title">
    ${sec('use', D.use.eyebrow, fill(D.use.title, { name: esc(name) }))}
    <ol class="snips">
      <li class="snip"><h3>${D.use.embedTitle}</h3><p>${D.use.embedText}</p>${term('html', 'snip-element', sn.element)}</li>
      <li class="snip"><h3>${D.use.iframeTitle}</h3><p>${D.use.iframeText}</p>${term('html', 'snip-iframe', sn.iframe)}</li>
      <li class="snip"><h3>${D.use.outTitle}</h3><p>${fill(D.use.outText, { href: c.to('controllers', '#embed') })}</p>${term('html', 'snip-daw', snOut.daw)}<p class="note">${D.use.outSteps}</p></li>
    </ol>
    <div class="p5-block" id="p5">
      <h3>${D.use.p5Title}</h3>
      <p>${fill(device ? D.use.p5Text : D.use.p5TextGeneric, { id, name: esc(name) })}</p>
      ${term('javascript', 'snip-p5', inject)}
      ${p5Table(t, d, names)}
      ${term(D.use.p5Sketch, 'snip-p5-sketch', p5Sketch(d, names))}
      ${d.p.controls.some((x) => !['knob', 'fader', 'pad', 'keys'].includes(x.type)) ? `<p class="note">${D.use.p5Other}</p>` : ''}
      ${device ? '' : `<p class="note">${D.use.p5Generic}</p>`}
      <p><a class="more" href="${c.to('docs', '#p5')}">${D.use.p5Docs} →</a></p>
    </div>
  </section>

  ${device ? exportSection(t, c, d, sec) : ''}

  <!-- ═════ around it ═════ -->
  <section class="sec" id="related" aria-labelledby="related-title">
    ${sec('related', D.more.eyebrow, D.more.title)}
    <ul class="rel" aria-label="${attr(D.more.relatedLabel)}">
      ${rel.map((x) => `<li><a href="${href(x)}">${esc(fullName(x.p, locale))}</a><span>${esc(x.p.maker || B.generic)} · ${countsText(t, x)}</span></li>`).join('\n      ')}
    </ul>
    <p class="cmp-link"><a href="../#cmp-${id}">${fill(D.more.compare, { name: esc(name) })} →</a></p>
    <nav class="step" aria-label="${attr(D.more.stepLabel)}">
      <a rel="prev" href="${href(prev)}"><small>← ${D.more.prev}</small>${esc(fullName(prev.p, locale))}</a>
      <a class="back" href="${c.to('controllers')}">${D.more.back}</a>
      <a rel="next" href="${href(next)}"><small>${D.more.next} →</small>${esc(fullName(next.p, locale))}</a>
    </nav>
  </section>

  <!-- ═════ not here? ═════ -->
  <section class="sec" id="request" aria-labelledby="request-title">
    ${sec('request', D.request.eyebrow, D.request.title, D.request.text)}
    <ul class="model-links">
      <li><a href="${ISSUE_NEW}">${D.request.issue} ↗</a></li>
      <li><a href="${CONTRIBUTING}">${D.request.contributing} ↗</a></li>
    </ul>
  </section>

  <!-- ═════ wrong data? ═════ -->
  <section class="sec" id="report" aria-labelledby="report-title">
    ${sec('report', 'GitHub', D.report.title, D.report.text)}
    <ul class="model-links">
      <li><a href="${issueUrl}">${D.report.issue} ↗</a></li>
      <li><a href="${BLOB}${jsonRel}">${D.report.file} ↗</a></li>
      <li><a href="${c.root}${jsonRel}">${D.report.raw}</a></li>
    </ul>
  </section>

  <!-- ═════ next step: this controller in a p5.js sketch ═════ -->
  <section class="sec next-step" id="next-step" aria-labelledby="next-step-title">
    ${sec('next-step', home.next.label, fill(D.next.title, { name: esc(name) }), fill(D.next.lede, { name: esc(name) }))}
    ${term(D.use.p5Sketch, 'snip-next-p5', p5NextSketch(d, names), 'loader')}
    <p class="next-links">${nextLink(c.to('p5'), 'p5', `${home.footer.p5} →`)} ${nextLink(`${c.root}${nextEx.dir}`, 'example', `${esc(fill(D.next.example, { num: nextEx.num, title: pick(nextEx.title, locale) }))} →`)} ${nextLink(c.to('docs', '#controllers'), 'docs', `${esc(fill(D.next.chapter, { title: chapterTitle('controllers', locale) }))} →`)} ${nextLink(c.to('docs'), 'docs', `${D.next.docs} →`)}</p>
  </section>

</main>

${siteFooter(home, c)}

<script type="application/json" id="ctl-i18n">${JSON.stringify(runtime).replace(/</g, '\\u003c')}</script>
<script type="module" src="${c.root}assets/controllers/detail.js"></script>
</body>
</html>
`);
}
