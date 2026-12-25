# 訊號一覽

訊號是輸入層唯一的通用貨幣：有名字、經過正規化、不分來源。這一頁列出內建輸入套件發布的每一個訊號。

慣例：
- 除非另外註明，範圍都是 0..1
- `pulse`（脈衝）訊號觸發的是事件，它的值就是事件帶的資料（payload）
- 只要對演出來說比較直覺，y 軸就會反轉（1 = 舉高），數值絕不會是原始像素
- `<n>` 是數字，`<ch>` 是 MIDI 頻道 1..16，`<id>` 是裝置 id，`<slug>` 是轉成網址安全格式的裝置名稱

## @openav/midi

每一則硬體訊息，都會同時發布舊式名稱和分頻道的名稱。

| 訊號 | 種類 | 範圍 | 意義 |
|---|---|---|---|
| `midi/note/on` | 脈衝 | `{note, vel, velocity, ch, device}` | 按下琴鍵：`vel` 0..1，`velocity` 1..127，`ch` 1..16，`device` = 連接埠的 slug |
| `midi/note/off` | 脈衝 | `{note, ch, device}` | 放開琴鍵 |
| `midi/cc/<n>` | 連續 | 0..1 | 第 n 號控制器（任何頻道） |
| `midi/bend` | 連續 | -1..1 | 彎音（任何頻道） |
| `midi/ch/<ch>/cc/<n>` | 連續 | 0..1 | 單一頻道上的第 n 號控制器 |
| `midi/ch/<ch>/note/<n>` | 連續 | 0..1 | 按住音 n 時是它的力度，放開時為 0 |
| `midi/ch/<ch>/bend` | 連續 | -1..1 | 單一頻道上的彎音 |
| `midi/ch/<ch>/pressure` | 連續 | 0..1 | 頻道觸後（channel aftertouch） |
| `midi/ch/<ch>/poly/<n>` | 連續 | 0..1 | 音 n 的複音觸後（polyphonic aftertouch） |

接了兩個以上的 MIDI 輸入時，每台裝置也會用自己的 slug 再發布一份（slug 取自連接埠名稱：`Arturia MiniLab 3` → `arturia-minilab-3`，名稱重複的依序加上 `-2`、`-3`）：

| 訊號 | 種類 | 範圍 | 意義 |
|---|---|---|---|
| `midi/<slug>/note/on` | 脈衝 | `{note, vel, ch}` | 在那台裝置上按下琴鍵 |
| `midi/<slug>/note/off` | 脈衝 | `{note, ch}` | 在那台裝置上放開琴鍵 |
| `midi/<slug>/cc/<n>` | 連續 | 0..1 | 那台裝置的第 n 號控制器 |
| `midi/<slug>/bend` | 連續 | -1..1 | 那台裝置的彎音 |

螢幕上的控制器（`modules.midi.controllers`），每個控制項發布一個 `midi/<device>/<control>`（例如 `midi/minilab3/knob1`），打擊墊另外發 `/hit` 脈衝，也有 `/raw` 原始值。完整列表在 [MIDI 控制器與嵌入](controllers.md)。

## @openav/keys

螢幕鋼琴、電腦鍵盤演奏和模擬演奏者，發布的是舊式的音符名稱，帶的資料比較少：

| 訊號 | 種類 | 範圍 | 意義 |
|---|---|---|---|
| `midi/note/on` | 脈衝 | `{note, vel, ch: 0}` | 按下琴鍵（`vel` 0..1） |
| `midi/note/off` | 脈衝 | `{note, ch: 0}` | 放開琴鍵 |

## @openav/chord

| 訊號 | 種類 | 範圍 | 意義 |
|---|---|---|---|
| `chord/consonance` | 連續 | -1..1 | 最近一次彈奏的和聲協和度 |
| `chord/count` | 連續 | 0..10 | 最近一次彈奏有幾個音 |
| `chord/root` | 連續 | 0..127 | 最近一次彈奏裡最低的 MIDI 音 |
| `chord/event` | 脈衝 | 完整分析結果 | `{notes, count, root, vel, pcs, consonance, isConsonant, isDissonant, isTriad, thirdsFraction, dissonanceLevel, chordType}` |

`chordType`：`single` · `major` · `minor` · `sus2` · `sus4` · `dim` · `aug` · `maj7` · `min7` · `dom7` · `halfdim7` · `maj9` · `min9` · `dom9` · `six` · `min6` · `cluster`（非常不協和的一堆音）· `chord`（其他所有情況）。轉位和弦會把音級（pitch class）輪轉一遍，認回原位和弦的名稱。

`dissonanceLevel`：`0` 沒有 · `1` 輕微（暴風雨警報，用來預示）· `2` 嚴重（真正的音堆，整個換成衰敗的語彙）。會分成這三級，是因為台北 IRCAM × C-LAB 演出時，有觀眾真的這樣回饋：「不協和的偵測不夠嚴格。」

## @openav/audio

| 訊號 | 種類 | 範圍 | 意義 |
|---|---|---|---|
| `audio/rms` | 連續 | 0..1 | 音量（經過平滑） |
| `audio/peak` | 連續 | 0..1 | 瞬間峰值 |
| `audio/band/low` | 連續 | 0..1 | 20–250 Hz 的能量 |
| `audio/band/mid` | 連續 | 0..1 | 250 Hz–2 kHz 的能量 |
| `audio/band/high` | 連續 | 0..1 | 2–8 kHz 的能量 |
| `audio/centroid` | 連續 | 0..1 | 頻譜亮度 |
| `audio/onset` | 脈衝 | `{rms}` | 高過自動調整底線的暫態（冷卻 100 ms） |
| `audio/kick` | 脈衝 | `{level}` | 20–120 Hz 的暫態（冷卻 90 ms） |
| `audio/snare` | 脈衝 | `{level}` | 150–800 Hz 的暫態（冷卻 90 ms） |
| `audio/hat` | 脈衝 | `{level}` | 6–14 kHz 的暫態（冷卻 60 ms） |
| `audio/knock` | pulse | `{strength, bands}` | 有人敲，而且不是節目自己的聲音（`audio: { knock: true }`） |
| `audio/kick/env` `/snare/env` `/hat/env` | 連續 | 0..1 | 每種鼓各自的衰減波封（可以直接映射到參數） |

## @openav/audio：一首歌

`modules: { song }` 會發出這些。每一個都只看歌的第幾秒（[手上已經有的一首歌](inputs.md#a-song-you-already-have)）。

| 訊號 | 種類 | 範圍 | 意義 |
|---|---|---|---|
| `song/level` `/low` `/mid` `/high` | continuous | 0..1 | 整體與各頻段的音量，以這首歌自己的最大值為 1 |
| `song/beat` | pulse | `{i, t, late}` | 聽到一拍，`late` 是過了幾秒，最多一格 |
| `song/beat/phase` | continuous | 0..1 | 到下一拍走了多少 |
| `song/beat/env` | continuous | 0..1 | 拍子上是 1，0.12 秒掉到 37% |
| `song/hit/low` `/mid` `/high` | pulse | `{t, strength, late}` | 20–150 Hz、150 Hz–2 kHz、2–12 kHz 裡的一下 |
| `song/hit/low/env` `/mid/env` `/high/env` | continuous | 0..1 | 一樣的衰減，從這一下的強度開始 |

`new Together({ signals })` 會加上 `crowd/together`（0..1，最近兩秒有幾個不同來源）、`crowd/count`（幾個）、`crowd/sync`（0..1，有多齊）。

## @openav/pose

預設左右鏡像（把鏡頭當成鏡子）。y 軸反轉：**1 = 舉高**。

| 訊號 | 種類 | 範圍 | 意義 |
|---|---|---|---|
| `pose/present` | 連續 | 0/1 | 畫面裡有人 |
| `pose/hand/left/x` `/y` | 連續 | 0..1 | 左手腕（觀看者的左邊） |
| `pose/hand/right/x` `/y` | 連續 | 0..1 | 右手腕 |
| `pose/hand/left/v` `right/v` | 連續 | 0..1 | 手腕移動速度 |
| `pose/hands/spread` | 連續 | 0..1 | 兩手腕之間的距離 |
| `pose/height` | 連續 | 0..1 | 鼻子的高度（蹲下 ↔ 站起） |
| `pose/lean` | 連續 | -1..1 | 肩線傾斜 |

## @openav/pose — HandTracker（21 個關鍵點的精細控制）

用鏡頭讀兩隻手，每隻手有一個手勢、一個可以觸發的「捏一下」，還有一組可以演奏的量。距離都除以手的大小，而且 x 乘上畫面的長寬比，所以手離鏡頭遠近、手轉向側面，數值都不變。`<side>` 是 `left` 或 `right`。

| 訊號 | 種類 | 範圍 | 意義 |
|---|---|---|---|
| `hand/<side>/present` | 連續 | 0/1 | 看得到這隻手 |
| `hand/<side>/x` `/y` | 連續 | 0..1 | 手掌位置（y：1 = 舉高） |
| `hand/<side>/pinch/index` `/pinch/middle` | 連續 | 0..1 | 拇指指尖 ↔ 食指或中指指尖，除以 2.2 個手的大小（0 = 碰在一起，張開的手大約 0.5） |
| `hand/<side>/spread` | 連續 | 0..1 | 食指指尖 ↔ 小指指尖，同樣的比例 |
| `hand/<side>/tip/x` `/y` | 連續 | 0..1 | 食指指尖（y：1 = 畫面上方） |
| `hand/<side>/thumb/index` `/middle` `/ring` `/pinky` | 連續 | 0..1 | 拇指指尖 ↔ 各指尖，校正過：0 = 碰在一起，1 = 張到最開 |
| `hand/<side>/openness` | 連續 | 0..1 | 0 = 握拳，1 = 手指全部張開 |
| `hand/<side>/angle` | 連續 | 0..1 | 手腕 → 中指根部：0.5 = 手指朝上，0.75 = 指向右邊，0.25 = 指向左邊 |
| `hand/<side>/speed` | 連續 | 0..1 | 手掌速度，1 = 每秒 3 個畫面高 |
| `hand/<side>/pinched` | 連續 | 0/1 | 拇指碰食指，而且其他三指張開 |
| `hand/<side>/pinch-start` `/pinch-end` | 脈衝 | `{side, x, y, distance}` | 拇指 ↔ 食指小於 0.35 個手的大小開始，大於 0.56 結束 |
| `hand/<side>/gesture` | 連續 | 0..7 | 現在的手勢：0 沒有、1 握拳、2 張開、3 指上、4 讚、5 倒讚、6 YA、7 I love you |
| `hand/<side>/gesture/<name>` | 連續 | 0/1 | `fist` `open` `point` `thumb-up` `thumb-down` `victory` `iloveyou`：分數超過 0.5 開始，低於 0.35 結束 |
| `hand/<side>/gesture/<name>-start` | 脈衝 | `{side, x, y, gesture, score}` | 這個手勢開始了 |
| `hand/both/present` | 連續 | 0/1 | 兩隻手都看得到 |
| `hand/both/distance` | 連續 | 0..1 | 兩個手掌中心的距離（0.2 個畫面高 = 0，1.0 = 1） |
| `hand/both/x` `/y` | 連續 | 0..1 | 兩個手掌的中點 |
| `hand/both/angle` | 連續 | 0..1 | 從左手掌到右手掌的連線：0.5 = 水平，大於 0.5 = 右手比較高 |

新的狀態要維持 80 毫秒才算數，手不見了，它的捏合和手勢馬上結束。門檻是 `HandTracker` 的 `thresholds` 選項（在演出裡是 `modules: { hands: { thresholds } }`）。兩種追蹤器都提供 `skeleton(ctx, w, h)`，`hands.overlay(ctx, w, h)` 還會畫出捏合的線、手的角度、手勢，以及兩手之間的距離。

## @openav/leap

透過這台電腦的橋接程式讀 Leap Motion／Ultraleap。位置是手掌或指尖在互動空間裡的位置，正規化並夾在 0..1（x 往右、y 往上、z 朝向演出者）。`<side>` 是 `left` 或 `right`，`<finger>` 是 `thumb index middle ring pinky` 其中之一。

| 訊號 | 種類 | 範圍 | 意義 |
|---|---|---|---|
| `leap/status` | 連續 | 0..3 | 0 沒有橋接 · 1 有橋接、沒有追蹤服務 · 2 沒有裝置 · 3 追蹤中 |
| `leap/hands` | 連續 | 0..2 | 看得到幾隻手 |
| `leap/hand/<side>/present` | 連續 | 0/1 | 看得到這隻手 |
| `leap/hand/<side>/x` `/y` `/z` | 連續 | 0..1 | 手掌位置 |
| `leap/hand/<side>/pinch` `/grab` | 連續 | 0..1 | 捏合與握拳的強度（手不見了就歸 0） |
| `leap/hand/<side>/roll` `/pitch` `/yaw` | 連續 | -π..π | 手的轉向，單位弧度 |
| `leap/hand/<side>/speed` | 連續 | 0..1 | 手掌速度，1 = 每秒 1 公尺 |
| `leap/hand/<side>/<finger>/x` `/y` `/z` | 連續 | 0..1 | 指尖位置 |
| `leap/both/distance` | 連續 | 0..1 | 兩個手掌的距離，1 = 40 公分 |
| `leap/hand/<side>/pinch-start` `/pinch-end` | 脈衝 | `{side, x, y, z, strength}` | 捏超過 0.86 開始，低於 0.5 結束 |
| `leap/hand/<side>/grab-start` `/grab-end` | 脈衝 | `{side, x, y, z, strength}` | 握拳超過 0.8 開始，低於 0.5 結束 |
| `leap/both/pinch-start` `/pinch-end` | 脈衝 | `{x, y, z, distance}` | 兩手都捏超過 0.8 進入，任一手低於 0.5 離開 |

## @openav/drums（模擬器，訊號形狀和分析器相同）

鼓機發布的訊號，跟音訊分析器的長得一模一樣，所以接到大鼓的世界分不出那是麥克風還是鼓機（做這台模擬器就是為了這個）。音序器的每一擊也會以 `midi/note/on` 送出（頻道 10，GM 音符編號）。

| 訊號 | 種類 | 範圍 | 意義 |
|---|---|---|---|
| `drum/kick` `/snare` `/hat` `/clap` | 脈衝 | `{level}` | 音序器打了一下 |
| `drum/kick/env` `…` | 連續 | 0..1 | 每一軌的衰減波封（可以直接映射到參數） |
| `midi/note/on` | 脈衝 | `{note, vel, ch: 10}` | 大鼓 36 · 小鼓 38 · 拍手 39 · 閉合 hi-hat 42 |

## @openav/sound（輸出事件）

頁面裡的樂器會聽 `midi/note/on|off` 和延音踏板 `midi/cc/64`，自己也會發出一個事件。

| 訊號 | 種類 | 範圍 | 意義 |
|---|---|---|---|
| `sound/instrument` | 脈衝 | `{id, name}` | 換了樂器（從選單、程式或場景提示） |

## @openav/record（MIDI 錄音的播放）

`TakePlayer` 用原本的名稱（`midi/note/on`、`midi/ch/<ch>/note/<n>`、`midi/cc/<n>`……）發布錄下來的事件，跟鍵盤當時發布的一模一樣，另外有兩個自己的訊號。

| 訊號 | 類型 | 範圍 | 意義 |
|---|---|---|---|
| `take/playing` | continuous | 0 / 1 | 正在播放時是 1，暫停、停止，或讓位給現場演奏時是 0 |
| `take/position` | continuous | 0..1 | 播到哪裡了 |

## @openav/remote · @openav/surface

手機感測器（`/packages/remote/` → 感測）。`<id>` 是裝置 id。`phone/any/…` 的值永遠來自最後送出數值的那支手機，所以還沒有手機連上，就能先寫好世界的路由。

| 訊號 | 種類 | 範圍 | 意義 |
|---|---|---|---|
| `phone/<id>/tilt/x` `/y` | 連續 | -1..1 | 從校正過的靜止姿勢算起 ±45°，以螢幕座標為準（x 向右，y 朝向你） |
| `phone/<id>/accel/x\|y\|z` | 連續 | m/s² | 含重力 |
| `phone/<id>/rot/alpha\|beta\|gamma` | 連續 | deg/s | 旋轉速率 |
| `phone/<id>/orient/alpha\|beta\|gamma` | 連續 | deg | 原始的 deviceorientation |
| `phone/<id>/knock` | 脈衝 | `{strength, delta, t}` | 加速度突然一震、超過門檻（冷卻 130 ms） |
| `phone/<id>/light` | 連續 | 0..1 | 前鏡頭畫面的平均亮度（luma） |
| `phone/<id>/touch/x` `/y` `/down` | 連續 | 0..1 | 第 0 根手指。n ≥ 1 用 `touch/<n>/…`，另有 `touch/count` |
| `phone/local/…` | — | — | 演出頁面**本身**跑在手機上時，同一套感測器名稱（`localSensors(signals)`，不經過中繼，也會複製一份到 `phone/any/…`） |

控制面板元件（正規化到 0..1，範圍不是 0..1 的元件，另用 `…/raw` 帶未縮放的原始值）：

| 訊號 | 種類 | 意義 |
|---|---|---|
| `surface/<page>/<id>` | 連續 | fader · knob · number · toggle · button（0/1）· radio（idx/(n-1)）· encoder 的相位 |
| `surface/<page>/<id>/x` `/y` `/down` | 連續 | xy pad |
| `surface/<page>/<id>/<1..N>` | 連續 | bank 的各個通道 |
| `surface/<page>/<id>/hit` | 脈衝 `{pad,row,col,vel}` | pads。按住時 `…/<n>`（n 從 0 起算）保持力度值 |
| `surface/<page>/<id>/delta` | 連續 | encoder 每一步的轉動量，單位是圈 |
| `surface/<page>/<id>`（text） | 脈衝 | 在 `text` 元件裡輸入的字串 |
| `midi/note/on` `/off`、`midi/cc/64` | 脈衝／連續 | 琴鍵分頁和 `keyboard` 元件，名稱和形狀都跟 `@openav/midi` 一樣：`{note, vel, velocity, ch: 1, device: 'surface'}` |

接收端：每一則中繼訊息都經過 `fileSignal(signals, name, value, {pulse})` 寫進訊號（`@openav/relay`，`bindSignals` 用的就是它，自己開 socket 的宿主頁面也是，例如 lab 的 `lab.js`）。一個名稱第一次出現時，它會先宣告（`signalMeta`）。`midi/…/note/on|off` 的發送端少給了哪一種力度寫法，它就補上哪一種（`vel` 0..1 ⇄ `velocity` 1..127）。

## 自己命名訊號

用路徑式的寫法，來源放最前面：`breath/pressure`、`phone/{id}/gyro/x`、`weather/wind`。先用 `signals.define(name, {min, max})` 宣告範圍，儀表和 `norm()` 才算得對，之後只要 `signals.set(name, v)`。任何會變動的東西，都能拿來演出。
