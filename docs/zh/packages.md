# 套件一覽

三十四個套件放在 `packages/<name>/`。每一個都是純 ES module，沒有任何相依套件。在網頁裡透過 import map，用 `@openav/<name>` 引入（照抄 `examples/01-hello-particles/index.html` 裡那份就好）。目前還沒有發布到 npm。

| 層 | 套件 |
|---|---|
| L1 輸入 | `midi` · `audio` · `chord` · `pose` · `leap` · `keys` · `drums` |
| L2 映射 | `mapping` · `chop` |
| L3 世界 | `stage` · `world-webtoe` |
| L4 輸出 | `sound` · `osc` · `out` · `dmx` · `output` · `align` · `record` · `fab` · `hw`（MIDI 輸出在 `midi` 裡） |
| 主軸 | `timeline` · `score` · `pattern` · `console` · `monitor` · `sync` |
| 手機 | `relay` · `surface` · `remote` · `tile` |
| 膠水 | `core` · `show` · `devices` · `mcp` |

子路徑入口（`@openav/remote/host`、`@openav/relay/server`、`@openav/surface/layout`、`@openav/surface/auto`）在瀏覽器裡要各自在 import map 加一行，例如 `"@openav/remote/host": "../../packages/remote/host.js"`。

## @openav/core

膠水 · 共用的語言：`Signals`、`Params`、`Loop`、`Bus`。

| 匯出 | 簽章 |
|---|---|
| `Signals` | `new Signals()` · `define(name, { kind, min, max, unit, description, source })` · `set(name, value)` · `pulse(name, payload = 1)` · `get(name)` · `norm(name)` → 0..1 · `on(name, cb(value, name))` → 取消訂閱函式 · `onAny(cb(name, value, meta))` → 取消訂閱函式 · `list()` → `[{ name, value, at, kind, min, max, … }]` |
| `Params` | `new Params(schema = [])` · `add(entries)` · `get(key)` · `clamp(key, v)` · `override(key, v)` · `clearOverride(key)` · `clearAllOverrides()` · `isOverridden(key)` · `firePulse(key)` · `onPulse(key, cb)` → 取消訂閱函式 · `resolve(base)` → 狀態 · `schema`、`overrides` |
| `Loop` | `new Loop(onFrame(dt, now), { maxDt = 0.1, clock, raf, manual = false, heartbeat })` · `start()` · `stop()` · `step(dt)` → `boolean`（跑一個長度 `dt` 秒的影格，不夾上限）· `fps`、`running`、`manual`。`clock()` → 毫秒（預設 `performance.now`），`raf(cb)` → 下一格（預設 `requestAnimationFrame`），注入 `raf` 或 `manual` 會關掉分頁藏起來時的 Worker 心跳（`heartbeat: true` 可打開）。見[自己驅動影格](show-control.md#driving-the-frames-yourself) |
| `Bus` | `new Bus()` · `on(event, cb)` → 取消訂閱函式 · `off(event, cb)` · `emit(event, payload)` |

```js
import { Signals, Params, Loop } from '@openav/core';
const signals = new Signals();
signals.define('breath/pressure', { min: 0, max: 1 });
signals.on('breath/pressure', (v) => console.log(v));
signals.set('breath/pressure', 0.4);
```

## @openav/show

膠水 · `createShow(options)`：呼叫一次，以一個世界為中心組好整場演出，再把每個部分交給你。選項、模組和回傳值見[演出控制](show-control.md#createshow)，`loop`、`monitor`、`console`（控台的 `keys`）決定誰來給影格、後台推送送去哪裡、哪些鍵操作控台。`sync` 讓這個頁面成為好幾個演同一場的頁面之一（主控端或從屬端，見 [`@openav/sync`](#openav-sync)）。同一個頁面加上 `?output` 就是乾淨的輸出：只剩黑底上的舞台，沒有控台（[`@openav/output`](#openav-output)）。

```js
import { createShow } from '@openav/show';
const show = await createShow({ world, modules: { keys: { base: 48 }, sound: true } });
```

## @openav/midi

L1 輸入與 L4 輸出 · Web MIDI 的輸入與輸出，可以同時接很多台裝置，還有照實體硬體做的螢幕控制器。

| 匯出 | 簽章 |
|---|---|
| `Midi` | `new Midi({ signals, filterOut = 'IAC', requestAccess, echoWindow = 40, prefer = [] })` · `enable(preferredOut = '')` → `Promise<boolean>` · `devices()` → `[{ slug, name, listening }]` · `setListening(slug, on)` · `onDevices(fn)` · `onOutput(fn({ text, reason, next }))` · `listen(fn(bytes, port))` · `selectOutput(name)` → `boolean`（並記住成你的選擇）· `outputFor(nameOrRegExp)` · `send(bytes)` · `noteOn(note, vel = 100, ch = 1)` · `noteOff(note, ch = 1)` · `cc(cc, val, ch = 1)` · `panic()` · `dispose()` · hook：`onCC`、`onNote`、`onMessage`、`onSend`、`onDeviceChange` · `out`、`outputs`、`preferredOut`、`echoDropped` |
| 輸出熱插拔、回音 | `pickOutput(outputs, { preferred, prefer })` · `reselectOutput({ current, outputs, preferred, prefer })` → `{ next, changed, reason, text }` · `EchoGuard({ window })`（`sent(bytes)`、`isEcho(bytes)`）：`Midi` 背後的純邏輯，見[演出控制](show-control.md#midi-output-and-panic) |
| 總譜轉 MIDI | `new ScoreMidi({ midi, channel = 15, segment = { note: 36 }, cue = { note: 84 }, length, scrub, enabled })` · `segment({ index, cause })` · `cue({ name, n })`：把段落切換和 cue 變成 note 與 CC，見[總譜與導演](score.md#score-to-midi) |
| 解析 | `parseMessage(bytes)` → 事件 · `encodeMessage(event)` → 位元組 · `genericSignals(event, { device })` · `publish(signals, list)` · `describe(event)` · `relativeDelta(value, mode)`、`relativeValue(delta, mode)`、`RELATIVE_MODES` · `bendToUnit`、`unitToBend`、`BEND_CENTER` |
| 控制器 | `MidiController`、`MidiControllers`、`controllerRoutes(profile, bindings)`、`PROFILES`、`profileById(id)`、`ControllerView`、`mountMidiPanel(el, controllers, opts)`、`linkControllers`，以及 profile 輔助函式（`validateProfile`、`normalizeProfile`、`matchProfile`…） |
| Web MIDI shim | `createVirtualMIDIAccess({ name, onOutput(bytes, timestamp), onClear })`、`virtualRequestMIDIAccess`、`splitMidi(bytes)`：它的輸出會連同每次送出的時間戳被聽到 |
| `MidiClock`（`clock.js`） | `new MidiClock({ ppq = 24, beatsPerBar = 4 })` · `feed(bytes, t)` → `'clock'·'start'·'continue'·'stop'·'spp'·'dupe'` · `bpm` · `phaseAt(t)` → `{ pos, bar, beat, bpm, running }` · `anchor()` · `state(t)`：跟著外部 MIDI 時鐘（[和 Strudel 一起用](strudel.md)） |
| 嵌入 | `createController(profile, { profiles, signals, channel, follow, midi, requestAccess, filterOut, telemetry })` → `ControllerHost`（`on(event, fn)`、`set`、`press`、`release`、`values`、`mount(el)`、`learn()`、`dispose()`）· `loadProfile(idOrUrl)` · `packages/midi/element.js` 裡的 `<oav-controller>` 元素 · `embed.js` 裡的嵌入協定輔助函式 |

```js
import { Midi } from '@openav/midi';
const midi = new Midi({ signals });
await midi.enable();
midi.noteOn(60, 100, 1);
```

訊號：見[訊號一覽](signals.md#openavmidi)。控制器、profile 和 shim：見 [MIDI 控制器與嵌入](controllers.md)。

## @openav/audio

L1 輸入 · 麥克風（或任何音訊節點）的分析。

| 匯出 | 簽章 |
|---|---|
| `AudioAnalyzer` | `new AudioAnalyzer({ signals, fftSize = 2048, smooth = 0.7, hits = 'floor' })` · `enableMic()` · `enableElement(mediaEl)` · `input()` → 一個可以接進去的 `AnalyserNode` · 每個影格呼叫 `update()` → `{ rms, peak, low, mid, high, centroid, onset, kick, snare, hat }` |
| `loadSong` | `await loadSong(src, { map, ctx, signals, at, lead, volume, bpm, first, onProgress, … })` → 一個 `Song`：抓檔、解碼、讀過 |
| `Song` | `new Song({ map, buffer, ctx, signals, at = 0, lead = 0, volume = 1, decay = 0.12, silent, output })` · 每格 `timeline.advance(song.drive(timeline, dt))`、`song.update(timeline.t)` · `heard` · `play(pos)` · `pause()` · `use({ map, buffer })` · `enable()` |
| `analyzeSong`、`analyzeSongAsync` | `(audio, { bpm, first, minBpm = 60, maxBpm = 200, sensitivity = 1 })` → 歌的地圖 `{ bpm, confidence, beats, onsets, rate, curves, duration }`，純資料 |
| `checkSongMap`、`SONG_MAP_FORMAT` | 說出檔案裡的地圖哪裡不對 · `'openav-song-map'` |
| `KnockDetector`、`Together` | `{ own(t, bands), expect(t, dur), step(t, bands) }`，在 `AudioAnalyzer({ knock: true })`、`own(node)`、`expect()` 底下 · `new Together({ window = 2, full = 4, tight = 0.08, pitch = 0, signals })` · `hit({ t, who, pitch })` · `update(t)` → `{ together, count, sync }` |
| `HeardClock` | `new HeardClock(ctx)` · `heard` · `heardAt(event.timeStamp)` · `pageTime(contextTime)` · `latency` · `live` |

```js
import { AudioAnalyzer } from '@openav/audio';
const audio = new AudioAnalyzer({ signals });
await audio.enableMic();          // from a click
// every frame: audio.update();
```

## @openav/chord

L1 輸入（一種分析器）· 把彈下的音歸成一次一次的彈奏（gesture），發布協和度、三和弦和音堆。

| 匯出 | 簽章 |
|---|---|
| `ChordDetector` | `new ChordDetector({ window = 80, onChord, signals })` · `noteOn(note, vel = 0.8)` · `noteOff(note)` · `analyze(notes, vels)` → 分析結果（純函式） |

```js
import { ChordDetector } from '@openav/chord';
const chord = new ChordDetector({ signals });
signals.on('midi/note/on', ({ note, vel }) => chord.noteOn(note, vel));
signals.on('midi/note/off', ({ note }) => chord.noteOff(note));
chord.analyze([60, 64, 67]).chordType;   // 'major'
```

## @openav/pose

L1 輸入 · 用 MediaPipe 從鏡頭追蹤身體和手，全部在本機運算。

| 匯出 | 簽章 |
|---|---|
| `PoseTracker` | `new PoseTracker({ signals, mirror = true })` · `enable({ videoEl })`（要從點擊事件呼叫）· `stop()` · `skeleton(ctx, w, h, { color, lineWidth })` · `landmarks`、`running` |
| `HandTracker` | `new HandTracker({ signals, mirror = true })` · `enable({ videoEl })` · `stop()` · `skeleton(ctx, w, h, { colorLeft, colorRight, lineWidth })` · `hands`、`running` |

```js
import { HandTracker } from '@openav/pose';
const hands = new HandTracker({ signals });
button.onclick = () => hands.enable();
```

## @openav/leap

L1 輸入 · 透過這台電腦的橋接程式讀 Leap Motion／Ultraleap 的手（`node packages/leap/bridge/leap-bridge.mjs`，`ws://127.0.0.1:6437`）。同一支橋接也講舊的 LeapJS 協定，所以 2014–2021 年用 `leap.js` 寫的作品不用改就能跑。

| 匯出 | 簽章 |
|---|---|
| `LeapInput` | `new LeapInput({ signals, url, reconnect = true, fingers = true, box, thresholds })` · `connect()` · `disconnect()` · `simulate({ target })` → `stop()` · `skeleton(ctx, w, h, { view, colorLeft, colorRight, lineWidth })` · `mountPanel(el)` · `onFrame(fn)` · `onStatus(fn)` · `ingest(msg)` · `hands`、`frame`、`status`、`device` |
| 幀 | `V6Converter`（原始格式 → LeapJS v6）· `handsOf(msg)` · `normalizePoint(p, box)` · `handAngles(direction, normal)` · `mockHand(o)` · `mockFrame(t)` |
| 手勢 | `HandGestures` · `Hysteresis(on, off)` · `THRESHOLDS`（單手捏 0.86／0.5、雙手捏 0.8／0.5、握拳 0.8／0.5） |

```js
import { LeapInput } from '@openav/leap';
const leap = new LeapInput({ signals }).connect();   // ws://127.0.0.1:6437/v6.json
leap.onFrame(() => leap.skeleton(ctx, w, h));          // joints in mm: leap.hands
// no sensor: leap.simulate() — mouse = right palm, press = pinch
```

## @openav/keys

L1 輸入 · 螢幕鋼琴、電腦鍵盤演奏和一位模擬演奏者，全都發布 `midi/note/on|off`。

| 匯出 | 簽章 |
|---|---|
| `mountKeys` | `mountKeys(container, { signals, chord, base = 48, octaves = 2, sim = true, capture = true })` → `{ piano, sim, update(dt), dispose(), captureBox }` |
| `KeysPiano` | `new KeysPiano(container, { base, octaves, semitones, fill, keyWidth, velocity, minBase, maxBase, onNote, onOctave })` · `press(note, vel01)` · `release(note)` · `releaseAll()` · `setBase(n)` · `handleKeyDown(e)`、`handleKeyUp(e)` · `captureEnabled` |
| `SimPlayer` | `new SimPlayer({ press, release, base = 60, scale = [0, 2, 4, 7, 9], density = 1 })` · `toggle(on)` · `update(dt)` |
| `PIANO_KEYMAP` | `{ a: 0, w: 1, s: 2, … ';': 16 }` |

```js
import { mountKeys } from '@openav/keys';
const keys = mountKeys(document.querySelector('#keys'), { signals, base: 48 });
// every frame: keys.update(dt);
```

## @openav/drums

L1 輸入與 L4 輸出 · 合成鼓組、16 步音序器和它的格狀介面。發布的 `drum/*` 跟麥克風偵測鼓點時的長得一樣。

| 匯出 | 簽章 |
|---|---|
| `mountDrums` | `mountDrums(container, { signals, engine, autoEnableEngine = true, onStep, onHit, onTakeover, bpm = 112, pattern, clock = 'frame', lang })` → `{ seq, engine, root, clock, play(on), setPattern(p, { text }), setBpm(bpm), update(dt), deliver(), phase(), now(), info(), dispose() }`，`clock: 'lookahead'` 照鼓組的音訊時鐘提前排程（oav-p5 0.6 用這個），也能照寫的樣子打編譯好的一行節奏，`lang: 'zh'` 軌道名用中文，`rhythm: <@openav/pattern>`（或 `useRhythm(mod)`）讓格子上方那一行可以直接改、點格子會改寫它，附 `history`／`undo()`、複製、在 Strudel 打開（0.7） |
| `DrumSequencer` | `new DrumSequencer({ onHit(lane, vel), onStep(i, n), bpm = 112, swing = 0.12, humanize = 0.35, pattern = 'four on floor' })` · `setPattern(nameOrGrid)` · `toggleCell(lane, i)` · `toggle(on)` · `update(dt)` · `grid`、`bpm`（逐幀推進的時鐘） |
| `DrumScheduler`、`DrumTransport` | 提前排程的時鐘：格子或編譯好的一行節奏 → 帶時間的事件，小節位置用速度錨點換成秒（不累積漂移），外層是 Web Worker 心跳、音訊時鐘、聽到時才告訴頁面的步與鼓，`follow({ pos, at, bpm })` 跟著外部時鐘打（小誤差用速度慢慢拉回，大誤差直接跳到它的格線上）、`followInfo()`、`unfollow()` |
| `drumEngine` | `drumEngine({ samples })` → 一個聲音引擎（見[聲音](show-control.md#sound)），`noteOn(note, vel, time)` 在自己 AudioContext 的 `time` 響，回傳 `{ time, cancel() }` |
| `PATTERNS`、`GM` | 節奏型預設，以及 General MIDI 鼓的音符編號 `{ kick: 36, snare: 38, clap: 39, tom: 45, hat: 42, openhat: 46 }` |

```js
import { mountDrums } from '@openav/drums';
const drums = mountDrums(document.querySelector('#drums'), { signals });
// every frame: drums.update(dt);
```

## @openav/mapping

L2 映射 · 從訊號接到參數的路由，含曲線、平滑、learn，以及可以存檔的設定組（profile）。

| 匯出 | 簽章 |
|---|---|
| `Mapper` | `new Mapper({ signals, params, profile = 'default', onChange, onLearn, base })` · `addRoute(route)` · `removeRoute(id)` · `routesFor(target)` · `learn(target)` · `update(dt)` · `toJSON()` · `fromJSON(routes)` · `save()` · `load()` · `dispose()` · `routes`、`learnTarget` |
| `LearnWizard` | `new LearnWizard({ mapper, keys, onChange })` · `start()` · `skip()` · `back()` · `stop()` · `sync()` · `active`、`current`、`index`、`total`、`done`、`added`：「依序對應旋鈕」，見[總譜與導演](score.md#map-the-knobs-in-order) |

```js
import { Mapper } from '@openav/mapping';
const mapper = new Mapper({ signals, params });
mapper.addRoute({ source: 'midi/cc/74', target: 'bloom', curve: 'exp', smooth: 0.1 });
// every frame: mapper.update(dt);
// a knob that nudges the timeline instead of replacing it, and gives the param back when you let go:
// mapper.base = () => timeline.state();
// mapper.addRoute({ source: 'midi/cc/71', target: 'bloom', mode: 'trim', outMin: -0.3, outMax: 0.3, release: 4 });
```

完整說明：見[映射](mapping.md)。

## @openav/chop

L2 映射 · 數值隨時間的變化，像 TouchDesigner 的 CHOP 那樣塑形：Lag、Trigger（這裡叫 `envelope`）、Speed、Spring、Trail、Slope、Count。純邏輯，沒有自己的時鐘：每一步都告訴它過了幾秒，並在那段時間裡精確求解，所以 30 fps 和 144 fps 畫出同一條曲線。參數意義參考 TouchDesigner 官方文件（Derivative），程式由 OAV 自行實作。在 p5 草圖裡，oav-p5 把它們做成一行一個：見 [p5 一行注入](p5.md#values-over-time-lag-env-speed-spring-trail)。

| 匯出 | 簽章 |
|---|---|
| `approach` | `approach(current, target, seconds, dt)` → 一極點 lag 的一步，`seconds`＝跟上 63% 變化的時間（`@openav/mapping` 的 `smooth` 就是用它算） |
| `Lag` | `new Lag({ up = 0.1, down = up })` · `step(input, dt, up?, down?)` → 輸出 · `reset(v?)`：上升用 `up`、下降用 `down`（Lag CHOP 的 Lag 1／Lag 2），秒數是 TouchDesigner 的（大約跟上 90% 變化的時間） |
| `envelope` | `envelope(times, t, attack = 0.01, decay = 0.3, peak = 1)` → Trigger CHOP 在時間 `t` 的值（事件時間 `times`，秒，舊的在前）：直線上升（0 → peak），`decay` 秒後剛好回到 0，還沒落完又觸發，從當下的高度接著走 · `envelopeStage(elapsed, attack, decay, from, peak)` |
| `Speed` | `new Speed()` · `step(rate, dt)` → 位置：每秒加 `rate` |
| `Spring` | `new Spring({ stiffness = 100, damping = 6 })` · `step(target, dt)` → 位置（另有 `velocity`）：掛在彈簧上的質點被拉向輸入，精確解 · `springStep(x, v, target, k, c, dt)` → `[x, v]` |
| `Trail` | `new Trail({ seconds = 2, rate = 60 })` · `step(value, dt)` → 最近 `seconds` 秒，每秒 60 個值再加上最新的一個，舊的在前，長度固定 |
| `Slope` | `new Slope()` · `step(value, dt)` → 每秒變化量 |
| `Count` | `new Count({ threshold = 0.5 })` · `step(on, limit = 0)` → 打開過幾次，給 limit 就在 0 … limit − 1 之間循環 · `wrapCount(total, limit)` |
| `TD_LAG_RATIO`、`DEFAULTS` | `Math.LN10`：這裡有兩種秒數。`Lag` 與 `lag()` 收的是 TouchDesigner Lag CHOP 的秒數（大約是跟上 90% 變化的時間），所以 `lag(x, 0.1)` 動起來就像 Lag CHOP 設 0.1，`Lag` 內部再除以 `TD_LAG_RATIO`（2.3）換成時間常數。`approach(…, seconds)` 收的就是時間常數本身（跟上 63%，`@openav/mapping` 的 `smooth` 一向是這個意思），上面那些預設值 |

```js
import { Lag, envelope } from '@openav/chop';
const vu = new Lag({ up: 0.03, down: 0.4 });       // opens at once, closes slowly
// every frame: r = 50 + vu.step(level, dt) * 300; pump = envelope(kickTimes, now, 0.01, 0.3);
```

## @openav/stage

L3 世界 · 世界的外殼：管生命週期、彙整參數，本身不負責繪圖。

| 匯出 | 簽章 |
|---|---|
| `Stage` | `new Stage({ container, params, signals, io = {} })` · `register(world)` · `activate(name)`（非同步）· `frame(dt, baseState)` → 狀態 · `active`、`activeName`、`worlds`、`io` |
| `createCanvas` | `createCanvas(container, { alpha = false })` → `{ canvas, ctx, fit() → { w, h }, dispose() }` |

```js
import { Stage, createCanvas } from '@openav/stage';
const stage = new Stage({ container, params, signals });
stage.register(world);
await stage.activate(world.name);
// every frame: const state = stage.frame(dt, timeline.state());
```

## @openav/world-webtoe

L3 世界 · 把一張 [WebToe](https://github.com/frank890417/WebToe) 節點網路當成世界來演奏，參數會送進網路裡的 `ext('name', fallback)` 綁定。

| 匯出 | 簽章 |
|---|---|
| `webtoeWorld` | `webtoeWorld({ name = 'webtoe', app = 'https://webtoe.openaudiovisual.com/', project, params = [], extra })` → 一個世界 |

見[寫一個世界](writing-a-world.md#a-webtoe-patch)。

## @openav/sound

L4 輸出 · 頁面裡的樂器，背後是一份精簡的引擎介面約定。有 Salamander 平台鋼琴、敲擊琴、弦樂、風琴、合唱、豎琴和合成器音色，從選單挑，引擎的參數會變成 `sound/*` 參數。

| 匯出 | 簽章 |
|---|---|
| `Sound` | `new Sound({ signals, params, engine, instrument, remember, picker })` · `enable()`（要從點擊事件呼叫）· 每個影格呼叫 `update(state)` · `setInstrument(id)` · `instrument` · `status` · `onChange(cb)` · `dispose()` · `enabled` |
| `toneEngine` | `toneEngine({ instrument = 'synth/pad', baseUrl, instruments, cdn, drumChannel = 10 })` → 帶有 `cutoff`、`space`、`volume` 參數的引擎，再加上樂器自己的參數 |
| `registerInstrument` | `registerInstrument({ id, name, category, params, defaults, credit, create(Tone, ctx) }, { replace })`，另外還有 `getInstrument`、`listInstruments`、`instrumentGroups`、`onInstrumentsChange` |
| `registerSynthPreset` | `registerSynthPreset({ id, name, voice, oscillator, envelope, filter, effects, … })` → `synth/<id>` |
| `modalInstrument` | `modalInstrument({ id, name, partials, strike, damp })` → 用資料寫成的敲擊類樂器 |
| `mountSoundPicker` | `mountSoundPicker(el, sound, { lang, className })` → 控台用的那個選單 |

引擎介面約定：`{ params, enable(), noteOn(note, vel01), noteOff(note), set(key, value), dispose() }`。樂器清單和怎麼加入新樂器，寫在[聲音](show-control.md#sound)。

```js
import { Sound, toneEngine } from '@openav/sound';
const sound = new Sound({ signals, params, engine: toneEngine({ instrument: 'piano' }) });
button.onclick = () => sound.enable();
// every frame: sound.update(state);
```

## @openav/osc

L4 輸出 · 透過一個小小的 Node 橋接程式，把 OSC 從瀏覽器送到 UDP。

| 匯出 | 簽章 |
|---|---|
| `OscOut` | `new OscOut(url = 'http://127.0.0.1:7456')` · `enable()` → `Promise<boolean>` · `disable()` · `send(addr, args)` · 每個影格呼叫 `flush()` · `rate()` → 上次呼叫之後送出的訊息數 · hook：`onStatus(ok, info)`、`onMsg(addr, args)` |
| 橋接 | `node packages/osc/bridges/osc-bridge.js [httpPort=7456] [targetHost=127.0.0.1] [targetPort=3456]` |

見[演出控制](show-control.md#osc-output)。

## @openav/out

L4 輸出 · 把網頁作品的參數經一支本機橋接（`node packages/out/bridge/out-bridge.mjs --config out.json`，`ws://127.0.0.1:6450/out`）送到實體硬體：WLED 燈條（DDP）、序列埠馬達板、OSC，以及 DMX 燈光（Art-Net、sACN、Enttec DMX USB Pro）。頁面安靜下來或最後一個連線離開時，看門狗會把每個通道退回設定好的安全值（設成 `"hold"` 的通道停在原處）。

| export | 簽名 |
|---|---|
| `OutClient` | `new OutClient({ url, id, schedule })` · `connect()` · `simulate()` · `close()` · `set(ch, v)` · `batch({ ch: v })` · `onStatus(fn)` · `status`、`last`、`bridge`、`beatMs`：同一通道每個 frame 只送一個值，斷線以退避重連，有心跳 |
| 橋接 | `node packages/out/bridge/out-bridge.mjs [--port 6450] [--config out.json] [--no-watchdog]` · sink：`ddp` `serial` `osc` `udp-json` `log`，DMX 用 `dmx/<universe>/<address>`：`artnet`（單播 `host`）、`sacn`（多播或 `host`、`priority`、`source`）、`enttec`（`path`、`universe`），每秒 40 格，沒變時每秒補送一次，每個通道一道頻閃保護（`"flashGuard": false` \| `{ maxFlashHz, exempt }`） |
| 實驗室 | `meta.params[i].out: "light/1/r"` 綁定參數（照 min–max 正規化到 0..1，`outRaw` 送原值），`?out=sim` · `?out=0` · `?out=ws://…` |

設定檔與看門狗規則見套件的 README。

## @openav/dmx

L4 輸出（燈光）· 從網頁打 DMX，全部是純邏輯：燈具 profile（`open-audiovisual/fixture@1`）、把屬性（dimmer、color、pan、tilt、strobe、zoom，0..1）換成每台燈位元組的 patch，以及依時間算出每台燈任何時刻樣子的引擎：基礎 scene → 有淡入淡出的 cue → 跟著拍子的 chase → effect → 即時值 → 每台燈的上下限 → 總控 → blackout。安全機制預設開著，閃爍上限（每秒 3 次）以每台燈來算，守兩層：引擎把會讓同一台燈閃的 effect 和 chase 放慢，直到它們在這台燈上的頻率加起來不超過上限（`state(t).slowed`），每一個 `dmxTransport()` 再讓每一格經過頻閃保護，管住每台燈實際發出的光，即時值也算在內（變亮的次數有限額，變暗永遠直接通過，`{ flashGuard: false }` 才會關掉，監看器那時會一直顯示）。profile 寫了 Hz 的 strobe 通道遵守上限，沒寫 Hz 的停在 open。`render(t, { beat })` 要連 `bpm` 一起給，因為上限要靠拍速計算。`control` 通道（重置、燈泡開關、內建程式）只有 `control()` 能寫。blackout 時 pan、tilt 停在原處。Art-Net、sACN 和 Enttec DMX USB Pro 的位元組由純函式編碼，`dmxTransport()` 每一格把有變的部分送出去（留在記憶體、經輸出橋接程式，或用 Web Serial），`dmxParams()` 把引擎的控制點變成參數，`mountDmxMonitor()` 把燈畫在頁面上。還沒有用任何一台真的燈、節點或介面試過。完整說明在 [DMX 燈光](dmx.md) 那一章。

| 匯出 | 簽章 |
|---|---|
| `Patch` | `new Patch({ profiles })` · `add({ id, profile, mode, universe = 1, address, name, groups, limits })`（超過 512、模式不存在會丟錯誤）· `check()` → 重疊的位址 · `ids(target)` · `render(states, { master, blackout, maxFlashHz = 3, controls })` → `Universes` · `resolve(id, props)` · `toJSON()` · `Patch.fromJSON(json, { profiles })` |
| `DmxEngine` | `new DmxEngine(patch, { maxFlashHz = 3, bpm = 120 })` · `scene(name, { target: props })` · `base(...names)` · `cue(name, { scene, fadeIn, fadeOut, curve })` · `go(name, at)` · `release(at, fade)` · `chase(name, { steps, every, unit: 'beat' \| 'second', fade, start })` · `effect(name, { target, property, wave: sine \| saw \| square \| chase \| flicker \| rainbow, rate, unit, depth, phase, spread, width, seed })` · `run(name, on)` · `remove(name)` · `set(target, props)` · `clear(target, keys)` · `control(id, key, byte)` · `master`、`blackout`、`maxFlashHz` · `render(t, { beat, bpm })` → `Universes` · `state(t)` → `{ fixtures, capped, slowed }` |
| 即時 | `dmxTransport('sim' \| 'bridge' \| 'serial', { patch, flashGuard = true, maxFlashHz = 3, now, client \| universe })` · `send(universes)` → 改變的通道數 · `bytes(id)` · `status` · `flashGuard` → `{ on, unit, maxFlashHz, held }` · `connect()`（serial，要在點擊裡呼叫）· `close()` · `new FlashGuard(patch, { maxFlashHz })` · `apply(universes, t)` · `held` · `dmxParams(engine, { groups, effects, chases })` → `{ params, apply(state, t) }` · `mountDmxMonitor(el, { patch, transport, engine })` → `{ update(universes?), look(id), dispose() }` · 引擎的 `tune(name, { rate, depth }, at)` · `submaster(target, level)` · `describe()` |
| `Universe` · `Universes` | `new Universe(id)` · `get(address)` · `set(address, value)` · `write(address, values)` · `fill(v)` · `copy()` · `data`（Uint8Array，512）· `Universes`：`get(id)` · `bytes(id)` · `ids()` · `entries()` |
| 燈具 | `FIXTURES`（通用：調光器、RGB、RGBW 4／6 通道、RGBA、RGBAW+UV 6／8 通道、單色頻閃燈、搖頭燈 8／16 通道，全部 `"verified": false`）· `fixtureById(id)` · `validateFixture(profile)` → 問題清單 · `loadFixture(profile)` · `rgbToChannels([r, g, b], colors)` · schema 在 `@openav/dmx/fixtures/fixture.schema.json` |
| 協定 | `encodeArtDmx(data, { universe, sequence, physical })`／`decodeArtDmx(bytes)`（ArtDmx，UDP 6454）· `encodeSacn(data, { universe, cid, source, priority, sequence })`／`decodeSacn(bytes)` · `sacnAddress(universe)`（E1.31，UDP 5568）· `encodeEnttecDmx(data)`／`decodeEnttecDmx(bytes)`（DMX USB Pro，label 6） |

`node tools/import-ofl.mjs <OFL 的 checkout> --list tools/ofl/batch-1.json` 把 Open Fixture Library（MIT）的燈具轉成這個格式（也可以直接指定：`… fixtures/<廠牌>/<燈具>.json`），引擎在真燈上會弄錯的燈具會被擋下來。`fixtures/imported/` 裡有四十二台，全部是 `"verified": false`。它們不在 `FIXTURES` 裡，用 `@openav/dmx/fixtures/imported.js` 的 `loadImportedFixture(id)`（或 `@openav/devices` 的 `device(id)`）載入要的那一台。Art-Net™ Designed by and Copyright Artistic Licence.

## @openav/output

L4 輸出（畫面）· 把舞台送上投影機、第二個螢幕、OBS 或 TouchDesigner。輸出視窗可以鏡像舞台的畫布（`captureStream()` 放進 `<video>`：只算一次，畫面完全一樣），或用乾淨網址把同一個頁面再開一次，當成同步的從屬端。瀏覽器有 Window Management API 而且允許時，可以在選定的螢幕全螢幕（只在輸出視窗裡點擊時才詢問）。四角校正是一個 CSS `matrix3d` 單應矩陣，另有翻轉、轉 90°、黑邊和柔邊，用四個把手和測試圖編輯，依輸出名字存下來。一張畫布可以切給並排的投影機（沒有邊緣融合）。`output/<name>/blackout` 和 `output/<name>/brightness` 是參數。任何 `createShow()` 的頁面加上 `?output` 就是乾淨的輸出（`&follow=oav-output` 跟隨，`&play` 開始播放）。說明在 [投影與影像輸出](output.md)。好幾台裝置各自畫一張畫布裡自己的那一塊、位置由一張照片決定，是 [`@openav/tile`](#openav-tile)。由好幾路輸出組成、從一份佈局檔對位的牆是 [`@openav/align`](#openav-align)，它的校正檔可以用 `createOutputs(show, { align })` 匯入。

| 匯出 | 簽章 |
|---|---|
| `createOutputs` | `createOutputs(show, { outputs = [{ name: 'main' }], aspect = null, panel = true, via = null, storage, align = null })` → `{ names, open(name, { mode }), close(name), get(name), edit(name, on), pattern(name, on), lead({ channel, via }), url(name, o), exportLayout(), importLayout(doc), keys(name) }`，也放在 `show.outputs`。載入時就加好參數，舞台框成 `aspect`，控台多一個 L4 · Output 面板 |
| `openOutput` | `openOutput(source, { name = 'main', crop, fit = 'contain', mode = 'mirror', params, timeline, features, aspect, via, channel = 'oav-output', storage })` → `{ name, mode, window, closed, edit(on), pattern(on), room, set(partial), reset(), close() }`，要在點擊時呼叫 |
| 四角校正 | `cornerPin(corners, width = 1, height = 1)` → 9 個數字（不是凸四邊形時丟出錯誤）· `toMatrix3d(H)` → `'matrix3d(…)'` |
| 裁切 | `cropBox({ crop, source, box, fit = 'contain' })` → `{ clip, source }` |
| 設定檔 | `OUTPUT_FORMAT`（`'open-audiovisual/output@1'`）· `parseOutputLayout(doc)` → `{ format, outputs }`（一個錯誤列出所有問題） |
| 參數 | `outputParams(names)` → `output/<name>/blackout`（0 或 1）和 `output/<name>/brightness`（0 到 1，預設 1）的參數設定 |
| 乾淨網址 | `outputQuery(search)` → `null` 或 `{ name, crop, aspect, fit, follow, via, play }` · `outputUrl(base, { name, crop, aspect, fit, follow, via, play })` |

## @openav/align

L4 輸出（畫面）· 由好幾路輸出組成的牆，從一份佈局檔來（`open-audiovisual/align@1`，art-align 的 `art-align/v1` 也不用改就讀得進來）：校正圖樣、給廠商的 1:1 對位圖和作品的輸出映射讀同一張塊的表，所以圖樣在牆上對了作品就對。佈局之上是手動校正（`open-audiovisual/align-calibration@1`：每塊的四角、網格、羽化邊、遮罩、亮度），有對位模式和存放，還有認機畫面，以及給相機閉環對位用的格雷碼圖樣（每台投影機一個色通道，拍照取像和解碼還沒做）。沒有相依套件，three.js 由呼叫端傳入。說明在 [投影與 LED 牆對位](align.md)，範例 31。它的 `validateLayout` 和 `normalizeLayout` 跟 [`@openav/tile`](#openav-tile)、[`@openav/surface`](#openav-surface) 的不是同一個。

| 匯出 | 簽章 |
|---|---|
| 佈局 | `ALIGN_FORMAT`（＝`CONTRACT`）· `validateLayout(layout)` → `{ ok, errors, warnings }` · `normalizeLayout(layout)` · `LayoutError` · `findLayout(layouts, name)` · `identityLayout(w, h, { id, title })` · `scaleArt(layout, k)` |
| 映射 | `computeMapping(layout)` → `{ format, id, art, desktop, outputs, segments, tiles, vendor, warnings }` · `blitPlan(mapping, { pixelRatio, buffer })` · `composePlan` · `composeArtCanvas` · `artView` · `desktopToArt(mapping, x, y)` · `artToDesktop(mapping, ax, ay)` · `cellIdAt` · `analyzeOverlaps` · `blendWeight(tile, ax, ay)` · `vendorPlacements(mapping, { base })` |
| 格子 | `rowLabel(i)` · `cellSizeFor(w, h)` · `cellAt(seg, size, ax, ay)` · `cellRect(seg, size, name)` · `eachCell(seg, size)` |
| 圖樣 | `ALIGN_PATTERNS` · `BAR_VARIANTS` · `drawPattern(ctx, mapping, pattern, { view, overlay, variant, highlight, outputs, lang })` · `withTile` · `highlightCell` · `drawOutputs` |
| 格雷碼 | `graySequence(size, { inverse, refs, axes })` · `grayBitAt` · `grayRuns` · `channelPlan(mapping)` · `drawGrayFrame(ctx, mapping, frame, { assign, view })` · `decodeGrayBits(bits)` · `grayEncode` · `grayDecode` · `bitsFor` · `frameLabel(frame, lang)` |
| 校正檔 | `CALIBRATION_FORMAT`（＝`CAL_CONTRACT`）· `normalizeCalibration(cal, mapping, variant)` · `defaultZone(tile)` · `normalizeZone` · `warpPoint(zone, u, v)` · `squareToQuad(q)` · `featherAt(f, u, v)` · `zoneGrid(zone, n)` · `rotateZone(zone, dir)` · `quadOk(q)` |
| WebGL | `createBlitter(THREE, renderer)` · `createWarpRenderer(THREE)` → `{ build(mapping, zones, n), draw(renderer, texture, region), dispose() }` · `createPatternTexture(THREE, size)` |
| 現場 | `PATTERN_SOURCES` · `drawSource(g, mapping, source)` · `createCalStore({ bridge, prefix, storage })` · `createAlignUI(o)` · `drawChart(ctx, mapping, outputId, opts)` · `drawIdent` · `drawIdentBase` · `drawIdentLive` · `normalizeAlignArgs(a, { patterns, fallback })` |
| 跟 `@openav/output` | `zoneToRoom(zone, tile, output)` → `{ room, dropped }` · `roomToZone(room, tile, output, base)` → `{ zone, dropped, mirrored }` · `outputsFromAlign(layout, { variant })` → 給 `createOutputs(show, { align })` |

## @openav/record

L4 輸出（影像分支）· 演出影片：作品和演奏者的鏡頭合成進一張尺寸精確的畫布（直式 1080×1920、4:5、2.7K、4K、橫式、方形），跟作品自己的聲音一起交給同一個 `MediaRecorder` 錄，所以畫面和聲音從結構上就是同步的，另外還有單獨的聲音檔、事件紀錄，以及 MIDI 錄音（錄下你彈的，再播回演出裡，`.mid` 可進可出）。

| 匯出 | 簽章 |
|---|---|
| `Compositor` | `new Compositor({ size = 'vertical-1080p', layout = 'stack', layoutOptions, getWorkCanvas, background, mirrorCam = true, maxFps = 60, onDraw(ctx, rects, comp) })` · `start()` · `stop()` · `draw()` · `setSize(size)` · `setLayout(layout, options)` · `setCamera(stream \| video \| null)` · `drawOnCamera(fn(ctx, w, h))` · `canvas`、`rects`、`video` |
| `Recorder` | `new Recorder({ canvas, fps = 60, audioTracks = [], audioOnly = false, videoBitsPerSecond, mimeType })` · `start({ timeslice = 1000, ondata(blob, seq), keep })` · `stop()` → `Promise<{ mimeType, ext, bytes, durationMs, width, height, blob, … }>` · `t0` |
| `AudioTap` | `new AudioTap({ context, sources, captureDestination })` · `add(node \| stream \| track, { bus })` · `captureDestination()` · `addMicrophone()` · `level()` · `tracks`（作品＋麥克風）、`workTracks`（只有作品） |
| `EventLog` | `new EventLog({ now, filter, throttleMs })` · `start(at)` · `stop()` · `add(name, value)` · `attach(signals)` · `toJSON()` · `toTake()` |
| `TakeRecorder` · `TakePlayer` | `new TakeRecorder({ signals, filter = /^midi\//, overdub })` · `start()` · `stop()` → take · `new TakePlayer({ signals, take, loop = true, speed = 1, yieldToLive, resumeAfter, clock })` · `play()` · `pause()` · `stop()` · `seek(ms)` · `update(dt)` |
| 純函式 | `layoutRects(layout, out, src, opts)` · `PRESETS` · `presetById` · `resolveSize` · `recommendedFps(w, h)` · `recommendedBitrate(w, h, fps)` · `pickMime(isTypeSupported, { audioOnly })` · `extFor(mime)` · `normalizeTake` · `validateTake` · `trimSilence` · `quantizeTake` · `toMidiFile(take)` → `Uint8Array` · `fromMidiFile(bytes)` → take |
| 鏡頭 | `openCamera({ deviceId, width = 1920, height = 1080, fps = 30 })` → `MediaStream` · `listCameras()` · `listMicrophones()` |

版面：`stack`（作品在上、滿寬，鏡頭在下）、`pip`（鏡頭是角落的小窗）、`side`（作品在左、鏡頭在右）、`work`（只有作品）。大約 1080×1920 以內錄 60 fps，2.7K 和 4K 錄 30 fps，網路攝影機多半只到 1080p，所以 4K 畫面裡的鏡頭是放大的。

```js
import { Compositor, AudioTap, Recorder, openCamera } from '@openav/record';
const comp = new Compositor({ size: 'vertical-1080p', layout: 'stack', getWorkCanvas: () => canvas });
comp.start();
await comp.setCamera(await openCamera());
const tap = new AudioTap({ context, sources: [workOutput] });
const rec = new Recorder({ canvas: comp.canvas, fps: 60, audioTracks: tap.tracks }).start();
// later: const { blob, mimeType } = await rec.stop();
```

套件說明（含 MIDI 錄音）：[packages/record](../../packages/record/README.md)。範例：[10-record](../../examples/10-record/main.js)。

## @openav/fab

L4 輸出（實體分支）· 做得出來嗎？對任何網格出可製造性報告（水密、體積、懸空、最薄壁、PETG／PLA 估重，每個問題一句中文警告），並匯出 STL／OBJ／GLB，形狀來自 smlibwasm 的 Part／Shape 時還能出 STEP、DXF。smlibwasm 與 manifold-3d 不打包：`smlib()`／`manifold()` 第一次用到時才從網址 `import()`。

| 匯出 | 簽章 |
|---|---|
| `Fab` | `new Fab({ urls: { smlib, manifold }, scale, importer, download, context })` · `check(x, opts)` → 報告 · `export(x, fmt, opts)` → `Promise<{ bytes, mime, ext, report }>`（`stl` `obj` `glb` `step` `dxf`）· `save(x, fmt, { name, params, note })` 交給 `saver(bytes, info)`，沒有就瀏覽器下載 · `smlib()` · `manifold()` · `meshOf(x)` |
| 純函式 | `checkMesh(mesh, { angle = 45, minWall = 1.2, bed = [320, 320, 325], wallSamples = 2000 })` · `weldMesh(mesh)` · `meshOf(x, { scale })`（TriMesh、smlibwasm Part、three.js Mesh／Object3D，Y 朝上轉 Z 朝上）· `toStlBytes` · `toObjText` · `toGlbBytes` |

## @openav/hw

L4 輸出（實體分支）· 裡面的電子。`fab` 管外殼，`hw` 管電子。規格寫零件和接線（`{ board, parts: { id: { part, have } }, wires: [['mcu.4', 'acc.SDA'], …] }`），`hw` 找出網路並回報，每個問題一句中文：3.3 V 訊號推 5 V 燈條、超過腳位能吃的電壓、供電超出範圍或只有在充電座上才有電、ESP8266 開機腳、一支腳接了兩種用途、I²C 位址撞號、電流超過穩壓器、電池時數。零件庫的數字都取自規格書，無法確認的是 `null`（待查），檢查會說判斷不了。

| 匯出 | 簽章 |
|---|---|
| `Hw` | `check(spec)` → `{ ok, issues: [{ level, code, text, at }], warnings, notes, nets, power: { rails, battery }, i2c }` · `diagram(spec)` → SVG 字串 · `bom(spec)` → `{ have, buy, unknown }`（不寫價格、不放購買連結）· `parts` · `part(key)` · `resolvePin(spec, ref)` · `nets(spec)` |
| `HW_PARTS` | 零件庫：Feather HUZZAH ESP8266、Arduino Leonardo 與 UNO R3、RC522、HC-SR501、10 kΩ 電位器、LIS3DH、MPU-6050（GY-521）、WS2812B、SK6812、NeoPixel 12／16 顆燈環、單顆 LiPo（JST-PH）、TP4056 與 Micro-Lipo Type-C 充電板、Qi 接收模組 |

## @openav/timeline

主軸 · 自動化、場景和播放控制（transport），純邏輯。

| 匯出 | 簽章 |
|---|---|
| `Timeline` | `new Timeline({ params, automation = {}, scenes = [], total = 600, score = null, start = null, loop = false, onCue = null, anchor = null })` · `play()`（放行 hold）、`pause()`、`toggle()`、`seek(t)`、`jumpScene(d)`、`next()`（放行 hold，否則往後一段）、`prev()`、`release()`、`reset()`（回到 `start`，預設 0）· `advance(dt)` · `state(t)`、`valueAt(key, t)` · `sceneIndexAt(t)`、`currentScene(t)`、`sceneEnd(i)` · `onSceneChange(cb(i, scene, { cause }))`、`onSeek(cb(t, kind))` · `layer(key, value, t)` · 關鍵影格 `[t, value, curve?]`（`'linear'`、`'ease'`、`'in'`、`'out'`、`'step'`）· `loop`（`true`、`'scene'`、場景 id、`{ from, to }`）、`onLoop(cb)` · `cues()`、`onCue(cb(cue, { cause }))`、`fireCue(cue)` · `record(key, source)`、`stopRecording()`、`onRecord(cb)`、`mergeTake(key, take, opts)` · 以段落為單位的自動化 `{ key: { 段落id: [[p, value, curve?], …] } }`、`lanePos(t)`、`laneTime(id, p)`、`lanePlan()`、`lanes()` · `exportAutomation({ keys, as, precision })`、`importAutomation(doc, { keys, replace, ignoreCut })` · `anchor(epoch, opts)`、`unanchor()`、`drift()`、`onDrift(cb)` · `follow(source, opts)`、`unfollow()`、`following`、`followStatus()`、`onFollow(cb)` · `t`、`playing`、`holding`、`rate`、`total`、`start`、`score` |
| `compileLane`、`decompileLane`、`lanePos`、`laneTime`、`isLane`、`AUTOMATION_FORMAT` | 段落 lane 的換算，寫成對段落表 `[{ id, start, end }]`（`score.rootSegments`）操作的純函式，給沒有時間軸的工具用 |

關鍵影格的第三項，是「抵達這個影格的那一段」用的曲線，沒有寫就是線性，跟以前一模一樣。場景的 `cues` 在播放經過時觸發，seek 不會觸發。`record()` 在播放時，把一個數值來源（例如旋鈕的覆寫）寫進一條 lane。`CURVES` 也有匯出。曲線可以改成以段落為單位來寫、存成 JSON 再讀回來，時間軸也能盯著牆鐘：見 [Lane](show-control.md#lanes-curves-written-per-segment)、[存取 automation](show-control.md#saving-and-loading-automation)、[牆鐘](show-control.md#wall-clock-anchor-and-drift)，也能去追另一條時間軸的時鐘：見[追另一條時鐘](show-control.md#following-another-clock-follow)。

見[演出控制](show-control.md#timeline)。

## @openav/score

主軸 · 總譜與導演：把演出寫成段落長度，再由模組去演出每一段。純邏輯，不碰 DOM。

| 匯出 | 簽章 |
|---|---|
| `Score` | `new Score({ cuts, cut })` · `table()` · `total` · `segmentAt(T)`、`indexAt(T)` · `locate(T)`、`timeAt(id, p)` · `cueTime('seg.name')` · `cuesBetween(T0, T1)` · `cues()` · `scenes()` · `validate()` · `cuts`、`cut`、`segments`（每段帶著自己的 `meta`）、`startT`、`scale`、`baseTime(T)`、`rootSegments`、`allSegmentIds()` |
| `ScoreError` | 總譜不合法時丟出，`problems` 列出每一個原因 |
| `Director` | `new Director({ score, modules, api, onStatus, onCue, maxStep })` · `update(T, dt, { holding, playing })` · `param(key, value, T)` · `seek(T)` · `reset()` · `status()` · `register(module)` |

```js
import { Score, Director } from '@openav/score';
const score = new Score({ cuts, cut: 'full' });
const director = new Director({ score, modules, api });
// every frame, after timeline.advance(dt):
director.update(timeline.t, dt, { holding: timeline.holding, playing: timeline.playing });
```

完整說明：[總譜與導演](score.md)。

## @openav/pattern

主軸 · 一行字寫節奏：把 mini-notation（TidalCycles 與 Strudel 寫節奏的方式）解析成每一小節的鼓點。純邏輯。依公開文件與論文獨立實作，寫法來自 [TidalCycles](https://tidalcycles.org) 與 [Strudel](https://strudel.cc)。

| 匯出 | 簽章 |
|---|---|
| `compile` | `compile(src, { words = WORDS })` → `{ ok, error, src, voices, layers, period, eventsInBar(bar, { seed = 0 }) }`，不丟例外 · `eventsInBar`（小節從 1 起算）→ 依 `pos`（小節內 0..1）排序的 `[{ word, voice, n, pos, dur, vel, layer, token: { start, end } }]` · `error` → `{ code, index, length, message, hint }`，`code` 是 `empty` `unclosed` `unexpected` `bad-number` `bad-euclid` `unknown-word` `unsupported` 其中之一 |
| `parse` | `parse(src)` → `{ ok, tree }` 或 `{ ok: false, error }`：節點 `step` `rest` `seq` `layer` `alt` `fast` `slow` `euclid` `maybe`，每個都帶字元範圍 |
| `WORDS` | `bd` 大鼓 · `sd` 小鼓 · `hh` 鈸 · `oh` 開鈸 · `cp` 拍手 · `rim`／`rs` · `lt` `mt` `ht` 中鼓 · `cr` 碎音鈸 · `rd` 疊音鈸 · `cb` 牛鈴，也接受鼓組自己的名字 |
| `euclid` | `euclid(pulses, steps, rotate = 0)` → 布林陣列（Toussaint 2005） |
| `fromGrid` | `fromGrid(grid, { steps = 16, words, order })` → 照人會寫的樣子把格子寫成一行、打出來一模一樣：`bd*4`、`[~ sd]*2`、`bd(3,8,2)`，其他一拍一拍寫 `bd [~ ~ ~ bd] bd*2 ~`（0.7） |
| `toGrid` | `toGrid(srcOrCompiled, { bar = 1, steps = 16, seed = 0, bars = 16 })` → `{ ok, grid, words, voices, exact, lost: { offGrid, stacked, varies, random, samples } }`：第 `bar` 小節放上格子，以及格子放不下的東西，`seed` 決定每個 `?`（跟 `eventsInBar` 一樣），`bars` 是往後看幾小節來判斷其他小節有沒有不同（`lost.varies`）（0.7） |
| `fromStrudel` | `fromStrudel(code)` → `{ strudel, ok, src, bpm, ignored, unsupported }`：從 strudel.cc 複製來的 `s("…")`／`sound("…")`，`.fast`／`.slow` 併進那一行，`setcpm`／`setcps` 當速度（0.7） |
| `toStrudel`、`strudelUrl` | `strudelUrl(src, { bpm, comment })` → `https://strudel.cc/#…`（寫成 `s("…")`、前面加 `setcpm(bpm/4)`，`#` 後面是 base64），用新分頁開（0.7） |

寫法：空白（等分一小節）· `~` `-` 休止 · `[ ]` 細分 · `,` 疊層 · `*n` 加快 · `/n` 放慢、跨小節 · `< >` 每小節輪一個 · `(k,n,r)` 歐幾里得 · `!n` 與 `!` 重複 · `@n` 與 `_` 拉長 · `?` `?0.3` 隨機省略（有種子）· `bd:2` 取樣編號。`.` `|` `{ }` 會回錯誤與提示（休止請用 `~` 或 `-`）。

```js
import { compile } from '@openav/pattern';
const p = compile('bd*4, [~ sd]*2, hh*8');
p.eventsInBar(1);   // kick 0 .25 .5 .75 · snare .25 .75 · hat every 1/8
```

## @openav/console

主軸 · 導演控台：播放控制、各層面板、可以 learn 的參數、訊號儀表、演出模式。

| 匯出 | 簽章 |
|---|---|
| `mountConsole` | `mountConsole(el, app, { layers, signals, learnOrder, keys, curves })` → `{ render(state), perf, director, curves, wizard, keys, dispose() }`。`app` = `{ timeline, params, mapper, signals, stage, midi?, midiPanel?, sound?, audio?, hands?, pose?, loop?, osc?, score?, director? }` |
| 曲線面板 | `curves`：`false` 不要這個面板，`{ open: true }` 一開始就打開，`desk.curves` → `{ toggle(force?), open, info() }`（`curves: false` 時是 `null`）。整場演出每個有 automation 的參數一條曲線、播放頭、覆寫與 ↩ 和 ↩ all、點一下就跳過去：[曲線面板](show-control.md#the-curves-panel) |
| 鍵盤 | `keys`：`{ play, next, prev, reset, perf, fullscreen, midi, cancel, curves }` → 一個鍵或一串鍵（`'F6'`、`'KeyR'`、`'Shift+T'`），`false` = 關掉，`keys: false` = 不要任何快捷鍵 · `DEFAULT_KEYS` · `resolveKeys(keys)` · `keyLabel(keys, action)`：[挪動快捷鍵](show-control.md#moving-the-shortcuts) |

見[演出控制](show-control.md#the-console)。

## @openav/monitor

主軸 · 後台頁面，以及餵資料給它的 WebSocket 中繼。

| 匯出 | 簽章 |
|---|---|
| `MonitorFeed` | `new MonitorFeed({ url = 'ws://<page host>:7457', hz = 15, extra })` · `connect()` · `frame(snapshot)` · `extra(fn)` → `off()` · `connected`、`onStatus` |
| `snapshotOf` | `snapshotOf({ timeline, params, signals, stage, loop, extra? }, state)` → 一份 JSON 快照，作品自己的數字（`extra`、目前啟用的世界的 `monitor()`）放在快照的 `extra` 下 |
| `cleanExtra` | `cleanExtra(x)` → 把作品的數字整理成 JSON 帶得走的樣子（每個欄位是數字、字串、布林、null 或 `{ v, min, max, warn }`），沒有任何欄位時回傳 `null` |
| 伺服器 | `node packages/monitor/server.js [port=7457]`：後台頁面在 `/`，另有 `/health` |

見[演出控制](show-control.md#backstage-monitor)。

## @openav/sync

主軸 · 好幾個頁面，一場演出：主控端和它的從屬端之間的那條線，走 BroadcastChannel 或房間中繼。從屬端的時間軸用 [`timeline.follow()`](show-control.md#following-another-clock-follow) 去追主控端。

| 匯出 | 簽章 |
|---|---|
| `createSync` | `createSync({ role, channel, url, timeline, score, follow, extra, state, hz, info, accept, onFrame, onState, onGap, id, now, transport })` → `SyncLeader` 或 `SyncFollower`，從屬端的時間軸會被接上去追它。每個影格在 `timeline.advance(dt)` 之後呼叫 `sync.frame()`，`sync.close()` 放手 |
| `SyncLeader` | `new SyncLeader({ timeline, transport, id, cut, extra, state, hz, now, onHello })` · `frame()` · `sendState(to?)` · `status()` · `monitor()` · `close()` |
| `SyncFollower` | `new SyncFollower({ transport, id, now, timeline, info, accept, onFrame, onState, onGap, resync = true, helloEvery = 1000, takeoverAfter = 1500, resyncAfter = 1000 })` · `latest()`（`timeline.follow()` 的來源）· `hello(reason)` · `frame()` · `status()` · `monitor()` · `close()` |
| 傳輸 | `BroadcastTransport({ channel })` · `RelayTransport({ url, room, role, id })` · `createTransport({ role, channel, url, id })`：每一個都是 `{ send(msg), onMessage(cb), onOpen(cb), open, close() }`，送的是 JSON |
| `SYNC_VERSION` | `1`，每則訊息的 `v` |

訊息有 `frame`（主控端送給從屬端，每一幀）、`hello`（從屬端送給主控端）和 `state`（主控端送給某一個從屬端），作品自己的資料放在 `extra`。見[演出控制](show-control.md#several-pages-one-show)。[`@openav/tile`](#openav-tile) 有它自己的時鐘：沒有主控端，每台螢幕問中繼現在幾點，再照它畫（[差別](tile.md#the-shared-clock)）。

## @openav/relay

手機 · 以房間為範圍的 WebSocket 中繼（伺服器），以及它的瀏覽器用戶端。

| 匯出 | 簽章 |
|---|---|
| `RelayClient` | `new RelayClient({ role, room, id, url, batchHz = 30, resendMs = 1000, onStatus, onSignal, onFeedback, onConfig, onSync })` · `connect()` · `close()` · `set(name, value)` · `send(name, value, pulse, extra)` · `feedback(name, value)` · `config(key, data)` · `sync(msg)` · `status`、`latency`、`peers`，`role` 是 `controller`、`runner`、`monitor`、`leader` 或 `follower` |
| 訊號輔助函式 | `bindSignals(client, signals, { alias = 'any' })` · `fileSignal(signals, name, value, { pulse })` · `signalMeta(name, { pulse })` · `aliasOf(name)` · `normalizeValue(name, value)` · `deviceId()` |
| `@openav/relay/server` | `attachRelay(httpServer, { path = '/relay', log, heartbeatMs = 20000, maxMessageChars = 262144, maxBytes = 1048576 })` → `{ hub, close() }`。單獨執行用 `node packages/relay/server.js [port=7458]` |
| `MidiLink`（`link.js`） | `new MidiLink({ url, room, delay = 0, onMessages(list, from), onStatus })` · `connect()` · `send(bytes, whenMs)` · `info()` → `{ state, peers, rtt, trip, diff, lead, late, sent, received }` · `close()`，`LinkTiming`：同一個房間的頁面之間傳 MIDI，在送出那頁響的那一刻演奏（[和 Strudel 一起用](strudel.md)） |

見[手機、中繼與控制面板](remote.md#the-relay)。

## @openav/surface

手機 · 類似 TouchOSC 的控制元件、版面 JSON、主題，以及 `autoSurface(params)`。

| 匯出 | 簽章 |
|---|---|
| `Surface` | `new Surface(el, { layout, sink(name, value, info), haptics = true, tabs = true, orientation, onPage })` · `setLayout(layout)` · `setPage(id)` · `feedback(name, value)` · `widget(page, id)` · `dispose()` |
| `signalSink` | `signalSink(signals)` → 一個寫進本機 `Signals` 的 sink |
| auto（自動產生） | `autoSurface(params, { perPage, style, pairs, meters, smooth, title })` → `{ layout, routes, bindings }` · `feedbackFor(state, bindings)` · `routesFromLayout(layout, params)` · `widgetTypeFor(param)` |
| layout（版面） | `validateLayout`、`normalizeLayout`、`resolvePage`、`autoArrange`、`signalNames`、`DEFAULT_SIZE`、`WIDGET_TYPES`、`planKeyboard` |
| 平台與主題 | `lockViewport`、`keepAwake`、`toggleFullscreen`、`canFullscreen`、`haptic`、`injectTheme`、`THEME_VARS`、`COLOR_NAMES`、`WIDGET_CLASSES` |

```js
import { Surface, autoSurface, signalSink } from '@openav/surface';
const { layout, routes } = autoSurface(world.params);
new Surface(document.querySelector('#panel'), { layout, sink: signalSink(signals) });
routes.forEach((r) => mapper.addRoute(r));
```

見[手機、中繼與控制面板](remote.md#surface-widgets)。

## @openav/remote

手機 · 手機／iPad 上的 app，以及演出端的轉接器。

| 匯出 | 簽章 |
|---|---|
| `mountRemote` | `mountRemote(el, { room, relayUrl, surfaceUrl, metaUrl })` → 手機 app（`/packages/remote/index.html` 呼叫的就是它） |
| `PhoneSensors` | `new PhoneSensors({ set, send }, { onKnock, onSample, notify })` · `start()`（要從觸控事件呼叫）· `stop()` · `calibrate()` · `setCamera(on)` · `denied` |
| `localSensors` | `localSensors(signals, { prefix = 'phone/local/', alias = 'any' })` → `PhoneSensors` |
| `attachTouchPad` | `attachTouchPad(el, io, { onMove, onEnd })` |
| `@openav/remote/host` | `mountRemoteHost({ signals, params, mapper, world, room, auto, surface, feedbackHz = 10, url, mode, controllers })` → host 物件 · `mountJoinCard(parent, host)`（網址、QR code、狀態） |
| `@openav/remote/relay-pick` | `pickRelay({ hostname, search, declared, storage })` → `{ mode: 'local'\|'public'\|'custom'\|'off', url, room, shared }` · `isLocalHost(h)` · `PUBLIC_RELAY` · `phoneUrl({ base, room, relay })` |
| `@openav/remote/qr` | `qrSvg(text, { ecc = 'M', margin = 2, scale })` → `<svg>` 字串 · `qrMatrix(text, { ecc })` → `{ version, size, mask, rows }`（byte 模式，版本 1–10） |

見[手機、中繼與控制面板](remote.md)。

## @openav/tile

手機 · 幾台平放在桌上的螢幕變成一張畫布：拍一張標記的照片定位每台螢幕，經過中繼共用的時鐘和一個種子讓它們一起演，每台只畫自己的那一塊。它不是 `@openav/output`，那是一個只算一次的舞台，透過輸出視窗送上投影機。這裡是很多台裝置各自算一張畫布裡自己的那一塊，位置由一張照片決定。它的時鐘也不是 `@openav/sync`：沒有主控頁面在傳播放頭，每台螢幕自己問中繼現在幾點（差別寫在那一章）。章節是[多螢幕拼接：一張畫布](tile.md)，範例 30，拍照頁是 `packages/tile/?room=<名字>`（`?demo=1`：合成照片，不需要硬體）。

| 匯出 | 簽章 |
|---|---|
| `joinTile` | `joinTile({ room, url, id, signals, container, ui = true, storage, Link })` → tile · `view` · `time()`（共同時間，秒）· `now()` · `seed` · `size()` · `markers(on)` · `attach(signals)` · `syncTimeline(timeline, dt)` · `on('layout' \| 'roster' \| 'mode' \| 'show' \| 'view' \| 'resize', cb)` · `status()` · `close()`，發布 `tile/markers`、`tile/synced`、`tile/layout`（脈衝）· `tileId(storage)` · `helloName(id)` · `HELLO_RE` · `TILE_KEYS` |
| `tileWorld` | `tileWorld(world, tile)` → 原本的世界，加上參數 `tileMarkers`（0 演出 · 1 標記）與 `io.tile`／`ctx.tile`，`TILE_PARAMS`、`TILE_ROUTES`（`tile/markers` → `tileMarkers`） |
| `tileView` | `tileView(layout, id)` → `{ ok, canvas, device, toCanvas, toDevice, scale, angle, bounds, polygon, point(x, y), fromDevice(x, y), matrix(pixelRatio), apply2d(ctx, pixelRatio), applyP5(sk), css(dpr), visible(x, y, r) }`，或 `{ ok: false, reason }` · `soloView(w, h, id)` |
| `solveLayout` | `solveLayout({ devices: [{ id, w, h, index, markers: [{ device, photo }] }], photo, minMarkers = 4, reference, refine = true, rejectPx = 6 })` → `{ ok, layout, report, reason }`，不丟例外 · `validateLayout(layout)` → `{ ok, errors }`（拼接的版面，不是 `@openav/surface` 的那個）· `LAYOUT_VERSION` |
| 幾何 | `homography(src, dst, { normalize = true })`（正規化 DLT，4 個點以上，不丟例外。`@openav/output` 的 `cornerPin` 是給 CSS 用的四角特例）· `fitSimilarity(src, dst)` · `similarityMatrix`、`similarityOf`、`similarityScale`、`similarityAngle` · `mul3`、`inv3`、`apply3`、`det3`、`rmsError`，`@openav/tile/solve` 另外還有 `I3` 和 `normalizer` |
| 標記 | `markerGrid(w, h, { short = 4, fill = 0.72 })` · `markerId(device, cell)` · `decodeMarkerId(id)` · `correspondences(found, roster, grid)` · `drawMarkers(ctx, { w, h, index, grid, label })` · `GRID_DEFAULTS` · `PER_DEVICE`（50）· `MAX_DEVICES`（20）· `DICT_NAME`（`DICT_5X5_1000`）、`markerCode(id)`、`markerBits(id)` |
| 時鐘 | `new ClockSync({ now, window = 60000, keep = 40 })` · `add(t0, server, t1)` · `offset` · `rtt` · `now()` · `ready` · `clockSample(t0, server, t1)` · `estimateOffset(samples)`（取來回最快的那次）· `TileLink`（會 ping 中繼、維持時鐘的 `RelayClient`） |
| `@openav/tile/detect` | `loadOpenCV(url = OPENCV_URL)`（OpenCV.js 4.12.0，從 jsDelivr，只在拍照頁載入）· `detectMarkers(cv, image, { maxSide = 4096, params })` → `{ found: [{ id, corners }], rejected, ms, w, h }` · `greyPixels(src, maxSide)` · `OPENCV_VERSION`、`OPENCV_URL` |

子路徑入口 `@openav/tile/solve`、`/clock`、`/marker`、`/view` 和 `/detect` 要各自在 import map 加一行。`layout.json`：`{ version: 1, reference, canvas: { w, h }, plane: { matrix3x3 }, devices: [{ id, w, h, kind: 'planar', similarity: { a, b, tx, ty }, matrix3x3, rms, pose: null }] }`。`pose` 留給在 3D 空間擺放的螢幕。

## @openav/devices

膠水 · 演出設備大集合：每一份 MIDI 控制器 profile（手寫的和轉入的）、每一台 DMX 燈具、電子零件庫的每一個零件，以及鏡頭、音訊介面、感測器、LED 與 DMX 介面、印表機的手寫紀錄，收在同一種外層紀錄裡（`open-audiovisual/device@1`，`@openav/devices/device.schema.json`），每一筆事實都有出處。沒有任何東西是複製的：每份 profile、燈具和零件都留在自己的檔案裡，紀錄從那裡讀出來（`node tools/build-devices.mjs` 寫出清單 `catalog.js`），所以列清單不會載入任何 profile。完整說明在[設備](devices.md)那一章。

| 匯出 | 用法 |
|---|---|
| `devices` | `devices({ kind, q, connection })` → 凍結的列 `{ id, kind, manufacturer, name, aliases, connections, protocols, verified, from, file }`。`q` 的每個字要出現在名稱、別名、製造商或 id 裡 |
| `device` | `await device(id, options)` → `{ id, kind, name, record }`，再依種類：midi-controller 有 `profile` · `routes(bindings, options)` · `addTo(controllers)`。dmx-fixture 有 `profile` · `patch(patch, { id, universe, address, mode })`。part 有 `part`。camera、audio-interface 有 `constraints(deviceId)` · `find()` · `open()`（唯一會要權限的呼叫） |
| `deviceKinds` | `midi-controller` · `dmx-fixture` · `dmx-interface` · `led-controller` · `sensor` · `camera` · `audio-interface` · `projector` · `display` · `printer` · `part` |

## @openav/mcp

膠水 · 給 AI 代理用的零相依 MCP 伺服器，走 stdio：`node packages/mcp/server.js`。工具和引數見[給 AI 代理](agents.md#the-mcp-server)。
