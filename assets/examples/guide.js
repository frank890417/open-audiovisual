// The guide card on an example page (assets/examples/guide.css). The card is complete HTML; this file only adds
//   · a Hide / Guide button: the card folds to a pill, and remembers it (localStorage "oav-guide")
//   · on a p5 example, Copy this sketch and Download one file: the sketch.js this page runs, as it is
//   · the EN | 中文 switch, remembered in "oav-ui" (the same key example 15 and the examples index use)
// First visit on a wide screen: open. Phones: folded. A clean output page (?output): hidden. Nothing here touches the example itself.
(function () {
  var card = document.getElementById('oav-guide');
  if (!card) return;
  // a clean output page (?output, packages/output) shows the stage alone: the card is not for a projector, OBS or TouchDesigner
  if (/[?&]output(=|&|$)/.test(location.search)) { card.style.display = 'none'; return; }
  var tools = card.querySelector('.g-tools'), toggle = card.querySelector('.g-toggle');
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var set = function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } };

  function ui(v) {
    card.dataset.ui = v;
    card.querySelectorAll('.g-lang').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.set === v)); });
    paint();
  }
  function paint() {
    var open = !card.classList.contains('is-collapsed'), zh = card.dataset.ui === 'zh';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? (zh ? toggle.dataset.hideZh : toggle.dataset.hide) : (zh ? toggle.dataset.showZh : toggle.dataset.show);
  }
  function fold(collapsed, remember) {
    card.classList.toggle('is-collapsed', collapsed);
    if (remember) set('oav-guide', collapsed ? 'closed' : 'open');
    paint();
  }

  var saved = get('oav-ui');
  var lang = saved || (/^zh/i.test(navigator.language || '') ? 'zh' : 'en');
  var wasClosed = get('oav-guide');
  tools.hidden = false;
  card.querySelectorAll('.g-lang').forEach(function (b) { b.addEventListener('click', function () { set('oav-ui', b.dataset.set); ui(b.dataset.set); }); });
  toggle.addEventListener('click', function () { fold(!card.classList.contains('is-collapsed'), true); });
  card.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !card.classList.contains('is-collapsed')) { fold(true, true); toggle.focus(); } });

  // take the sketch away: the text is the file the page itself runs, so what is copied is what is playing
  var take = card.querySelector('div.g-take');
  if (take) {
    var copyBtn = take.querySelector('.g-copy'), fileBtn = take.querySelector('.g-file'), said = take.querySelector('.g-said');
    var word = function (k) { return said.getAttribute('data-' + k + (card.dataset.ui === 'zh' ? '-zh' : '')); };
    var clear, text = null;
    var say = function (k) { said.textContent = word(k); clearTimeout(clear); if (k === 'copied') clear = setTimeout(function () { said.textContent = ''; }, 2400); };
    var sketch = function () {
      if (!text) {
        var el = document.querySelector('script[src*="sketch.js"]');   // with its ?v=: already in the browser's cache
        text = fetch(el ? el.src : './sketch.js').then(function (r) { if (!r.ok) throw new Error('sketch.js: ' + r.status); return r.text(); });
        text.catch(function () { text = null; });                      // the next press tries again
      }
      return text;
    };
    var byHand = function (s) {                                        // no clipboard API, or it refused
      var t = document.createElement('textarea');
      t.value = s; t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      card.appendChild(t); t.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* ok stays false */ }
      t.remove(); copyBtn.focus();
      if (!ok) throw new Error('copy refused');
    };
    window.addEventListener('load', function () { sketch().catch(function () { /* said when a button is pressed */ }); });   // ready before the press: Safari only lets a press copy at once
    copyBtn.addEventListener('click', function () {
      sketch().then(function (s) {
        return navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(s).catch(function () { byHand(s); }) : byHand(s);
      }).then(function () { say('copied'); }, function () { say('failed'); });
    });
    fileBtn.addEventListener('click', function () {
      Promise.all([sketch(), import('../controllers/take.js?v=a416b2240')]).then(function (x) {   // the same one-file page a controller page hands over
        var zh = card.dataset.ui === 'zh', id = fileBtn.getAttribute('data-oav-id');
        var html = x[1].standalonePage(x[0], { title: take.getAttribute(zh ? 'data-title-zh' : 'data-title'), page: location.href.split(/[?#]/)[0], lang: zh ? 'zh-Hant' : 'en', about: 'this example, with its guide' });
        var url = URL.createObjectURL(new Blob([html], { type: 'text/html' })), a = document.createElement('a');
        a.href = url; a.download = x[1].fileNameOf(id); a.click();
        setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
      }).catch(function () { say('failed'); });
    });
    copyBtn.hidden = fileBtn.hidden = false;
  }
  ui(lang);
  fold(wasClosed ? wasClosed === 'closed' : window.matchMedia('(max-width: 640px)').matches, false);
})();
