// The page standard as code: every rule of docs/design/page-standard.md that a program can decide, read off the built HTML.
//
//   import { RULES, VERSION, KIND_OF, scorePage, loadSite } from './page-standard/rules.mjs';
//
// A rule is { id, level, kinds, en, test(page, site) }:
//   level  'must'    the page is not finished without it (together worth 70 of the 100 points)
//          'should'  the page is better with it (together worth the other 30)
//          'never'   a mistake: each one costs 10 points and is listed by name
//   kinds  which of the three page kinds it applies to ('model' | 'collection' | 'doc'), or 'all'
//   test   → true (passes) · false (fails) · null (does not apply to this page)
//
// The page kind comes from the <meta name="oav-page-type"> every generator already writes (KIND_OF below), so a new page
// type is one line here. The ids are permanent: the ledger (ledger.json) and the standard's tables refer to them. To change
// what a rule asks, add a rule with a new id and retire the old one (docs/design/page-standard.md §7).
//
// No HTML parser on purpose (zero dependencies): the generators write regular markup, and every regex below matches what
// they write. A rule that needs more than that is a manual rule in the standard, not a guess here.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { registry, fileOf, urlOf } from '../site/pages.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
/** The standard's version. Minor: rules added at `should`, or wording. Major: a rule becomes `must`, or one is retired. */
export const VERSION = '1.0';
const SITE = 'https://openaudiovisual.com/';
const DEFAULT_OG = SITE + 'assets/home/og.png';

/** oav-page-type → the standard's three kinds. */
export const KIND_OF = {
  controller: 'model', device: 'model', fixture: 'model',
  home: 'collection', controllers_index: 'collection', devices_index: 'collection', examples_index: 'collection',
  docs: 'collection', reference: 'collection', made_with: 'collection', cheatsheet: 'collection',
  docs_chapter: 'doc', reference_name: 'doc', p5: 'doc', changelog: 'doc', webtoe: 'doc', example: 'doc', check: 'doc', verify: 'doc',
};
/** Pages whose oav-page-type says "controller" but which are a tool, not a model (the browser as a controller). */
const TOOL_IDS = new Set(['web-midi']);

// ------------------------------------------------------------------ reading a page
const ATTR = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`)); return m ? m[1] : null; };
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, 'g')) || [];
const metaOf = (html, key) => {
  for (const t of tags(html, 'meta')) if (ATTR(t, 'name') === key || ATTR(t, 'property') === key) return ATTR(t, 'content');
  return null;
};
const decode = (s) => String(s).replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
/** The part of the page between <main> and </main>: what a visitor reads, without the shared top bar and footer. */
const mainOf = (html) => { const a = html.indexOf('<main'), b = html.lastIndexOf('</main>'); return a >= 0 && b > a ? html.slice(a, b) : html; };
/** One section by id, up to the next <section or </main>. */
export function sectionOf(html, id) {
  const m = html.match(new RegExp(`<section\\b[^>]*\\sid="${id}"[^>]*>`));
  if (!m) return null;
  const from = m.index + m[0].length;
  const rest = html.slice(from);
  const end = rest.search(/<section\b|<\/main>/);
  return end < 0 ? rest : rest.slice(0, end);
}
/** Visible text: tags, scripts, styles and code blocks out. */
const textOf = (html) => decode(html.replace(/<(script|style|pre|code|svg|template)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');

function ldTypes(html) {
  const types = new Set();
  let ok = true, any = false;
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    any = true;
    try {
      const walk = (o) => {
        if (Array.isArray(o)) return o.forEach(walk);
        if (!o || typeof o !== 'object') return;
        for (const t of [].concat(o['@type'] || [])) types.add(t);
        Object.values(o).forEach(walk);
      };
      walk(JSON.parse(m[1]));
    } catch { ok = false; }
  }
  return { types, ok: any && ok };
}

/** Everything the rules read about one built page. */
export function readPage(entry, lang, html) {
  const typeTag = tags(html, 'meta').find((t) => ATTR(t, 'name') === 'oav-page-type');
  const pageType = typeTag ? ATTR(typeTag, 'content') : null;
  const pageId = typeTag ? ATTR(typeTag, 'data-oav-id') : null;
  let kind = KIND_OF[pageType] || 'doc';
  if (pageType === 'controller' && TOOL_IDS.has(pageId)) kind = 'doc';
  const main = mainOf(html);
  const ld = ldTypes(html);
  const links = (tags(main, 'a').map((t) => ATTR(t, 'href')).filter(Boolean)).map(decode);
  return {
    entry, lang, html, main, pageType, pageId, kind,
    path: (lang === 'zh' ? 'zh/' : '') + entry.path,
    url: urlOf(entry, lang),
    title: decode((html.match(/<title>([^<]*)<\/title>/) || [])[1] || '').trim(),
    description: decode(metaOf(html, 'description') || ''),
    htmlLang: (html.match(/<html\b[^>]*\slang="([^"]*)"/) || [])[1] || '',
    ld,
    links,
    ids: new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])),
    meta: (k) => metaOf(html, k),
    text: () => textOf(main),
  };
}

const local = (href) => href && !/^(https?:|mailto:|#|javascript:)/.test(href);
const externalSource = (href) => /^https?:\/\//.test(href) && !/^https?:\/\/(www\.)?openaudiovisual\.com|github\.com\/frank890417\//.test(href);
/** How wide a line is in a search result: a CJK character takes about two Latin ones. */
export const width = (s) => [...s].reduce((w, ch) => w + (/[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF\u3000-\u303F]/.test(ch) ? 2 : 1), 0);
const sizeOk = (s, min, max) => { const w = width(s); return w >= min && w <= max; };
const generic = (p) => /^generic/.test(p.pageId || '');

// ------------------------------------------------------------------ the rules
// `en` is the one line a failing page prints. The standard (docs/design/page-standard.md) says why each one exists.
export const RULES = [
  // ── every page ─────────────────────────────────────────────
  { id: 'all.lang', level: 'must', kinds: 'all', en: '<html lang> is en on English pages and zh-Hant… on Chinese ones',
    test: (p) => (p.lang === 'zh' ? /^zh-Hant/.test(p.htmlLang) : p.htmlLang === 'en') },
  { id: 'all.title', level: 'must', kinds: 'all', en: '<title> says what the page is, 15–80 wide (a CJK character counts two)',
    test: (p) => sizeOk(p.title, 15, 80) },
  { id: 'all.title-unique', level: 'must', kinds: 'all', en: 'no other page in the same language has this <title>',
    test: (p, s) => (s.titles.get(p.lang + '\u0000' + p.title) || 0) === 1 },
  { id: 'all.description', level: 'must', kinds: 'all', en: 'meta description 70–170 wide (a CJK character counts two): the sentence a search result shows',
    test: (p) => sizeOk(p.description, 70, 170) },
  { id: 'all.canonical', level: 'must', kinds: 'all', en: 'rel=canonical is this page\'s own URL',
    test: (p) => tags(p.html, 'link').some((t) => ATTR(t, 'rel') === 'canonical' && ATTR(t, 'href') === p.url) },
  { id: 'all.hreflang', level: 'must', kinds: 'all', en: 'a page in both languages links its twin: hreflang en, zh-Hant and x-default',
    test: (p) => {
      if (!(p.entry.langs.includes('en') && p.entry.langs.includes('zh'))) return null;
      const hl = new Set(tags(p.html, 'link').filter((t) => ATTR(t, 'rel') === 'alternate').map((t) => ATTR(t, 'hreflang')));
      return hl.has('en') && hl.has('zh-Hant') && hl.has('x-default');
    } },
  { id: 'all.h1', level: 'must', kinds: 'all', en: 'exactly one <h1>',
    test: (p) => (p.html.match(/<h1[\s>]/g) || []).length === 1 },
  { id: 'all.social', level: 'must', kinds: 'all', en: 'og:title, og:description, og:image, og:url and twitter:card',
    test: (p) => ['og:title', 'og:description', 'og:image', 'og:url', 'twitter:card'].every((k) => p.meta(k)) },
  { id: 'all.ld', level: 'must', kinds: 'all', en: 'JSON-LD that parses',
    test: (p) => p.ld.ok },
  { id: 'all.breadcrumb', level: 'must', kinds: 'all', en: 'a BreadcrumbList in the JSON-LD (every page but the home page)',
    test: (p) => (p.pageType === 'home' ? null : p.ld.types.has('BreadcrumbList')) },
  { id: 'all.page-type', level: 'must', kinds: 'all', en: '<meta name="oav-page-type"> (the analytics and this checker read it)',
    test: (p) => !!p.pageType },
  { id: 'all.frame', level: 'must', kinds: 'all', en: 'the site frame: assets/home/home.css first, the top bar (header.top), main#main, the footer (footer.foot)',
    test: (p) => {
      if (p.pageType === 'example') return null;   // an example page is the work itself: its own stage and console
      const css = tags(p.html, 'link').filter((t) => ATTR(t, 'rel') === 'stylesheet').map((t) => ATTR(t, 'href'));
      return /assets\/home\/home\.css/.test(css[0] || '') && /<header class="top"/.test(p.html) && /<main id="main"/.test(p.html) && /<footer class="foot"/.test(p.html);
    } },
  { id: 'all.dark', level: 'must', kinds: 'all', en: 'theme-color #0b0b0c and color-scheme dark (the browser chrome matches the ink)',
    test: (p) => p.meta('theme-color') === '#0b0b0c' && p.meta('color-scheme') === 'dark' },
  { id: 'all.og-own', level: 'should', kinds: 'all', en: 'a social card of its own (og:image is not the site-wide assets/home/og.png)',
    test: (p) => (p.pageType === 'home' ? null : !!p.meta('og:image') && p.meta('og:image') !== DEFAULT_OG) },
  { id: 'all.next-step', level: 'should', kinds: 'all', en: 'a "where next": the #next-step section or a link to the next page (rel=next), so a reader who arrived from search keeps going',
    test: (p) => (p.pageType === 'home' ? null : p.ids.has('next-step') || /class="[^"]*\bnext-step\b/.test(p.main) || /\srel="next"/.test(p.main)) },
  { id: 'all.links', level: 'should', kinds: 'all', en: 'at least 8 links to other pages of the site inside <main>',
    test: (p) => new Set(p.links.filter(local).map((h) => h.split('#')[0]).filter(Boolean)).size >= 8 },
  { id: 'never.third-party', level: 'never', kinds: 'all', en: 'a script or stylesheet from another host (fonts and code are self-hosted: zero dependencies)',
    test: (p) => p.pageType !== 'example' && [...tags(p.html, 'script').map((t) => ATTR(t, 'src')), ...tags(p.html, 'link').filter((t) => ATTR(t, 'rel') === 'stylesheet').map((t) => ATTR(t, 'href'))]
      .some((u) => u && /^(https?:)?\/\//.test(u) && !/^https:\/\/openaudiovisual\.com\//.test(u)) },
  { id: 'never.inline-color', level: 'never', kinds: 'all', en: 'a colour written in a style attribute in the page text (colours come from the tokens in home.css)',
    test: (p) => /<(?!svg|rect|circle|path|g|text|line|polygon|ellipse|stop)[a-z][^>]*\sstyle="[^"]*(#[0-9a-fA-F]{3,8}\b|rgba?\()/.test(p.main.replace(/<svg\b[\s\S]*?<\/svg>/g, '')) },
  { id: 'never.img-alt', level: 'never', kinds: 'all', en: 'an <img> without alt',
    test: (p) => tags(p.html, 'img').some((t) => ATTR(t, 'alt') === null) },
  { id: 'never.zh-punct', level: 'never', kinds: 'all', en: 'a full-width semicolon ； or a dash —— in Chinese text (use 。 or ，)',
    test: (p) => (p.lang !== 'zh' ? null : /；|——/.test(p.text())) },

  // ── model pages: one controller, device or fixture ─────────
  { id: 'model.preview', level: 'must', kinds: 'model', en: 'the unit is on the page and answers: a playable faceplate, or a simulator',
    test: (p) => (p.pageType === 'controller' ? /<oav-controller\b/.test(sectionOf(p.html, 'play') || '')
      : p.pageType === 'fixture' ? p.ids.has('try') : null) },
  { id: 'model.map', level: 'must', kinds: 'model', en: 'the full message table: every control (or channel) and what it sends',
    test: (p) => (p.pageType === 'controller' ? /<table\b/.test(sectionOf(p.html, 'midi-map') || '')
      : p.pageType === 'fixture' ? /<table\b/.test(sectionOf(p.html, 'channels') || '') : null) },
  { id: 'model.send-midi', level: 'must', kinds: 'model', en: 'Send MIDI: the page plays the unit into TouchDesigner or a DAW through a virtual cable (#send-midi)',
    test: (p) => (p.pageType === 'controller' ? p.ids.has('send-midi') : null) },
  { id: 'model.embed', level: 'must', kinds: 'model', en: 'embed it: the <oav-controller> line and the /embed/controller/ iframe',
    test: (p) => (p.pageType === 'controller' ? /&lt;oav-controller/.test(p.html) && /embed\/controller\//.test(p.html) : null) },
  { id: 'model.code', level: 'must', kinds: 'model', en: 'code that uses it: p5.js (and TouchDesigner) for a controller, the page\'s own API for a device',
    test: (p) => (p.pageType === 'controller' ? p.ids.has('p5') && /TouchDesigner/.test(p.html) : p.ids.has('use')) },
  { id: 'model.sources', level: 'must', kinds: 'model', en: 'where the numbers come from: at least one source outside this project, linked',
    test: (p) => (generic(p) ? null : p.links.some(externalSource)) },
  { id: 'model.data', level: 'must', kinds: 'model', en: 'the data itself is one click away (the JSON profile or record)',
    test: (p) => tags(p.html, 'link').some((t) => ATTR(t, 'rel') === 'alternate' && ATTR(t, 'type') === 'application/json') || /\.json"/.test(p.main) },
  { id: 'model.product-ld', level: 'must', kinds: 'model', en: 'JSON-LD names the unit (Product, or Thing for a part) and its data (Dataset)',
    test: (p) => p.ld.types.has('Dataset') && (p.ld.types.has('Product') || p.ld.types.has('Thing') || generic(p)) },
  { id: 'model.related', level: 'must', kinds: 'model', en: 'related units: at least three links (#related)',
    test: (p) => { const s = sectionOf(p.html, 'related'); return !!s && (s.match(/<a\b/g) || []).length >= 3; } },
  { id: 'model.report', level: 'must', kinds: 'model', en: 'a way to say the data is wrong (#report)',
    test: (p) => p.ids.has('report') },
  { id: 'model.connect', level: 'should', kinds: 'model', en: 'how it plugs in: cable, driver, what the computer sees (#connect)',
    test: (p) => (p.pageType === 'fixture' ? null : p.ids.has('connect') || p.ids.has('pins')) },
  { id: 'model.hardware', level: 'should', kinds: 'model', en: 'hardware facts with a manufacturer source and a date (data-hw="cited")',
    test: (p) => (p.pageType === 'controller' ? /data-hw="cited"/.test(p.html) : p.pageType === 'device' ? p.ids.has('facts') : null) },
  { id: 'model.no-hardware', level: 'should', kinds: 'model', en: 'a way in without the hardware: a link to /controllers/web-midi/',
    test: (p) => (p.pageType === 'controller' ? p.links.some((h) => /controllers\/web-midi\//.test(h)) : null) },

  // ── collection pages: an overview, a gallery, an index ─────
  { id: 'collection.ld', level: 'must', kinds: 'collection', en: 'JSON-LD: a CollectionPage with an ItemList (the home page: a WebSite)',
    test: (p) => (p.pageType === 'home' ? p.ld.types.has('WebSite') : p.ld.types.has('CollectionPage') || p.ld.types.has('ItemList')) },
  { id: 'collection.children', level: 'must', kinds: 'collection', en: 'it links every page it collects (the register in tools/site/pages.mjs says which)',
    test: (p, s) => {
      const kids = s.childrenOf(p);
      if (!kids) return null;
      const here = new Set(p.links.filter(local).map((h) => path.posix.normalize(path.posix.join(path.posix.dirname('/' + p.path + 'x'), h.split('#')[0])).replace(/index\.html$/, '')));
      return kids.every((k) => here.has('/' + k));
    } },
  { id: 'collection.find', level: 'should', kinds: 'collection', en: 'a list longer than twelve can be narrowed: a filter, a search field or grouped headings',
    test: (p, s) => {
      const kids = s.childrenOf(p);
      if (!kids || kids.length <= 12) return null;
      return /<input\b[^>]*type="search"|data-filter|class="[^"]*\b(chips?|filters?|switch)\b/.test(p.main) || (p.main.match(/<h2\b/g) || []).length >= 3;
    } },
  { id: 'collection.preview', level: 'should', kinds: 'collection', en: 'each item shows itself: a picture, a faceplate or a live preview next to its name',
    test: (p) => (['controllers_index', 'devices_index', 'examples_index', 'made_with'].includes(p.pageType) ? /<(img|svg|oav-controller)\b/.test(p.main) : null) },

  // ── doc pages: a concept, a chapter, a name, an example, a tool ──
  { id: 'doc.ld', level: 'must', kinds: 'doc', en: 'JSON-LD says what it is: TechArticle, Article, SoftwareSourceCode, WebApplication or WebPage',
    test: (p) => ['TechArticle', 'Article', 'SoftwareSourceCode', 'WebApplication', 'SoftwareApplication', 'WebPage', 'CreativeWork'].some((t) => p.ld.types.has(t)) },
  { id: 'doc.copy', level: 'should', kinds: 'doc', en: 'code a reader will paste has a copy button',
    test: (p) => { const n = (p.main.match(/<pre\b/g) || []).length; if (!n) return null; return /class="[^"]*\bcopy\b|class="[^"]*-copy\b|data-copy/.test(p.main); } },
  { id: 'doc.toc', level: 'should', kinds: 'doc', en: 'a page with four or more sections has contents: links to its own #anchors',
    test: (p) => { if ((p.main.match(/<h2\b/g) || []).length < 4) return null; return (p.html.match(/href="#[^"]+"/g) || []).length >= 4; } },
  { id: 'doc.try', level: 'should', kinds: 'doc', en: 'something to try on the page: a runnable example, a live control or an embedded work',
    test: (p) => /<(oav-controller|iframe|canvas|button|input|select)\b|data-run|class="[^"]*\brun\b/.test(p.main) },
  { id: 'doc.source', level: 'should', kinds: 'doc', en: 'a link to its source on GitHub (to read, fix or fork)',
    test: (p) => p.links.some((h) => /github\.com\/frank890417\/open-audiovisual/.test(h)) },
];

// ------------------------------------------------------------------ the site
/** Every registered page in every language it has, read once. */
export function loadSite(root = ROOT) {
  const reg = registry();
  const pages = [];
  for (const entry of reg) for (const lang of entry.langs) {
    const file = path.join(root, fileOf(entry, lang));
    if (!fs.existsSync(file)) continue;
    pages.push(readPage(entry, lang, fs.readFileSync(file, 'utf8')));
  }
  const titles = new Map();
  for (const p of pages) titles.set(p.lang + '\u0000' + p.title, (titles.get(p.lang + '\u0000' + p.title) || 0) + 1);
  // what a collection page collects: the register's groups (pages outside the group, like the home page, collect nothing checkable)
  const COLLECTS = { controllers_index: (e) => e.group === 'controllers' && e.id !== 'controllers' && e.id !== 'controllers/verify' && e.id !== 'controllers/web-midi',
    devices_index: (e) => e.group === 'device-pages', examples_index: (e) => e.group === 'examples', docs: (e) => e.group === 'docs', reference: (e) => e.group === 'reference' };
  const childrenOf = (p) => {
    const f = COLLECTS[p.pageType];
    if (!f) return null;
    return reg.filter((e) => f(e) && e.langs.includes(p.lang)).map((e) => (p.lang === 'zh' ? 'zh/' : '') + e.path);
  };
  return { pages, titles, childrenOf };
}

/**
 * One page against every rule that applies: { score, must, failed: [ids], never: [ids] }.
 * Score = 70 × (musts passed / musts that apply) + 30 × (shoulds passed / shoulds that apply) − 10 per `never`.
 * So 70 means "finished to the minimum", and the last 30 are how far it went beyond; a page with no `should` that applies
 * gets the 30 for free (nothing more was asked of it).
 */
export function scorePage(p, site) {
  const n = { must: [0, 0], should: [0, 0] };
  const failed = [], never = [];
  for (const r of RULES) {
    if (r.kinds !== 'all' && r.kinds !== p.kind) continue;
    const v = r.test(p, site);
    if (v === null || v === undefined) continue;
    if (r.level === 'never') { if (v) never.push(r.id); continue; }
    n[r.level][1]++;
    if (v) n[r.level][0]++;
    else failed.push(r.id);
  }
  const part = ([a, b], w) => (b ? (w * a) / b : w);
  const score = Math.max(0, Math.round(part(n.must, 70) + part(n.should, 30)) - 10 * never.length);
  return { path: p.path, kind: p.kind, type: p.pageType, score, must: n.must[0] === n.must[1], failed, never };
}

export function scoreSite(site = loadSite()) {
  return site.pages.map((p) => scorePage(p, site));
}
