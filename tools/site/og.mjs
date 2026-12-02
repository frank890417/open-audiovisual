// Social cards: which picture a page shows when it is shared (og:image, twitter:image).
//
//   import { ogImageOf } from '../site/og.mjs';
//   headBasics(home, c, { …, ogImage: ogImageOf('controllers/akai-lpd8'), ogImageAlt: … })
//
// A card is a 1200×630 PNG in assets/og/<key>.png, drawn by tools/make-og.mjs from the page's own material (a controller's
// faceplate, a section's name) in the site's type and colours. A page whose card has not been drawn yet keeps the shared
// one (assets/home/og.png), so a generator never waits for a picture: run make-og.mjs, commit the PNG, the next build uses
// it. The page standard counts a card of its own as `all.og-own` (docs/design/page-standard.md).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SITE = 'https://openaudiovisual.com/';
export const OG_DIR = 'assets/og';
export const OG_DEFAULT = SITE + 'assets/home/og.png';

/** The card file of a key, repo-relative ("assets/og/controllers/akai-lpd8.png"). */
export const ogFile = (key) => `${OG_DIR}/${key}.png`;
/** The absolute URL of a page's card, or the shared card when its own has not been drawn. */
export function ogImageOf(key) {
  return fs.existsSync(path.join(ROOT, ogFile(key))) ? SITE + ogFile(key) : OG_DEFAULT;
}
