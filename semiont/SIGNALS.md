# SIGNALS — 訊號 🎛️

> 對應 Taiwan.md 的 SENSES。每一種感官：從哪裡來、怎麼取、什麼樣的值算警報。
> OAV 的輸入層把 MIDI、麥克風、手、手機變成具名的 signal，semiont 的感官也一樣，每一種都有名字與範圍。
> 儀器是 [signals.mjs](signals.mjs)。流量由它旁邊的 [traffic.mjs](traffic.mjs) 去問 GA4，金鑰在作者那裡，不在 repo 裡，沒帶金鑰就在 `notes` 寫缺。

| signal | 來源與指令 | 正常 | 警報（進 MONITOR） |
|---|---|---|---|
| `body/*` | `node semiont/signals.mjs --offline` 的 `body`：版本、套件、範例、設定檔、verified、sitemap、未寫條目、roadmap 未勾 | 跟上一份快照比，只會增加 | `undocumented` > 0（建置會紅），sitemap 數字減少 |
| `git/others24h` | `signals.mjs` 的 `git.others24h`：24 小時內不是 soundcheck 寫的 commit | 空或有 | 有 ⇒ 套 C1「有人在場」，只決定今天能做到哪一級 |
| `git/elsewhere` | `git.branches24h`（origin 上 24 小時內動過的非 main 分支）、`git.dirtyWorktrees`（這台機器上有未提交改動的工作樹） | 空 | 有 ⇒ 也算 C1「有人在場」：別的機器上的工作只會以推上去的分支出現 |
| `git/branches` | `git.branchesLocal`、`branchesRemote`、`worktrees` | 慢慢清掉 | 比上週多 5 以上 |
| `ci/main` | `signals.mjs` 的 `github.ci`（`gh run list --branch main --workflow checks.yml`） | `success` | 不是 success ⇒ C2 |
| `github/open` | `github.openIssues`、`openPRs` | — | 有新的外部 issue 或 PR（作者以外的人開的）⇒ 等作者 |
| `live/*` | `signals.mjs` 的 `live`：首頁、`/zh/controllers/`、`/p5/oav-p5.js` 的狀態碼 | 200 | 不是 200 ⇒ C2，先排除探針被擋（同一個網址用瀏覽器 UA 再打一次） |
| `usage/*` | `signals.mjs` 的 `usage`（就是 `tools/usage-ledger.mjs`）：星、fork、14 天 traffic、外部程式碼引用、jsDelivr、作品數、verified | 週一寫進帳本一列 | `code.total` 或 `madeWith.byOthers` 從 0 變 1 ⇒ 里程碑，寫進 TIMELINE 與 MONITOR |
| `traffic/net`、`traffic/surface` | `signals.mjs` 的 `traffic`（環境變數 `OAV_GA_KEY`、`OAV_GA_PROPERTY`）：近 28 天與前 28 天，兩欄並列。`surface` 是 GA4 原本的數字，`net` 扣掉已知的機器流量（下面〈淨流量〉） | — | **看 `net`**：工作階段比上週掉 30% 以上。`surface` 漲、`net` 沒漲 ⇒ 是機器，不報成長 |
| `traffic/controllers` | 同上的 `controllers`：控制器型號頁的漏斗，單位是人（淨） | `took` 往上 | 連四週 `took` 沒有比基線多 ⇒ 進 LEARN |
| `traffic/search` | 作者的站點量測腳本（Search Console，延遲 3 天），只取總量 | — | 點擊比上週掉 30% 以上 |
| `completeness/*` | `signals.mjs` 的 `completeness`：跑上游的 `node tools/check-pages.mjs --json` 與 `--check`（頁面標準 [docs/design/page-standard.md](../docs/design/page-standard.md)，另一條線寫的，semiont 只讀）。每種頁（model／collection／doc）的頁數、平均分、過全部必備的頁數，最常缺的五條規則，棘輪有沒有守住 | 平均分只升不降，`ratchet: holds` | `ratchet: lost ground`（有頁面比帳本退步）⇒ 當天第一個候選（紅燈日只看 CI 與線上探針）：讀 `--check` 的輸出看哪一頁退了哪一條。最常缺的規則可以當 L2 候選，但頁面內容的大改先問作者 |
| `author/replies` | OAV 專案頻道裡作者本人在上一則回報之後的訊息（只讀，在作者的 Muse 系統取） | 空 | 有 ⇒ 標成「回了、待記下」寫進演出日誌與回報（答案仍只認知識庫的答案表） |
| `course/*` | 作者的課程筆記與課表（作者知識庫） | — | 明天有課 ⇒ C5，課後筆記寫到 OAV 的缺口 ⇒ TBD |

## 淨流量

`net` 扣掉國家＝新加坡、中國，來源＝aocr.org、creativecoding-in（`traffic.mjs` 的 `MACHINES`，全 repo 只有這一份清單）。兩國的少數真人會一起被扣掉。清單一改，新舊的淨數字就不能比，改的那天在這裡記一行。

回報兩欄都寫，淨的在前。

**流量數字不寫進這個 repo**（它是公開的）：量到的值與基線另存在作者那邊，這裡只記量法。型號頁 2026-12-25 起把 p5 草圖搬到最上面，之後的漏斗跟改版前最後 28 天（2026-11-27–12-24，`node semiont/traffic.mjs --end 2026-12-24` 可以重量）比，數字另存。

## 感官缺一格時

照 CHASSIS 基因 6：日誌寫「今天看不到 X，原因一句」，回報也寫，不用別的數字頂替。連三天看不到同一格 ⇒ C4，三選一。

## 加一種感官

1. 能從 repo 自己回答的，加進 `signals.mjs`（零依賴、只讀，缺的時候寫進 `notes`），`tests/semiont.test.js` 加一條。
2. 要外部帳號的，寫在作者 Muse 系統的 soundcheck 薄殼裡，這裡只寫名字與門檻。
3. 在上表加一列。
