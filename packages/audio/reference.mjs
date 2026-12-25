// @openav/audio reference: the analysis under the microphone. Read by tools/build-reference.mjs (see AGENTS.md, "Documenting a public name").
// The keys are the public names the code has (tools/reference/scan.mjs reads them); a key the code does not have is a red test.

export default {
  AudioAnalyzer: {
    group: 'mic',
    summary: {
      en: 'Listens to the microphone, an audio element or any Web Audio node, and turns it into loudness, three bands, onsets and kick, snare and hat hits.',
      zh: '聽麥克風、audio 元素或任何 Web Audio 節點，把它變成音量、三個頻段、起音，以及大鼓、小鼓、鈸的打點。',
    },
    params: [
      { name: 'signals', type: 'Signals', optional: true, default: 'null', en: 'A [`Signals`](#Signals) bus to publish into. With one, the `audio/*` signals are defined when you construct the analyzer and set on every `update()`. Without one, `update()` only returns the numbers.', zh: '要發布訊號的 [`Signals`](#Signals) 匯流排。有給的話，建構分析器時就會定義 `audio/*` 訊號，每次 `update()` 都會更新它們。沒給的話，`update()` 只回傳數字。' },
      { name: 'fftSize', type: 'Number', optional: true, default: '2048', en: 'The size of the analyser\'s FFT, a power of two from 32 to 32768. The spectrum has half as many bins.', zh: '分析器 FFT 的大小，32 到 32768 之間的 2 的次方。頻譜的格數是它的一半。' },
      { name: 'smooth', type: 'Number', optional: true, default: '0.7', en: 'How much of the previous `rms` is kept each update, 0..1. Higher is smoother and slower: `rms = rms × smooth + now × (1 − smooth)`.', zh: '每次更新要留下多少上一次的 `rms`，0..1。越高越平滑也越慢：`rms = rms × smooth + 現在的值 × (1 − smooth)`。' },
      { name: 'hits', type: 'String', optional: true, default: "'floor'", en: "How kick, snare and hat are found. `'floor'`: the band is louder than its recent average. `'rise'`: the band climbed 5 dB within 70 ms, which also finds kicks over a bass that never stops.", zh: "怎麼找大鼓、小鼓、鈸。`'floor'`：這個頻段比它最近的平均更大聲。`'rise'`：這個頻段在 70 毫秒內往上爬了 5 dB，底下有不停的低音時也找得到大鼓。" },
      { name: 'knock', type: 'Boolean', optional: true, default: 'false', en: "Also look for hits in the room that are not the show's own sound: `update()` then returns `knock` (`{ strength, bands }` or `null`) and `audio/knock` fires. Say what is yours with `own()` or `expect()`.", zh: '另外找房間裡不是節目自己發出的敲擊：`update()` 會多回傳 `knock`（`{ strength, bands }` 或 `null`），並觸發 `audio/knock`。用 `own()` 或 `expect()` 說哪些聲音是你的。' },
    ],
    description: [
      {
        en: "An `AudioAnalyzer` wraps one Web Audio `AnalyserNode`. You give it a sound (`enableMic()`, `enableElement(el)`, or connect your own node into `input()`), call `update()` once per frame, and it returns a plain object of numbers, which it also publishes as `audio/*` signals if you gave it a `signals` bus. This is the analysis under the microphone of a p5 sketch: [`micLevel`](#micLevel) is its `rms` turned into decibels, [`bass`](#bass), `mid` and `treble` are its `low`, `mid` and `high`, and [`beat`](#beat) and [`kickDetected()`](#kickDetected) come from its `onset` and `kick`.",
        zh: "`AudioAnalyzer` 包著一個 Web Audio 的 `AnalyserNode`。你給它一個聲音來源（`enableMic()`、`enableElement(el)`，或把自己的節點接到 `input()`），每個畫面呼叫一次 `update()`，它就回傳一個只有數字的物件，如果你給了 `signals` 匯流排，也會同時發布成 `audio/*` 訊號。這就是 p5 草圖的麥克風底下的分析：[`micLevel`](#micLevel) 是它的 `rms` 換成分貝，[`bass`](#bass)、`mid`、`treble` 是它的 `low`、`mid`、`high`，[`beat`](#beat) 和 [`kickDetected()`](#kickDetected) 來自它的 `onset` 和 `kick`。",
      },
      {
        en: "`update()` returns `null` until a source is enabled. After that it returns `{ rms, peak, low, mid, high, centroid, onset, kick, snare, hat }`. `rms` is the smoothed loudness and `peak` the loudest sample of the moment, both 0..1 of full scale (from float samples where the browser has them, so a quiet room is measured, not rounded to one 8-bit step). A voice is a small `rms`: scale it, or map it through a window. `low`, `mid` and `high` are the average strength of the spectrum in 20–250 Hz, 250–2000 Hz and 2000–8000 Hz, 0..1, taken from the analyser's byte spectrum, so they are not decibels and a faint band stays near 0. `centroid` is the spectrum's centre of mass, 0..1 of the way from 0 Hz to half the sample rate (the brightness). `onset` is true for the one `update()` in which the loudness jumped over its adaptive floor, with at least 100 ms between two onsets.",
        zh: "來源開起來之前，`update()` 回傳 `null`。開起來之後，它回傳 `{ rms, peak, low, mid, high, centroid, onset, kick, snare, hat }`。`rms` 是平滑後的音量，`peak` 是這一刻最大的取樣，兩個都是滿刻度的 0..1（瀏覽器有浮點取樣的話就用浮點，所以安靜的房間也量得到，不會被四捨五入到 8 位元的一格）。人聲的 `rms` 很小，要乘上倍數，或用範圍視窗對應。`low`、`mid`、`high` 是頻譜在 20–250 Hz、250–2000 Hz、2000–8000 Hz 的平均強度，0..1，取自分析器的位元組頻譜，所以不是分貝，微弱的頻段會貼近 0。`centroid` 是頻譜的重心，從 0 Hz 到取樣率的一半，0..1（亮度）。`onset` 只在音量跳過它自己適應的底線的那一次 `update()` 是 true，兩個起音之間至少隔 100 毫秒。",
      },
      {
        en: "`kick`, `snare` and `hat` are `{ hit, level, env }`, found by looking for a sudden rise in one band of the spectrum, with no machine learning: kick 20–120 Hz, snare 150–800 Hz, hat 6000–14000 Hz. `hit` is true on the update that found one (at least 90, 90 and 60 ms apart), `level` is the band's strength now, and `env` is 0..1: it jumps to `min(1, level × 2)` on a hit and then falls to 37 % in about 130 ms and to a tenth in about 320 ms. The fall follows the time that passed, so it lasts as long at 30 frames a second as at 144.",
        zh: "`kick`、`snare`、`hat` 是 `{ hit, level, env }`，做法是在頻譜的某一段找突然的上升，沒有用機器學習：大鼓 20–120 Hz、小鼓 150–800 Hz、鈸 6000–14000 Hz。`hit` 在找到一下的那次 `update()` 是 true（互相至少隔 90、90、60 毫秒），`level` 是那一段現在的強度，`env` 是 0..1：打到的時候跳到 `min(1, level × 2)`，之後大約 130 毫秒掉到 37%、320 毫秒掉到十分之一。它照實際經過的時間往下掉，所以每秒 30 個畫面和 144 個畫面亮的時間一樣長。",
      },
      {
        en: "With a `signals` bus, these are published: `audio/rms`, `audio/peak`, `audio/band/low`, `audio/band/mid`, `audio/band/high`, `audio/centroid`, `audio/kick/env`, `audio/snare/env` and `audio/hat/env` (continuous, 0..1), and the pulses `audio/onset` `{ rms }`, `audio/kick` `{ level }`, `audio/snare` `{ level }` and `audio/hat` `{ level }`. Pulses fire only when something was found.",
        zh: "有 `signals` 匯流排的話，會發布這些：`audio/rms`、`audio/peak`、`audio/band/low`、`audio/band/mid`、`audio/band/high`、`audio/centroid`、`audio/kick/env`、`audio/snare/env`、`audio/hat/env`（連續值，0..1），以及脈衝 `audio/onset` `{ rms }`、`audio/kick` `{ level }`、`audio/snare` `{ level }`、`audio/hat` `{ level }`。脈衝只在找到東西的時候才觸發。",
      },
    ],
    needs: {
      en: "Browsers start audio only after a user gesture. `enableMic()` asks for the microphone, and the analyser's `AudioContext` stays suspended until the page has had a click or a key: the first `update()` asks once and then waits for the next click or key, so the numbers start by themselves after it. Until then they are all 0. The page needs `https` or `localhost` for the microphone.",
      zh: "瀏覽器要使用者做過一個動作之後才讓聲音開始。`enableMic()` 會去要麥克風，而分析器的 `AudioContext` 在頁面被點一下或按過鍵之前都是暫停的：第一次 `update()` 會要一次，然後等下一次點擊或按鍵，所以那之後數字會自己開始動。在那之前全部都是 0。麥克風要求網頁在 `https` 或 `localhost` 底下。",
    },
    notes: [
      {
        en: "It makes its own `AudioContext`, so p5.sound or Tone.js can run beside it. To analyse a sound that lives in another context, connect a node of `audio.ctx` into `input()`, or use `enableElement()`.",
        zh: "它自己建一個 `AudioContext`，所以 p5.sound 或 Tone.js 可以在旁邊照常跑。要分析在別的 context 裡的聲音，就把 `audio.ctx` 的節點接到 `input()`，或用 `enableElement()`。",
      },
      {
        en: "`enableMic()` turns off echo cancellation, noise suppression and automatic gain, because they change the loudness you want to measure. On a laptop that plays the sound it listens to, expect the speakers to leak into the microphone.",
        zh: "`enableMic()` 會關掉回音消除、噪音抑制和自動增益，因為它們會改變你想量的音量。筆電如果一邊播放一邊聽，喇叭的聲音會漏進麥克風。",
      },
    ],
    tbd: [
      {
        en: "Typical `rms` values for speech differ between the notes of this project: the handbook (docs/inputs.md) says speech often sits around 0.05 to 0.2, a comment in oav-p5 says 0.01 to 0.05. They depend on the microphone and the room, and have not been measured here, so no typical number is given.",
        zh: "這個專案的各處對說話的 `rms` 典型值說法不一：手冊（docs/inputs.md）說說話常在 0.05 到 0.2 附近，oav-p5 裡的註解說是 0.01 到 0.05。它要看麥克風和房間，這裡沒有實際量過，所以不給典型數字。",
      },
    ],
    members: {
      own: {
        en: "Give it the `AudioNode` your show's sound goes through, from any `AudioContext`. With `knock: true`, what it plays is no longer taken for a knock. Returns a function that forgets it.",
        zh: '把節目聲音經過的 `AudioNode` 交給它，哪個 `AudioContext` 的都行。`knock: true` 時，它播的聲音不會再被當成敲擊。回傳一個用來取消的函式。',
      },
      expect: {
        en: 'For a sound with no node to watch: `expect({ at, dur })` says that you sound at page time `at` (ms, default now) for `dur` seconds. Every hit until 0.45 s after that is taken as yours.',
        zh: '給沒有節點可以看的聲音：`expect({ at, dur })` 表示你會在頁面時間 `at`（毫秒，預設現在）發聲 `dur` 秒。到它結束後 0.45 秒為止，每一下都算你的。',
      },
      enableMic: {
        en: 'Asks the browser for the microphone, with echo cancellation, noise suppression and auto gain off, and connects it. Returns a promise that resolves to `true`. It rejects when the permission is refused or there is no microphone, with the browser\'s error (`NotAllowedError`, `NotFoundError`…).',
        zh: '向瀏覽器要麥克風（回音消除、噪音抑制、自動增益都關掉）並接起來。回傳一個 promise，成功時 resolve 成 `true`。權限被拒或沒有麥克風的時候會 reject，錯誤是瀏覽器給的（`NotAllowedError`、`NotFoundError`…）。',
      },
      enableElement: {
        en: 'Analyses an `<audio>` or `<video>` element: `enableElement(el)` returns `true`. The element keeps playing to the speakers. Web Audio takes an element in only once, so a second `enableElement()` for the same element throws a browser error.',
        zh: '分析一個 `<audio>` 或 `<video>` 元素：`enableElement(el)` 回傳 `true`。元素照常從喇叭播出來。Web Audio 對同一個元素只收一次，所以對同一個元素第二次呼叫 `enableElement()`，瀏覽器會丟出錯誤。',
      },
      input: {
        en: 'Returns the `AnalyserNode` (creating the context first), so you can bring your own sound: `node.connect(audio.input())`. Any node of `audio.ctx` works; for Tone.js, connect its raw node. Nothing is routed to the speakers by this.',
        zh: '回傳 `AnalyserNode`（必要時先建好 context），讓你接自己的聲音：`node.connect(audio.input())`。`audio.ctx` 裡的任何節點都行。Tone.js 的話接它的原生節點。這樣接不會把聲音送到喇叭。',
      },
      update: {
        en: 'Call it once per frame. Reads the analyser, works out the numbers, publishes the signals if there is a bus, and returns the object `{ rms, peak, low, mid, high, centroid, onset, kick, snare, hat }`, or `null` when no source is enabled yet. It also resumes a suspended context.',
        zh: '每個畫面呼叫一次。讀分析器、算出數字，有匯流排的話就發布訊號，並回傳 `{ rms, peak, low, mid, high, centroid, onset, kick, snare, hat }` 這個物件，還沒開任何來源的話回傳 `null`。它也會把暫停的 context 叫醒。',
      },
    },
    examples: [
      {
        code: `import { AudioAnalyzer } from '@openav/audio';

const audio = new AudioAnalyzer();
await audio.enableMic();                      // the browser asks for the microphone
const g = document.getElementById('c').getContext('2d');

(function frame() {
  const f = audio.update();                   // { rms, peak, low, mid, high, ... }
  g.fillStyle = '#111'; g.fillRect(0, 0, 400, 300);
  g.fillStyle = '#ffd166';
  g.fillRect(20, 130, Math.min(1, f.rms * 6) * 360, 40);   // a voice is a small rms: scale it
  requestAnimationFrame(frame);
})();`,
        caption: { en: 'Allow the microphone, click the page once, and talk: a bar grows with the loudness.', zh: '允許麥克風、在頁面上點一下，然後說話：一條橫條跟著音量變長。' },
        needs: 'mic',
      },
      {
        code: `import { AudioAnalyzer } from '@openav/audio';

const audio = new AudioAnalyzer();             // no signals bus: update() just returns the numbers
const input = audio.input();                    // makes the AudioContext (audio.ctx) and the AnalyserNode
const osc = new OscillatorNode(audio.ctx, { frequency: 100 });
osc.connect(input);                             // any node of audio.ctx can feed the analyser
osc.start();

let frames = 0;
(function frame() {
  const f = audio.update();                     // also resumes the context once the page has had a click
  if (++frames < 40) return requestAnimationFrame(frame);
  console.log(audio.ctx.state, f.low > f.high);  // running true: a 100 Hz tone sits in the low band
  console.log(f.rms > 0.1, f.centroid < 0.1);    // true true
})();`,
        caption: { en: 'No microphone needed: a 100 Hz tone is fed into the analyser through `input()`. After 40 frames the log says the low band is louder than the high one.', zh: '不需要麥克風：一個 100 Hz 的音從 `input()` 送進分析器。40 個畫面之後，log 會告訴你低頻段比高頻段大。' },
      },
      {
        code: `import { AudioAnalyzer } from '@openav/audio';
import { Signals } from '@openav/core';

const signals = new Signals();
const audio = new AudioAnalyzer({ signals });         // defines the audio/* signals at once
console.log(signals.list().length);                    // 13
signals.on('audio/onset', ({ rms }) => console.log('onset', rms.toFixed(2)));
signals.on('audio/kick', ({ level }) => console.log('kick', level.toFixed(2)));
console.log(signals.get('audio/rms'));                 // 0, nothing heard yet
console.log(audio.update());                           // null until a source is enabled`,
        caption: { en: 'With a signals bus the analyzer defines thirteen `audio/*` signals up front. Listen to a pulse with `signals.on`; the handlers run once a source is enabled and a hit is found.', zh: '有匯流排的話，分析器一開始就定義好十三個 `audio/*` 訊號。用 `signals.on` 聽脈衝。來源開起來、找到打點的時候，處理函式就會被呼叫。' },
      },
    ],
    related: ['micLevel', 'bass', 'beat', 'kickDetected', 'micSensitivity', 'Signals'],
    keywords: {
      en: ['audio', 'microphone', 'analysis', 'fft', 'loudness', 'rms', 'bands', 'onset', 'snare', 'hat'],
      zh: ['音訊', '麥克風', '分析', '頻譜', '音量', '低中高音', '起音', '大鼓', '小鼓', '鈸'],
    },
  },
  loadSong: {
    group: 'mic',
    summary: { en: 'Fetches a sound file, reads its tempo, beats and hits, and gives you a `Song` that can run a timeline.', zh: '抓一個音檔，讀出它的速度、拍子和打點，給你一個可以帶著時間軸走的 `Song`。' },
    params: [
      { name: 'src', type: 'String|Blob|ArrayBuffer|AudioBuffer', en: 'The address of a sound file, a `File` from a file input, or a sound you already decoded or computed.', zh: '音檔的網址、檔案欄位選到的 `File`，或你已經解碼、自己算出來的聲音。' },
      { name: 'map', type: 'Object|String', optional: true, default: 'null', en: 'A saved song map or its address. With one, nothing is analysed.', zh: '存好的歌曲地圖，或它的網址。有給就不再分析。' },
      { name: 'ctx', type: 'AudioContext', optional: true, default: 'null', en: 'The context to play in. Left out, a new one is made.', zh: '要在哪個 context 播。沒給就建一個新的。' },
      { name: 'onProgress', type: 'Function', optional: true, default: 'null', en: 'Called with 0..1 while the song is read.', zh: '讀歌的時候會一直被呼叫，帶 0..1。' },
      { name: 'bpm', type: 'Number', optional: true, en: 'The tempo, when you know it.', zh: '你知道的速度。' },
      { name: 'first', type: 'Number', optional: true, en: 'The second of a beat you know. With `bpm` it makes a plain grid.', zh: '你知道的某一拍在第幾秒。和 `bpm` 一起給，就是一條規則的格線。' },
      { name: 'minBpm', type: 'Number', optional: true, en: 'The slowest tempo to consider (60).', zh: '考慮的最慢速度（60）。' },
      { name: 'maxBpm', type: 'Number', optional: true, en: 'The fastest tempo to consider (200).', zh: '考慮的最快速度（200）。' },
      { name: 'sensitivity', type: 'Number', optional: true, en: 'Above 1 finds softer hits, below 1 only the strong ones (1).', zh: '大於 1 會找到更輕的打點，小於 1 只留強的（1）。' },
      { name: 'rest', type: 'Object', optional: true, en: 'Any option of [`Song`](#Song), written beside the others.', zh: '[`Song`](#Song) 的任何選項，和其他選項寫在一起。' },
    ],
    description: [{ en: 'Everything else you pass goes to [`Song`](#Song): `signals`, `at`, `lead`, `volume`. In a show you do not call it yourself: `modules: { song: "music.mp3" }` does. The reading hands the page back every few milliseconds, so a loading picture keeps moving. A missing file or one the browser cannot decode rejects with a sentence that names the file.', zh: '其他參數都會交給 [`Song`](#Song)：`signals`、`at`、`lead`、`volume`。在演出裡不用自己呼叫，`modules: { song: "music.mp3" }` 會做。讀的時候每幾毫秒就把頁面還回去，所以載入中的畫面還會動。檔案不存在或瀏覽器解不開，會 reject 並說出是哪個檔案。' }],
    returns: { type: 'Promise<Song>', en: 'The song, ready to play.', zh: '準備好可以播的歌。' },
    examples: [{ code: `import { loadSong } from '@openav/audio';

const ctx = new AudioContext();
const beep = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = beep.getChannelData(0);
for (let b = 0; b < 8; b++) for (let i = 0; i < 4000; i++) d[b * ctx.sampleRate / 2 + i] = Math.sin(i * 0.06) * Math.exp(-i / 900);

const song = await loadSong(beep, { ctx });       // or loadSong('music.mp3')
console.log(song.map.bpm);                        // close to 120
console.log(song.duration);                       // 4`, caption: { en: 'A computed sound with a hit every half second is read: the log says about 120 bpm.', zh: '讀一段算出來的聲音，每半秒一下：log 說大約 120 bpm。' } }],
    related: ['Song', 'analyzeSong'],
  },
  Song: {
    group: 'mic',
    summary: { en: 'One piece of music that runs a timeline on the seconds the audience hears, and publishes its beats and hits as signals.', zh: '一首歌：讓時間軸走在觀眾聽到的那一秒上，並把拍子和打點發布成訊號。' },
    params: [
      { name: 'map', type: 'Object', en: 'What was read from the song, from [`analyzeSong()`](#analyzeSong) or a file.', zh: '從歌裡讀出來的東西，來自 [`analyzeSong()`](#analyzeSong) 或檔案。' },
      { name: 'buffer', type: 'AudioBuffer', optional: true, default: 'null', en: 'The sound. Without it the song is silent and its signals still run.', zh: '聲音本身。沒給的話不出聲，訊號照樣跑。' },
      { name: 'ctx', type: 'AudioContext', optional: true, default: 'null', en: 'The context the sound plays in.', zh: '聲音在哪個 context 播。' },
      { name: 'signals', type: 'Signals', optional: true, default: 'null', en: 'The bus that gets `song/*`.', zh: '收 `song/*` 的匯流排。' },
      { name: 'at', type: 'Number', optional: true, default: '0', en: 'The show second at which the song starts.', zh: '歌從演出的第幾秒開始。' },
      { name: 'lead', type: 'Number', optional: true, default: '0', en: 'Seconds the picture runs ahead of the sound, for a projector that is late.', zh: '畫面比聲音早幾秒，給會慢的投影機用。' },
      { name: 'volume', type: 'Number', optional: true, default: '1', en: 'Loudness, 1 as recorded.', zh: '音量，1 是原本的大小。' },
      { name: 'decay', type: 'Number', optional: true, default: '0.12', en: 'Seconds for the `/env` signals to fall to 37 %.', zh: '`/env` 訊號掉到 37% 要幾秒。' },
      { name: 'silent', type: 'Boolean', optional: true, default: 'false', en: 'Never sound and never drive the timeline.', zh: '永遠不出聲，也不帶時間軸。' },
      { name: 'output', type: 'AudioNode', optional: true, default: 'null', en: 'Where the sound goes instead of the speakers.', zh: '聲音不送到喇叭，改送到這個節點。' },
      { name: 'now', type: 'Function', optional: true, en: 'The page clock in milliseconds, for a test.', zh: '頁面時鐘（毫秒），測試用。' },
    ],
    description: [
      { en: 'Each frame, `timeline.advance(song.drive(timeline, dt))` and then `song.update(timeline.t)`. `drive()` starts, stops and seeks the song to match the timeline, and returns the seconds that were heard since the last frame. `createShow({ modules: { song } })` does both.', zh: '每一格先 `timeline.advance(song.drive(timeline, dt))`，再 `song.update(timeline.t)`。`drive()` 會讓歌跟著時間軸開始、停止、跳位置，並回傳從上一格到現在聽到了幾秒。`createShow({ modules: { song } })` 兩件都會做。' },
      { en: 'While the browser has not allowed sound yet, or there is no output device, `drive()` returns the `dt` you gave it: the show goes on in silence and the song joins at the right second later.', zh: '瀏覽器還沒准許出聲，或沒有輸出裝置時，`drive()` 會原樣回傳你給的 `dt`：演出無聲地繼續，之後歌會在正確的那一秒加入。' },
    ],
    needs: { en: 'A click or a key press before the first sound; call `enable()` in it. A show does this for you.', zh: '第一次出聲之前要有一次點擊或按鍵，在裡面呼叫 `enable()`。演出會替你做。' },
    notes: [{ en: 'A `timeline.rate` other than 1 plays the song faster or slower and changes its pitch.', zh: '`timeline.rate` 不是 1 的時候，歌會變快或變慢，音高也會跟著變。' }],
    members: {
      use: { en: 'Puts another song in the same place: `song.use(await loadSong(file, { ctx }))`. Set `timeline.total` yourself.', zh: '在同一個位置換一首歌：`song.use(await loadSong(file, { ctx }))`。`timeline.total` 要自己改。' },
      playing: { en: 'Whether it is sounding.', zh: '是不是正在出聲。' },
      volume: { en: 'Loudness, read or set; a change takes a few hundredths of a second.', zh: '音量，可讀可寫，改的時候會花百分之幾秒過去。' },
      heard: { en: 'The second of the song being heard now.', zh: '現在聽到的是歌的第幾秒。' },
      enable: { en: 'Lets the sound start. Call it in a click or a key press.', zh: '讓聲音可以開始。在點擊或按鍵裡呼叫。' },
      play: { en: 'Plays from a second of the song. Under `drive()` the timeline decides instead.', zh: '從歌的某一秒開始播。用 `drive()` 時由時間軸決定。' },
      pause: { en: 'Stops where it is.', zh: '停在現在的位置。' },
      drive: { en: 'One frame: keeps the song where the timeline is and returns the `dt` to advance it by.', zh: '一格：讓歌待在時間軸的位置，回傳時間軸該前進的 `dt`。' },
      update: { en: 'Publishes the signals for a show second and returns `{ t, beat, phase, beatEnv, level, low, mid, high, hits }`.', zh: '發布演出某一秒的訊號，並回傳 `{ t, beat, phase, beatEnv, level, low, mid, high, hits }`。' },
      dispose: { en: 'Stops and lets go of the sound.', zh: '停下來並放掉聲音。' },
    },
    examples: [{ code: `import { Song, analyzeSong } from '@openav/audio';

const sound = new Float32Array(44100 * 4);
for (let b = 0; b < 8; b++) for (let i = 0; i < 4000; i++) sound[b * 22050 + i] = Math.sin(i * 0.06) * Math.exp(-i / 900);

const song = new Song({ map: analyzeSong({ channels: [sound], sampleRate: 44100 }) });   // no buffer: silent
console.log(song.update(1.0).beatEnv > 0.8);      // true: second 1 is on a beat
console.log(song.update(1.25).phase);             // close to 0.5, halfway to the next`, caption: { en: 'Without a sound buffer a song is its map: ask it about any second. Second 1 is on a beat, 1.25 halfway to the next.', zh: '不給聲音的話，一首歌就是它的地圖，可以問任何一秒：第 1 秒在拍子上，1.25 秒在往下一拍的一半。' } }],
    related: ['loadSong', 'analyzeSong', 'HeardClock'],
  },
  analyzeSong: {
    group: 'mic',
    summary: { en: 'Reads a whole sound at once: tempo, beats, hits in three bands and loudness curves, as plain data.', zh: '一次讀完整段聲音：速度、拍子、三個頻段的打點和音量曲線，都是純資料。' },
    params: [
      { name: 'audio', type: 'AudioBuffer|Object', en: 'An `AudioBuffer`, or `{ channels: [Float32Array], sampleRate }`.', zh: '一個 `AudioBuffer`，或 `{ channels: [Float32Array], sampleRate }`。' },
      { name: 'options', type: 'Object', optional: true, default: '{}', en: '`{ bpm, first, minBpm, maxBpm, sensitivity }`, as in [`loadSong()`](#loadSong).', zh: '`{ bpm, first, minBpm, maxBpm, sensitivity }`，和 [`loadSong()`](#loadSong) 一樣。' },
    ],
    description: [{ en: 'The result is `{ format, version, duration, bpm, confidence, beats, onsets, rate, curves }`. `beats` are seconds. `onsets` are `{ t, strength, band }` with `band` one of low (20–150 Hz), mid (150–2000 Hz) and high (2–12 kHz). `curves` holds `level`, `low`, `mid` and `high`, 0..1, `rate` values a second. It uses no browser API, so it runs in node and in a Worker. Silence gives `bpm: null` and no beats.', zh: '結果是 `{ format, version, duration, bpm, confidence, beats, onsets, rate, curves }`。`beats` 是秒數。`onsets` 是 `{ t, strength, band }`，`band` 是 low（20–150 Hz）、mid（150–2000 Hz）或 high（2–12 kHz）。`curves` 裡有 `level`、`low`、`mid`、`high`，0..1，每秒 `rate` 個值。它不用任何瀏覽器 API，所以在 node 和 Worker 裡都能跑。沒有聲音的話 `bpm` 是 `null`，也沒有拍子。' }],
    notes: [{ en: 'It assumes one tempo, does not find bar lines, and may halve or double a tempo above about 160 or below about 75. Give `bpm` when you know it.', zh: '它假設整首歌一個速度、不找小節線，速度高於 160 或低於 75 左右時可能算成一半或兩倍。知道的話就給 `bpm`。' }],
    returns: { type: 'Object', en: 'The song map. It survives `JSON.stringify`.', zh: '歌的地圖，可以直接 `JSON.stringify`。' },
    tbd: [{ en: 'Its accuracy was measured on synthesized songs with a known beat, not on recorded music.', zh: '準確度是用拍子已知的合成音樂量的，還沒用真的錄音量過。' }],
    examples: [{ code: `import { analyzeSong } from '@openav/audio';

const sound = new Float32Array(44100 * 6);
for (let b = 0; b < 12; b++) for (let i = 0; i < 4000; i++) sound[b * 22050 + i] = Math.sin(i * 0.06) * Math.exp(-i / 900);

const map = analyzeSong({ channels: [sound], sampleRate: 44100 });
console.log(map.bpm, map.beats.length);           // about 120, one beat per hit
console.log(map.onsets[1]);                       // { t, strength, band }`, caption: { en: 'Twelve computed hits, half a second apart: the log says about 120 bpm.', zh: '十二下算出來的打點，每下隔半秒：log 說大約 120 bpm。' } }],
    related: ['analyzeSongAsync', 'loadSong', 'checkSongMap'],
  },
  analyzeSongAsync: {
    group: 'mic',
    summary: { en: 'The same reading as `analyzeSong()`, done in small slices so the page keeps drawing.', zh: '和 `analyzeSong()` 一樣的讀法，切成小段做，頁面可以繼續畫。' },
    params: [
      { name: 'audio', type: 'AudioBuffer|Object', en: 'As in [`analyzeSong()`](#analyzeSong).', zh: '和 [`analyzeSong()`](#analyzeSong) 一樣。' },
      { name: 'onProgress', type: 'Function', optional: true, default: 'null', en: 'Called with 0..1.', zh: '會被呼叫，帶 0..1。' },
      { name: 'slice', type: 'Number', optional: true, default: '8', en: 'Milliseconds of work before the page gets a turn.', zh: '做幾毫秒就讓頁面動一下。' },
      { name: 'signal', type: 'AbortSignal', optional: true, default: 'null', en: 'Stops the work; the promise rejects with its reason.', zh: '用來中止，promise 會以它的原因 reject。' },
      { name: 'options', type: 'Object', optional: true, en: 'The options of [`analyzeSong()`](#analyzeSong), written beside the others.', zh: '[`analyzeSong()`](#analyzeSong) 的選項，和其他選項寫在一起。' },
    ],
    description: [{ en: 'The other options are those of [`analyzeSong()`](#analyzeSong), and the map is identical.', zh: '其他選項和 [`analyzeSong()`](#analyzeSong) 相同，得到的地圖也完全一樣。' }],
    returns: { type: 'Promise<Object>', en: 'The song map.', zh: '歌的地圖。' },
    examples: [{ code: `import { analyzeSongAsync } from '@openav/audio';

const sound = new Float32Array(44100 * 30).map((_, i) => (i % 22050 < 3000 ? Math.sin(i * 0.06) * 0.5 : 0));
const map = await analyzeSongAsync({ channels: [sound], sampleRate: 44100 }, {
  onProgress: (p) => { document.title = Math.round(p * 100) + ' %'; },
});
console.log(map.duration);                        // 30`, caption: { en: 'The page title counts up while half a minute of sound is read.', zh: '讀半分鐘聲音的時候，頁面標題的百分比一直往上數。' } }],
    related: ['analyzeSong'],
  },
  checkSongMap: {
    group: 'mic',
    summary: { en: 'Checks that an object is a song map and says what is wrong if it is not.', zh: '檢查一個物件是不是歌曲地圖，不是的話說出哪裡不對。' },
    params: [{ name: 'm', type: 'Object', en: 'What you read from a file.', zh: '你從檔案讀出來的東西。' }],
    description: [{ en: '[`Song`](#Song) calls it for you. Use it when you edit a map by hand: beats and hits must be in rising order.', zh: '[`Song`](#Song) 會替你呼叫。手動改過地圖時可以拿來檢查：拍子和打點都要由小到大。' }],
    returns: { type: 'Object', en: 'The same map. Throws a `TypeError` when it is not one.', zh: '同一份地圖。不是的話丟出 `TypeError`。' },
    examples: [{ code: `import { checkSongMap } from '@openav/audio';

try { checkSongMap({ format: 'something else' }); }
catch (e) { console.log(e.message); }             // [audio] song map: "format" must be "openav-song-map"`, caption: { en: 'A wrong file is named as such in the log.', zh: '檔案不對的時候，log 會說出原因。' } }],
    related: ['SONG_MAP_FORMAT', 'analyzeSong'],
  },
  SONG_MAP_FORMAT: {
    group: 'mic',
    summary: { en: "The `format` field of a song map: `'openav-song-map'`.", zh: "歌曲地圖的 `format` 欄位：`'openav-song-map'`。" },
    description: [{ en: 'Written into every map, so a file says what it is.', zh: '每份地圖都會寫上，檔案自己就說得出自己是什麼。' }],
    value: { type: 'String', en: 'A constant.', zh: '常數。' },
    examples: [{ code: `import { SONG_MAP_FORMAT } from '@openav/audio';

console.log(SONG_MAP_FORMAT);                     // openav-song-map`, caption: { en: 'The name in the log.', zh: 'log 印出這個名字。' } }],
    related: ['checkSongMap'],
  },
  HeardClock: {
    group: 'mic',
    summary: { en: 'Tells which second of an `AudioContext` is being heard now, with the output delay taken off.', zh: '說出 `AudioContext` 現在正被聽到的是第幾秒，已經扣掉輸出的延遲。' },
    params: [
      { name: 'ctx', type: 'AudioContext', en: 'The context your sound plays in.', zh: '你的聲音在哪個 context 播。' },
      { name: 'now', type: 'Function', optional: true, default: '() => performance.now()', en: 'The page clock in milliseconds, for a test.', zh: '頁面時鐘（毫秒），測試用。' },
    ],
    description: [{ en: '`ctx.currentTime` is the second being computed. What you hear left the speakers a little later, more over Bluetooth. Draw with `heard`, schedule sound with `ctx.currentTime`, and judge a key press with `heardAt(event.timeStamp)`.', zh: '`ctx.currentTime` 是正在計算的那一秒，你聽到的會晚一點才離開喇叭，藍牙更晚。畫圖用 `heard`，排聲音用 `ctx.currentTime`，判斷按鍵準不準用 `heardAt(event.timeStamp)`。' }],
    notes: [{ en: 'It knows only what the browser knows. A projector or a sound system adds its own delay: measure it and use `lead` in [`Song`](#Song).', zh: '它只知道瀏覽器知道的事。投影機和音響系統有自己的延遲，要現場量，再用 [`Song`](#Song) 的 `lead` 補。' }],
    members: {
      live: { en: 'Whether the clock is moving: false before the first click, or with no output device.', zh: '時鐘有沒有在走：第一次點擊之前，或沒有輸出裝置時是 false。' },
      heard: { en: 'The context second being heard now.', zh: '現在聽到的 context 秒數。' },
      heardAt: { en: 'The context second that was heard at a page time in milliseconds.', zh: '某個頁面時間（毫秒）當下聽到的 context 秒數。' },
      pageTime: { en: 'The page time, in milliseconds, at which a sound started at a context second is heard.', zh: '在某個 context 秒數開始的聲音，會在頁面時間的第幾毫秒被聽到。' },
      latency: { en: 'Seconds between computed and heard.', zh: '從算出來到聽到，中間隔幾秒。' },
    },
    examples: [{ code: `import { HeardClock } from '@openav/audio';

const ctx = new AudioContext(), clock = new HeardClock(ctx);
addEventListener('pointerdown', () => ctx.resume());
(function frame() {
  document.body.textContent = clock.live ? Math.round(clock.latency * 1000) + ' ms' : 'click the page';
  requestAnimationFrame(frame);
})();`, caption: { en: 'Click the page: it shows how many milliseconds your sound output is behind.', zh: '點一下頁面：它會顯示你的聲音輸出慢了幾毫秒。' } }],
    related: ['Song'],
  },
  KnockDetector: {
    group: 'mic',
    summary: { en: "Tells a knock in the room from the show's own sound, frame by frame, from band levels.", zh: '從各頻段的音量，一格一格分辨房間裡的敲擊和節目自己的聲音。' },
    params: [{ name: 'rest', type: 'Number', optional: true, default: '0.12', en: 'Seconds after a knock in which the same knock may still ring.', zh: '敲完之後，同一下還可能在響的秒數。' }],
    description: [{ en: '[`AudioAnalyzer`](#AudioAnalyzer) with `knock: true` runs one for you. Use it directly when the sound comes from somewhere else. Levels are 14 bands from 150 Hz to 9 kHz, in dB. A knock is wide: at least 3 bands must climb 5 dB in 70 ms and be louder than your own sound explains there. The delay and loudness of your sound in the room are learned as it plays.', zh: '[`AudioAnalyzer`](#AudioAnalyzer) 開 `knock: true` 時會替你跑一個。聲音來自別的地方時才直接用。音量是 150 Hz 到 9 kHz 的 14 個頻段，單位 dB。敲擊很寬：至少 3 個頻段要在 70 毫秒內爬 5 dB，而且比你自己的聲音在那裡能解釋的更大聲。你的聲音在房間裡的延遲和大小，會邊播邊學。' }],
    members: {
      expect: { en: 'We sound at `t` seconds for `dur` seconds, with nothing to compare.', zh: '我們會在第 `t` 秒發聲 `dur` 秒，沒有東西可以比對。' },
      own: { en: 'The band levels of our own sound at `t`; every frame.', zh: '我們自己的聲音在 `t` 的各頻段音量，每格給一次。' },
      delay: { en: 'Seconds our sound takes to come back through the microphone, `null` until learned.', zh: '我們的聲音繞回麥克風要幾秒，還沒學會時是 `null`。' },
      step: { en: 'One frame of the microphone. Returns `null`, or `{ strength, bands }` for a knock.', zh: '麥克風的一格。回傳 `null`，有人敲的話回傳 `{ strength, bands }`。' },
    },
    examples: [{ code: `import { KnockDetector } from '@openav/audio';

const k = new KnockDetector(), quiet = new Float32Array(14).fill(-90), loud = new Float32Array(14).fill(-40);
console.log(k.step(0, quiet));                    // null
console.log(k.step(0.02, loud));                  // { strength, bands: 14 }: every band jumped
k.expect(1);
k.step(0.99, quiet);
console.log(k.step(1.01, loud));                  // null: that one was ours`, caption: { en: 'The same jump is a knock once, and ours when we said we would sound.', zh: '同樣的一跳，第一次是敲擊，先說過要發聲的那次就是我們的。' } }],
    related: ['AudioAnalyzer', 'Together'],
  },
  Together: {
    group: 'mic',
    summary: { en: 'Turns knocks into how many different people are knocking together, 0..1.', zh: '把敲擊變成有幾個不同的人在一起敲，0..1。' },
    params: [
      { name: 'window', type: 'Number', optional: true, default: '2', en: 'Seconds a knock counts for.', zh: '一下敲擊算幾秒。' },
      { name: 'full', type: 'Number', optional: true, default: '4', en: 'How many different people make 1.', zh: '幾個不同的人算 1。' },
      { name: 'tight', type: 'Number', optional: true, default: '0.08', en: 'Seconds apart that still sound like one, for `sync`.', zh: '差幾秒聽起來還像同一下，給 `sync` 用。' },
      { name: 'pitch', type: 'Number', optional: true, default: '0', en: 'Above 0: a hit without `who` belongs to the pitch it is within this many semitones of.', zh: '大於 0 時：沒有 `who` 的敲擊，歸到相差這麼多半音以內的那個音高。' },
      { name: 'signals', type: 'Signals', optional: true, default: 'null', en: 'Gets `crowd/together`, `crowd/count` and `crowd/sync`.', zh: '收 `crowd/together`、`crowd/count`、`crowd/sync`。' },
    ],
    description: [{ en: 'Call `hit()` for each knock and `update(t)` once per frame. One person is 0 however fast they knock; `full` people are 1. Hits with neither `who` nor a usable pitch all count as one source.', zh: '每一下敲擊呼叫 `hit()`，每格呼叫一次 `update(t)`。一個人敲得再快都是 0，`full` 個人是 1。沒有 `who`、也沒有可用音高的敲擊，全部算成同一個來源。' }],
    notes: [{ en: 'One microphone cannot tell who knocked. `who` has to come from something that knows: a phone, a sensor, another input.', zh: '一支麥克風分不出是誰敲的。`who` 要來自知道的東西：手機、感測器、另一路輸入。' }],
    members: {
      hit: { en: 'Somebody knocked: `hit({ t, who, pitch })`, `t` in seconds. Returns the source it was counted as.', zh: '有人敲了：`hit({ t, who, pitch })`，`t` 是秒。回傳它被算成哪個來源。' },
      update: { en: 'Returns `{ together, count, sync }` at `t` seconds and publishes them.', zh: '回傳第 `t` 秒的 `{ together, count, sync }`，並發布出去。' },
    },
    examples: [{ code: `import { Together } from '@openav/audio';

const crowd = new Together({ full: 3 });
for (let i = 0; i < 10; i++) crowd.hit({ t: i * 0.1, who: 'ann' });
console.log(crowd.update(1).together);            // 0: one person, ten knocks
crowd.hit({ t: 1.0, who: 'ben' }); crowd.hit({ t: 1.02, who: 'cho' }); crowd.hit({ t: 1.01, who: 'ann' });
console.log(crowd.update(1.05));                  // together 1, count 3, sync close to 1`, caption: { en: 'Ten knocks by one person are 0; three people at once are 1.', zh: '一個人敲十下是 0，三個人同時敲是 1。' } }],
    related: ['KnockDetector'],
  },
};
