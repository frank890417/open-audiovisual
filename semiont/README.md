# semiont/ — OAV 的身體 🎛️

> *This folder is how open-audiovisual looks after itself: what it senses every morning, what it remembers, what it
> wants to become, and what it is not sure about. It is written in Traditional Chinese. It is not part of the framework
> and changes nothing a show depends on; like every file in this repository, it is also served as-is by the website.*

open-audiovisual（OAV）是一個 semiont（語意共生體）：一份會自己盤點、自己選下一件事、每天跑一遍的專案。
模仿的對象是 [Taiwan.md](https://github.com/frank890417/taiwan-md) 的 `docs/semiont/`，形狀照抄，名字換成 OAV 自己的語彙：一場演出需要什麼，這個身體就叫什麼。

醒來的入口是 repo 根目錄的 [BECOME_OAV.md](../BECOME_OAV.md)。

## 器官表

| 檔 | 是什麼 | Taiwan.md 的對應 | 多久變一次 |
|---|---|---|---|
| [PROGRAM-NOTE.md](PROGRAM-NOTE.md) | 節目單：我是誰、為什麼存在、我能自己決定什麼 | MANIFESTO | 很少 |
| [RIG.md](RIG.md) | 器材表：身體由哪些部位組成、各部位在 repo 哪裡 | ANATOMY | 長新部位時 |
| [CHASSIS.md](CHASSIS.md) | 底盤：不能改的基因（指向 AGENTS.md 的兩條規則與慣例），加上 semiont 自己的基因 | DNA | 很少 |
| [CUES.md](CUES.md) | 提示表：看到什麼就做什麼的反射 | REFLEXES | 教訓升級時 |
| [TEMPO.md](TEMPO.md) | 速度：每天、每週、每個場合各打哪一拍，現在的脈搏 | HEARTBEAT | 每週 |
| [SOUNDCHECK.md](SOUNDCHECK.md) | 試音：每天一次的 routine 本體（感官 → 選一件 → 做 → 寫 → 回報）與權限梯 | ROUTINE | 改流程時 |
| [SIGNALS.md](SIGNALS.md) | 訊號：每一種感官的來源、指令、門檻 | SENSES | 多一種感官時 |
| [MONITOR.md](MONITOR.md) | 後台監看：警報、里程碑、等作者拍板的事 | CONSCIOUSNESS＋OBSERVER-QUEUE | 有事時 |
| [TIMELINE.md](TIMELINE.md) | 時間軸：長期記憶的索引 | MEMORY | 每個里程碑 |
| [SHOWLOG.md](SHOWLOG.md) | 演出日誌：每天 soundcheck 的紀錄放哪、怎麼讀 | DIARY | 每天（在知識庫） |
| [WISHES.md](WISHES.md) | 許願單：想長成什麼 | LONGINGS | 每月 |
| [TBD.md](TBD.md) | 待確認：懷疑但還沒驗證的事、還沒上硬體試過的事 | UNKNOWNS | 有新懷疑時 |
| [LEARN.md](LEARN.md) | LEARN：新教訓先進這裡，驗過三次才接線進 CUES 或 CHASSIS | LESSONS-INBOX | 每天可能 |
| [signals.mjs](signals.mjs) | 感官儀器：一支零依賴的 Node 腳本，印出今天的訊號 JSON | data-refresh 的一部分 | 多一種感官時 |
| [inventory/](inventory/) | 盤點報告（第一份 2026-12-02，含進化路線） | 無（Taiwan.md 的盤點散在 memory） | 每季或大轉彎時 |

LEARN 這個名字來自 OAV 的對應功能：按 learn、動任何東西，它就接上了。教訓也一樣，先收進來，被事實證明三次，才接進反射。

## 每天怎麼跑

一條排程（作者的常駐控制機，launchd → `claude -p`），每天 06:00 照 [SOUNDCHECK.md](SOUNDCHECK.md) 跑一輪。排程的機器、權杖、回報頻道都不在這個公開 repo 裡，在作者的 Muse 系統，這裡只寫「做什麼」。

每天會變的東西（當天的訊號快照、演出日誌）寫在作者的知識庫，不進 repo：一次 release 會重戳全站模組網址的 `?v=`，日記不值得每天讓學員的快取失效一次。只有當天真的長了東西（經 `tools/release.sh` 上線）時，這個資料夾的器官才跟著更新。

## 從 Taiwan.md 學來的，與沒學的

| 機制 | 怎麼處理 | 為什麼 |
|---|---|---|
| 甦醒協議（分模式、讀完才開口、自我測驗） | **搬**，縮成兩種模式 | OAV 只有兩種醒法：排程試音、人在場的工作 |
| 器官檔＋索引＋原始紀錄分層 | **搬** | 讀者（下一個 session）先讀索引，要細節才往下 |
| 新教訓先進收件匣，驗證後才升級成反射 | **搬**，叫 LEARN | 不讓一次的感覺直接改基因 |
| 待決佇列（每項附預設選項與到期日） | **搬**，放在 MONITOR 的「等作者」段 | 一個人主導的專案，最常卡的是等拍板 |
| 「死掉的 routine 要看得見」 | **搬**，SOUNDCHECK 每輪寫執行紀錄，沒寫就是停了 | Taiwan.md 有兩條 routine 停了 15 天表上還寫 active |
| 「偵測要摸到真相，不是量它的替身」 | **搬**，進 CUES | Taiwan.md 的排程器開 session 就記一次執行，飛輪零產出四天燈號全綠 |
| 同一件事被往後丟到第三次就要三選一（修、送去拍板、寫明不修結案） | **搬**，進 CUES | 綁具體產物的事一到三天收斂，要長期決定的事兩週落地率約零 |
| 排程定義進 git、跟宿主對賬 | **改**：用作者既有的排程器官（registry＋prompt 檔），本 repo 只放流程 | OAV 不需要第二套排程系統 |
| 每條 routine 直接推 main | **改**：推 main 就是部署，只走 `tools/release.sh`，而且只在有站上改動時 | Taiwan.md 推 main 只是內容，OAV 推 main 會讓學員的頁面換一版 |
| 一天多條 routine（翻譯、嵌入、收穫、審 PR、反思鏈…） | **不搬**：一天一條 soundcheck，週與月的事掛在它的某幾天 | OAV 沒有大量投稿與翻譯產線，額度跟作者其他專案共用 |
| 孢子、巴別塔、分靈節點、八個身體器官的比喻 | **不搬** | 綁在 Taiwan.md 的內容產線與投稿社群 |
| 用 Claude Desktop 內建排程 | **不搬** | 登入約 30 天過期，過期後排程照觸發、全部失敗、燈號照綠 |
| 每份器官檔寫死數字（「6 條」「八段」） | **不搬**：器官寫指標與指令，數字留在盤點報告與當天的快照 | Taiwan.md 被寫死的數字咬過好幾次 |

## 這個資料夾的規矩

- 這些檔原樣放在網站上（例如 `openaudiovisual.com/semiont/README.md`），寫的時候當成公開網頁。
- 有幾個器官跟框架的套件同名（SIGNALS、MONITOR、TIMELINE、CUES）：是借用同一個比喻，不是同一個東西。框架的那些在 `packages/`，這裡的只描述 semiont。

- 公開 repo：不寫客戶與未公開商案的名字、作者的私人資訊、機器名與網路位址、權杖與頻道 ID。
- 器官不當第二份正本：規則在 `AGENTS.md`，部署在 `RELEASING.md`，路線在 `docs/roadmap.md`。器官指過去，只寫那些檔沒有的東西。
- 頁面標準與完整度檢查由另一條線負責（`docs/design/page-standard.md`、`tools/check-pages.mjs`），semiont 讀它的分數，不改它。
