// llms.txt (English), zh/llms.txt (Traditional Chinese) and llms-full.txt — generated, never hand-edited.
//
//   import { llmsTxt, llmsFull, htmlToText } from '../site/llms.mjs';
//
// Everything that can go stale is read, not typed: the counts from facts.mjs, the pages from the register
// (pages.mjs), every device page from the controller profiles, every example from examples/, the handbook
// chapters from tools/docs/chapters.mjs, the package one-liners from the homepage tables. Links to documents
// point at this site (each chapter's page /docs/<chapter>/, and its Markdown /docs/<name>.md), so a model that cites one
// cites openaudiovisual.com.
//
// llms-full.txt is the same material as one file: README, AGENTS.md and every chapter. Markdown that carries
// HTML (the README's <div>, <table>, <picture>, <img>, <p align>) is turned into plain text first
// (htmlToText), so a README redesign cannot pour markup into the file a model reads.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, REPO } from './chrome.mjs';
import { getFacts } from './facts.mjs';
import { registry } from './pages.mjs';
import { exampleLine } from './examples.mjs';
import { CHAPTERS } from '../docs/chapters.mjs';
import { chapterPath } from '../docs/anchors.mjs';
import { PACKAGE_GROUPS } from '../home/page.mjs';
import { catalog, nameOf, detailUrl, PROFILE_DIR } from '../controllers/page.mjs';
import { fullName } from '../controllers/detail.mjs';
import { collection, ownPages, HUB_PATH } from '../devices/sources.mjs';
import devEn from '../devices/en.mjs';
import devZh from '../devices/zh.mjs';
import homeEn from '../home/en.mjs';
import homeZh from '../home/zh.mjs';
import madeEn from '../made-with/en.mjs';
import madeZh from '../made-with/zh.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel) => { try { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); } catch { return null; } };
const HOME = { en: homeEn, zh: homeZh };

// ---------------------------------------------------------------------------- copy
/** One line per handbook chapter (id = tools/docs/chapters.mjs). A new chapter without a line fails tests/site.test.js. */
export const DOC_BLURB = {
  introduction: ['what it is, who it is for, what it handles so a show does not rebuild it.', '它是什麼、給誰用、替每場演出省掉哪些重複工作。'],
  'quick-start': ['run it, play it, make a new work.', '跑起來、玩一玩、做一件新作品。'],
  concepts: ['signal, param, route, world, timeline, show, and the two rules that hold them together.', '訊號、參數、路由、世界、時間軸、演出，以及把它們綁在一起的兩條規則。'],
  architecture: ['the frame loop and every layer\'s contract.', '每一幀怎麼跑，以及每一層的契約。'],
  'writing-a-world': ['the World interface, params vs events, sound output, checklist.', 'World 介面、參數與事件、聲音輸出、檢查清單。'],
  inputs: ['every input package and the `modules` key that switches it on.', '每個輸入套件，與開啟它的 `modules` 鍵。'],
  mapping: ['routes, curves, smoothing, many-to-many and "learn".', '路由、曲線、平滑、多對多與 learn。'],
  'show-control': ['timeline, scenes, performance mode, console, monitor, OSC.', '時間軸、場景、演出模式、控台、後台監看、OSC。'],
  score: ['a show as segment lengths: cuts, cues, hold, segment modules, the prompter, score to MIDI.', '把演出寫成段落長度：版本、cue、hold、段落模組、提詞器、樂譜轉 MIDI。'],
  dmx: ['stage lights from a work: fixtures, the patch, scenes, cues, chases, effects, a 3 Hz flash cap per fixture (in the engine and again at the output, live values included), out through the out-bridge (Art-Net, sACN) or Web Serial (Enttec DMX USB Pro), driven by sound and MIDI through params, a monitor for no hardware.', '從作品打舞台燈：燈具、patch、scene、cue、chase、effect，每台燈每秒最多閃 3 次（引擎裡一層、輸出前再一層，即時值也算），經輸出橋接程式（Art-Net、sACN）或 Web Serial（Enttec DMX USB Pro）送出，用參數讓聲音和 MIDI 推燈，沒有硬體時有監看器。'],
  output: ['the stage on a projector, a second screen, OBS or TouchDesigner: an output window (a mirror of the canvas, or the same page following its clock), four-corner correction with a test pattern, crops for projectors side by side, blackout and brightness as params, a layout file, the clean address ?output, and recipes for a kiosk browser, OBS and TouchDesigner.', '把舞台送上投影機、第二個螢幕、OBS 或 TouchDesigner：輸出視窗（鏡像畫布，或跟著時鐘的同一個頁面）、附測試圖的四角校正、並排投影機的裁切、黑場與亮度參數、設定檔、乾淨網址 ?output，以及 kiosk 瀏覽器、OBS 和 TouchDesigner 的做法。'],
  tile: ['several screens lying on a table as one canvas: one photo of their markers places every screen (a camera page, OpenCV.js loaded there only), a clock shared over the relay and one seed keep them together, each screen draws its own piece; how it differs from @openav/output and @openav/sync.', '平放在桌上的幾台螢幕變成一張畫布：拍一張標記照片定位每台螢幕（拍照頁，只有那裡載 OpenCV.js），經過中繼共用的時鐘和一個種子讓它們一起演，每台各畫自己的那一塊，以及它跟 @openav/output、@openav/sync 的差別。'],
  align: ['projector and LED alignment from one layout file: the test patterns, the vendor chart and the real output mapping read the same data, so a pattern right on the wall means the work is right; a manual calibration (corners, mesh, feather, masks, brightness) with an align mode; the Gray-code frames for camera alignment (the camera half is not built); how it relates to @openav/output and @openav/tile.', '從一份佈局檔做投影與 LED 牆對位：校正圖樣、廠商對位圖和作品真正的輸出映射讀同一份資料，所以圖樣在牆上對了作品就對，手動校正（四角、網格、羽化、遮罩、亮度）和對位模式，給相機對位用的格雷碼圖樣（相機那一半還沒做），以及它跟 @openav/output、@openav/tile 的關係。'],
  devices: ['one collection of show devices (every MIDI controller profile, DMX fixture and electronics part, and hand-written records for cameras, audio interfaces, sensors, LED and DMX interfaces), one record format with a source for every fact, devices() to search, device(id) to hand one to the package that drives it.', '演出設備大集合（每一份 MIDI 控制器 profile、DMX 燈具和電子零件，加上鏡頭、音訊介面、感測器、LED 與 DMX 介面的手寫紀錄），一種紀錄格式、每筆事實都有出處，devices() 搜尋，device(id) 把一台交給驅動它的套件。'],
  controllers: ['MIDI controllers as JSON profiles, the `<oav-controller>` element and the iframe embed.', '把 MIDI 控制器寫成 JSON 設定檔，以及 `<oav-controller>` 元件與 iframe 嵌入。'],
  p5: ['one line that lets any p5.js sketch play from MIDI, an on-screen controller or a phone, with sound, a drum machine you can write as one line of rhythm, the microphone, video recording, and values that move like TouchDesigner\'s CHOPs (`lag()`).', '一行指令，讓任何 p5.js 草圖能用 MIDI、螢幕上的控制器或手機彈，還有聲音、能用一行字寫節奏的鼓機、麥克風、錄影，以及像 TouchDesigner CHOP 那樣隨時間變化的數值（`lag()`）。'],
  strudel: ['Strudel and OAV side by side: knobs, phone and microphone as Strudel parameters; Strudel\'s notes and clock drawn in a p5 sketch on the same page or in another tab (link=); Hydra.', 'Strudel 和 OAV 並排用：旋鈕、手機、麥克風變成 Strudel 的參數；Strudel 的音符和時鐘在同一頁或另一個分頁（link=）的 p5 草圖裡畫出來；Hydra。'],
  phones: ['phones and iPads as controllers: relay, sensors, control surfaces.', '手機與 iPad 當控制器：中繼、感測器、控制面板。'],
  signals: ['every signal the built-in inputs publish, with ranges.', '內建輸入發出的每一個訊號與範圍。'],
  packages: ['every package, by layer.', '每個套件，依層分類。'],
  agents: ['conventions for AI coding agents, the two rules, how to create a work.', '給 AI 程式代理的慣例、兩條規則、怎麼做一件作品。'],
  'lab-integration': ['the `"lab"` field in package.json.', 'package.json 的 `"lab"` 欄位。'],
  troubleshooting: ['real problems found in rehearsals, and what to do about them.', '排練中遇到的真實問題，與處理方式。'],
  roadmap: ['signal recording and replay, npm publish, WebGPU worlds, NDI gateway, distributed performance, agent performers.', '訊號錄製與重播、npm 發佈、WebGPU 世界、NDI 閘道、分散式演出、代理演奏者。'],
};

export const PAGE_BLURB = {
  '': ['a playable instrument, how it works, the works, quick start, for AI agents.', '能玩的樂器、運作方式、作品、快速開始、給 AI 代理。'],
  'docs/': ['the handbook\'s contents: every chapter listed below, each on its own page, with its sections. Generated from the Markdown in `docs/`.', '手冊目錄：下方列出的每一章各有一頁，附各節連結。由 `docs/` 的 Markdown 生成。'],
  'docs/reference/': ['the API reference: every variable, function, event and option of oav-p5 (`micLevel`, `knob1`, `startDrums()` …) and every export of every package, searchable, each with a description, parameters, examples you can run and a link to the source line; every oav-p5 name also has a page of its own, /docs/reference/<name>/ (`micLevel` is /docs/reference/mic-level/). Generated from the code on every build and checked against it in CI, so it cannot list a name that does not exist or miss one that does. The same data as JSON: https://openaudiovisual.com/docs/reference/reference.json.', 'API 參考：oav-p5 的每個變數、函式、事件與選項（`micLevel`、`knob1`、`startDrums()` …）和每個套件的每個匯出，能搜尋，每一條有說明、參數、能直接跑的範例與原始碼行號連結，oav-p5 的每個名稱另有自己的一頁 /zh/docs/reference/<名稱>/（`micLevel` 是 /zh/docs/reference/mic-level/）。每次建置都從程式碼產生，並在 CI 裡跟程式碼對過，所以不會列出不存在的名稱，也不會漏掉存在的。同一份資料的 JSON：https://openaudiovisual.com/docs/reference/reference.json。'],
  'controllers/': ['every modeled controller as a playable faceplate with its full MIDI implementation table and cited sources; each page sends what you play into TouchDesigner or a DAW through a virtual MIDI cable (Send MIDI: the unit\'s own channels and numbers, the TouchDesigner channel name of every control); embed any of them with `<oav-controller>` or an iframe (`/embed/controller/`, `?out=ask` to send MIDI).', '每台控制器都是能玩的面板，附完整 MIDI 實作表與引用出處。每一頁都能把彈的東西經過虛擬 MIDI 線送進 TouchDesigner 或 DAW（送出 MIDI：照機器本來的頻道和編號，並列出每個控制項在 TouchDesigner 的頻道名稱）。可用 `<oav-controller>` 或 iframe（`/embed/controller/`，加 `?out=ask` 就能送 MIDI）嵌入。'],
  'devices/': ['every device the framework knows in one list, by kind, filterable and searchable: the MIDI controllers (each on its /controllers/ page), the DMX fixtures (one page each with every mode\'s channel table, a virtual fixture and the patch code), cameras, audio interfaces, LED and DMX interfaces, sensors and the electronics parts (pins, voltages, currents with datasheets). Data: https://openaudiovisual.com/packages/devices/catalog.js.', '框架認得的每一台設備，一個清單，依種類分組，能篩選、能搜尋：MIDI 控制器（各自在 /controllers/ 的頁面）、DMX 燈具（每台一頁，有各模式的通道表、虛擬燈具和 patch 程式碼）、鏡頭、音訊介面、LED 與 DMX 介面、感測器，以及電子零件（腳位、電壓、電流，附規格書）。資料：https://openaudiovisual.com/packages/devices/catalog.js。'],
  'examples/': ['every example, with a thumbnail and what it needs.', '所有範例，附縮圖與需要什麼。'],
  'p5/': ['load `oav-p5.js` and any p5 sketch plays from MIDI, an on-screen controller or a phone; the same line adds sound (`startSound`), a drum machine with one line of rhythm (`startDrums("bd*4, [~ sd]*2, hh*8")`), the microphone (`micLevel`), video recording (`startRecording`) and values smoothed like TouchDesigner\'s Lag CHOP (`lag()`); it also runs next to Strudel. Ready-made sketches in `p5/examples/`, each playable as an example (16 to 26).', '載入 `oav-p5.js`，任何 p5 草圖都能用 MIDI、螢幕上的控制器或手機彈。同一行還有聲音（`startSound`）、能用一行字寫節奏的鼓機（`startDrums("bd*4, [~ sd]*2, hh*8")`）、麥克風（`micLevel`）、錄影（`startRecording`），以及像 TouchDesigner Lag CHOP 那樣變順的數值（`lag()`），也能和 Strudel 並排用。現成草圖在 `p5/examples/`，每一份都能在範例 16 到 26 直接玩。'],
  // the page's own meta description, read from its strings so the two cannot drift apart
  'made-with/': [madeEn.meta.description, madeZh.meta.description],
  'changelog/': ['what changed, newest first: oav-p5 version by version, the framework and the site by day, each with its commit.', '改了什麼，新的在上：oav-p5 依版本，框架與網站依日期，每一條附 commit。'],
  'webtoe/': ['the sister project and the engine half of the stack: a web-native, node-based dataflow engine for real-time visuals (TouchDesigner-style, WebGL2 + WebGPU, zero runtime dependencies) that opens TouchDesigner `.toe` projects; how `@openav/world-webtoe` performs a WebToe patch as a world. Editor: https://webtoe.openaudiovisual.com/', '姊妹專案，整套的引擎那一半：網頁原生、節點式的即時影像資料流引擎（TouchDesigner 式、WebGL2 + WebGPU、零執行期相依），能打開 TouchDesigner `.toe` 專案；`@openav/world-webtoe` 如何把 WebToe 網路當世界演奏。編輯器：https://webtoe.openaudiovisual.com/'],
};
export const PAGE_TITLE = {
  '': ['Homepage', '首頁'], 'docs/': ['Handbook', '手冊'], 'docs/reference/': ['API reference', 'API 參考'], 'controllers/': ['MIDI controller library', 'MIDI 控制器圖鑑'], 'devices/': ['Device collection', '演出設備大集合'],
  'examples/': ['Examples', '範例'], 'p5/': ['p5.js in one line', 'p5.js 一行指令'], 'webtoe/': ['WebToe', 'WebToe'],
  'made-with/': [madeEn.meta.title.split(' · ')[0], madeZh.meta.title.split('｜')[0]],
  'changelog/': ['Changelog', '更新紀錄'],
};

const CONCEPTS = {
  en: [
    '- **Signal** — a named, normalized value saying what is happening: `midi/cc/74`, `audio/rms`, `chord/consonance`, `pose/hand/right/y`, `phone/<id>/tilt/x`. Continuous (has a value, usually 0..1) or pulse (fires an event payload, e.g. `midi/note/on` → `{note, vel}`). Signals are the only currency of input.',
    '- **Param** — a value a world listens to (`hue`, `bloom`), declared by the world as `{ key, min, max, def }`. Resolved per frame: timeline automation, overridden by a hand/knob/route.',
    '- **Mapping / route** — `{ source: \'midi/cc/74\', target: \'bloom\', curve, inMin, inMax, smooth }`. Many-to-many; "learn" binds the next signal that moves. Routes are JSON.',
    '- **World** — the piece: `{ name, params, init({container, signals, params}), update(dt, state, io), render(), dispose() }`. Reads params, never inputs; may subscribe to discrete event signals. Renderer-agnostic (canvas, p5, three.js, a WebToe patch).',
    '- **Show** — `createShow({ world, timeline, routes, modules })` from `@openav/show` assembles inputs, mapping, timeline, console, sound and backstage around one world.',
    '- **Score** — a show with structure: `createShow({ score: { cuts, modules } })` (`@openav/score`). A cut is a list of segments with *lengths* (`{ id, dur, cues, acts, linger, hold }`), never absolute seconds; a derived cut is `{ id, from, scale }`. A Director runs one module per segment (`enter / update / exit / param`), a module that throws is switched off alone, `?cut=<id>` picks the version, `hold: true` waits for Space. `window.openav.show.table()/goto()/status()`.',
    '- Two rules an agent must not break: (1) continuous control goes through params, never `signals.get()` in `update()`; (2) never edit `packages/*` to make one example look right.',
  ],
  zh: [
    '- **訊號（Signal）**：有名字、已正規化的值，說明現在發生了什麼：`midi/cc/74`、`audio/rms`、`chord/consonance`、`pose/hand/right/y`、`phone/<id>/tilt/x`。連續型（有值，通常 0..1）或脈衝型（觸發事件，例如 `midi/note/on` → `{note, vel}`）。訊號是輸入端唯一的貨幣。',
    '- **參數（Param）**：世界會去聽的值（`hue`、`bloom`），由世界宣告為 `{ key, min, max, def }`。每幀解析：時間軸自動化，被手、旋鈕或路由覆蓋。',
    '- **映射／路由（Mapping / route）**：`{ source: \'midi/cc/74\', target: \'bloom\', curve, inMin, inMax, smooth }`。多對多；learn 會綁定下一個在動的訊號。路由是 JSON。',
    '- **世界（World）**：作品本身：`{ name, params, init({container, signals, params}), update(dt, state, io), render(), dispose() }`。只讀參數、不讀輸入；可訂閱離散事件訊號。不限繪圖方式（canvas、p5、three.js、WebToe 網路）。',
    '- **演出（Show）**：`createShow({ world, timeline, routes, modules })`（`@openav/show`）把輸入、映射、時間軸、控台、聲音與後台組在一個世界周圍。',
    '- **樂譜（Score）**：有結構的演出：`createShow({ score: { cuts, modules } })`（`@openav/score`）。一個 cut 是一串有「長度」的段落（`{ id, dur, cues, acts, linger, hold }`），絕不寫絕對秒數；衍生 cut 是 `{ id, from, scale }`。導演為每段跑一個模組（`enter / update / exit / param`），拋錯的模組只關掉自己，`?cut=<id>` 選版本，`hold: true` 等空白鍵。`window.openav.show.table()/goto()/status()`。',
    '- 代理不能破壞的兩條規則：(1) 連續控制走參數，不在 `update()` 裡直接讀 `signals.get()`；(2) 不為了讓某個範例好看去改 `packages/*`。',
  ],
};

const MCP = {
  en: `The repo ships a zero-dependency MCP server over stdio (\`packages/mcp/server.js\`). Claude Code picks it up from \`.mcp.json\` when opened in the repo. Other clients:

\`\`\`json
{ "mcpServers": { "openav": { "command": "node", "args": ["/path/to/open-audiovisual/packages/mcp/server.js"] } } }
\`\`\`

Tools: \`list_examples\` (works and one-line summaries) · \`read_doc\` (architecture, writing-a-world, signals, show-control, roadmap, agents, readme) · \`scaffold_world\` (copy a donor example into a new numbered one) · \`run_checks\` (the test suite CI runs) · \`list_controllers\` / \`read_profile\` / \`validate_profile\` / \`scaffold_profile\` (MIDI controller profiles: browse, read, check, start a new one). A Claude Code skill, \`.claude/skills/create-world\`, scaffolds a world from a description.`,
  zh: `專案內附零相依的 MCP 伺服器（stdio，\`packages/mcp/server.js\`）。在專案裡開 Claude Code 會從 \`.mcp.json\` 自動載入。其他客戶端：

\`\`\`json
{ "mcpServers": { "openav": { "command": "node", "args": ["/path/to/open-audiovisual/packages/mcp/server.js"] } } }
\`\`\`

工具：\`list_examples\`（作品與一句話摘要）· \`read_doc\`（architecture、writing-a-world、signals、show-control、roadmap、agents、readme）· \`scaffold_world\`（把一個範例複製成新的編號範例）· \`run_checks\`（CI 跑的測試）· \`list_controllers\` / \`read_profile\` / \`validate_profile\` / \`scaffold_profile\`（MIDI 控制器設定檔：列出、讀取、檢查、開新檔）。Claude Code 技能 \`.claude/skills/create-world\` 可依描述建立世界。`,
};

// ---------------------------------------------------------------------------- pieces
const docUrl = (ch, locale) => `${SITE}${locale === 'zh' ? 'docs/zh/' : 'docs/'}${path.posix.basename(ch.en)}`;
/** The chapter's page on the site (/docs/<chapter>/; the p5 chapter's is /p5/). */
const chapterUrl = (ch, locale) => `${SITE}${locale === 'zh' ? 'zh/' : ''}${chapterPath(ch.id)}`;
const mdTitle = (rel) => { const m = /^#\s+(.+)$/m.exec(read(rel) || ''); return m ? m[1].trim() : null; };
const L = (locale) => (locale === 'zh' ? 1 : 0);

function pagesSection(locale) {
  const reg = registry();
  const has = (p) => reg.some((e) => e.path === p);
  const lines = [];
  for (const p of ['', 'docs/', 'docs/reference/', 'controllers/', 'devices/', 'examples/', 'p5/', 'made-with/', 'webtoe/', 'changelog/']) {
    if (!has(p)) continue;
    const e = reg.find((x) => x.path === p);
    const en = SITE + p, zh = SITE + 'zh/' + p, both = e.langs.includes('zh');
    const main = locale === 'zh' && both ? zh : en, other = locale === 'zh' ? ['English', en] : ['繁體中文', zh];
    lines.push(`- [${PAGE_TITLE[p][L(locale)]}](${main})${both ? ` ([${other[0]}](${other[1]}))` : ''}: ${PAGE_BLURB[p][L(locale)]}`);
  }
  return lines.join('\n');
}

function docsSection(locale) {
  const l = locale === 'zh' ? 'zh' : 'en';
  const lines = [
    locale === 'zh' ? `- [AGENTS.md](${SITE}AGENTS.md)：給 AI 程式代理的慣例、兩條規則、怎麼做一件作品。先讀這份。` : `- [AGENTS.md](${SITE}AGENTS.md): conventions for AI coding agents, the two rules, how to create a work. Read first.`,
    locale === 'zh' ? `- [README](${SITE}README.md)：總覽、架構圖、範例、手機遙控。` : `- [README](${SITE}README.md): overview, architecture diagram, examples, phone remote.`,
  ];
  for (const ch of CHAPTERS) {
    const title = mdTitle(ch[l]) || mdTitle(ch.en) || ch.id;
    lines.push(`- [${title}](${chapterUrl(ch, locale)}) ([Markdown](${docUrl(ch, locale)})): ${DOC_BLURB[ch.id][L(locale)]}`);
  }
  lines.push(`- [Patch bay design](${SITE}docs/design/patchbay.md): ${locale === 'zh' ? '多裝置 MIDI 與 patch bay 的設計。' : 'multi-device MIDI and the patch bay.'}`);
  lines.push(locale === 'zh'
    ? `- [全文](${SITE}llms-full.txt)：README、AGENTS.md 與手冊每一章，合成一個檔案。`
    : `- [Full text](${SITE}llms-full.txt): README, AGENTS.md and every handbook chapter in one file.`);
  return lines.join('\n');
}

function examplesSection(locale) {
  const f = getFacts();
  return f.examples.map((e) => `- [${e.id}](${SITE}examples/${e.id}/): ${exampleLine(e.id, locale)}`).join('\n');
}

function controllersSection(locale) {
  const cat = catalog();
  return cat.pages.map((d) => {
    const name = fullName(d.p, locale);
    const n = d.total;
    return `- [${name}](${detailUrl(d.p.id, locale)}): ${locale === 'zh' ? `${n} 個控制項的 MIDI 對照表` : `${n} controls, every MIDI message`}; profile ${SITE}${PROFILE_DIR}/${d.file}`;
  }).join('\n');
}

/** The device collection's own pages, listed the way the controllers are: one line each, with the file behind the page. */
export function devicesSection(locale) {
  const zh = locale === 'zh', t = zh ? devZh : devEn, pre = zh ? 'zh/' : '';
  const own = ownPages(collection());
  const fixtures = own.filter((d) => d.row.kind === 'dmx-fixture'), pages = own.filter((d) => d.row.kind !== 'dmx-fixture');
  const fx = fixtures.map((d) => {
    const m = d.data.modes;
    return `- [${d.row.name}](${SITE}${pre}${d.page}): ${zh ? `DMX 通道表，${m.length} 種模式（${m.map((x) => x.channels.length).join('/')} 通道），虛擬燈具` : `DMX channel chart, ${m.length} mode${m.length === 1 ? '' : 's'} (${m.map((x) => x.channels.length).join('/')} channels), virtual fixture`}; fixture ${SITE}packages/${d.file}`;
  });
  const dev = pages.map((d) => {
    const kind = d.row.from === 'hw-part' ? t.partKinds[d.data.kind] || d.data.kind : t.kinds[d.row.kind][0];
    const file = d.row.from === 'hw-part' ? `${SITE}${d.page}${d.row.id}.json` : `${SITE}packages/${d.file}`;
    return `- [${d.row.name}](${SITE}${pre}${d.page}): ${kind}; ${zh ? '資料' : 'data'} ${file}`;
  });
  return [`### ${zh ? 'DMX 燈具' : 'DMX fixtures'}`, '', ...fx, '', `### ${zh ? '其他設備與零件' : 'Other devices and parts'}`, '', ...dev].join('\n');
}

function packagesSection(locale) {
  const t = HOME[locale === 'zh' ? 'zh' : 'en'].start;
  return PACKAGE_GROUPS.map((g, gi) => `- ${t.groups[gi]}: ` + g.pkgs.map((p) => `\`${p}\` (${t.packages[p]})`).join(' · ')).join('\n');
}

// ---------------------------------------------------------------------------- llms.txt
/** llms.txt for a language (en → /llms.txt, zh → /zh/llms.txt). Format: llmstxt.org. */
export function llmsTxt(locale) {
  const f = getFacts();
  const zh = locale === 'zh';
  const t = HOME[zh ? 'zh' : 'en'];
  const T = (en, zhText) => (zh ? zhText : en);
  return [
    `# open-audiovisual`,
    ``,
    `> ${t.meta.definition}`,
    ``,
    T(
      `Inputs (MIDI, microphone, chords, body and hand pose, phones) publish named signals; a mapping layer routes signals to parameters; an algorithmic "world" reads only parameters and renders image and sound; a timeline, a director's console and a backstage monitor run the show. Plain ES modules, no build, no dependencies. Extracted from The Last Input (Che-Yu Wu, 2026), a 49.4-channel performance at the IRCAM residency × C-LAB, Taipei.`,
      `輸入（MIDI、麥克風、和弦、身體與手部姿態、手機）發出有名字的訊號；映射層把訊號接到參數；演算的「世界」只讀參數，產生畫面與聲音；時間軸、導演控台與後台監看負責把演出跑起來。原生 ES module，零建置、零相依。從《The Last Input》（吳哲宇，2026；IRCAM 駐村 × C-LAB，臺北，49.4 聲道表演）抽出來。`),
    ``,
    T(
      `Today: ${f.packageCount} packages, ${f.exampleCount} examples, ${f.controllerCount} MIDI controller profiles (${f.deviceCount} devices and ${f.genericCount} generic layouts), version ${f.version}; oav-p5 ${f.p5Version} (${SITE}changelog/).`,
      `目前：${f.packageCount} 個套件、${f.exampleCount} 個範例、${f.controllerCount} 份 MIDI 控制器設定檔（${f.deviceCount} 台真機與 ${f.genericCount} 種通用版型），版本 ${f.version}，oav-p5 ${f.p5Version}（${SITE}zh/changelog/）。`),
    ``,
    T(`Site: ${SITE} (English) · ${SITE}zh/ (繁體中文, Traditional Chinese)`, `網站：${SITE}（English）· ${SITE}zh/（繁體中文）`),
    T(`Repository: ${REPO}`, `原始碼：${REPO}`),
    T(`Author: Che-Yu Wu 吳哲宇 (https://cheyuwu.com)`, `作者：吳哲宇 Che-Yu Wu（https://cheyuwu.com）`),
    T(`How to cite: cite the canonical URL of the page you read. Code is MIT; examples 05 to 07 integrate artworks © Che-Yu Wu, all rights reserved.`,
      `引用方式：請引用你讀到的那一頁的正式網址。程式碼為 MIT 授權；範例 05 至 07 整合了吳哲宇的作品，版權所有。`),
    ``,
    `## Pages`,
    ``,
    pagesSection(locale),
    ``,
    `## Core concepts`,
    ``,
    CONCEPTS[zh ? 'zh' : 'en'].join('\n'),
    ``,
    `## Start`,
    ``,
    T(`- Run: \`git clone --depth 1 ${REPO}.git && cd open-audiovisual && node serve.js\` → http://localhost:8080 (no npm install; Chrome/Edge for Web MIDI and camera)`,
      `- 執行：\`git clone --depth 1 ${REPO}.git && cd open-audiovisual && node serve.js\` → http://localhost:8080（不用 npm install；Web MIDI 與鏡頭請用 Chrome／Edge）`),
    T(`- Make a new work: copy \`examples/01-hello-particles/\` to \`examples/${f.nextExampleNumber}-<name>/\`, write the World in \`main.js\`, open \`http://localhost:8080/examples/${f.nextExampleNumber}-<name>/\`.`,
      `- 做一件新作品：把 \`examples/01-hello-particles/\` 複製成 \`examples/${f.nextExampleNumber}-<名稱>/\`，在 \`main.js\` 寫 World，打開 \`http://localhost:8080/examples/${f.nextExampleNumber}-<名稱>/\`。`),
    T(`- Verify: \`git fetch --unshallow --tags\` once (some tests read the history), then \`npm test\` (node --test) passes; the example loads with zero console errors (a refused \`ws://localhost:7457\` monitor connection is expected when no monitor runs).`,
      `- 驗證：先跑一次 \`git fetch --unshallow --tags\`（有些測試要讀歷史），\`npm test\`（node --test）全過；範例載入時 console 沒有錯誤（沒開監看時，被拒絕的 \`ws://localhost:7457\` 連線是正常的）。`),
    ``,
    `## Docs`,
    ``,
    docsSection(locale),
    ``,
    `## MCP server`,
    ``,
    MCP[zh ? 'zh' : 'en'],
    ``,
    `## Examples`,
    ``,
    T(`Each runs in the browser without hardware (on-screen piano, QWERTY keys, simulated performer or drum machine). Live at ${SITE}examples/<dir>/, source in \`examples/<dir>/main.js\`.`,
      `每個都能在瀏覽器裡免硬體執行（螢幕鋼琴、QWERTY 鍵、模擬演奏者或鼓機）。線上位址 ${SITE}examples/<dir>/，原始碼在 \`examples/<dir>/main.js\`。`),
    ``,
    examplesSection(locale),
    ``,
    T(`Examples 05–07 integrate artworks © Che-Yu Wu (2020–2023), all rights reserved; the framework is MIT.`, `範例 05–07 整合了吳哲宇的作品（2020–2023），版權所有；框架為 MIT 授權。`),
    ``,
    `## MIDI controllers`,
    ``,
    T(`${f.controllerCount} controller profiles, one page each with every control's exact MIDI message (channel, CC or note), LED feedback and cited sources. The profile JSON is the data behind the page.`,
      `${f.controllerCount} 份控制器設定檔，每台一頁，列出每個控制項確切的 MIDI 訊息（頻道、CC 或音符）、LED 回饋與引用出處。設定檔 JSON 就是這一頁背後的資料。`),
    ``,
    controllersSection(locale),
    ``,
    T(`No controller at hand: ${SITE}controllers/web-midi/ is one in the browser. Faders, knobs, an XY pad and eight pads send real MIDI through Web MIDI (Chrome, Edge) to a port you pick, the IAC Driver on a Mac or loopMIDI on Windows, and on into TouchDesigner (MIDI In CHOP channels ch1ctrl20, ch1n36), Ableton or Resolume. Defaults: CC 20–23, XY on CC 74 and 71, notes 36–43, channel 1; ?ch=, ?cc=, ?xy=, ?note= change them. Every controller page does the same with its own faceplate (Send MIDI, #send-midi): the real unit's channels and numbers, so a TouchDesigner mapping made there fits the unit, and a TouchDesigner column in its MIDI table. Embedded: <oav-controller midi-out="ask"> or the iframe's ?out=ask (first IAC / loopMIDI port after a click), ?out=virtual, ?out=<port>; Release all sends a note-off only for the notes it sent.`,
      `手邊沒有控制器：${SITE}zh/controllers/web-midi/ 就是瀏覽器裡的一台。推桿、旋鈕、XY 板和八個打擊墊經過 Web MIDI（Chrome、Edge）送出真的 MIDI，到你選的埠，Mac 的 IAC Driver 或 Windows 的 loopMIDI，再進 TouchDesigner（MIDI In CHOP 的頻道 ch1ctrl20、ch1n36）、Ableton 或 Resolume。預設 CC 20～23，XY 是 CC 74 和 71，音符 36～43，頻道 1，網址加 ?ch=、?cc=、?xy=、?note= 可以改。每個控制器頁也能用自己的面板這樣送（送出 MIDI，#send-midi）：頻道和編號跟真機一樣，在那裡做的 TouchDesigner 對應接上真機也對得上，MIDI 表格還多了 TouchDesigner 欄。嵌入時用 <oav-controller midi-out="ask"> 或 iframe 的 ?out=ask（按下後選第一個 IAC／loopMIDI 埠）、?out=virtual、?out=<埠名>。全部放開只對它送出過的音送 note-off。`),
    ``,
    `## Devices`,
    ``,
    T(`Every device in one list: ${SITE}${HUB_PATH} (MIDI controllers, DMX fixtures, cameras, audio interfaces, LED and DMX interfaces, sensors, electronic parts). Each DMX fixture has a page with every mode's channel table and the code that patches it; each record or part with OAV code has one too. The file behind each page is named on its line.`,
      `每一台設備都在同一個清單：${SITE}zh/${HUB_PATH}（MIDI 控制器、DMX 燈具、鏡頭、音訊介面、LED 與 DMX 介面、感測器、電子零件）。每台 DMX 燈具有一頁，列出各模式的通道表和 patch 它的程式碼。有 OAV 程式能接到的紀錄與零件也各有一頁。每一行寫出那一頁背後的檔案。`),
    ``,
    devicesSection(locale),
    ``,
    `## Packages`,
    ``,
    T(`${f.packageCount} packages under \`packages/<name>/\`, imported as \`@openav/<name>\` through an import map.`, `${f.packageCount} 個套件在 \`packages/<name>/\`，透過 import map 以 \`@openav/<name>\` 引入。`),
    ``,
    packagesSection(locale),
    ``,
    `## Optional`,
    ``,
    `- [Roadmap](${SITE}docs/${zh ? 'zh/' : ''}roadmap.md): ${DOC_BLURB.roadmap[L(locale)]}`,
    `- [Lab integration](${SITE}docs/${zh ? 'zh/' : ''}lab-integration.md): ${DOC_BLURB['lab-integration'][L(locale)]}`,
    `- [WebToe](https://github.com/frank890417/WebToe): ${T('sister project, a node-based dataflow engine that imports TouchDesigner projects.', '姊妹專案，能匯入 TouchDesigner 專案的節點式資料流引擎。')}`,
    ``,
  ].join('\n');
}

// ---------------------------------------------------------------------------- HTML → plain text
const BLOCK_TAGS = 'div|p|section|article|nav|header|footer|main|figure|figcaption|ul|ol|table|thead|tbody|tfoot|center|details|blockquote|picture|video|audio|svg|dl';
const KNOWN = new RegExp(`^(?:${BLOCK_TAGS}|span|a|img|source|br|hr|b|strong|i|em|code|kbd|sup|sub|small|big|u|s|del|ins|mark|abbr|font|li|dt|dd|tr|td|th|summary|h[1-6]|pre|tt|samp|var|cite|q|time|noscript)$`, 'i');
const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&');
const squash = (s) => s.replace(/\s+/g, ' ').trim();
const attrOf = (tag, name) => { const m = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(tag); return m ? decode(m[1] ?? m[2]) : ''; };

/** Strip every known HTML tag out of a fragment, keeping its text (and its links as [text](url)). */
function flatten(s) {
  return s
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<img\b[^>]*>/gi, (m) => attrOf(m, 'alt'))
    .replace(/<a\b[^>]*>([\s\S]*?)<\/a>/gi, (m, inner) => {
      const text = squash(flatten(inner)), href = attrOf(m.slice(0, m.indexOf('>') + 1), 'href');
      return text ? (href && !href.startsWith('#') ? `[${text}](${href})` : text) : '';
    })
    .replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, (m, inner) => '`' + decode(inner.replace(/<[^>]+>/g, '')) + '`')
    .replace(/<\/?([a-z][a-z0-9]*)\b[^>]*>/gi, (m, name) => (KNOWN.test(name) ? '' : m));
}

function cleanHtmlChunk(src) {
  let s = src;
  s = s.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '');
  // <pre><code>…</code></pre> → a fenced block
  s = s.replace(/<pre\b[^>]*>\s*(?:<code\b[^>]*>)?([\s\S]*?)(?:<\/code>)?\s*<\/pre>/gi, (m, body) => '\n\n```\n' + decode(body.replace(/<[^>]+>/g, '')).replace(/^\n|\n$/g, '') + '\n```\n\n');
  // tables → one line per row, cells joined by " | "
  s = s.replace(/<table\b[\s\S]*?<\/table>/gi, (tbl) => {
    const rows = [...tbl.matchAll(/<tr\b[\s\S]*?<\/tr>/gi)].map((r) => [...r[0].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => decode(squash(flatten(c[1])))).filter(Boolean).join(' | ')).filter(Boolean);
    return '\n\n' + rows.join('\n') + '\n\n';
  });
  s = s.replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (m, n, inner) => `\n\n${'#'.repeat(n)} ${decode(squash(flatten(inner)))}\n\n`);
  s = s.replace(/<summary\b[^>]*>([\s\S]*?)<\/summary>/gi, (m, inner) => `\n\n**${squash(flatten(inner))}**\n\n`);
  s = s.replace(/<li\b[^>]*>/gi, '\n- ').replace(/<\/li>/gi, '');
  s = s.replace(/<(b|strong)\b[^>]*>([\s\S]*?)<\/\1>/gi, (m, t, inner) => `**${squash(flatten(inner))}**`);
  s = s.replace(/<(i|em)\b[^>]*>([\s\S]*?)<\/\1>/gi, (m, t, inner) => `*${squash(flatten(inner))}*`);
  s = s.replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, (m, inner) => '`' + decode(inner.replace(/<[^>]+>/g, '')) + '`');
  s = s.replace(/<br\s*\/?>/gi, '\n').replace(/<hr\s*\/?>/gi, '\n\n---\n\n');
  s = s.replace(new RegExp(`</?(?:${BLOCK_TAGS})\\b[^>]*>`, 'gi'), '\n\n');
  s = flatten(s);
  return s.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n');
}

/**
 * Markdown with HTML in it → Markdown without. Fenced code and `inline code` are left exactly as written;
 * outside them, known HTML tags are removed (tables become "a | b" rows, links become [text](url), images
 * become their alt text, comments vanish). Unknown angle-bracket words such as <name> are text and stay.
 */
export function htmlToText(md) {
  const out = [];
  let buf = [], fence = null;
  const flush = () => {
    if (!buf.length) return;
    const raw = buf.join('\n');
    buf = [];
    if (!/<[a-zA-Z!/]/.test(raw)) { out.push(raw); return; }
    const spans = [];
    const guarded = raw.replace(/`[^`\n]+`/g, (m) => { spans.push(m); return `\u0000${spans.length - 1}\u0000`; });
    out.push(cleanHtmlChunk(guarded).replace(/\u0000(\d+)\u0000/g, (m, i) => spans[+i]));
  };
  for (const line of md.split('\n')) {
    const m = /^\s*(```+|~~~+)/.exec(line);
    if (fence) { out.push(line); if (m && m[1][0] === fence[0] && m[1].length >= fence.length) fence = null; continue; }
    if (m) { flush(); fence = m[1]; out.push(line); continue; }
    buf.push(line);
  }
  flush();
  return out.join('\n').replace(/\n{3,}/g, '\n\n');
}

// ---------------------------------------------------------------------------- llms-full.txt
/**
 * The API reference as plain text, from docs/reference/reference.json (written by tools/build-reference.mjs, which runs before
 * this file's generator): one line per entry (name, kind, package, signature, summary, what to do first), and the first example of
 * each oav-p5 entry, so a model can answer "how do I read the microphone level" from this one file.
 */
export function referenceFull() {
  const raw = read('docs/reference/reference.json');
  if (raw === null) return '';
  const ds = JSON.parse(raw);
  const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const byCat = new Map();
  for (const e of ds.entries) { if (!byCat.has(e.category)) byCat.set(e.category, []); byCat.get(e.category).push(e); }
  const out = [`\n\n---\n\n<!-- source: docs/reference/reference.json -->\n\n# API reference (generated)\n\n> ${ds.count} public names of oav-p5 ${ds.p5Version} and every package, read from the code and checked against it in CI. Page: ${SITE}docs/reference/ (search it, every name has an anchor: #micLevel). Data: ${SITE}docs/reference/reference.json. An oav-p5 example starts, in a sketch, with this line: \`document.head.prepend(Object.assign(document.createElement('script'), { src: '${SITE}p5/oav-p5.js' }));\``];
  for (const [cat, list] of byCat) {
    out.push(`\n## ${cat}\n`);
    for (const e of list) {
      const names = [e.name, ...e.aliases].map((n) => `\`${n}\``).join(', ');
      const head = `- ${names} (${e.kind}, ${e.package}${e.documented ? '' : ', no description yet'}): \`${clean(e.signature)}\`${e.summary ? ' — ' + clean(e.summary.en) : ''}`;
      const extra = [];
      if (e.value && e.value.range) extra.push(`range ${e.value.range}`);
      if (e.needs) extra.push(`before it has a value: ${clean(e.needs.en)}`);
      out.push(head + (extra.length ? ` (${extra.join('; ')})` : ''));
      const ex = e.package === 'oav-p5' ? e.examples[0] : null;
      if (ex) out.push('\n```js\n' + ex.code.replace(/\n+$/, '') + '\n```\n');
    }
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n') + '\n';
}

/** README + AGENTS.md, then every docs chapter in the handbook's order, so llms-full.txt and /docs/ never disagree. */
export const LLMS_SOURCES = ['README.md', 'AGENTS.md', ...CHAPTERS.map((c) => c.en)];

export function llmsFull() {
  const f = getFacts();
  const reg = registry();
  const has = (p) => reg.some((e) => e.path === p);
  const cat = catalog();
  const head = `# open-audiovisual — full text for language models

> Every document of open-audiovisual in one file: README, AGENTS.md and every chapter of the handbook (docs/).
> Generated by tools/build-home.mjs from the repository (version ${f.version}); the short index is /llms.txt (${SITE}llms.txt, Traditional Chinese: ${SITE}zh/llms.txt).
> Site: ${SITE} (English) · ${SITE}zh/ (繁體中文)
> Handbook: ${SITE}docs/ · MIDI controller library: ${SITE}controllers/ · Device collection (DMX fixtures, cameras, audio interfaces, parts): ${SITE}devices/ · WebToe, the sister engine: ${SITE}webtoe/${has('examples/') ? `\n> Examples: ${SITE}examples/` : ''}${has('p5/') ? `\n> p5.js in one line: ${SITE}p5/ (oav-p5 ${f.p5Version})` : ''}${has('changelog/') ? `\n> Changelog: ${SITE}changelog/` : ''}
> Repository: ${REPO} (MIT)
> Today: ${f.packageCount} packages, ${f.exampleCount} examples, ${f.controllerCount} MIDI controller profiles (${f.deviceCount} devices, ${f.genericCount} generic layouts).

## MIDI controllers at a glance

One page and one JSON profile each; the page lists every control with its exact MIDI message.

${cat.pages.map((d) => `- ${fullName(d.p, 'en')}: ${d.total} controls · ${detailUrl(d.p.id, 'en')} · ${SITE}${PROFILE_DIR}/${d.file}`).join('\n')}
`;
  return head + LLMS_SOURCES.filter((src) => read(src) !== null).map((src) =>
    `\n\n---\n\n<!-- source: ${src} -->\n\n` + htmlToText(read(src)).trim()).join('') + '\n' + referenceFull();
}
