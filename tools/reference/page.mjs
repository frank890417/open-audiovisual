// The reference page template — one structure, rendered once per language by tools/build-reference.mjs.
// The records arrive merged (tools/reference/model.mjs): what the code says plus what a person wrote.
//
// The one page is the index of every name: one line each (rowHtml), its name linked to where its full entry is. An oav-p5 name
// has a page of its own (tools/reference/name-page.mjs, /docs/reference/<slug>/); the exports of a package share one
// (tools/reference/package-page.mjs, /docs/reference/openav-<package>/#<id>). The full entries used to be here: 3.1 MB of HTML,
// the heaviest page of the site. Every #name that ever pointed at this page still arrives: the row keeps the id, and HASH_JUMP
// sends the reader on to the entry.
//
// Static HTML on purpose: crawlers and AI agents read every name without JavaScript. assets/reference/reference.js adds
// the search box (and, on the entries' pages, the live examples and the copy buttons); assets/docs/docs.js (the
// handbook's) adds the categories drawer, scroll-spy and copy-link on anchors, because this page is built on the same frame.

import { SITE, BLOB, SOFTWARE_ID, esc, attr, headBasics, pageNode, breadcrumbNode, homeUrl, topBar, siteFooter, guardEmail } from '../site/chrome.mjs';
import { ogImageOf } from '../site/og.mjs';
import { inline, highlight } from '../docs/markdown.mjs';
import { CATEGORIES } from './categories.mjs';
import { LOADER, P5, parseParams, signatureOf } from './model.mjs';
import { examplesUsing } from '../examples/uses.mjs';
import { usesBlock } from '../site/next-step.mjs';
import { entryPath, packageSlug, namePages, packagePages, NAME_BASE } from './slug.mjs';

const fill = (s, vars) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
export const P5_VERSIONS = ['1.11.11', '2.3.4'];

const link = { resolveLink: (h) => h };
/** Paragraphs separated by a blank line, and ```lang fences as code blocks: all the markup an entry's text may use (plus `code`, **bold**, [links](#id)). */
export function para(text, lk = link) {
  const parts = String(text).split(/```(\w*)\n([\s\S]*?)```/);
  let out = '';
  for (let i = 0; i < parts.length; i += 3) {
    for (const p of parts[i].split(/\n{2,}/)) if (p.trim()) out += `<p>${inline(p.trim(), lk)}</p>`;
    if (i + 1 < parts.length) {
      const lang = parts[i + 1] || 'js';
      out += `<div class="term" data-lang="${attr(lang)}"><div class="term-bar"><span>${esc(lang)}</span></div><pre><code class="language-${attr(lang)}">${highlight(parts[i + 2].replace(/\n+$/, ''), lang)}</code></pre></div>`;
    }
  }
  return out;
}

function valueHtml(r, e, L, t, lk = link) {
  const v = e.value;
  if (!v) return '';
  const rows = [];
  rows.push(`<div><dt>${esc(t.sec.type)}</dt><dd><code>${esc(v.type)}</code></dd></div>`);
  if (v.range) rows.push(`<div><dt>${L === 'zh' ? '範圍' : 'Range'}</dt><dd><code>${esc(v.range)}</code></dd></div>`);
  if (v.options) rows.push(`<div><dt>${L === 'zh' ? '可用的值' : 'Values'}</dt><dd><code>${esc(v.options)}</code></dd></div>`);
  if (v.default !== undefined) rows.push(`<div><dt>${esc(t.default)}</dt><dd><code>${esc(v.default)}</code></dd></div>`);
  return `<dl class="ref-value">${rows.join('')}</dl>${v[L] ? para(v[L], lk) : ''}`;
}

function paramsHtml(r, e, L, t, lk = link) {
  const list = e.params || [];
  if (!list.length) return '';
  const declared = r.item.params !== undefined ? parseParams(r.item.params) : [];
  const rows = list.map((p, i) => {
    const d = declared[i] && declared[i].name === p.name ? declared[i] : null;
    const optional = p.optional !== undefined ? p.optional : d ? d.optional : false;
    const def = p.default !== undefined ? p.default : d ? d.default : undefined;
    const bits = [];
    if (optional) bits.push(`<span class="ref-tag">${esc(t.optional)}</span>`);
    if (def !== undefined && def !== null) bits.push(`<span class="ref-tag">${esc(t.default)} <code>${esc(def)}</code></span>`);
    if (p.viaArguments) bits.push(`<span class="ref-tag">${esc(t.viaArguments)}</span>`);
    return `<tr><td><code>${esc(p.name)}</code></td><td>${p.type ? `<code>${esc(p.type)}</code>` : ''}</td><td>${inline(p[L], lk)} ${bits.join(' ')}</td></tr>`;
  });
  return `<div class="ref-sec"><h4>${esc(t.sec.params)}</h4><div class="table-wrap"><table><thead><tr><th>${esc(t.cols.name)}</th><th>${esc(t.cols.type)}</th><th>${esc(t.cols.description)}</th></tr></thead><tbody>${rows.join('')}</tbody></table></div></div>`;
}

function membersHtml(r, e, L, t, lk = link) {
  const ms = r.item.members || [];
  if (!ms.length) return '';
  const authored = e && e.members ? e.members : {};
  const rows = ms.map((m) => {
    const sig = m.sig !== undefined && m.member.includes('method') ? `(${m.sig})` : '';
    const d = authored[m.name] ? authored[m.name][L] : (L === 'en' ? m.doc : '');
    return `<tr><td><a href="${attr(`${BLOB}${r.source.file}#L${m.line}`)}"><code>${esc(m.name)}${esc(sig)}</code></a></td><td><span class="ref-tag">${esc(m.member)}</span></td><td>${d ? inline(d, lk) : ''}</td></tr>`;
  });
  return `<div class="ref-sec"><h4>${esc(t.sec.members)}</h4><div class="table-wrap"><table><thead><tr><th>${esc(t.cols.name)}</th><th></th><th>${esc(t.cols.description)}</th></tr></thead><tbody>${rows.join('')}</tbody></table></div></div>`;
}

function examplesHtml(r, e, L, t, lk = link) {
  const list = e.examples || [];
  if (!list.length) return '';
  const items = list.map((ex, i) => {
    const run = ex.run || (r.ns === P5 ? 'sketch' : 'module');
    const lang = ex.lang || 'js';
    const tools = [];
    if (run === 'sketch') tools.push(`<button type="button" class="ref-run" hidden>${esc(t.ex.run)}</button>`, `<button type="button" class="ref-stop" hidden>${esc(t.ex.stop)}</button>`, `<button type="button" class="ref-reset" hidden>${esc(t.ex.reset)}</button>`);
    tools.push(`<button type="button" class="ref-copy" hidden title="${attr(run === 'sketch' ? t.ex.copyTitle : t.ex.copy)}">${esc(t.ex.copy)}</button>`);
    if (run === 'sketch') tools.push(`<a class="ref-op" href="https://openprocessing.org/sketch/create" target="_blank" rel="noopener">${esc(t.ex.open)}</a>`);
    const mic = ex.needs === 'mic' ? ` <span class="ref-tag">${esc(t.ex.needsMic)}</span>` : '';
    const note = run === 'static' || run === 'module' ? `<span class="ref-tag" title="${attr(t.ex.notRun)}">${esc(run === 'module' ? 'module' : 'static')}</span> ` : '';
    return `<figure class="ref-ex" data-run="${run}"${ex.needs ? ` data-needs="${attr(ex.needs)}"` : ''}>
<div class="term" data-lang="${lang}"><div class="term-bar"><span>${esc(lang)}</span><span class="ref-ex-tools">${tools.join('')}</span></div><pre><code class="language-${lang}">${highlight(ex.code.replace(/\n+$/, ''), lang)}</code></pre></div>
<figcaption>${note}${inline(ex.caption[L], lk)}${mic}</figcaption>
<div class="ref-live" hidden></div>
</figure>`;
  });
  return `<div class="ref-sec"><h4>${esc(t.sec.examples)}</h4>${items.join('\n')}</div>`;
}

/** How a name is shown: knob1, startMic(), and the loading options by their name (scope, which is also a function's name). */
export const showNameOf = (r) => (r.kind === 'function' || r.kind === 'event' ? `${r.name}()` : r.name.replace(/^option:/, ''));
/** Does this record have a page of its own (/docs/reference/<slug>/)? Every oav-p5 name with an entry. */
export const hasPage = (r) => r.ns === P5 && !!r.entry;

/**
 * One entry card.
 *   mode     'full' (a card among others: a package export on its package's page) or 'page' (the name's own page: the heading
 *            is the page's h1)
 *   lk       how links in the entry's text resolve (a name's page sits one level down: [x](#micLevel) is ../mic-level/ there)
 *   relHref  where a related name links (default: its card on this page)
 */
export function entryHtml(r, L, t, byKey, { mode = 'full', lk = link, relHref = (x) => `#${x.id}` } = {}) {
  const e = r.entry;
  const kindLabel = t.kinds[r.kind] || r.kind;
  const showName = showNameOf(r);
  const sig = signatureOf(r);
  const aliases = r.covers.filter((c) => c !== r.key);
  const attrs = `data-name="${attr(r.key.replace(/^option:/, ''))}" data-kind="${r.kind}" data-pkg="${attr(r.pkg)}" data-cat="${r.category}"`;
  const hTag = mode === 'page' ? 'h1' : 'h3';
  const head = `<header class="ref-head"><${hTag} id="${attr(r.id)}"><code>${esc(showName)}</code><a class="anchor" href="#${attr(r.id)}" aria-label="${attr(t.anchorLabel)}">#</a></${hTag}>
<span class="ref-badges"><span class="badge badge-kind" data-kind="${r.kind}" title="${attr(t.kindHelp[r.kind] || '')}">${esc(kindLabel)}</span><span class="badge badge-pkg">${esc(r.pkg)}</span></span></header>`;
  const aliasAnchors = r.aliasIds.map((id) => `<span id="${attr(id)}" class="ref-alias-anchor"></span>`).join('');
  const sigHtml = `<pre class="ref-sig"><code>${highlight(sig, 'js')}</code></pre>`;
  const alsoHtml = aliases.length ? `<p class="ref-also">${esc(t.sec.also)}: ${aliases.map((a) => `<code>${esc(a.replace(/^option:/, ''))}</code>`).join(' ')}</p>` : '';
  const sourceHtml = `<p class="ref-source">${r.import ? `<code class="ref-import">${esc(r.import)}</code> ` : ''}${r.item.alsoFrom && r.item.alsoFrom.length ? `<span class="ref-tag">${esc(t.sec.alsoFrom)} ${esc(r.item.alsoFrom.join(', '))}</span> ` : ''}<a href="${attr(r.source.url)}">${esc(fill(t.sourceLine, { file: r.source.file, line: r.source.line }))}</a></p>`;
  if (!e) {
    return `<article class="ref ref-stub" ${attrs}>${aliasAnchors}${head}${sigHtml}${alsoHtml}<p class="ref-nodoc">${esc(t.noDoc)}</p>${r.item.doc && L === 'en' ? `<p class="ref-srcdoc">${esc(r.item.doc)}</p>` : ''}${membersHtml(r, null, L, t)}${sourceHtml}</article>`;
  }
  const related = (e.related || []).map((k) => byKey.get(k)).filter(Boolean);
  const relHtml = related.length ? `<div class="ref-sec ref-rel"><h4>${esc(t.sec.related)}</h4><ul>${related.map((x) => `<li><a href="${attr(relHref(x))}"><code>${esc(x.name.replace(/^option:/, ''))}${x.kind === 'function' || x.kind === 'event' ? '()' : ''}</code></a> <span>${x.entry ? inline(x.entry.summary[L], lk) : ''}</span></li>`).join('')}</ul></div>` : '';
  const needs = e.needs ? `<div class="callout callout-tip"><p class="callout-title">${esc(r.kind === 'function' || r.kind === 'class' ? t.sec.needsFn : t.sec.needs)}</p>${para(e.needs[L], lk)}</div>` : '';
  const notes = (e.notes || []).length ? `<div class="ref-sec"><h4>${esc(t.sec.notes)}</h4><ul>${e.notes.map((n) => `<li>${inline(n[L], lk)}</li>`).join('')}</ul></div>` : '';
  const returns = e.returns ? `<div class="ref-sec"><h4>${esc(t.sec.returns)}</h4><p>${e.returns.type ? `<code>${esc(e.returns.type)}</code> ` : ''}${inline(e.returns[L], lk)}</p></div>` : '';
  const tbd = (e.tbd || []).length ? `<div class="callout callout-warning"><p class="callout-title">${esc(t.sec.tbd)}</p>${e.tbd.map((x) => para(x[L], lk)).join('')}</div>` : '';
  return `<article class="ref${mode === 'page' ? ' ref-own' : ''}" ${attrs}>${aliasAnchors}${head}${sigHtml}${alsoHtml}
<p class="ref-summary">${inline(e.summary[L], lk)}</p>
<div class="ref-body">${(e.description || []).map((d) => para(d[L], lk)).join('')}</div>
${valueHtml(r, e, L, t, lk)}${needs}${paramsHtml(r, e, L, t, lk)}${returns}${membersHtml(r, e, L, t, lk)}${notes}${examplesHtml(r, e, L, t, lk)}${tbd}${relHtml}${sourceHtml}</article>`;
}

/**
 * How links resolve on a page one level below the index (a name's page, a package's page): in an entry's text ([x](#micLevel)) and
 * in "related". `isHere(record)`: is that record's entry on this page (then #id is enough)?
 */
export function linksBelow(records, isHere) {
  const owner = new Map();
  for (const x of records) for (const id of [x.id, ...x.aliasIds]) owner.set(id, x);
  const hrefOf = (x, anchor = x.id) => (isHere(x) ? '#' + anchor : '../' + entryPath(x.id, x.pkg, anchor));
  return {
    hrefOf,
    lk: { resolveLink: (h) => { const x = h && h.startsWith('#') && owner.get(h.slice(1)); return x ? hrefOf(x, h.slice(1)) : h && h.startsWith('#') ? '../' + h : h; } },
  };
}

/**
 * One name on the index: the name linked to its entry, what kind of thing it is, one line. The anchor (#micLevel) is on the row, not on
 * the heading: docs.js follows headings with an id, and the language switch would carry #micLevel along and jump off the index.
 * data-names, data-kw: what the search box matches beyond the text (aliases, both languages' keywords, a class's members).
 */
export function rowHtml(r, L, t, lk = link) {
  const e = r.entry;
  const aliases = r.covers.filter((c) => c !== r.key).map((a) => a.replace(/^option:/, ''));
  const midi = [r.key, ...aliases].filter((a) => a.startsWith('OAVp5')).map((a) => a.replace(/^OAVp5/, 'midi'));
  const names = [r.key, ...aliases, ...midi].join(' ');
  const name = r.key.replace(/^option:/, '');
  const kw = [...(e && e.keywords ? [...(e.keywords.en || []), ...(e.keywords.zh || [])] : []), ...(r.item.members || []).map((m) => m.name)].join(' ');
  const summary = e ? inline(e.summary[L], lk) : esc(t.noDoc);
  return `<article class="ref ref-row" id="${attr(r.id)}" data-name="${attr(name)}"${names !== name ? ` data-names="${attr(names)}"` : ''}${kw ? ` data-kw="${attr(kw)}"` : ''}>${r.aliasIds.map((id) => `<i id="${attr(id)}"></i>`).join('')}<h3><a href="${attr(entryPath(r.id, r.pkg))}">${esc(showNameOf(r))}</a></h3><span class="ref-kind">${esc(t.kinds[r.kind] || r.kind)}</span><p class="ref-summary">${summary}</p></article>`;
}

/** An old address, /docs/reference/#micLevel: on to the entry. Inline and right after the rows, so it does not wait for a module. */
export const HASH_JUMP = `<script>(function(){function go(){var id='';try{id=decodeURIComponent(location.hash.slice(1))}catch(e){}
var el=id&&document.getElementById(id),row=el&&el.closest('.ref-row'),a=row&&row.querySelector('h3 a');if(!a)return;
location.replace(a.href.split('#')[0]+(el===row?a.hash:'#'+id))}go();addEventListener('hashchange',go)})()</script>`;

/** "Every sketch starts with one line": the loader line with its copy button, the p5 version the live examples use, run-on-scroll
 *  (examples: false, on the index: there are none to set). */
export function loaderAside(t, { examples = true } = {}) {
  return `<aside class="ref-loader">
      <p class="ref-loader-title">${esc(t.loaderTitle)}</p>
      <div class="term" data-lang="js"><div class="term-bar"><span>js</span><button type="button" class="ref-loader-copy" hidden>${esc(t.loaderCopy)}</button></div><pre><code class="language-js">${highlight(LOADER, 'js')}</code></pre></div>
      <p class="ref-loader-body">${esc(examples ? t.loaderBody : t.loaderIndex)}</p>${examples ? `
      <label class="ref-p5v" hidden>${esc(t.p5Version)} <select></select></label>
      <label class="ref-auto" hidden><input type="checkbox"> ${esc(t.ex.auto)}</label>` : ''}
    </aside>`;
}

/** What reference.js reads from the page: the loader line, example strings, search strings, the p5 builds, where oav-p5.js is. */
export const refRuntimeOf = (t, c) => ({
  loader: LOADER, ex: t.ex, searchNone: t.searchNone, searchCount: t.searchCount, p5: { default: P5_VERSIONS[0], list: P5_VERSIONS },
  oav: c.root + 'p5/oav-p5.js', lang: c.locale,
});

/**
 * @param {object} t      strings (tools/reference/en.mjs | zh.mjs)
 * @param {object} home   homepage strings (top bar, footer, html lang)
 * @param {object} o
 * @param {object} o.c    pathCtx for the page
 * @param {object[]} o.records
 * @param {string} o.version, o.p5Version
 * @param {{css:string, js:string, docsCss:string, docsJs:string}} o.assets  cache stamps
 */
/** name or anchor id → record: what `related` may name (an anchor id, leap-startBridge, where two packages share a name). */
export function keyMap(records) {
  const byKey = new Map();
  for (const r of records) for (const k of r.covers) byKey.set(k, r);
  for (const r of records) byKey.set(r.id, r);
  return byKey;
}

export function renderReferencePage(t, home, { c, records, version, p5Version, assets, guideHref }) {
  const L = c.locale;
  const base = SITE + (L === 'zh' ? 'zh/' : '') + NAME_BASE;
  const pages = [...namePages().map((n) => ({ name: n.id, url: base + n.slug + '/' })), ...packagePages().map((p) => ({ name: p.pkg, url: base + p.slug + '/' }))];
  const anchors = new Map();
  for (const x of records) for (const id of [x.id, ...x.aliasIds]) anchors.set(id, x);
  const lk = { resolveLink: (h) => { const x = h && h.startsWith('#') && anchors.get(h.slice(1)); return x ? entryPath(x.id, x.pkg, h.slice(1)) : h; } };
  const cats = CATEGORIES.filter((cat) => records.some((r) => r.category === cat.id));
  const written = records.filter((r) => r.entry).length, waiting = records.length - written;
  const ld = [
    pageNode(c, home, {
      type: 'TechArticle', '@id': c.self + '#article', headline: t.title, name: t.meta.title, description: t.meta.description,
      version, license: 'https://opensource.org/licenses/MIT', about: { '@id': SOFTWARE_ID }, articleSection: cats.map((x) => x[L]),
      breadcrumb: { '@id': c.self + '#breadcrumb' },
    }),
    breadcrumbNode(c, [['open-audiovisual', homeUrl(c)], [home.ui.nav.docs, SITE + (L === 'zh' ? 'zh/' : '') + 'docs/'], [t.eyebrow, c.self]]),
    // the page is the index of the pages below it, one per oav-p5 name and one per package: say so, as a list
    { '@type': 'CollectionPage', '@id': c.self + '#names', url: c.self, name: t.meta.title, isPartOf: { '@id': c.self + '#article' },
      mainEntity: { '@type': 'ItemList', numberOfItems: pages.length,
        itemListElement: pages.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, url: x.url })) } },
  ];
  const runtime = {
    copy: t.copy, copied: t.copied, linkCopied: t.linkCopied, tocButton: t.tocButton, tocClose: t.tocClose,
  };
  const refRuntime = refRuntimeOf(t, c);
  const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

  const toc = `<nav class="toc" aria-label="${attr(t.tocLabel)}">
      <p class="toc-title">${esc(t.tocTitle)}</p>
      <ol class="toc-chapters">
        ${cats.map((cat) => `<li class="toc-ch" data-ch="cat-${cat.id}"><a href="#cat-${cat.id}"><span class="n">${records.filter((r) => r.category === cat.id).length}</span><span class="t">${esc(cat[L])}</span></a></li>`).join('\n        ')}
      </ol>
    </nav>`;

  const sections = cats.map((cat) => {
    const rs = records.filter((r) => r.category === cat.id);
    let lastPkg = null;
    const body = rs.map((r) => {
      const head = r.pkg === lastPkg ? '' : `<p class="ref-pkg-head">${r.ns === P5 ? esc(r.pkg) : `<a href="${packageSlug(r.pkg)}/">${esc(r.pkg)}</a>`}</p>\n`;
      lastPkg = r.pkg;
      return head + rowHtml(r, L, t, lk);
    }).join('\n');
    return `<section class="chapter ref-cat" data-chapter="cat-${cat.id}" aria-labelledby="cat-${cat.id}">
<h2 id="cat-${cat.id}">${esc(cat[L])}<a class="anchor" href="#cat-${cat.id}" aria-label="${attr(t.anchorLabel)}">#</a></h2>
<p class="ref-cat-hint">${esc(cat.hint[L])} <span class="ref-cat-n">${rs.length}</span></p>
${body}
</section>`;
  }).join('\n\n');

  const stats = fill(t.stats, { names: records.length, written }) + (waiting ? fill(t.statsWaiting, { waiting }) : '');

  // the next step: for each category, the examples whose code uses its oav-p5 names or imports its packages (tools/examples/uses.mjs)
  const groups = cats.map((cat) => {
    const rs = records.filter((r) => r.category === cat.id);
    const names = rs.filter((r) => r.ns === P5).flatMap((r) => r.covers);
    const packages = [...new Set(rs.filter((r) => r.ns !== P5).map((r) => String(r.pkg).replace(/^@openav\//, '')))];
    return { label: cat[L], examples: examplesUsing({ names, packages }) };
  });

  return guardEmail(`<!DOCTYPE html>
<html lang="${home.htmlLang}">
<head>
${headBasics(home, c, { title: t.meta.title, description: t.meta.description, ogDescription: t.meta.ogDescription, ogImage: ogImageOf('docs/reference'), ogImageAlt: t.meta.title, ogType: 'article', ld, pageType: 'reference' })}
<link rel="stylesheet" href="${c.root}assets/docs/docs.css?v=${assets.docsCss}">
<link rel="stylesheet" href="${c.root}assets/reference/reference.css?v=${assets.css}">
<script>document.documentElement.classList.add('js', 'refpage')</script>
</head>
<body class="docs-page ref-page">
${topBar(home, c)}

<div class="docs-bar">
  <button type="button" class="toc-toggle" aria-expanded="false" aria-controls="toc"><span class="toc-icon" aria-hidden="true"></span><span class="toc-toggle-label">${esc(t.tocButton)}</span></button>
  <span class="docs-bar-where" aria-hidden="true"></span>
</div>

<div class="docs-layout">
  <aside class="docs-side" id="toc">
    ${toc}
  </aside>

  <main id="main" class="docs-main">
    <header class="docs-head" id="top">
      <p class="eyebrow">${esc(t.eyebrow)}</p>
      <h1>${esc(t.title)}</h1>
      <p class="docs-lede">${esc(t.lede)}</p>
      <p class="docs-stats">${esc(stats)} · ${esc(fill(t.versions, { p5: p5Version, version }))}</p>
      <p class="docs-note"><a href="../cheatsheet/">${esc(t.cheatLink)} →</a> · ${fill(t.dataset, { json: c.root + 'docs/reference/reference.json' })} · ${fill(t.guide, { href: guideHref })}</p>
    </header>

    <div class="ref-search" role="search">
      <label class="ref-search-label" for="ref-q">${esc(t.searchLabel)}</label>
      <div class="ref-search-box">
        <input id="ref-q" type="search" autocomplete="off" spellcheck="false" placeholder="${attr(t.searchPlaceholder)}" aria-controls="ref-list">
        <kbd class="ref-search-key" aria-hidden="true">/</kbd>
        <button type="button" class="ref-search-clear" hidden>${esc(t.searchClear)}</button>
      </div>
      <p class="ref-search-status" role="status" aria-live="polite"></p>
    </div>

    ${loaderAside(t, { examples: false })}

    <div id="ref-list" class="ref-list">
${sections}
    </div>
    ${HASH_JUMP}
    <p class="ref-none" hidden></p>

    ${usesBlock({ c, locale: L, home, title: t.next.title, groups })}

    <p class="docs-end"><a href="#top">↑ ${esc(t.backToTop)}</a></p>
  </main>
</div>

${siteFooter(home, c)}

<p class="docs-toast" role="status" aria-live="polite"></p>
<script type="application/json" id="oav-docs-i18n">${json(runtime)}</script>
<script type="application/json" id="oav-ref">${json(refRuntime)}</script>
<script type="module" src="${c.root}assets/docs/docs.js?v=${assets.docsJs}"></script>
<script type="module" src="${c.root}assets/reference/reference.js?v=${assets.js}"></script>
</body>
</html>
`);
}
