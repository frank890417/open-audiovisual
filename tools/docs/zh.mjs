// 文件頁字串，繁體中文（台灣），輸出到 /zh/docs/。
// 結構必須和 en.mjs 一模一樣（每個 key），tools/build-docs.mjs 會檢查。
// 頂部導覽與頁尾的字串來自首頁字串表（tools/home/zh.mjs），整站只翻一次。

export default {
  start: { title: '從哪裡開始', lede: '看你桌上有什麼，挑一個入口。', quick: '五分鐘跑起來', p5: '在 p5.js 草稿加一行', controllers: '找你的 MIDI 控制器', examples: '打開一個能玩的範例' },
  meta: {
    title: '文件：在瀏覽器裡做現場影音演出｜open-audiovisual',
    description: 'open-audiovisual 使用手冊：在瀏覽器裡做一場現場影音演出。快速開始、MIDI 控制器、映射、p5.js、演出控制、手機與 AI 代理。',
    ogDescription: '手冊每一章一頁：用 open-audiovisual 在瀏覽器裡做一場現場影音演出。',
  },
  ldLanguage: 'zh-Hant-TW',

  eyebrow: '文件',
  title: 'open-audiovisual 使用手冊',
  lede: '跑起來、寫作品、上台演出需要知道的事，一章一頁。這裡寫到的 API 名稱、選項和訊號，都對照過原始碼，兩者對不上時，以程式碼為準。',
  stats: '{chapters} 章 · {sections} 節',   // 後面接版本，連到 /zh/changelog/（首頁 ui.versions）
  sourceNote: '內容以 Markdown 寫在 <code>docs/zh/</code>，這些頁面由它產生。',
  llmsNote: '給語言模型：<a href="{llms}">/llms.txt</a> · <a href="{llmsFull}">/llms-full.txt</a>',

  cheatsheet: { label: 'oav-p5 速查表', text: '用 oav-p5 的 p5 草圖會用到的名字放在一頁，附圖：喊、敲、彈、讓數字好用。可以印成一張 A4。', toc: '速查表 ↗' },
  reference: { label: 'API 參考', text: '只想查一個名稱？oav-p5 的每個變數、函式、事件與選項，和每個套件的匯出，都能搜尋，每一條附能直接跑的範例。', toc: 'API 參考 ↗' },

  tocTitle: '章節',
  tocLabel: '文件目錄',
  contentsLink: '所有章節',
  // 每一章自己的頁面（/zh/docs/<章>/）
  chapterTitle: '{title}｜open-audiovisual',
  chapterN: '第 {n} 章，共 {total} 章',
  prev: '上一章',
  next: '下一章',
  navLabel: '上一章與下一章',
  moved: '這一章在 {href}。',
  tocButton: '目錄',
  tocClose: '關閉目錄',
  chapterSource: '原始檔',
  editOnGitHub: '在 GitHub 上編輯',
  backToTop: '回到頂端',

  copy: '複製',
  copied: '已複製',
  linkCopied: '已複製連結',
  anchorLabel: '這一節的連結',
  alerts: { note: '說明', tip: '提示', important: '重要', warning: '注意', caution: '小心', done: '已完成', open: '尚未完成' },

  untranslated: '這一章還沒有中文版，以下是英文原文。',
  placeholder: {
    controllers: `# MIDI 控制器與嵌入

> [!NOTE]
> 這一章正在撰寫。在那之前，請先看[控制器頁面](https://openaudiovisual.com/controllers/)、範例
> [09-midi-controllers](../../examples/09-midi-controllers/main.js)，以及
> [packages/midi](../../packages/midi/) 裡的原始碼。
`,
  },
};
