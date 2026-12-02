// Docs page strings, English (/docs/). Shape must match zh.mjs key for key —
// tools/build-docs.mjs refuses to build otherwise. Top bar and footer strings
// come from the homepage tables (tools/home/en.mjs), so they are translated once.

export default {
  start: { title: 'Where to start', lede: 'Four ways in, by what is on your desk.', quick: 'Run it in five minutes', p5: 'Add one line to a p5.js sketch', controllers: 'Find your MIDI controller', examples: 'Open a playable example' },
  meta: {
    title: 'open-audiovisual docs: live audiovisual shows in the browser',
    description: 'The open-audiovisual handbook: build a live audiovisual show in the browser. Quick start, MIDI controllers, mapping, p5.js, show control, phones and AI agents.',
    ogDescription: 'Every chapter of the handbook, one page each: how to build a live audiovisual show in the browser with open-audiovisual.',
  },
  ldLanguage: 'en',

  eyebrow: 'Documentation',
  title: 'The open-audiovisual handbook',
  lede: 'Everything you need to run, write and perform a show, one chapter per page. Every API name, option and signal here is checked against the source; when they disagree, the code is right.',
  stats: '{chapters} chapters · {sections} sections',   // then the versions, linked to /changelog/ (home ui.versions)
  sourceNote: 'Written in Markdown in <code>docs/</code>; these pages are generated from it.',
  llmsNote: 'For language models: <a href="{llms}">/llms.txt</a> · <a href="{llmsFull}">/llms-full.txt</a>',

  cheatsheet: { label: 'oav-p5 cheat sheet', text: 'Every name a p5 sketch uses with oav-p5 on one page, with pictures: shout, hit, play, smooth. Prints on one A4.', toc: 'Cheat sheet ↗' },
  reference: { label: 'API reference', text: 'Looking for one name? Every variable, function, event and option of oav-p5 and every package export, searchable, each with an example you can run.', toc: 'API reference ↗' },

  tocTitle: 'Chapters',
  tocLabel: 'Documentation contents',
  contentsLink: 'All chapters',
  // a chapter's own page (/docs/<chapter>/)
  chapterTitle: '{title} · open-audiovisual',
  chapterN: 'Chapter {n} of {total}',
  prev: 'Previous',
  next: 'Next',
  navLabel: 'Previous and next chapter',
  moved: 'This chapter is at {href}.',
  tocButton: 'Contents',
  tocClose: 'Close contents',
  chapterSource: 'Source',
  editOnGitHub: 'Edit on GitHub',
  backToTop: 'Back to top',

  copy: 'Copy',
  copied: 'Copied',
  linkCopied: 'Link copied',
  anchorLabel: 'Link to this section',
  alerts: { note: 'Note', tip: 'Tip', important: 'Important', warning: 'Warning', caution: 'Caution', done: 'done', open: 'not done yet' },

  untranslated: 'This chapter has not been translated yet; the English text follows.',
  placeholder: {
    controllers: `# MIDI controllers & embedding

> [!NOTE]
> This chapter is being written. Until it lands, see the
> [controllers page](https://openaudiovisual.com/controllers/), the example
> [09-midi-controllers](../examples/09-midi-controllers/main.js), and the source in
> [packages/midi](../packages/midi/).
`,
  },
};
