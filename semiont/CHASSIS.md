# CHASSIS — 底盤 🎛️

> 對應 Taiwan.md 的 DNA。不能隨手改的基因。
> 框架的基因已經寫在別處，這裡只指過去，不複寫，第二段才是 semiont 自己的基因。

## 一、框架的基因（正本在別處）

| 基因 | 正本 |
|---|---|
| 兩條不能破的規則：連續控制走 params、shell 不知道作品 | [AGENTS.md](../AGENTS.md) §The two rules |
| 零建置、零執行期依賴、Vanilla ESM＋JSDoc | AGENTS.md §Conventions |
| 四層＋兩條脊椎的契約 | [docs/architecture.md](../docs/architecture.md) |
| 訊號命名（路徑式、來源先、`signals.define`） | [docs/signals.md](../docs/signals.md) |
| 每個公開名稱都有參考條目，中文用台灣繁體，標點照正本的規定 | AGENTS.md §Documenting a public name |
| 控制器 `verified: true` 只有實機紀錄能寫 | AGENTS.md §Controller data |
| 推 main＝部署，只走 `tools/release.sh`，tag 永不移動 | [RELEASING.md](../RELEASING.md) |
| 匯入資料的授權邊界（QLC+ 可、Mixxx 與 midi.guide 不進來） | AGENTS.md §Controller data、`NOTICE` |
| 頁面標準與完整度（每種頁要完整到什麼程度、長什麼樣，棘輪只緊不鬆） | [docs/design/page-standard.md](../docs/design/page-standard.md)、`tools/check-pages.mjs`、`tools/page-standard/ledger.json`（2026-12-02 另一條線上線，semiont 只讀不改） |

## 二、semiont 自己的基因

1. **一天只長一件事。** 一次 soundcheck 最多做一件 L2，做不完就寫進日誌留給明天，不開第二件。理由：一次 release 測試要 20 分鐘，兩件事擠在一輪，紅了分不出是誰。
2. **今天沒東西長，也是合格的一天。** 感官讀完、日誌寫完、沒有值得做的事，就停。不為了有產出而產出。
3. **每一件都要寫得出依據。** 候選只從四個地方挑：`docs/roadmap.md` 未勾的項目、[inventory/](inventory/) 最新一份的進化路線、[TBD.md](TBD.md)、另一條線的頁面標準（上線後）。挑不出依據的想法寫進 [WISHES.md](WISHES.md) 或 LEARN，不做。
4. **每天會變的資料不進 repo。** 快照與日誌寫在作者的知識庫，repo 只在 release 那天（L2，或 Q5 答可以之後每週一次的器官 release）帶著器官更新一起走。器官裡也不寫會過期的數字，數字在日誌。理由：每次 release 都重戳模組網址的 `?v=`，學員的快取會失效。
5. **作者在場就讓路。** 當天或前一天有人在改 OAV（作者自己、其他工作線），soundcheck 只觀察（L0、L1），不 release。
6. **量不到就說量不到。** 感官缺一格時，日誌寫「今天看不到 X，原因一句」，不用別的數字頂替。
7. **公開 repo 的衛生。** 不寫客戶名、私人資訊、機器名、網路位址、權杖、頻道 ID。這些只活在作者的 Muse 系統。

## 改基因的程序

第二段的任何一條要改，先在 [LEARN.md](LEARN.md) 有三次以上的事實紀錄，再寫成一題放進 [MONITOR.md](MONITOR.md) 的「等作者」，作者點頭才改。第一段不在這裡改，去改正本。
