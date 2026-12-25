# 輸入

每一種輸入只做一件事：發出訊號。用 `createShow()` 時，在 `modules` 裡打開需要的輸入就好。每一種輸入也都是普通的類別，可以單獨拿出來用。訊號的確切名稱和範圍，查[訊號一覽](signals.md)。

| 輸入 | 套件 | `modules` 的 key | 預設 | 發出的訊號 |
|---|---|---|---|---|
| MIDI 硬體 | `@openav/midi` | `midi` | 開（設成 `false` 就關掉） | `midi/…` |
| 螢幕上的 MIDI 控制器 | `@openav/midi` | `midi: { controllers }` | 關 | `midi/<device>/<control>` |
| 螢幕鋼琴、電腦鍵盤、模擬演奏者 | `@openav/keys` | `keys` | 開（設成 `false` 就移除） | `midi/note/on`、`midi/note/off` |
| 鼓機 | `@openav/drums` | `drums` | 關 | `drum/…`，以及第 10 頻道的 `midi/note/on` |
| 麥克風 | `@openav/audio` | `audio` | 關 | `audio/…` |
| 和弦分析 | `@openav/chord` | `chord` | 關 | `chord/…` |
| 身體（鏡頭） | `@openav/pose` | `pose` | 關 | `pose/…` |
| 手（鏡頭） | `@openav/pose` | `hands` | 關 | `hand/…` |
| 手（Leap Motion） | `@openav/leap` | `leap` | 關 | `leap/…` |
| 手機與 iPad | `@openav/remote` | `remote` | 關 | `phone/…`、`surface/…`、`midi/note/…` |

麥克風、鏡頭這類需要權限、或要使用者先點一下才能開的來源，`createShow()` 會先建好，但要等你在控台的 **L1 · Input**（輸入）面板按下對應的按鈕，才會開始：🎤 mic（麥克風）、🖐 hands（手）、🕺 body（身體）。

## MIDI

`createShow()` 啟動時會建立一個 `Midi` 引擎並呼叫 `enable()`，所以頁面一打開，瀏覽器可能就會跳出 MIDI 權限的詢問。演出中可以隨時插拔裝置，**L1 · Input** 面板會列出它們，取消勾選某一台就能把它靜音，不用拔線。

每收到一則訊息，都會用兩組名稱發出去：

- **舊式名稱**（legacy，大多數世界用的就是這組，不分頻道）：`midi/note/on` 和 `midi/note/off` 脈衝、`midi/cc/<n>`（0..1）、`midi/bend`（−1..1）。
- **分頻道**：`midi/ch/<ch>/cc/<n>`、`midi/ch/<ch>/note/<n>`（按住時是 0..1 的力度，放開時為 0）、`midi/ch/<ch>/bend`、`midi/ch/<ch>/pressure`、`midi/ch/<ch>/poly/<n>`。

note-on 帶的內容是 `{ note, vel, velocity, ch, device }`：`vel` 是 0..1，`velocity` 是原始的 1..127，`ch` 是 1..16，`device` 是連接埠的 slug。

接了**兩台以上的裝置**時，每一台還會用自己的 slug 另外發一份，控制項才不會撞名：`midi/<slug>/cc/<n>`、`midi/<slug>/note/on`、`midi/<slug>/note/off`、`midi/<slug>/bend`。slug 取自連接埠名稱（`Arturia MiniLab 3` → `arturia-minilab-3`，同型號的第二台會加上 `-2`），所以裝置斷線再接回來，路由還在。舊式名稱也照常發出，所以接在 `midi/cc/74` 上的路由聽得到每一台裝置。

Clock 訊息直接略過。Program change、transport 和 SysEx 不會發出（框架從不要 SysEx 權限）。

不透過 `createShow()`，單獨使用：

```js
import { Midi } from '@openav/midi';

const midi = new Midi({ signals });     // options: signals, filterOut = 'IAC', requestAccess
await midi.enable();                    // false if the browser has no Web MIDI or permission was denied
midi.devices();                         // [{ slug, name, listening }]
midi.setListening('nanokontrol2', false);
```

`filterOut` 是一個不分大小寫的正規表示式，名稱符合的輸入連接埠一律略過。預設值 `'IAC'` 把 macOS 的 IAC bus 擋在外面，不然演出透過 IAC 送出 MIDI，又會聽到自己送出的訊息。想從 IAC 接收，請看[疑難排解](troubleshooting.md#a-daw-on-the-iac-bus-is-not-heard)。MIDI 輸出寫在[演出控制](show-control.md#midi-output-and-panic)。

### 螢幕上的已知控制器

`modules: { midi: { controllers: { profile: '<profile id>' } } }` 會在螢幕上放一張已知控制器的圖。接上那台控制器，畫面就跟著你的手一起動，沒接的話，用滑鼠或手指直接在畫面上彈。它的控制項會發出 `midi/<device>/<control>` 這類名稱，`controllerRoutes()` 幫你寫好接到參數的路由。設定檔（profile）、怎麼 learn 不認識的裝置、LED 回饋和嵌入，都在[MIDI 控制器與嵌入](controllers.md)這一章。支援的裝置列在[控制器頁面](https://openaudiovisual.com/controllers/)。

## 螢幕鋼琴、電腦鍵盤與模擬演奏者

`@openav/keys` 預設開啟。它會在控台上方放一台鋼琴，附兩個核取方塊：*keyboard*（電腦鍵盤擷取）和 *simulate performance*（模擬演奏）。選項（`modules.keys`）：`base`（最低音，預設 48）、`octaves`（預設 2）、`sim`（是否顯示模擬演奏的核取方塊，預設 `true`）、`capture`（是否顯示 keyboard 核取方塊，預設 `true`）。

它發出 `midi/note/on` `{ note, vel, ch: 0 }` 和 `midi/note/off` `{ note, ch: 0 }`。注意跟硬體不同：`ch` 是 0，而且沒有 `velocity` 和 `device` 欄位。只讀 `note` 和 `vel` 的世界，兩種都能用。

- **電腦鍵盤**（勾選 *keyboard* 之後）：`A W S E D F T G Y H U J K O L P ;` 從 `base` 開始，依序彈出相差半音的 17 個音。<kbd>Z</kbd>／<kbd>X</kbd> 移動一個八度（base 維持在 24 到 84 之間），按住 <kbd>Shift</kbd> 力度加 20。擷取開著的時候，鋼琴會接管所有字母鍵（`preventDefault`），<kbd>Space</kbd>、方向鍵和數字鍵照常交給控台。
- **模擬演奏者**（`SimPlayer`）在比 `base` 高一個八度的地方彈五聲音階：大多是級進，偶爾跳進或彈三和弦，中間也會真的停下來。用程式碼控制：`show.keys.sim.toggle(true)`。

```js
import { mountKeys, KeysPiano, SimPlayer, PIANO_KEYMAP } from '@openav/keys';

const keys = mountKeys(el, { signals, base: 48, octaves: 2 });   // → { piano, sim, update(dt), dispose() }
// call keys.update(dt) every frame (it drives the SimPlayer)
```

## 鼓機

`modules: { drums: true }` 會加上一台 16 步、四軌（kick、snare、hat、clap）的音序器，附節奏型（*four on floor*、*breakbeat*、*half time*、*latin*、*sparse*）、速度滑桿（60–180 BPM，預設 112）、swing，以及模擬真人手感的時間偏移。勾選 *drum machine*（鼓機）就開始打。它用自己合成的鼓組發聲（不用取樣音色），發出：

- `drum/kick`、`drum/snare`、`drum/hat`、`drum/clap`：脈衝 `{ level }`。
- `drum/<lane>/env`：每一軌一條 0..1 的波封，大約 0.12 秒衰減完，可以直接映射到參數。
- `midi/note/on` `{ note, vel, ch: 10 }`，用 General MIDI 的音高（kick 36、snare 38、clap 39、closed hat 42）。

這些訊號跟麥克風偵測鼓點時發出的長得一樣（`audio/kick`、`audio/kick/env`…），所以映射到 kick 的世界分不出真的大鼓和鼓機。範例 06 就把兩者接到同一組參數。選項（`modules.drums`）：`engine`（改用另一個聲音引擎）、`autoEnableEngine`（預設 `true`：第一下打擊就會啟動鼓組的音訊引擎，不必另外點一下）。

## 麥克風

`modules: { audio: true }` 會建立一個 `AudioAnalyzer`，按下 🎤 mic 之後麥克風才會開始收音。（範例 06 寫的是 `audio: 'mic'`，任何 truthy 的值都可以。）回音消除、降噪和自動增益都是關掉的，分析聽到的就是現場原本的聲音。

每一影格發出：`audio/rms`（平滑過的音量）、`audio/peak`、`audio/band/low`（20–250 Hz）、`audio/band/mid`（250 Hz–2 kHz）、`audio/band/high`（2–8 kHz）、`audio/centroid`（亮度），以及脈衝 `audio/onset` `{ rms }`，每次觸發後有 100 ms 的冷卻時間。鼓點偵測把聲音瞬間的起音（暫態）依頻段拆開：`audio/kick`（20–120 Hz）、`audio/snare`（150–800 Hz）、`audio/hat`（6–14 kHz），每個都是脈衝 `{ level }`，並附一條對應的 `…/env` 波封。

> [!TIP]
> 真實環境的數值很少到 1。說話的 RMS 通常落在 0.05–0.2 左右，頻段能量則是很多個 FFT bin 平均出來的。把路由的輸入範圍收窄，例如 `{ source: 'audio/rms', target: 'energy', inMax: 0.3 }`。

```js
import { AudioAnalyzer } from '@openav/audio';

const audio = new AudioAnalyzer({ signals, fftSize: 2048, smooth: 0.7 });
await audio.enableMic();            // or audio.enableElement(videoEl), or someNode.connect(audio.input())
// every frame: audio.update()      → also returns { rms, peak, low, mid, high, centroid, onset, kick, snare, hat }
```

平滑和波封都會照兩格之間實際過了多久來修正，所以一下大鼓在 120 Hz 的螢幕上，和在掉到 30 fps 的草圖裡，亮的時間一樣長。鼓點偵測有兩種聽法。`hits: 'floor'`（預設）要這一下比該頻段最近的平均更大聲，底下墊著不停的低音時會漏掉大鼓。`hits: 'rise'` 找的是 70 毫秒內往上爬了 5 dB 的頻段：

```js
const show = await createShow({ world, modules: { audio: { hits: 'rise' } } });
```

## 敲桌子的那一下

`audio/onset` 聽到任何突然的聲音都算，節目自己彈的琴也算。加上 `audio: { knock: true }`，分析器會多發一個 `audio/knock` `{ strength, bands }`：房間裡有人敲，而且不是節目自己的聲音。

```js
import { Together } from '@openav/audio';

const show = await createShow({ world, modules: { audio: { knock: true } }, routes: [{ source: 'crowd/together', target: 'bloom' }] });
show.audio.own(masterGain);                       // the AudioNode your show's sound goes through
const crowd = new Together({ signals: show.signals });
show.signals.on('audio/knock', () => crowd.hit({ t: performance.now() / 1000, who: 'table 1' }));
// every frame: crowd.update(performance.now() / 1000);
```

- **`own(node)`** 看著你送去喇叭的聲音，學會它繞回麥克風要多久、有多大聲。要先聽過幾個自己的聲音才學得會。`modules.song` 會自動接好。
- **`expect({ at, dur })`** 給沒有節點可以看的聲音用，例如 MIDI 線另一頭的合成器：接下來 0.45 秒內的每一下都當成你的，真的有人敲也會一起略過。`modules.sound` 的音和 `modules.drums` 的鼓都是這樣報的，所以彈得很密的時候，用 `own()` 比較好。
- **`Together`** 說有幾個人在一起敲，0..1：算的是最近兩秒有幾個不同的來源（`full` 個就是 1），不是敲了幾下。一個人敲得再快也是 0。`crowd/sync` 是大家有多齊。一支麥克風分不出是誰，`who` 要來自手機、感測器或另一路輸入。如果每桌敲出來的音高不同，就不給 `who`，設定 `pitch`（半音數）並在每一下附上音高。

> [!NOTE]
> 在算出來的房間裡量的（像鋼琴的音加回音、一分鐘敲 40 下，用的是調參數時沒看過的設定）。60 fps：節目自己的音一分鐘最多一個被當成敲擊，每秒 2、3、5 個音時抓到 98%、97%、90% 的敲擊。30 fps 抓得少，剩 71%、61%、44%，一分鐘最多會把自己的三個音當成敲擊，所以頁面要維持 60。開頭三秒它還在學這個房間，更新不平均時可能會有一兩個自己的音混進來。真的房間還沒試過。

## 手上已經有的一首歌

麥克風是反應：先有聲音，畫面才動。音樂如果是一個檔案，就先把它讀過。`modules: { song }` 會抓檔案、在演出開始前找出速度、拍子和打點，然後讓時間軸走在觀眾聽到的那一秒上：

```js
const show = await createShow({
  world,
  modules: { song: { url: 'music.mp3', lead: 0.05 } },   // or just 'music.mp3'
  routes: [
    { source: 'song/hit/low/env', target: 'thump' },
    { source: 'song/beat/phase', target: 'swing' },
  ],
});
show.song.map.beats;      // [0.5, 1.036, 1.571, …] seconds: draw what is coming, not only what is here
```

- **時間軸還是主人。** 空白鍵、場景、hold、cue、循環、← → 都照舊，歌跟著它們走。沒寫 `timeline.total` 的話，演出就和歌一樣長。`at` 是歌從演出的第幾秒開始。
- **畫面在聲音上。** 時鐘用的是正從喇叭出來的那一秒，不是正在計算的那一秒，所以只要瀏覽器知道藍牙的延遲，就會算進去。頁面凍住一秒之後，會從歌現在的位置接下去。
- **`lead`** 讓畫面提早這麼多秒，給會慢半拍的投影機或螢幕用。用手機把牆面和聲音一起錄下來，數中間差幾格，把數字和場地記在一起。
- **還沒有聲音？** 瀏覽器要等一次點擊或按鍵。在那之前演出無聲地跑，歌會在正確的那一秒加入。
- **跟隨頁**（`sync`）和 `loop: 'manual'` 的逐格錄製，拿到一樣的訊號，但不出聲。

每一影格發出：`song/level`、`song/low`、`song/mid`、`song/high`（音量，以這首歌自己的最大值為 1）、`song/beat/phase`（到下一拍走了多少，0..1）、`song/beat/env`、`song/hit/low|mid|high/env`，以及脈衝 `song/beat` `{ i, t, late }` 和 `song/hit/low|mid|high` `{ t, strength, late }`。每一個都只看歌的第幾秒，所以彩排、正式演出和逐格錄影看到的數值都一樣。

讀一分鐘的音樂大約要四分之一秒。想在當晚省下這一步，就先存起來：

```js
import { loadSong } from '@openav/audio';

const song = await loadSong('music.mp3', { bpm: 174 });     // a tempo you know beats one that is guessed
console.log(JSON.stringify(song.map));                      // save it as music.json: { url: 'music.mp3', map: 'music.json' }
```

> [!NOTE]
> 它做不到的事：整首歌當成同一個速度、不知道哪一拍是小節的第一拍，速度高於 160 或低於 75 左右時，可能被算成一半或兩倍。寫上 `bpm`（和 `first`，你知道的某一拍在第幾秒）就是一條規則的格線。`low`、`mid`、`high` 是頻段，不是樂器，一下小鼓三段都有。

範例 [32 跟歌準時](https://openaudiovisual.com/examples/32-song-on-time/) 畫出正在路上的拍子，也能打開你自己的檔案。

## 和弦

`modules: { chord: true }`（或 `{ chord: { window: 80 } }`）會加上一個 `ChordDetector`，把每一個 `midi/note/on` 和 `midi/note/off` 餵給它。它把 `window` 毫秒內（預設 80）按下的音歸成一次彈奏，每次彈奏發出：

- `chord/consonance`（−1..1）、`chord/count`（音的數量）、`chord/root`（最低的 MIDI 音）。
- `chord/event`，一個帶著完整分析結果的脈衝：

| 欄位 | 意義 |
|---|---|
| `notes`, `count`, `root`, `vel`, `pcs` | 排序後的音、音的數量、最低音、平均力度（0..1）、音級（pitch class） |
| `consonance` | 兩兩音程權重的平均，−1..1（單音為 1） |
| `isConsonant`, `isDissonant` | 有兩個以上的音，而且協和度 > 0.25／< −0.15 |
| `isTriad` | 和弦類型是大三、小三、sus2、sus4、減三或增三和弦 |
| `thirdsFraction` | 相鄰音程中，3 或 4 個半音所占的比例（「真正一層層疊上去的三度」） |
| `dissonanceLevel` | 0 無 · 1 輕微（暴風雨的預兆）· 2 嚴重（真正的音堆） |
| `chordType` | `single`、`major`、`minor`、`sus2`、`sus4`、`dim`、`aug`、`maj7`、`min7`、`dom7`、`halfdim7`、`maj9`、`min9`、`dom9`、`six`、`min6`、`cluster` 或 `chord` |

它是替演出設計的語意層，原本是為一件作品做的：協和讓花園開花，音堆讓花園凋零（範例 02）。完整的樂理分析不在它的範圍內。`detector.analyze(notes, vels)` 是純函式，你也可以自己呼叫。

## 身體與手

`modules: { pose: true }` 加上一個 `PoseTracker`（一個身體），`modules: { hands: true }` 加上一個 `HandTracker`（兩隻手，每隻 21 個點，各有一個手勢）。按下 🕺 body 或 🖐 hands，鏡頭才會開始。兩者都用 MediaPipe Tasks Vision（1.2.3），第一次啟用時從 jsDelivr 載入，模型從 Google 的儲存空間下載。推論在你的電腦上跑，影像不會離開這台機器。畫面預設左右鏡像（`mirror: true`），你舉右手，畫面右邊的手跟著動。y 軸是反過來的，1 代表*舉高*。

- **身體**：`pose/present`、`pose/hand/left/x|y`、`pose/hand/right/x|y`（手腕）、`pose/hand/left/v`、`pose/hand/right/v`（手腕速度）、`pose/hands/spread`、`pose/height`（鼻子高度：蹲下 ↔ 站起）、`pose/lean`（−1..1）。
- **手**，每一側：`hand/<side>/present`、`hand/<side>/x|y`（手掌）、`hand/<side>/tip/x|y`（食指指尖）、`hand/<side>/thumb/index|middle|ring|pinky`（拇指指尖到各指尖，0 = 碰在一起，1 = 張到最開）、`hand/<side>/openness`（0 = 握拳，1 = 手指全開）、`hand/<side>/angle`（0.5 = 手指朝上，0.75 = 指向右邊）、`hand/<side>/speed`。最早的幾個量 `hand/<side>/pinch/index|middle` 和 `hand/<side>/spread` 維持原樣（張開的手在它們上面大約是 0.5，範例 03 用的就是它們）。
- **捏一下，當成事件**：`hand/<side>/pinch-start` 和 `pinch-end`（脈衝，帶著指尖的 x、y），以及 `hand/<side>/pinched`（0/1）。拇指和食指要靠到 0.35 個手的大小以內，*而且其他三指張開*，所以握拳不會被當成捏。超過 0.56 就放開。
- **手勢**：MediaPipe 的七種，`hand/<side>/gesture/fist|open|point|thumb-up|thumb-down|victory|iloveyou`（0/1，各有一個 `…-start` 脈衝），還有 `hand/<side>/gesture`（0 沒有，1 到 7 照上面的順序）。分數超過 0.5 開始，低於 0.35 結束。
- **兩隻手**：`hand/both/present`、`hand/both/distance`（手掌到手掌）、`hand/both/x|y`（中點）、`hand/both/angle`（0.5 = 水平）。

距離都除以手的大小，而且 x 乘上畫面的長寬比，所以手往鏡頭靠近、手轉向側面，捏合的值都不會變。捏緊時數值接近 0：如果希望越捏越大，在路由上設 `invert: true`（範例 03）。脈衝可以經過路由觸發一個脈衝參數，`{ source: 'hand/right/gesture/victory-start', target: 'turn' }`，所以一個手勢可以像打擊墊一樣切場景（範例 27）。

這些門檻是在桌前用一個人的手調出來的，用的是同一套算法的 TouchDesigner 模組。在那裡 MediaPipe 的手勢分數只到 0.5 到 0.82，所以手勢從 0.5 開始算，而不是很多示範用的 0.7 到 0.8。換了鏡頭、距離或場地，就打開範例 27 看數字，再重新調：`createShow({ modules: { hands: { thresholds: { gestureOn: 0.6, pinchOn: 0.3 } } } })`，或在演出中直接改 `show.hands.thresholds.gestureOn = 0.6`（馬上生效）。`hands.features` 裡有沒換算過的值（`thumbRaw`、`opennessRaw`、手勢的分數）可以拿來調。`gestures: false` 只跑手部關鍵點，不分手勢。

兩種追蹤器都能把骨架畫在 2D context 上：`tracker.skeleton(ctx, w, h)`。`hands.overlay(ctx, w, h, { video: true })` 把手部追蹤器量到的東西畫出來，調門檻或給觀眾看都可以：鏡頭畫面、骨架、拇指到食指的線和數值（捏住時變綠）、手的角度、手勢和分數，還有兩個手掌之間的線和距離。`hands.feed(result)` 讓任何來源的手（錄下來的關鍵點、別的偵測器、範例 27 編出來的那雙手）走同一套計算和訊號。

## Leap Motion

`modules: { leap: true }` 加上一個 `LeapInput`。瀏覽器讀不到感測器，所以每台電腦跑一支小橋接程式：`node packages/leap/bridge/leap-bridge.mjs`（要先裝 Ultraleap Hand Tracking，加 `--mock` 不接感測器也有兩隻會動的假手，macOS 上 `bash packages/leap/bridge/install.sh` 讓它開機就在跑）。它只在本機迴路上提供 `ws://127.0.0.1:6437`。控台的 **L1 · Input** 面板會說哪一段沒接上（橋接、追蹤服務、裝置），並畫出看到的手，面板上的 *simulate* 按鈕把滑鼠變成手。

訊號：每一側各有 `leap/hand/<side>/present`、`x|y|z`（手掌在互動空間裡的位置，0..1，y 往上、z 朝向你）、`pinch`、`grab`、`roll|pitch|yaw`（弧度）、`speed`，指尖 `leap/hand/<side>/<finger>/x|y|z`，另有 `leap/hands`、`leap/both/distance`、`leap/status`，脈衝 `pinch-start|pinch-end`、`grab-start|grab-end`（每一側）與 `leap/both/pinch-start|pinch-end`，都有遲滯（捏超過 0.86 才開始、低於 0.5 才結束）。要畫手的關節，讀 `leap.hands`。同一支橋接在 `/v6.json` 回應舊的 `leap.js` 作品，在 `/raw` 送原始的手部資料（見範例 12 與套件 README）。

## 手機與 iPad

`modules: { remote: true }` 讓手機透過 `serve.js` 架起的中繼加入演出。手機的感測器發出 `phone/<id>/…`（傾斜、加速度、旋轉、敲擊、觸控、光線），同時複製一份到 `phone/any/…`。控制面板發出 `surface/<page>/<widget>`，手機上的琴鍵像一般鍵盤一樣發出 `midi/note/on|off`。演出頁面如果是在手機上打開，也能用 `localSensors()` 讀這支手機自己的動作感測器。完整說明在[手機、中繼與控制面板](remote.md)。

## 自己做一個輸入

任何呼叫 `signals.set()` 或 `signals.pulse()` 的東西，都是輸入。下面把滑鼠／觸控指標當成樂器：

```js
const { signals } = show;
signals.define('pointer/x', { source: 'pointer' });     // continuous, 0..1 by default
signals.define('pointer/y', { source: 'pointer' });
signals.define('pointer/tap', { kind: 'pulse', source: 'pointer' });

addEventListener('pointermove', (e) => {
  signals.set('pointer/x', e.clientX / innerWidth);
  signals.set('pointer/y', 1 - e.clientY / innerHeight);  // 1 = top, like every other y
});
addEventListener('pointerdown', (e) => signals.pulse('pointer/tap', { x: e.clientX, y: e.clientY }));

show.mapper.addRoute({ source: 'pointer/x', target: 'hue', smooth: 0.25 });
```

命名時把來源放在最前面（`breath/pressure`、`weather/wind`），宣告它的範圍，下游的一切（儀表、*learn*、路由、手機控制面板）都不用改就能用。
