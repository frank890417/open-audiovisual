# The page standard

*Version 1.0 · 2026-12-02 · checked by `node tools/check-pages.mjs` and `tests/page-standard.test.js`.*

How finished a page of openaudiovisual.com has to be, by kind of page, and how it has to look. Every rule has an id, a level
and a way to check it. Most are checked by a program on every test run. The ones a program cannot decide are in the manual
list (§5), and a person looks at them.

> **繁中摘要**：這份是 openaudiovisual.com 每一頁「要完整到什麼程度、長什麼樣」的標準。頁面分三種：單一型號頁（控制器、裝置、燈具）、
> 總覽頁（圖鑑、索引、首頁）、文件頁（手冊章節、名稱頁、範例、工具頁）。每條規則分「必備」「加分」「禁止」三級，每一條都寫了怎麼驗。
> 能自動驗的都在 `tools/page-standard/rules.mjs`，每頁算出一個 0–100 的完整度分數：必備占 70 分，加分占 30 分，禁止每犯一條扣 10 分。
> `tools/page-standard/ledger.json` 是棘輪，記著每一頁還允許缺什麼。頁面只能變好不能變差，新頁面一上線就要過全部必備規則。
> 視覺規範從首頁和控制器頁歸納而來（§4），不另外發明。§6 是依 Search Console 排序的升級佇列和待辦，§7 是版本與升級規則。

## 1. Three kinds of page

Every generator writes `<meta name="oav-page-type">`. The checker maps it to one of three kinds (`KIND_OF` in
`tools/page-standard/rules.mjs`):

| kind | what it is | `oav-page-type` |
|---|---|---|
| **model** | one physical unit: what it sends, how to plug it in, how to use it | `controller`, `device`, `fixture` |
| **collection** | an overview that leads to many pages | `home`, `controllers_index`, `devices_index`, `examples_index`, `docs`, `reference`, `made_with`, `cheatsheet` |
| **doc** | a concept, a chapter, a name, an example or a tool | `docs_chapter`, `reference_name`, `p5`, `changelog`, `webtoe`, `example`, `check`, `verify`, and `/controllers/web-midi/` |

A new page type is one line in `KIND_OF`. A page with no type is scored as a doc and fails `all.page-type`.

## 2. The score

```
score = 70 × (must rules passed ÷ must rules that apply)
      + 30 × (should rules passed ÷ should rules that apply)
      − 10 × (never rules broken)
```

So **70 means finished to the minimum**, and the last 30 points show how far the page went beyond that. A rule that does not
apply to a page (a Send MIDI section on a DMX fixture) is left out of both counts.

```bash
node tools/check-pages.mjs                         # every page, worst first, with what is missing
node tools/check-pages.mjs controllers/akai-lpd8/  # one page, rule by rule (✓ ✗ –)
node tools/check-pages.mjs --summary               # average per kind, the rules most often missing
node tools/check-pages.mjs --json                  # everything, for a dashboard or another session
```

## 3. The rules

Level: **must** = the page is not finished without it · **should** = better with it · **never** = a mistake.
"How it is checked" names the evidence the checker reads in the built HTML. A rule whose check could be fooled is still
reviewed by a person (§5).

### 3.1 Every page

| id | level | what | how it is checked |
|---|---|---|---|
| `all.lang` | must | `<html lang>` is `en`, or `zh-Hant…` on a Chinese page | the attribute |
| `all.title` | must | the `<title>` says what the page is, 15–80 wide (a CJK character counts as two) | length of `<title>`, so it is not cut in a search result |
| `all.title-unique` | must | no other page in the same language has the same title | every title of the site |
| `all.description` | must | a meta description 70–170 wide: the sentence a search result shows | length of `meta[name=description]` |
| `all.canonical` | must | `rel=canonical` is the page's own URL | equals the register's URL (`tools/site/pages.mjs`) |
| `all.hreflang` | must | a page in two languages links its twin: `en`, `zh-Hant`, `x-default` | the three `link[rel=alternate]` |
| `all.h1` | must | exactly one `<h1>` | count |
| `all.social` | must | `og:title`, `og:description`, `og:image`, `og:url`, `twitter:card` | the five metas |
| `all.ld` | must | JSON-LD that parses | `JSON.parse` of every `application/ld+json` |
| `all.breadcrumb` | must | a `BreadcrumbList` (every page but the home page) | the JSON-LD types |
| `all.page-type` | must | `<meta name="oav-page-type">` | the meta |
| `all.frame` | must | the site frame: `assets/home/home.css` first, `header.top`, `main#main`, `footer.foot` | the markup (example pages are the work itself and keep their own stage) |
| `all.dark` | must | `theme-color` `#0b0b0c`, `color-scheme` `dark` | the metas |
| `all.og-own` | should | a social card of its own, not the shared `assets/home/og.png` | `og:image` (cards: `tools/make-og.mjs`, §4.6) |
| `all.next-step` | should | a "where next" for a reader who arrived from search: `#next-step`, a `.next-step` block, or `rel=next` | the markup |
| `all.links` | should | at least 8 links to other pages of the site inside `<main>` | distinct local hrefs |
| `never.third-party` | never | a script or stylesheet from another host: fonts and code are self-hosted, zero dependencies | `script[src]`, `link[rel=stylesheet]` |
| `never.inline-color` | never | a colour in a `style` attribute in the page text: colours come from the tokens | `style="…#hex…"` outside SVG |
| `never.img-alt` | never | an `<img>` without `alt` (`alt=""` is fine for decoration) | the attribute |
| `never.zh-punct` | never | a full-width semicolon `；` or a dash `——` in Chinese text: write `。` or `，` | the visible text of a `/zh/` page, code left out |

### 3.2 Model pages: one controller, device or fixture

The anatomy, in order, is the one `/controllers/<id>/` already has (`tools/controllers/detail.mjs`): the unit first, then
the words.

1. **Hero** (`#play`): breadcrumbs, the maker as eyebrow, the name as `h1`, a two-sentence lede, the facts list
   (`dl.d-facts`), badges, then the **playable faceplate** on the stage. Plug the real one in and press Connect.
2. **Connect** (`#connect`): three steps (cable, Connect, move a control), *does it need a driver?*, the unit's own facts with
   their sources, and the way in without hardware.
3. **Send MIDI** (`#send-midi`): the faceplate as a MIDI controller into TouchDesigner, with the TD channel names.
4. **MIDI map** (`#midi-map`): every control and its message, LED feedback, notes, sources, port names, signals.
5. **SysEx** (`#sysex`) when the profile has any.
6. **Use it** (`#use`): the one-line `<oav-controller>`, the iframe, MIDI out to a DAW, p5.js.
7. **Other software** (`#other-software`): QLC+, Mixxx, the JSON.
8. **Related** (`#related`), **Request** (`#request`), **Report** (`#report`), **Next step** (`#next-step`).

| id | level | what | how it is checked |
|---|---|---|---|
| `model.preview` | must | the unit is on the page and answers: a playable faceplate (controllers) or a simulator (fixtures) | `<oav-controller>` in `#play`, `#try` |
| `model.map` | must | the full table: every control (or DMX channel) and what it sends | a `<table>` in `#midi-map` / `#channels` |
| `model.send-midi` | must | Send MIDI into TouchDesigner or a DAW through a virtual cable | `#send-midi` (controllers) |
| `model.embed` | must | the `<oav-controller>` line and the `/embed/controller/` iframe | both snippets (controllers) |
| `model.code` | must | code that uses it: p5.js and TouchDesigner for a controller, the page's API for a device | `#p5` + "TouchDesigner", `#use` |
| `model.sources` | must | at least one source outside this project, linked | an external link that is not this site or its repo (generic layouts excepted) |
| `model.data` | must | the data is one click away | `link[rel=alternate][type=application/json]` or a `.json` link |
| `model.product-ld` | must | JSON-LD names the unit (`Product`, or `Thing` for a part) and its data (`Dataset`) | the JSON-LD types |
| `model.related` | must | at least three related units | links in `#related` |
| `model.report` | must | a way to say the data is wrong | `#report` |
| `model.connect` | should | how it plugs in: cable, driver, what the computer sees | `#connect` (`#pins` on a part) |
| `model.hardware` | should | facts about the box (port, power, size, weight, editor) from the maker's own page, with the day it was read | `data-hw="cited"`, written only when `packages/midi/profiles/hardware/<id>.json` has a fact and a source |
| `model.no-hardware` | should | a way in without the unit | a link to `/controllers/web-midi/` |

Not checkable by a program, and so in §5: the numbers are right; `"verified": true` only with a hardware entry in the profile's
log (AGENTS.md, Controller data); a hardware fact without a maker source is never written (`hardware/README.md`).

### 3.3 Collection pages

| id | level | what | how it is checked |
|---|---|---|---|
| `collection.ld` | must | `CollectionPage` with an `ItemList` (the home page: `WebSite`) | the JSON-LD types |
| `collection.children` | must | it links every page it collects | every page of its group in the register is linked (`COLLECTS` in `rules.mjs`) |
| `collection.find` | should | a list longer than twelve can be narrowed: a filter, a search field or grouped headings | `input[type=search]`, filter chips, or three `h2` groups |
| `collection.preview` | should | each item shows itself next to its name: a picture, a faceplate or a live preview | `<img>`, `<svg>` or `<oav-controller>` in a gallery |

### 3.4 Doc pages

| id | level | what | how it is checked |
|---|---|---|---|
| `doc.ld` | must | JSON-LD says what it is: `TechArticle`, `Article`, `SoftwareSourceCode`, `WebApplication`, `WebPage` | the JSON-LD types |
| `doc.copy` | should | code a reader will paste has a copy button | a `copy` button where there is a `<pre>` |
| `doc.toc` | should | a page with four or more sections has contents | four `href="#…"` links |
| `doc.try` | should | something to try on the page: a runnable example, a live control, an embedded work | a control, a canvas or an iframe in `<main>` |
| `doc.source` | should | a link to its source on GitHub | a link into `github.com/frank890417/open-audiovisual` |

## 4. How it looks

Derived from the pages that already look right (the homepage, `docs/design/homepage-v2.md`, and `/controllers/`), not
invented here. The values live in one place, `:root` of `assets/home/home.css`, and every page loads that file first
(`all.frame`). A page's own stylesheet (`assets/<area>/<area>.css`) adds layout, never new colours.

### 4.1 Colour

| token | role | where it may appear |
|---|---|---|
| `--ink` `--ink-2` `--ink-3` `--void` | near-black grounds, from page to inset to stage | backgrounds |
| `--line` `--line-2` | hairlines and borders | rules, table lines, chips |
| `--fg` `--fg-2` `--fg-3` | bone text: body, secondary, labels | all text |
| `--sig` `--sig-2` | the one signal colour (vermilion): "live", the primary action, the eyebrow of a hero | at most one accent per view |
| `--l1` `--l2` `--l3` `--l4` | the four layers (input green, mapping blue, world gold, output violet) | only where they encode a layer |

A controller's faceplate keeps its own colours: it is the instrument, not decoration. No gradients on cards, no stock
illustrations, no second accent. Dark only (`all.dark`).

### 4.2 Type

| use | font | size (from the CSS) |
|---|---|---|
| wordmark, `h1`, section `h2` | Archivo 800, `font-stretch: 112%`, tight tracking | `h1` `clamp(38px, 5.4vw, 92px)`, `.sec-head h2` `clamp(34px, 5.4vw, 80px)` |
| body | Archivo 400 | 17px / 1.6 (Chinese 1.8, tracking .01em) |
| lede | Archivo 400 in `--fg-2` | `clamp(16.5px, 1.32vw, 19.5px)`, at most 62ch |
| eyebrow, labels, nav, facts `dt`, signal and param names, code | DM Mono | eyebrow 12.5px uppercase, `.1em` tracking |

Both fonts are self-hosted woff2 under `assets/home/fonts/` (`never.third-party`). Chinese falls back to PingFang TC / Noto Sans
TC through the same stacks.

### 4.3 Layout

`--maxw: 1440px`, side padding `--pad: clamp(16px, 4vw, 56px)`. A hero is `eyebrow → h1 → .hero-cols` (7fr words, 5fr facts)
`→ the stage`. A section is `section.sec` with `header.sec-head` (eyebrow in the narrow column, `h2` and `.sec-lede` in the wide
one). Docs pages are a sticky contents column and one reading column of about 70ch (`assets/docs/docs.css`). Under 760px
everything becomes one column; nothing scrolls sideways at 390px.

### 4.4 Components (reuse, do not restyle)

| component | class | used for |
|---|---|---|
| top bar | `header.top` (from `topBar()` in `tools/site/chrome.mjs`) | every page |
| breadcrumbs | `nav.crumbs` | model and doc pages |
| facts list | `dl.d-facts` | a unit's facts, hardware facts |
| stage | `.stage` (void ground, 1px grid) | the live faceplate, a world |
| numbered steps | `ol.steps` | how-to in three or more steps |
| terminal | `.term` with a `.copy` button | every code block a reader pastes |
| chips / buttons | `.chip`, `.vf-btn`, `.connect` | filters, actions |
| badges | `ul.badges` | provenance of data |
| next step | `.next-step` + `nextLink()` (`tools/site/next-step.mjs`) | the end of `<main>` |
| footer | `footer.foot` (`siteFooter()`) | every page |

### 4.5 Icons

Line icons on a 48 × 48 box, `stroke-width 2.5`, round caps and joins, one colour (`--sig`), no fill: the set in
`assets/readme/icons/`. A new icon is drawn the same way and added there. No emoji as icons in page chrome (🎹 stays the name of
oav-p5's panel).

### 4.6 Pictures

| picture | size | how it is made |
|---|---|---|
| social card (`og:image`) | 1200 × 630 PNG, about 60–90 KB | `PW=<playwright> node tools/make-og.mjs [key]` → `assets/og/<key>.png`, picked up by `ogImageOf()` (`tools/site/og.mjs`). Left: eyebrow in `--sig`, the name in Archivo 800, one line, one mono line; right: the page's own material on the stage grid; bottom: the led, the domain, what the page does |
| example thumbnail | 800 × 500 WebP (`assets/home/works/`) | headless Chrome on the running example |
| review screenshots | 1440 and 390 wide, full page | headless Chrome, kept out of git (`docs/design/shots/`) |

## 5. Checked by a person

Before a page counts as upgraded, someone opens it and looks:

- [ ] at 1440 and at 390 wide: nothing overlaps, nothing scrolls sideways, the hero reads in one glance;
- [ ] the browser console shows no error (the `ws://…:7457` monitor warning is expected);
- [ ] both languages say the same thing; the Chinese is written for Taiwanese readers (`muse-prose-check`);
- [ ] every number on a model page is the one the profile, record or maker page gives; nothing guessed (`tbd` instead);
- [ ] the social card shows the right unit and the name is not cut.

## 6. The upgrade queue

Which pages go first is decided by what people search: `node tools/search-console.mjs` pulls 90 and 28 days of Search
Console (pages × queries; GA4 landing pages too), keeps the raw data outside the repository and ranks the pages by
impressions + 20 × clicks. The order below is from the pull of 2026-12-02. The numbers stay in the raw data: this
repository is the website.

### 6.1 First batch (2026-12-02)

Scores are this checker's, on the pages of `ff9a1165` (before) and of this release (after).

| rank | page | before | after | what changed |
|---|---|---|---|---|
| 1 | `/` | 100 | 100 | (the Chinese twin lost its `；`) |
| 2 | `/docs/` | 85 | 100 | a title that says what the handbook is for, a "where to start" block, its own card |
| 4 | `/docs/reference/` | 83 | 100 | a description that fits a result, `CollectionPage` + `ItemList` of the names, its own card |
| 5 | `/controllers/` | 88 | 100 | the real count (55 units, a page each), a "where next" block, its own card |
| 6 | `/controllers/novation-launchpad-mk2/` | 85 | 95 | `#connect`, its own card (the maker's pages say nothing citable about the box: §6.2) |
| 7 | `/controllers/arturia-minilab3/` | 85 | 100 | `#connect` with Arturia's own words (class compliant, USB-C, size, weight, editor), its own card |
| 8 | `/controllers/pmj-9-faders-controller/` | 85 | 100 | `#connect`; the faceplate drawn as the unit is (one row of nine faders) and the box facts, both from PMJ's own product page v19f, found in the Wayback Machine (the model is no longer sold) |
| 10 | `/controllers/akai-lpd8/` | 85 | 100 | `#connect` with Akai's FAQ (class compliant, bus powered) |
| 12 | `/controllers/m-vave-smc-pad/` | 85 | 100 | `#connect` with M-VAVE's specs (USB-C, battery, size, weight) |
| 13 | `/zh/docs/` | 85 | 100 | as `/docs/` |
| 17 | `/controllers/worlde-easypad-12/` | 85 | 100 | `#connect` with Worlde's page ("drive free", size, weight, editor) |
| 18 | `/zh/controllers/` | 78 | 100 | as `/controllers/`, and no `；` |
| 19 | `/zh/` | 90 | 100 | no `；` |
| 20 | `/controllers/korg-nanokey2/` | 85 | 100 | `#connect` with KORG's specs (mini-USB, bus power, size, weight, KONTROL Editor) |
| 21 | `/zh/docs/reference/` | 78 | 100 | as `/docs/reference/`, and no `；` |

The controller template changes reached every controller page in both languages: all 110 got `#connect` and their own card,
and the 55 Chinese ones lost their `；`. The Chinese handbook (`docs/zh/*.md`) lost its `；` and `——` too. Site average 88.0 → 90.8
(model 85.3 → 92.1, collection 82.9 → 90.6, doc 89.8 → 90.1).

### 6.2 Waiting (the next batches, in search order)

| rank | page | missing | what it takes |
|---|---|---|---|
| 3 | `/llms-full.txt` | (not an HTML page) | it ranks for odd queries at position ~21; leave it, or add `X-Robots-Tag: noindex` at Cloudflare (a person, RELEASING.md) |
| 6 | `/controllers/novation-launchpad-mk2/` | `model.hardware` | Novation retired the product page; the guides give no specs. Needs the printed manual or a unit |
| 9 | `/webtoe/` | `all.og-own` `all.next-step` `all.links` `doc.copy` `doc.try` | a card, a next-step block, links into the docs, a copy button on the snippets, the live editor embedded |
| 11, 14, 31 | `webtoe.openaudiovisual.com/…` | (another site) | its own repository; `/docs/importing/` and `/docs/toe-format/` are its pages |
| 15 | `/devices/audinate-dante-virtual-soundcard/` | `all.title` `all.og-own` | a shorter title (89 wide); device cards in `make-og.mjs` |
| 16, 25, 33, 39 | `/devices/…` (Leap Motion 2, WLED, TP4056, MX Brio) | `all.og-own` | device cards |
| 22–40 | the next controllers | `model.hardware` | one `hardware/<id>.json` each, from the maker's page |
| 23 | `/controllers/novation-launch-control-xl-mk2/` | `all.title` | 83 wide: shorten the title template for long names |
| 28 | `/docs/strudel/` | `all.og-own` `all.links` | per-chapter cards; links into the reference |
| 30, 36 | `/p5/`, `/examples/23-p5-with-strudel/` | `all.description` | descriptions over 170 wide |
| – | 348 `/docs/reference/<name>/` pages | `all.og-own` `all.links` | per-name cards; "related names" links |
| – | 46 handbook chapters | `all.og-own` | per-chapter cards |

The whole list, page by page, is `node tools/check-pages.mjs`; the ledger says what each page may still miss.

## 7. Versions and upgrades

- **The ledger is a ratchet.** `tools/page-standard/ledger.json` lists, for every page that is not at 100, the rules it may
  still fail and the score it may not drop under. `tests/page-standard.test.js` (part of `npm test`, so of CI and of
  `tools/release.sh`) fails when a page loses ground, and when a page got better and the ledger was not tightened. Tighten it
  with `node tools/check-pages.mjs --prune` and commit it with the change. Nobody edits it by hand; `--prune` refuses to write a
  ledger in which a page lost ground (`--force` exists for a rule change, below, and is said in the commit).
- **A new page** has no entry, so it must pass every `must` rule and break no `never` rule on the day it ships.
- **Version numbers.** The version is `VERSION` in `rules.mjs` and the line at the top of this file; the test keeps them
  equal and checks that every rule id is in this file.
  - *minor* (1.0 → 1.1): a rule added at `should`, a wording change, a check made more exact without failing more pages;
  - *major* (1.x → 2.0): a `should` becomes `must`, a `never` is added, a rule is retired.
- **Adding a rule.** Add it at `should` with a new id, run `--prune --force` (the pages that fail it get it in their entry),
  say in the commit which pages fail it. When most pages pass it, promote it to `must` in a major version. An id is never
  reused: a rule that changes meaning gets a new id, the old one is retired.
- **A layout nobody drew.** A controller imported from QLC+ has a generated faceplate (`face.auto`) that does not look like the unit. When someone finds the unit's picture (the maker's page, also in the Wayback Machine for a retired model), draw it in `tools/qlc/faces.mjs`: the importer keeps it, and the test checks the profile carries it.
- **How old pages catch up.** Fix the generator or the data, not the HTML (AGENTS.md: the shell never knows the work), run the
  generators, run `--prune`. The upgrade queue (§6) says which pages first; rerun `node tools/search-console.mjs` before each
  batch (monthly is enough at this traffic) and update §6.
- **Who reads this.** The site's other workstreams (the daily routine, the organs) read this file and `check-pages.mjs --json`
  as their input; they do not keep a second standard.

## 8. Files

```
docs/design/page-standard.md          this standard
tools/page-standard/rules.mjs         the rules a program can decide, KIND_OF, the score
tools/page-standard/ledger.json       the ratchet (written by --prune)
tools/check-pages.mjs                 the command: table, one page, --summary, --json, --check, --prune
tests/page-standard.test.js           npm test / CI / release: nothing lost ground
tools/search-console.mjs              Search Console + GA4 pull and the page ranking (raw data stays outside the repo)
tools/make-og.mjs, tools/site/og.mjs  social cards: draw them, and the generators pick them up
packages/midi/profiles/hardware/      the cited facts about each controller's box (README.md there)
```
