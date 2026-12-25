// The "take it with you" row of a controller page: hidden until the first move on the on-screen controller (the same moment
// assets/track.js counts as oav_controller_play), then right under the faceplate, in the page's flow, so it never covers a
// control. Copy is the page's own copy button (detail.js). Here: when the row shows, the one-file download, and on a phone,
// where a sketch cannot be pasted anywhere useful, the link sent on to a computer instead (controllers.css swaps the buttons).

/** The sketch as one page that runs from any static server, or by opening the file. */
export function standalonePage(sketch, { title, page, lang = 'en', about = 'every control of this one' }) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<!DOCTYPE html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>html, body { margin: 0; background: #141414; } canvas { display: block; }</style>
<script src="https://cdn.jsdelivr.net/npm/p5@1.11.11/lib/p5.min.js"></script>
</head>
<body>
<!-- ${esc(about)}: ${esc(page)} -->
<script>
${String(sketch).replace(/<\/(script)/gi, '<\\/$1')}
</script>
</body>
</html>
`;
}
export const fileNameOf = (id) => `oav-${String(id).replace(/[^\w.-]+/g, '-')}.html`;

const KEY = 'oav-take-dismissed';   // for this visit, like the phone bar's ×

/** @param {{row: Element, ctl: Element, T: object, profile: string}} o */
export function mountTake({ row, ctl, T, profile }) {
  if (!row || !ctl) return;
  const sketch = () => document.getElementById('snip-p5-start').textContent;
  let closed = false;
  try { closed = sessionStorage.getItem(KEY) === '1'; } catch { /* storage blocked: it shows, and × still closes it */ }

  const show = (e) => {
    if (closed || !row.hidden || e.detail?.source !== 'ui') return;
    row.hidden = false;
    ctl.removeEventListener('control', show);
    // the phone bar sits on the bottom edge, where this row appears, and offers the same thing: out of the way while the row is on screen
    if (window.IntersectionObserver) new IntersectionObserver(([x]) => document.documentElement.toggleAttribute('data-take-seen', x.isIntersecting)).observe(row);
  };
  ctl.addEventListener('control', show);

  row.querySelector('.take-x').addEventListener('click', () => {
    closed = true;
    row.hidden = true;
    try { sessionStorage.setItem(KEY, '1'); } catch { /* closed for this page only */ }
  });

  row.querySelector('.take-file').addEventListener('click', () => {
    const html = standalonePage(sketch(), { title: T.fileTitle, page: location.href.split(/[?#]/)[0], lang: document.documentElement.lang });
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: fileNameOf(profile) });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  });

  const send = row.querySelector('.take-send'), label = send.textContent;
  const canShare = typeof navigator.share === 'function';
  send.dataset.oavEvent = 'send_to_desktop';              // counted with the phone bar's button (assets/track.js)
  send.dataset.oavMethod = canShare ? 'share' : 'copy';
  send.addEventListener('click', async () => {
    const url = location.href.split('#')[0] + '#p5-start';
    if (canShare) { try { await navigator.share({ title: document.title, url }); } catch { /* the sheet was closed */ } return; }
    try { await navigator.clipboard.writeText(url); send.textContent = T.sent; setTimeout(() => { send.textContent = label; }, 2400); }
    catch { send.textContent = url; }                      // the clipboard was refused: the address itself, to copy by hand
  });
}
