// /controllers/ — brings the static page to life. The page itself (every card, every spec
// sheet, every snippet) is already HTML; this only adds what needs a browser:
//   the hero: switch devices, connect hardware (follow = plug a device in → it appears), readout
//   the catalog: live faceplates mounted lazily (mouse / pen only — on a phone a card scrolls,
//                and Play sends it to the big one), filters by control type
//   the builder: options → the preview element's attributes + every snippet, the last event
//   copy buttons; old #spec-<id> / ?profile=<id> links go to the device's own page (inline script in <head>)
// It uses the same public pieces anyone else would: <oav-controller> and embed.js.

import { PROFILES } from '../../packages/midi/element.js?v=24de9090f';
import { describeDetail } from '../../packages/midi/embed.js?v=24de9090f';
import { snippets, hl } from './snippets.js?v=24de9090f';

const T = JSON.parse(document.getElementById('ctl-i18n').textContent);
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));
const byId = new Map(PROFILES.map((p) => [p.id, p]));
const nameOf = (p) => (T.lang === 'zh' ? p.name : p.nameEn || p.name);
const total = (p) => p.controls.reduce((a, c) => a + (c.type === 'keys' ? c.to - c.from + 1 : 1), 0);
const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;

// ------------------------------------------------------------------ find: the search box and the manufacturer filter
// Every controller with a page, from a small JSON the page carries (#ctl-find): every word must be in its name, model or maker,
// ignoring case, spaces and punctuation (the same matching as /devices/). Nothing is listed until something is typed or chosen.
(function find() {
  const q = $('#find-q'), maker = $('#find-maker'), list = $('#find-list'), shown = $('#find-shown');
  if (!q || !maker || !list) return;
  let rows = [];
  try { rows = JSON.parse($('#ctl-find').textContent); } catch { return; }
  const fold = (s) => String(s).toLowerCase();
  const squash = (s) => fold(s).replace(/[^a-z0-9㐀-鿿]+/g, '');
  for (const r of rows) { r.hay = fold(`${r.n} ${r.m} ${r.id} ${r.a}`); r.flat = squash(r.hay); }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function apply() {
    const tokens = fold(q.value).split(/\s+/).filter(Boolean), m = maker.value;
    if (!tokens.length && !m) { list.hidden = true; shown.hidden = true; list.replaceChildren(); return; }
    const hits = rows.filter((r) => (!m || r.m === m) && tokens.every((t) => r.hay.includes(t) || (squash(t) !== '' && r.flat.includes(squash(t)))));
    list.innerHTML = hits.map((r) => `<li><a href="${esc(r.id)}/">${esc(r.n)}<small>${esc(r.m)}</small></a></li>`).join('');
    list.hidden = !hits.length;
    shown.textContent = hits.length ? shown.dataset.tpl.replace('{n}', hits.length).replace('{total}', shown.dataset.total) : shown.dataset.none;
    shown.hidden = false;
  }
  q.addEventListener('input', apply);
  maker.addEventListener('change', apply);
  $('#find').addEventListener('submit', (e) => { e.preventDefault(); const a = $('a', list); if (a) location.href = a.href; });
  apply();   // a value the browser kept from before (back button)
})();

// ------------------------------------------------------------------ hero
const hero = $('#hero-ctl');
const switcher = $('.switch');
const chips = $$('.switch .chip');
const readout = $('#hero-readout');
const connectBtn = $('#hero-connect');
const hwStatus = $('#hw-status');

function paintHero(id) {
  const p = byId.get(id); if (!p) return;
  for (const a of chips) {
    const on = a.dataset.profile === id;
    if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    if (on && switcher) {   // keep the chosen chip visible inside its own scroller, never scroll the page
      const l = a.offsetLeft - switcher.offsetLeft, r = l + a.offsetWidth;
      if (l < switcher.scrollLeft || r > switcher.scrollLeft + switcher.clientWidth) switcher.scrollTo({ left: Math.max(0, l - 24), behavior: motion() ? 'smooth' : 'auto' });
    }
  }
  $('#hm-name').textContent = nameOf(p);
  $('#hm-count').textContent = fill(T.controlsN, { n: total(p) });
  $('#hm-spec').href = id + '/';
  $('#hm-full').href = T.fullHref + id;
  readout.textContent = T.readoutIdle; readout.removeAttribute('data-hw');
}

function showHero(id, { scroll = false } = {}) {
  if (!byId.has(id)) return;
  if (hero.getAttribute('profile') !== id) hero.setAttribute('profile', id);
  paintHero(id);
  if (scroll) $('#play').scrollIntoView({ behavior: motion() ? 'smooth' : 'auto', block: 'start' });
}

for (const a of chips) a.addEventListener('click', (e) => { e.preventDefault(); showHero(a.dataset.profile); });
// follow: a plugged-in device takes the stage, even one imported from QLC+ that this page has no chip for
hero.addEventListener('profilechange', (e) => { if (!byId.has(e.detail.profile) && hero.profileData) byId.set(e.detail.profile, hero.profileData); paintHero(e.detail.profile); });

// the readout: at most one write per frame, however fast a knob turns
let pending = null;
hero.addEventListener('control', (e) => {
  if (!pending) requestAnimationFrame(() => {
    readout.textContent = describeDetail(pending);
    if (pending.source === 'hardware') readout.setAttribute('data-hw', ''); else readout.removeAttribute('data-hw');
    pending = null;
  });
  pending = e.detail;
});

function paintStatus(s) {
  const st = s ? s.hardware : 'off';
  connectBtn.dataset.state = st;
  connectBtn.disabled = st === 'asking';
  connectBtn.setAttribute('aria-pressed', String(st === 'connected' || st === 'waiting'));
  const label = st === 'asking' ? T.asking : st === 'connected' ? fill(T.connected, { port: s.input }) : st === 'waiting' ? '● MIDI' : T.connect;
  connectBtn.lastChild.textContent = label;
  hwStatus.textContent = st === 'waiting' ? T.waiting : st === 'unavailable' ? T.noMidi : st === 'denied' ? T.denied : '';
  if (st === 'unavailable' || st === 'denied') hwStatus.setAttribute('data-bad', ''); else hwStatus.removeAttribute('data-bad');
}
connectBtn.addEventListener('click', () => {
  const on = hero.hasAttribute('hardware') && !['unavailable', 'denied'].includes(hero.status?.hardware);
  if (on) hero.removeAttribute('hardware'); else { hero.removeAttribute('hardware'); hero.setAttribute('hardware', 'on'); }
  if (on) paintStatus({ hardware: 'off' });
});
hero.addEventListener('status', (e) => paintStatus(e.detail));

// ------------------------------------------------------------------ catalog
const cards = $$('.card');

function playOnHero(id) { showHero(id, { scroll: true }); }
for (const a of $$('[data-play]')) a.addEventListener('click', (e) => { e.preventDefault(); playOnHero(a.dataset.play); });

// live faceplates: mouse / pen only, mounted as they come near, one per idle moment
if (fine && 'IntersectionObserver' in window) {
  const queue = [];
  let busy = false;
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 60));
  const next = () => {
    const face = queue.shift(); if (!face) { busy = false; return; }
    const el = document.createElement('oav-controller');
    el.setAttribute('profile', face.dataset.face);
    el.setAttribute('layout', 'face');
    el.addEventListener('ready', () => face.classList.add('live'), { once: true });
    face.appendChild(el);
    idle(next);
  };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { io.unobserve(e.target); queue.push(e.target); }
    if (!busy && queue.length) { busy = true; idle(next); }
  }, { rootMargin: '240px 0px' });
  for (const f of $$('.card-face')) io.observe(f);
}
// touch (and no JS): a card face is a picture that links to the device's own page, where it is playable at full size

// filters by control type (works for any number of devices)
const filterBtns = $$('[data-filter]');
const shown = $('#shown');
function applyFilter(f) {
  let n = 0;
  for (const b of filterBtns) b.setAttribute('aria-pressed', String(b.dataset.filter === f));
  for (const c of cards) { const ok = f === 'all' || c.dataset.has.split(' ').includes(f); c.hidden = !ok; if (ok) n++; }
  for (const g of $$('#catalog .cat-group')) g.hidden = !$$('.card', g).some((c) => !c.hidden);
  shown.textContent = f === 'all' ? '' : fill(T.shown, { n });
}
for (const b of filterBtns) b.addEventListener('click', () => applyFilter(b.dataset.filter));

// the comparison table: "I want …" keeps the rows that have it (the counts on the buttons were computed at build time)
const pickBtns = $$('[data-pick]');
const pickRows = $$('#choose tbody tr');
const pickShown = $('#pick-shown');
function applyPick(f) {
  let n = 0;
  for (const b of pickBtns) b.setAttribute('aria-pressed', String(b.dataset.pick === f));
  for (const r of pickRows) { const ok = f === 'all' || r.dataset.has.split(' ').includes(f); r.hidden = !ok; if (ok) n++; }
  if (pickShown) pickShown.textContent = f === 'all' ? '' : fill(T.shown, { n });
}
for (const b of pickBtns) b.addEventListener('click', () => applyPick(b.dataset.pick));

// ------------------------------------------------------------------ builder
const form = $('#builder');
const bctl = $('#b-ctl');
const evOut = $('#b-event code');

function readForm() {
  const fd = new FormData(form);
  return { profile: fd.get('profile'), layout: fd.get('layout') || 'auto', picker: fd.has('picker'), readout: fd.has('readout'), learn: fd.has('learn'),
    hardware: fd.get('hardware') || 'off', midiOut: fd.get('midiOut') || 'off', theme: fd.get('theme') || 'dark' };
}
const setAttr = (el, k, v) => { if (v === null || v === false) el.removeAttribute(k); else if (el.getAttribute(k) !== v) el.setAttribute(k, v); };

function applyBuilder() {
  const o = readForm(), p = byId.get(o.profile); if (!p) return;
  setAttr(bctl, 'profile', o.profile);
  setAttr(bctl, 'layout', o.layout === 'auto' ? null : o.layout);
  for (const k of ['picker', 'readout', 'learn']) setAttr(bctl, k, o[k] ? '' : null);
  setAttr(bctl, 'hardware', o.hardware === 'off' ? null : o.hardware === 'on' ? '' : o.hardware);
  setAttr(bctl, 'midi-out', o.midiOut === 'off' ? null : o.midiOut);
  setAttr(bctl, 'theme', o.theme === 'light' ? 'light' : null);
  const s = snippets(o, p);
  for (const [k, code] of Object.entries(s)) { const pre = document.getElementById('snip-' + k); if (pre) pre.innerHTML = `<code>${hl(code)}</code>`; }
}
form.addEventListener('change', applyBuilder);
form.addEventListener('submit', (e) => e.preventDefault());
bctl.addEventListener('profilechange', (e) => { const sel = form.elements.profile; if (sel.value !== e.detail.profile) { sel.value = e.detail.profile; applyBuilder(); } });

let lastEv = null;
bctl.addEventListener('control', (e) => {
  if (!lastEv) requestAnimationFrame(() => { evOut.textContent = `// ${describeDetail(lastEv)}\n` + JSON.stringify(lastEv, null, 2); lastEv = null; });
  lastEv = e.detail;
});

for (const a of $$('[data-embed]')) a.addEventListener('click', (e) => {
  e.preventDefault();
  form.elements.profile.value = a.dataset.embed;
  applyBuilder();
  $('#embed').scrollIntoView({ behavior: motion() ? 'smooth' : 'auto', block: 'start' });
});

// ------------------------------------------------------------------ copy, deep links
document.addEventListener('click', async (e) => {
  const b = e.target.closest('.copy[data-copy]'); if (!b) return;
  const pre = document.getElementById(b.dataset.copy); if (!pre) return;
  try { await navigator.clipboard.writeText(pre.textContent); }
  catch { const r = document.createRange(); r.selectNodeContents(pre); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); return; }
  b.textContent = T.copied; b.dataset.done = '';
  setTimeout(() => { b.textContent = T.copy; delete b.dataset.done; }, 1400);
});

// old links (/controllers/#spec-<id>, /controllers/?profile=<id>) are sent to /controllers/<id>/ by the script in <head>
