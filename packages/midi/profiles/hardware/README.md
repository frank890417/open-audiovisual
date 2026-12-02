# Hardware facts

One file per controller, `<profile id>.json`: what the box itself is (USB connector, power, size, weight, the maker's
editor, what the maker says about drivers), read off the maker's own pages. The controller pages show it in their
`#connect` section (`tools/controllers/detail.mjs`, `connectSection`).

Kept beside the profiles, not in them: a profile is the messages a unit sends, and `tools/import-qlc.mjs` rewrites imported
profiles whole.

```json
{
 "profile": "arturia-minilab3",
 "connector": "USB-C",
 "classCompliant": true,
 "driverQuote": "the maker's own words about drivers, under 15 words",
 "driverSource": 0,
 "power": "usb-bus",
 "dimensions": "54 × 356 × 219 mm",
 "weight": "1 kg",
 "editor": { "name": "Arturia MIDI Control Center", "url": "https://…" },
 "sources": [{ "url": "https://…", "title": "MiniLab 3, Arturia", "read": "2026-12-02" }],
 "tbd": ["what could not be read on the maker's pages"]
}
```

The rules: a fact goes in only when a page of the maker (product page, spec sheet, manual, support FAQ) states it; retailers
and forums do not count. `read` is the day a person or an agent read that page. What could not be read goes in `tbd`, and the
page says "not confirmed yet". `classCompliant: true` only when the maker writes class compliant, driverless or drive free.
`driverSource` is the index in `sources` of the page the quote comes from. Never `verified`: that is the hardware log of the
profile (`/controllers/verify/`).
