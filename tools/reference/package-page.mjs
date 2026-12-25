// The exports of one package, one page: /docs/reference/openav-<package>/ and /zh/docs/reference/openav-<package>/
// (tools/build-reference.mjs writes them; tools/reference/slug.mjs says where). The full entries /docs/reference/ carried until it
// became the index of every name: same cards, same anchors, so /docs/reference/#parseMidi arrives at openav-midi/#parseMidi.
//
// By category when a package spans several (@openav/midi: ports and parsing, then faceplates), the names in the side contents,
// the other packages and the examples that import this one at the end.

import { SITE, SOFTWARE_ID, esc, attr, headBasics, pageNode, breadcrumbNode, homeUrl, topBar, siteFooter, guardEmail } from '../site/chrome.mjs';
import { CATEGORIES } from './categories.mjs';
import { entryHtml, linksBelow, loaderAside, refRuntimeOf, showNameOf } from './page.mjs';
import { packageSlug } from './slug.mjs';
import { examplesUsing } from '../examples/uses.mjs';
import { usesBlock } from '../site/next-step.mjs';

const fill = (s, vars) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
/** How wide a line is in a search result: a CJK character takes about two Latin ones (the page standard counts the same way). */
const width = (s) => [...s].reduce((w, ch) => w + (/[⺀-鿿豈-﫿＀-￯　-〿]/.test(ch) ? 2 : 1), 0);

/** The page's description: how many names, and as many of them as a search result shows. A package of one or two short names uses the longer sentence. */
export function packageDescription(t, pkg, rs) {
  const say = (tpl, k) => fill(tpl, { name: pkg, n: rs.length, list: rs.slice(0, k).map(showNameOf).join(t.pkg.sep) + (k < rs.length ? '…' : '') }).replace(/…[.。]$/, '…');
  const tpl = rs.length > 1 && width(say(t.pkg.description, rs.length)) >= 70 ? t.pkg.description : t.pkg.descriptionShort;
  let k = 1;
  while (k < rs.length && width(say(tpl, k + 1)) <= 165) k++;
  return say(tpl, k);
}

/**
 * @param {object} t      reference strings (tools/reference/en.mjs | zh.mjs)
 * @param {object} home   homepage strings
 * @param {object} o      { c: pathCtx('docs/reference/openav-<package>/'), pkg: '@openav/midi', pkgs: every package, records, byKey, version, assets }
 */
export function renderPackagePage(t, home, { c, pkg, pkgs, records, byKey, version, assets }) {
  const L = c.locale;
  const mine = records.filter((r) => r.pkg === pkg);
  const vars = { name: pkg, n: mine.length };
  const title = fill(t.pkg.title, vars);
  const description = packageDescription(t, pkg, mine);
  const index = SITE + (L === 'zh' ? 'zh/' : '') + 'docs/reference/';
  const { hrefOf, lk } = linksBelow(records, (x) => x.pkg === pkg);
  const cats = CATEGORIES.map((cat) => ({ cat, rs: mine.filter((r) => r.category === cat.id) })).filter((x) => x.rs.length);
  const dir = pkg.replace(/^@openav\//, '');
  const handbook = c.to('docs', `#packages-openav-${dir}`);

  const ld = [
    pageNode(c, home, {
      type: 'TechArticle', '@id': c.self + '#article', headline: pkg, name: title, description, version,
      license: 'https://opensource.org/licenses/MIT', about: { '@id': SOFTWARE_ID }, articleSection: cats.map((x) => x.cat[L]),
      breadcrumb: { '@id': c.self + '#breadcrumb' },
    }),
    breadcrumbNode(c, [['open-audiovisual', homeUrl(c)], [home.ui.nav.docs, SITE + (L === 'zh' ? 'zh/' : '') + 'docs/'], [t.eyebrow, index], [pkg, c.self]]),
  ];

  // the side contents: this package's names, by category
  const toc = `<nav class="toc" aria-label="${attr(t.tocLabel)}">
      <p class="toc-title">${esc(pkg)}</p>
      <p class="toc-ref"><a href="../">${esc(t.name.all)}</a></p>
      <ol class="toc-chapters toc-names">
        ${cats.map(({ cat, rs }) => `<li class="toc-ch is-here" data-ch="cat-${cat.id}"><a href="#cat-${cat.id}"><span class="t">${esc(cat[L])}</span></a>
          <ol class="toc-secs">
            ${rs.map((r) => `<li><a href="#${attr(r.id)}"><code>${esc(showNameOf(r))}</code></a></li>`).join('\n            ')}
          </ol>
        </li>`).join('\n        ')}
      </ol>
    </nav>`;

  const sections = cats.map(({ cat, rs }) => `<section class="chapter ref-cat" data-chapter="cat-${cat.id}" aria-labelledby="cat-${cat.id}">
<h2 id="cat-${cat.id}">${esc(cat[L])}<a class="anchor" href="#cat-${cat.id}" aria-label="${attr(t.anchorLabel)}">#</a></h2>
${rs.map((r) => entryHtml(r, L, t, byKey, { lk, relHref: (x) => hrefOf(x) })).join('\n')}
</section>`).join('\n\n');

  const hasSketch = mine.some((r) => r.entry && (r.entry.examples || []).some((x) => x.run === 'sketch'));
  const runtime = { copy: t.copy, copied: t.copied, linkCopied: t.linkCopied, tocButton: t.tocButton, tocClose: t.tocClose };

  return guardEmail(`<!DOCTYPE html>
<html lang="${home.htmlLang}">
<head>
${headBasics(home, c, { title, description, ogType: 'article', ld, pageType: 'reference_name', pageId: packageSlug(pkg) })}
<link rel="stylesheet" href="${c.root}assets/docs/docs.css?v=${assets.docsCss}">
<link rel="stylesheet" href="${c.root}assets/reference/reference.css?v=${assets.css}">
<script>document.documentElement.classList.add('js')</script>
</head>
<body class="docs-page ref-page ref-package-page">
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
      <p class="eyebrow"><a href="../">${esc(t.pkg.eyebrow)}</a></p>
      <h1>${esc(pkg)}</h1>
      <p class="docs-lede">${esc(fill(t.pkg.lede, vars))}</p>
      <p class="docs-note"><a href="${attr(handbook)}">${esc(fill(t.pkg.handbook, vars))} →</a></p>
    </header>
${hasSketch ? loaderAside(t) : ''}
${sections}

    <div class="ref-sec ref-packages"><h2 id="packages">${esc(t.pkg.others)}</h2>
      <p>${pkgs.filter((p) => p !== pkg).map((p) => `<a href="../${packageSlug(p)}/"><code>${esc(p)}</code></a>`).join(' ')}</p></div>

    ${usesBlock({ c, locale: L, home, title: fill(t.pkg.uses, vars), groups: [{ label: pkg, examples: examplesUsing({ packages: [dir] }) }] })}

    <p class="docs-end"><a href="#top">↑ ${esc(t.backToTop)}</a> · <a href="../">${esc(t.name.all)}</a></p>
  </main>
</div>

${siteFooter(home, c)}

<p class="docs-toast" role="status" aria-live="polite"></p>
<script type="application/json" id="oav-docs-i18n">${json(runtime)}</script>
<script type="application/json" id="oav-ref">${json(refRuntimeOf(t, c))}</script>
<script type="module" src="${c.root}assets/docs/docs.js?v=${assets.docsJs}"></script>
<script type="module" src="${c.root}assets/reference/reference.js?v=${assets.js}"></script>
</body>
</html>
`);
}
