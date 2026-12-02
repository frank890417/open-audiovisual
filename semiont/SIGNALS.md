# SIGNALS — 訊號 🎛️

> 對應 Taiwan.md 的 SENSES。每一種感官：從哪裡來、怎麼取、什麼樣的值算警報。
> OAV 的輸入層把 MIDI、麥克風、手、手機變成具名的 signal，semiont 的感官也一樣，每一種都有名字與範圍。
> 儀器是 [signals.mjs](signals.mjs)（repo 內能回答的都在它裡面），流量來自作者的站點量測，不在 repo 裡。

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
| `traffic/*` | 作者的站點量測腳本（GA4 近 28 天 vs 前 28 天、Search Console 延遲 3 天），只取總量 | — | 工作階段或 SC 點擊比上週掉 30% 以上 |
| `completeness/*` | **上游還沒上線。** 頁面完整度標準與檢查腳本由另一條線在做（2026-12-02 開工）。`signals.mjs` 的 `semiont.upstreamCheck` 每天找 `tools/`、`docs/` 裡名字像它的檔 | — | 找到了 ⇒ 當天的成長就是把它接進來：讀它的說明，把指令、輸出格式、門檻寫進這一列，再把 `completeness` 加進回報 |
| `course/*` | 作者的課程筆記與課表（作者知識庫） | — | 明天有課 ⇒ C5，課後筆記寫到 OAV 的缺口 ⇒ TBD |

## 感官缺一格時

照 CHASSIS 基因 6：日誌寫「今天看不到 X，原因一句」，回報也寫，不用別的數字頂替。連三天看不到同一格 ⇒ C4，三選一。

## 加一種感官

1. 能從 repo 自己回答的，加進 `signals.mjs`（零依賴、只讀，缺的時候寫進 `notes`），`tests/semiont.test.js` 加一條。
2. 要外部帳號的，寫在作者 Muse 系統的 soundcheck 薄殼裡，這裡只寫名字與門檻。
3. 在上表加一列。
