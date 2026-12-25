// /controllers/web-midi/ and /zh/controllers/web-midi/: the page as a MIDI controller. Faders, knobs, an XY pad and eight pads
// (@openav/surface) send real MIDI through Web MIDI (@openav/midi's Midi engine) to a port the visitor picks: the IAC Driver on a
// Mac, loopMIDI on Windows, and from there TouchDesigner, Ableton, Resolume. Made for people with no controller at hand.
// Rendered by tools/build-controllers.mjs next to the gallery. What decides the bytes and the TouchDesigner channel names is
// assets/controllers/web-midi-map.js (pure, tests/web-midi.test.js); assets/controllers/web-midi.js joins it to the page.

import { SITE, pathCtx, headBasics, pageNode, breadcrumbNode, homeUrl, topBar, siteFooter, guardEmail, esc, attr } from '../site/chrome.mjs';
import { noMidiStrip } from './page.mjs';
import { chapterPath } from '../docs/anchors.mjs';
import { DEFAULTS, controlsOf, tdName } from '../../assets/controllers/web-midi-map.js';

export const WEB_MIDI_PATH = 'controllers/web-midi/';
export const WEB_MIDI_ID = 'web-midi';
const OG_IMAGE = SITE + 'assets/home/og.png';

export const webMidiCtx = (locale) => pathCtx(WEB_MIDI_PATH, locale, { page: 'controllers' });

/** One row per control, for the table the page starts with (the script rewrites it when the numbers change). */
export function mapRows(W, cfg = DEFAULTS) {
  const name = (c) => {
    if (c.kind === 'pad') return `${W.names.pad} ${Number(c.id.split('/')[1]) + 1}`;
    if (c.kind === 'xy-x') return W.names.xyX;
    if (c.kind === 'xy-y') return W.names.xyY;
    return `${W.names[c.kind]} ${c.kind === 'fader' ? c.id.slice(1) : Number(c.id.slice(1)) - 2}`;
  };
  return controlsOf(cfg).map((c) => {
    const msg = c.kind === 'pad' ? `${W.words.on} ${c.msg.note} · ${W.words.ch} ${c.msg.ch}` : `CC ${c.msg.cc} · ${W.words.ch} ${c.msg.ch}`;
    return `<tr><th scope="row">${esc(name(c))}</th><td><code>${esc(msg)}</code></td><td><code>${tdName(c.msg)}</code></td><td>${c.kind === 'pad' ? W.table.noteValue : W.table.ccValue}</td></tr>`;
  }).join('\n          ');
}

export function renderWebMidi(t, home, locale) {
  const W = t.webMidi, c = webMidiCtx(locale);
  const head = headBasics(home, c, {
    title: W.meta.title, description: W.meta.description, ogDescription: W.meta.description, ogImage: OG_IMAGE, ogImageAlt: W.meta.title,
    robots: 'index, follow, max-image-preview:large, max-snippet:-1', pageType: 'controller', pageId: WEB_MIDI_ID, sendBar: { [locale]: home.ui.send },
    ld: [
      breadcrumbNode(c, [[t.detail.crumbs.home, homeUrl(c)], [t.detail.crumbs.controllers, SITE + (locale === 'zh' ? 'zh/' : '') + 'controllers/'], [W.h1, c.self]]),
      pageNode(c, home, { name: W.meta.title, description: W.meta.description, image: OG_IMAGE, breadcrumb: { '@id': c.self + '#breadcrumb' } }),
    ],
  });
  const runtime = { lang: locale, s: W.run, words: W.words, names: W.names, table: W.table };
  const channels = Array.from({ length: 16 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('');
  const num = (id, label, value) => `<label class="vf-f"><span>${label}</span><input id="${id}" type="number" min="0" max="127" step="1" inputmode="numeric" value="${value}"></label>`;

  return guardEmail(`<!DOCTYPE html>
<html lang="${t.htmlLang}">
<head>
${head}
<link rel="stylesheet" href="${c.root}assets/controllers/controllers.css">
<noscript><style>.js-only { display: none !important; }</style></noscript>
</head>
<body class="page-controllers page-web-midi">
${topBar(home, c)}

<main id="main">
  ${noMidiStrip(t, c)}

  <section class="ch-hero" aria-labelledby="wm-title">
    <nav class="crumbs" aria-label="${attr(t.detail.crumbs.label)}">
      <ol>
        <li><a href="${c.to('home')}">${t.detail.crumbs.home}</a></li>
        <li><a href="${c.to('controllers')}">${t.detail.crumbs.controllers}</a></li>
        <li aria-current="page">${W.h1}</li>
      </ol>
    </nav>
    <p class="eyebrow">${W.eyebrow}</p>
    <h1 id="wm-title">${W.h1}</h1>
    <div class="vf-lede">
      <p>${W.lede}</p>
      <ol class="vf-how">
        ${W.how.map((x) => `<li>${x}</li>`).join('\n        ')}
      </ol>
    </div>
    <nav class="wm-toc" aria-label="${attr(W.toc)}">
      ${[['wm-phone', W.phone.title], ['wm-map', W.table.title], ['wm-in-td', W.td.title], ['wm-where', W.where.title]].map(([id, x]) => `<a href="#${id}">${x}</a>`).join('\n      ')}
    </nav>
    <noscript><p class="noscript">${W.noscript}</p></noscript>
  </section>

  <section class="sec wm js-only" id="wm-setup" aria-label="${attr(W.setup.label)}">
    <div class="wm-bar">
      <div class="vf-f wm-port"><span>${W.setup.port}</span>
        <div class="vf-row">
          <button type="button" class="vf-btn vf-go" id="wm-connect">${W.setup.connect}</button>
          <select id="wm-port" hidden aria-label="${attr(W.setup.port)}"></select>
        </div>
      </div>
      <label class="vf-f wm-ch"><span>${W.setup.channel}</span><select id="wm-ch">${channels}</select></label>
      <div class="vf-f wm-panic-f"><span>${W.setup.panicLabel}</span><button type="button" class="vf-btn" id="wm-panic">${W.setup.panic}</button></div>
    </div>
    <p class="vf-status" id="wm-status" role="status">${W.run.idle}</p>
    <details class="wm-more">
      <summary>${W.setup.numbers}</summary>
      <form id="wm-form" class="wm-nums">
        ${DEFAULTS.ccs.map((cc, i) => num(`wm-cc${i + 1}`, `${i < 2 ? W.names.fader + ' ' + (i + 1) : W.names.knob + ' ' + (i - 1)} · CC`, cc)).join('\n        ')}
        ${num('wm-xy1', `${W.names.xyX} · CC`, DEFAULTS.xy[0])}
        ${num('wm-xy2', `${W.names.xyY} · CC`, DEFAULTS.xy[1])}
        ${num('wm-note', W.setup.firstNote, DEFAULTS.note)}
        <button type="button" class="vf-btn vf-quiet" id="wm-reset">${W.setup.reset}</button>
      </form>
      <p class="vf-note">${W.setup.numbersNote}</p>
    </details>
  </section>

  <section class="sec wm-play js-only" aria-label="${attr(W.play.label)}">
    <div class="wm-grid">
      <div class="wm-surface" id="wm-surface"></div>
      <aside class="wm-out" aria-live="polite">
        <p class="wm-k">${W.play.sent}</p>
        <p class="wm-last" id="wm-last">–</p>
        <p class="wm-k">${W.play.td}</p>
        <p class="wm-td" id="wm-td">–</p>
        <p class="wm-k">${W.play.log}</p>
        <ol class="wm-log" id="wm-log"></ol>
      </aside>
    </div>
  </section>

  <section class="sec" id="wm-phone" aria-labelledby="wm-phone-title">
    <h2 id="wm-phone-title">${W.phone.title}</h2>
    <p class="vf-note">${W.phone.lede}</p>
    <ol class="vf-how wm-steps">
      ${W.phone.steps.map((x) => `<li>${x}</li>`).join('\n      ')}
    </ol>
    <div class="wm-phone js-only">
      <button type="button" class="vf-btn vf-go" id="wm-phone-go">${W.phone.go}</button>
      <div class="wm-join" id="wm-phone-live" hidden>
        <div class="wm-qr" id="wm-qr" role="img" aria-label="${attr(W.phone.qr)}"></div>
        <div class="wm-join-t">
          <p class="wm-k">${W.phone.open}</p>
          <p><a id="wm-phone-url" target="_blank" rel="noopener"></a></p>
          <button type="button" class="vf-btn vf-quiet" id="wm-phone-stop">${W.phone.stop}</button>
        </div>
      </div>
      <p class="vf-status" id="wm-phone-status" role="status">${W.run.phoneIdle}</p>
    </div>
    <p class="vf-note">${W.phone.note.replace('{phones}', `<a href="${c.root}${locale === 'zh' ? 'zh/' : ''}${chapterPath('phones')}#phones-phone-to-touchdesigner">${W.where.phones}</a>`)}</p>
  </section>

  <section class="sec" id="wm-map" aria-labelledby="wm-map-title">
    <h2 id="wm-map-title">${W.table.title}</h2>
    <p class="vf-note">${W.table.note}</p>
    <div class="table-scroll" tabindex="0" role="region" aria-label="${attr(W.table.title)}">
      <table>
        <thead><tr><th scope="col">${W.table.cols.control}</th><th scope="col">${W.table.cols.midi}</th><th scope="col">${W.table.cols.td}</th><th scope="col">${W.table.cols.value}</th></tr></thead>
        <tbody id="wm-table">
          ${mapRows(W)}
        </tbody>
      </table>
    </div>
  </section>

  <section class="sec" id="wm-in-td" aria-labelledby="wm-in-td-title">
    <h2 id="wm-in-td-title">${W.td.title}</h2>
    <ol class="vf-how wm-steps">
      ${W.td.steps.map((x) => `<li>${x}</li>`).join('\n      ')}
    </ol>
    <p class="vf-note">${W.td.note}</p>
  </section>

  <section class="sec" id="wm-where" aria-labelledby="wm-where-title">
    <h2 id="wm-where-title">${W.where.title}</h2>
    <dl class="vf-levels wm-where">
      ${W.where.items.map(([k, v]) => `<div><dt>${k}</dt><dd>${v.replace('{phones}', `<a href="${c.root}${locale === 'zh' ? 'zh/' : ''}${chapterPath('phones')}">${W.where.phones}</a>`)}</dd></div>`).join('\n      ')}
    </dl>
  </section>
</main>

${siteFooter(home, c)}

<script type="application/json" id="ctl-i18n">${JSON.stringify(runtime).replace(/</g, '\\u003c')}</script>
<script type="module" src="${c.root}assets/controllers/web-midi.js"></script>
</body>
</html>
`);
}
