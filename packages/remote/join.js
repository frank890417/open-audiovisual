// @openav/remote · join — the address a phone opens to join this page's room. The show's join card (host.js) and
// /controllers/web-midi/ both print it and draw it as a QR code.

import { phoneUrl } from './relay-pick.js?v=196b60a1c';

/**
 * This copy of the phone app, in this room. A page on localhost asks serve.js for the machine's LAN address (/__info):
 * a phone cannot open "localhost".
 * @param {{room:string, relay?:string|null, tab?:string|null}} o   relay: null when it is the page's own /relay
 */
export async function joinUrl({ room, relay = null, tab = null }) {
  const dir = new URL('./', import.meta.url);
  let u = new URL(dir.pathname, location.origin);
  try {
    if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) {
      const info = await (await fetch('/__info')).json();
      if (info.lan?.[0]) u = new URL(`${location.protocol}//${info.lan[0]}:${info.port}${u.pathname}`);
    }
  } catch { /* another server: the address as this page sees it */ }
  return phoneUrl({ base: u.href, room, relay, tab });
}
