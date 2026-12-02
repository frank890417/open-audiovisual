# RIG — 器材表 🎛️

> 對應 Taiwan.md 的 ANATOMY。身體由哪些部位組成、每個部位在 repo 哪裡、壞了會痛在哪。
> 只寫位置與關係，不寫數量（數量在當天的訊號快照與 [inventory/](inventory/)）。

## 四層＋兩條脊椎（框架本體）

契約在 [docs/architecture.md](../docs/architecture.md)，這裡只標部位。

| 部位 | 在哪 | 壞了痛在哪 |
|---|---|---|
| 輸入 | `packages/midi` `audio` `chord` `pose` `leap` `keys` `drums` `remote` | 控制器頁、範例、課堂 |
| 對應 | `packages/mapping` `chop` | 每個作品的手感 |
| 世界 | `packages/stage` `show` `world-webtoe` | 每個作品 |
| 輸出 | `packages/osc` `out` `output` `tile` `align` `dmx` `record` `sound` | 現場（投影、燈、TD、OBS） |
| 時間脊椎 | `packages/timeline` `score` `sync` `pattern` | 演出的結構 |
| 後台脊椎 | `packages/console` `monitor` `relay` | 演出當下 |
| 資料 | `packages/devices` `hw` `fab` `surface`，控制器設定檔 `packages/midi/profiles/` | 控制器頁、設備頁 |
| 代理介面 | `packages/mcp`、`.mcp.json`、`AGENTS.md` | AI 代理寫作品 |
| 一行注入 | `p5/oav-p5.js` | OpenProcessing、p5 Web Editor、全景課 |

## 站（openaudiovisual.com）

GitHub Pages 直接送 `main`，前面是 Cloudflare。推 main 就是部署，唯一的路是 `tools/release.sh`（[RELEASING.md](../RELEASING.md)）。

| 部位 | 產生器 | 讀者 |
|---|---|---|
| 首頁 | `tools/build-home.mjs` | 第一次來的人 |
| 手冊 `docs/`、`zh/docs/` | `tools/build-docs.mjs`、`build-reference.mjs` | 寫作品的人、AI |
| 控制器 `controllers/` | `tools/build-controllers.mjs` | 搜尋一台控制器的人（最大入口） |
| 設備與燈具 `devices/`、`fixtures/` | `tools/build-devices.mjs` | 搜尋一台設備的人 |
| 範例 `examples/` | `tools/build-examples.mjs` | 想看能做什麼的人 |
| `/p5/`、參考頁 | `build-reference.mjs` | p5.js 使用者、學員 |
| `/made-with/` | `build-made-with.mjs` | 證據 |
| 搜尋、sitemap、llms | `build-search.mjs`、`tools/site/` | 搜尋引擎、AI |

生成的頁不手改（AGENTS.md），改原始檔，再跑產生器。

## 免疫系統（測試與檢查）

| 部位 | 在哪 | 什麼時候跑 |
|---|---|---|
| 純邏輯測試 | `tests/*.test.js`（`npm test`） | 每次 release 兩輪、CI 每次 push |
| 瀏覽器冒煙 | `p5/test/*.cjs`（Playwright） | CI |
| 產生器 `--check` | `tools/build-*.mjs --check` | release 第 6 步 |
| 線上 SEO 檢查 | `tools/seo-check.sh` | release 第 9 步 |
| 頁面完整度 | `tools/check-pages.mjs`（標準 `docs/design/page-standard.md`）、`tests/page-standard.test.js` | 每次測試；soundcheck 每天讀分數 |

## semiont 自己的部位

| 部位 | 在哪 |
|---|---|
| 甦醒入口 | `BECOME_OAV.md` |
| 器官 | `semiont/*.md` |
| 感官儀器 | `semiont/signals.mjs` |
| 盤點 | `semiont/inventory/` |
| 器官的守門測試 | `tests/semiont.test.js` |
| 每日演出日誌 | 作者的知識庫（不進 repo，見 [SHOWLOG.md](SHOWLOG.md)） |
| 排程與回報 | 作者的 Muse 系統（不進 repo） |

## 外面的身體（依賴我的東西）

- **作者的實驗室**：每天 02:30 從 main 同步套件。main 壞了，隔天實驗室跟著壞。這是 release 前一定要測試全綠的最直接理由。
- **全景課**：學員打開控制器頁、`/p5/`、範例。上課時段不 release（見 [CUES.md](CUES.md) C5）。
- **釘版本的頁面**：`cdn.jsdelivr.net/gh/frank890417/open-audiovisual@vX.Y.Z/…`。tag 永不移動、永不刪。
- **WebToe**：姊妹站 `webtoe.openaudiovisual.com`，另一個 repo。
