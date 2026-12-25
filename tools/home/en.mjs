// Homepage strings, English (the default page, served at /).
// Shape must match zh.mjs key for key — tools/build-home.mjs refuses to build otherwise.
// Strings may contain inline HTML (authored, trusted). Code, signal names and URLs live in page.mjs.

import { getFacts, enWords, cap, minor } from '../site/facts.mjs';
import made from '../made-with/en.mjs';
const facts = getFacts();

export default {
  lang: 'en',
  htmlLang: 'en',
  hreflang: 'en',
  ogLocale: 'en_US',
  ldLanguage: 'en',

  meta: {
    title: 'open-audiovisual · a framework for audiovisual performance',
    description: 'Zero-build JavaScript framework: MIDI controllers, mics, hands and phones become signals that drive p5.js, WebGL or WebToe worlds in the browser. MIT.',
    definition: 'open-audiovisual is a zero-build JavaScript framework that turns MIDI controllers, microphones, hand tracking and phones into signals for browser-based audiovisual performance: p5.js, WebGL or WebToe worlds, MIT licensed.',
    ogDescription: 'Hydra gives you improvisation. cables gives you a platform. Tone gives you sound. open-audiovisual gives you a show, and the layer under it that nobody has to build again.',
    ld: 'A web-native, zero-build, zero-dependency JavaScript framework for audiovisual performance: inputs (MIDI, audio, chords, body pose, phones) publish named signals, a mapping layer routes them to parameters, and algorithmic worlds render and sound them, with a timeline, a director\'s console and a backstage monitor.',
  },

  seo: {
    ogImageAlt: 'open-audiovisual: a web-native framework for audiovisual performance. signals, mapping, params, world. MIDI, audio, chords, hands, phones. An orange harmonograph glows beside the wordmark.',
  },

  ui: {
    // the bar a phone shows on the homepage, /p5/, the example pages, /controllers/ and the controller pages (assets/send-bar.js)
    send: { send: 'Send this page to your computer', copied: 'Link copied. Open it on your computer.', close: 'Close' },
    skip: 'Skip to content',
    navLabel: 'Sections',
    nav: { play: 'Play', how: 'How it works', works: 'Works', start: 'Start', controllers: 'Controllers', docs: 'Docs', webtoe: 'WebToe', agents: 'For agents' },
    langLabel: 'Language',
    copy: 'Copy',
    copied: 'Copied',
    open: 'Open',
    source: 'Source',
    home: 'open-audiovisual home',
    search: 'Search',
    searchLabel: 'Search the whole site',
    searchPlaceholder: 'Search the API reference, handbook, examples…',
    searchLoading: 'Loading the index…',
    // the two versions, side by side wherever the site names one (homepage, /p5/, /docs/), linked to /changelog/
    versions: `oav-p5 ${minor(facts.p5Version)} · framework ${minor(facts.version)}`,
  },

  hero: {
    eyebrow: 'MIT · zero build · zero dependencies',
    sub: 'A web-native framework for audiovisual performance, open for anyone to build on.',
    lede: 'Keys, knobs, voices, hands and phones become named <em>signals</em>. A <em>mapping</em> turns signals into <em>parameters</em>. Your <em>world</em> reads the parameters and turns them into image and sound, in a browser tab, on a projector, on stage.',
    doorsLabel: 'Where to start',
    doors: [
      { who: 'I perform', what: `See what it makes and play the ${enWords(facts.exampleCount)} works`, href: '#works' },
      { who: 'I write code', what: 'Run it in a minute, then write a world', href: '#start' },
      { who: 'I am an AI agent', what: 'Read /llms.txt, then AGENTS.md', href: 'llms.txt' },
      { who: 'I use p5.js / OpenProcessing', what: 'One line: a controller, sound, drums, video', href: 'p5/' },
    ],
  },

  inst: {
    eyebrow: '01 · Play',
    title: 'This instrument is the framework running',
    stageLabel: 'L3 world · harmonograph',
    canvasLabel: 'Harmonograph: every note you play swings a pendulum at its pitch. A consonant chord draws a clean figure, a cluster draws a tangle.',
    noscript: 'This instrument is the framework running live. Turn on JavaScript to play it.',
    statusSim: 'The simulated performer is playing. Your turn: tap the keys, or press A to L.',
    statusYou: 'You are playing. Drag on the stage to bend hue and twist.',
    statusIdle: 'Tap the keys or the stage, or press A to L, to play.',
    controlsLabel: 'Instrument switches',
    btnAuto: 'Autoplay',
    btnSound: 'Sound',
    btnMidi: 'MIDI',
    btnMic: 'Mic',
    keysHint: 'A–L play · Z/X octave · drag the stage',
    keysLabel: 'Piano keys',
    midiNone: 'No MIDI device found. Plug one in and press MIDI again.',
    midiOn: 'MIDI on: {n} device(s). Mod wheel (CC 1) also drives twist.',
    micOn: 'Mic on. Loudness now drives energy.',
    micDenied: 'The microphone is blocked in this browser.',
    soundLoading: 'Loading the sound engine…',
    soundOn: 'Sound on. Pick an instrument under the switches.',
    consonance: 'consonance',
    voices: 'voices',
    bayTitle: 'Patch bay',
    bayLive: 'live',
    srcHead: 'Signals',
    srcNote: 'what is happening',
    dstHead: 'Params',
    dstNote: 'what the world listens to',
    eventTarget: 'world (event)',
    waiting: 'dimmed: waiting for a device',
    legend: 'Each wire is a route in the mapper, drawn from its real data. The world reads only the right-hand column, so you can rewire the left without touching it.',
    caption: 'The world on this stage is a harmonograph, the pendulum drawing machine that turned musical intervals into figures. Each note you play swings one pendulum at its pitch. The chord analyzer reads what you hold and sends its consonance through one route, <code>chord/consonance → order</code>: a triad draws a clean figure, a cluster draws a tangle.',
    sourceLink: 'Read the source of this instrument',
  },

  how: {
    eyebrow: '02 · How it works',
    title: 'Four layers, kept apart',
    lede: 'A performance has four parts: something happens, it means something, a world reacts, and the result leaves the browser. open-audiovisual keeps the four apart, so you can swap any one of them and keep the rest.',
    layers: [
      { name: 'Input', quote: 'what is happening', text: 'A MIDI key, a microphone, a chord, a hand in front of the camera, a phone tilted in the air. Each one becomes a <em>signal</em>: a name and a number, usually between 0 and 1.' },
      { name: 'Mapping', quote: 'what it means', text: 'Routes connect signals to <em>params</em>, each with a curve, a range and smoothing. One knob can drive three params. Press learn, move anything, and it is wired.' },
      { name: 'World', quote: 'how it behaves', text: 'Your piece. It reads params, never inputs, and draws with whatever you like: canvas, p5, three.js, a WebToe node patch.' },
      { name: 'Output', quote: 'how it leaves', text: 'The screen, and sound: instruments in the page, MIDI out to hardware and DAWs, OSC to Spat, Reaper, TouchDesigner or lights.' },
    ],
    specimenLabel: 'from the instrument above',
    spinesTitle: 'Around the four layers',
    spines: [
      { name: 'Timeline', text: 'The score: param automation, scenes and cues. When a hand grabs a control, the score yields.' },
      { name: 'Console', text: 'The director\'s desk: transport, sliders, learn, meters, and a performance mode on T.' },
      { name: 'Monitor', text: 'Backstage on any phone or laptop on the network: clock, scene, every signal, FPS, and an alarm when the stage feed drops.' },
      { name: 'Phones', text: 'Phones and iPads as controllers: tilt and knock sensors, a keyboard, and a control surface grown from the world\'s params.' },
    ],
    rulesTitle: 'Two rules',
    rules: [
      { head: 'Signals are the only currency of input.', text: 'A knob, a raised hand and a chord\'s consonance are equal citizens with names. That equality is what lets you mix them.' },
      { head: 'Worlds never know who is performing them.', text: 'A world reads params. The same world can be played by a pianist, a dancer, or an automation curve.' },
    ],
    glossaryTitle: 'Words used on this page',
    glossary: [
      { term: 'Signal', def: 'A named value that says what is happening, such as <code>midi/cc/74</code> or <code>audio/rms</code>. Usually 0 to 1. Pulse signals carry events, like a note being struck.' },
      { term: 'Param', def: 'A value the world listens to, such as <code>hue</code> or <code>bloom</code>. The world declares it. The timeline, a slider or a route sets it.' },
      { term: 'Mapping, route', def: 'A wire from a signal to a param, with a curve, a range and smoothing. Routes are data, saved as JSON, so a wiring can travel between venues.' },
      { term: 'World', def: 'The piece itself: an object with <code>params</code>, <code>init</code>, <code>update</code>, <code>render</code> and <code>dispose</code>. The only part you have to write.' },
      { term: 'Timeline', def: 'Automation and scenes over time. The baseline that hands and knobs override.' },
      { term: 'Show', def: 'A world plus one <code>createShow()</code> call, which assembles inputs, mapping, timeline, console, sound and backstage.' },
    ],
  },

  works: {
    eyebrow: '03 · Works',
    title: `${cap(enWords(facts.exampleCount))} works you can open now`,
    lede: 'Every example runs without hardware. An on-screen piano, QWERTY keys, a simulated performer or a drum machine stands in for instruments. In any example: Space plays the timeline, T is performance mode, F is fullscreen.',
    playsWith: 'Plays with',
    all: 'Explore all the examples by route',
    devices: 'Device collection: {midi} MIDI controllers, {dmx} DMX fixtures and {other} more devices, each with its data',
    note: 'Works 05 to 07 are artworks by Che-Yu Wu (2020 to 2023), used here as demos. The framework is MIT. The artworks remain © the artist, all rights reserved.',
  },

  webtoe: {
    eyebrow: 'Sister project',
    title: 'WebToe,<br>the engine',
    text: 'A node-based dataflow engine for real-time visuals: patch operators in the browser the way you would in TouchDesigner, on WebGL2 or WebGPU, with zero runtime dependencies, and open real TouchDesigner projects. Through <code>@openav/world-webtoe</code> a patch becomes a world you can perform. WebToe is the engine, open-audiovisual is the show.',
    more: 'About WebToe',
    open: 'Open the editor',
    alt: 'The WebToe editor: ramp and transform operators wired into composite, hsv adjust and out, a live preview on every node, the output in the viewer.',
  },

  start: {
    eyebrow: '04 · Start',
    title: 'Run it in a minute',
    lede: 'No install, no build, no dependencies. Clone, run one file, open the browser. Use Chrome or Edge for Web MIDI and the camera.',
    after: 'Then open <code>http://localhost:8080/examples/01-hello-particles/</code> and read its <code>main.js</code>.',
    companions: 'Optional, each in its own terminal: the backstage monitor and the OSC bridge to UDP.',
    worldTitle: 'A world is the only part you write',
    worldText: 'Declare what the piece can be performed with (params), react to events, draw. Hand it to <code>createShow()</code> and the rest arrives with it: piano, mapping, timeline, console, sound, backstage. Put it next to an <code>index.html</code> with the import map, as in example 01.',
    worldLink: 'Writing a world',
    packagesTitle: `${cap(enWords(facts.packageCount))} packages, by layer`,
    packagesLede: 'Plain ES modules. Import what you need through an import map, or let <code>createShow()</code> assemble them.',
    groups: ['Input', 'Mapping', 'World', 'Output', 'Spines', 'Phones and tablets', 'Glue and agents'],
    packages: {
      midi: 'Web MIDI in and out, many devices, on-screen controller profiles',
      audio: 'Microphone analysis: loudness, bands, brightness, onsets, drum hits',
      chord: 'Chord detection for performance: consonance, triads, clusters',
      pose: 'Body and 21-point hand tracking from the camera, on the device',
      keys: 'On-screen piano, QWERTY playing and a simulated performer',
      drums: 'Synth kit and step sequencer that publish analyzer-shaped signals',
      leap: 'Leap Motion hands through a small local bridge, as 21-point hand signals',
      mapping: 'Signal to param routes: curves, smoothing, many-to-many, learn',
      chop: 'Values over time, as TouchDesigner\'s CHOPs shape them: lag, envelope, speed, spring, trail, slope, count; the same curve at any frame rate',
      stage: 'The world shell: lifecycle and params, no renderer opinion',
      'world-webtoe': 'Perform a WebToe node patch as a world',
      sound: 'Instruments in the page (Salamander piano, mallets, strings, organ, synth presets), one file to add your own',
      osc: 'OSC out of the browser through a small Node bridge to UDP',
      record: 'Performance video: the work above the webcam in one file with its own sound; MIDI takes recorded and replayed',
      out: 'Page parameters to WLED lights, serial motor boards and OSC through one local bridge, with a watchdog that falls back to safe values',
      dmx: 'DMX lighting: fixture profiles, a patch, scenes, cues, chases and effects rendered as a function of time, a 3 Hz flash cap per fixture, and Art-Net, sACN and Enttec USB bytes',
      output: 'The stage on a projector or a second screen: an output window, four-corner correction with a test pattern, crops for projectors side by side, and a clean address for OBS and TouchDesigner',
      align: 'A wall of several outputs from one layout file: test patterns, a vendor chart and the output mapping that cannot disagree, corners, mesh and feather by hand, Gray-code frames',
      fab: 'Can it be made? A 3D-print check for any mesh (watertight, overhang, thinnest wall, grams) and STL, OBJ, GLB, STEP files',
      hw: 'What goes inside: parts with their datasheet numbers, a wiring check (logic levels, boot pins, I²C addresses, current, battery hours), a wiring diagram and a parts list',
      timeline: 'Param automation, scenes and cues: the clock of the show',
      score: 'The show as segment lengths: cuts, cues, holds, and a director that keeps it running when a module fails',
      pattern: 'Rhythm in one line: TidalCycles/Strudel-style mini-notation read into the hits of each bar (Euclidean rhythms, one-per-bar alternation, seeded chance)',
      console: 'The director\'s desk and performance mode',
      monitor: 'Backstage view for any device on the network',
      sync: 'Several pages, one show: a leader runs the timeline and the followers chase its clock, over a BroadcastChannel or the room relay',
      relay: 'Zero-dependency room relay for phones and iPads',
      surface: 'TouchOSC-style widgets and autoSurface(params)',
      remote: 'The phone and iPad app: sensors, keyboard, control surface',
      tile: 'Screens lying on a table become one canvas: one photo of their markers places them, one shared clock and seed keep them in step',
      core: 'Signals, Params and Loop: what every layer speaks',
      show: 'createShow(): one call assembles the whole shell',
      devices: 'One collection of show devices: every controller profile, DMX fixture and part, plus cameras, audio interfaces, sensors and LED and DMX interfaces, searchable, each handed to the package that drives it',
      mcp: 'MCP server for coding agents: list, read, scaffold, check',
    },
    docsTitle: 'Documentation',
    docs: {
      architecture: 'The layer contracts, in detail',
      world: 'The world interface and the rule people break',
      signals: 'Every signal the built-in inputs publish',
      show: 'Timeline, scenes, performance mode, monitor, OSC',
      roadmap: 'What a real show asked for next',
      agents: 'Conventions for AI coding agents',
    },
    docsNote: '',
    docNames: { architecture: 'Architecture', world: 'Writing a world', signals: 'Signals reference', show: 'Show control', roadmap: 'Roadmap', agents: 'AGENTS.md' },
  },

  // ─────────────── FAQ: visible questions and answers (AEO). Every answer is made only of sentences that already
  // exist in the docs, the README or this page: each part names its source file (`src`) and quotes it exactly;
  // tests/examples-faq.test.js checks the quote is in the file. Google no longer shows FAQ rich results, so there is no
  // FAQPage markup, only text a reader and a crawler can both see.
  faq: {
    eyebrow: 'FAQ',
    title: 'Common questions',
    more: 'More',
    items: [
      // source: tools/home/en.mjs meta.definition (this page's own definition sentence)
      { q: 'What is open-audiovisual?', more: { label: 'How it works', href: '#how' }, a: [
        { src: 'tools/home/en.mjs', code: false, text: 'open-audiovisual is a zero-build JavaScript framework that turns MIDI controllers, microphones, hand tracking and phones into signals for browser-based audiovisual performance: p5.js, WebGL or WebToe worlds, MIT licensed.' },
      ] },
      // source: docs/p5.md, first paragraph (the sentence and the one line) and README.md § "p5.js in one line" ("No `setup()` call, p5 1.x and 2.x.")
      { q: 'Can I play p5.js sketches with a MIDI controller?', more: { label: 'p5.js in one line', href: 'p5/' }, a: [
        { src: 'docs/p5.md', code: false, text: 'Any p5.js sketch (OpenProcessing, the p5 editor, your own page) can be played from a MIDI controller, from a controller drawn on screen, or from a phone, by adding one line at the top.' },
        { src: 'docs/p5.md', code: true, text: "document.head.prepend(Object.assign(document.createElement('script'), { src: 'https://openaudiovisual.com/p5/oav-p5.js' }));" },
        { src: 'README.md', code: false, text: 'No `setup()` call, p5 1.x and 2.x.' },
      ] },
      // source: docs/changelog.md, oav-p5 0.4.0 (Sound, A drum machine), 0.6.0 (One line of rhythm), 0.5.0 (Record a video)
      { q: 'Can a p5.js sketch make sound, keep a beat and record itself?', more: { label: 'p5.js in one line', href: 'p5/' }, a: [
        { src: 'docs/changelog.md', code: false, text: 'Sound: `startSound(\'piano\')`. Every note from a keyboard, the 🎹 on screen or a phone is heard; 🔊 in the panel switches instruments.' },
        { src: 'docs/changelog.md', code: false, text: 'A drum machine: `startDrums()`, a 16-step grid with four tracks and five patterns.' },
        { src: 'docs/changelog.md', code: false, text: 'One line of rhythm: `startDrums("bd*4, [~ sd]*2, hh*8")`. The notation comes from TidalCycles and Strudel; OAV implements it independently, from the public documentation (`@openav/pattern`).' },
        { src: 'docs/changelog.md', code: false, text: 'Record a video with its sound: `startRecording()`, `stopRecording()`, `recordingSaved(info)`. ⏺ and 📷 in the 🎹 panel need no code.' },
      ] },
      // source: docs/changelog.md, oav-p5 0.7.0 (Values over time); docs/p5.md § "Values over time" (the first line of code)
      { q: 'How do I smooth a jumpy value, like TouchDesigner\'s Lag CHOP?', more: { label: 'Values over time', href: 'docs/#p5-values-over-time-lag-env-speed-spring-trail' }, a: [
        { src: 'docs/changelog.md', code: false, text: 'Values over time, like TouchDesigner\'s CHOPs: `lag(micLevel, 0.03, 0.4)` (Lag CHOP, in TouchDesigner\'s seconds: about the time to follow 90%), `env(\'kick\', 0.01, 0.3)` (Trigger), `speed()`, `spring()`, `trail()`, `slope()`, `count()`, one call each in `draw()`, nothing to declare.' },
        { src: 'docs/p5.md', code: true, text: 'circle(width / 2, height / 2, 50 + lag(micLevel, 0.03, 0.4) * 300);   // a VU meter: opens at once, closes slowly' },
      ] },
      // source: docs/strudel.md, first paragraph (the first two sentences and the last two), § "Load OAV in Strudel" (the line); docs/changelog.md, oav-p5 0.7.0 (With Strudel)
      { q: 'Does it work with Strudel?', more: { label: 'With Strudel', href: 'docs/#strudel' }, a: [
        { src: 'docs/strudel.md', code: false, text: 'Strudel is a live-coding environment for music in the browser, a JavaScript version of TidalCycles. OAV is a separate program.' },
        { src: 'docs/changelog.md', code: false, text: 'With Strudel: load the line in strudel.cc and the knobs, a phone and the microphone become Strudel\'s parameters; notes Strudel sends with `.midi(\'OAV Virtual MIDI\')` reach `notePressed` at their timestamps (4.5 ms at most, measured), its clock leads the drum machine and `drumPhase`, and `link=<room>` carries notes and clock to another tab or computer.' },
        { src: 'docs/strudel.md', code: false, text: 'They meet through MIDI (OAV\'s virtual port, "OAV Virtual MIDI") and through the page\'s own variables (`knob1`, `micLevel`, `drumPhase`).' },
        { src: 'docs/strudel.md', code: true, text: "await import('https://openaudiovisual.com/p5/oav-p5.js')" },
        { src: 'docs/strudel.md', code: false, text: 'OAV never loads or calls any of Strudel\'s code.' },
      ] },
      // source: this page, works.lede (first two sentences); docs/getting-started.md § "Play without hardware" (last paragraph)
      { q: 'Does it work without hardware?', more: { label: 'Examples', href: 'examples/' }, a: [
        { src: 'tools/home/en.mjs', code: false, text: 'Every example runs without hardware. An on-screen piano, QWERTY keys, a simulated performer or a drum machine stands in for instruments.' },
        { src: 'docs/getting-started.md', code: false, text: 'All of these publish the same signals as real hardware, so nothing downstream can tell the difference.' },
      ] },
      // source: docs/getting-started.md § "Which browser" (first two bullets); docs/p5.md § "Three inputs" (last paragraph)
      { q: 'Which browsers support MIDI?', more: { label: 'Quick start', href: 'docs/#quick-start-which-browser' }, a: [
        { src: 'docs/getting-started.md', code: false, text: 'Chrome and Edge have it. Use them for a show.' },
        { src: 'docs/p5.md', code: false, text: 'Safari and iPad have no Web MIDI; the on-screen controller and the phone still work there.' },
        { src: 'docs/getting-started.md', code: false, text: 'Camera and microphone only work in a secure context: `http://localhost` or `https://`.' },
      ] },
      // source: README.md § "MIDI controller library" (first paragraph, both sentences)
      { q: 'Which MIDI controllers are supported, and what is each one\'s CC map?', more: { label: 'MIDI controller library', href: 'controllers/' }, a: [
        { src: 'README.md', code: false, text: 'Controllers are data: one JSON file per device with the faceplate, every control\'s exact MIDI message, LED feedback, how to recognise its port, and the document each number came from.' },
        { src: 'README.md', code: false, text: 'The same file drives an on-screen controller you can play, follows the real device when you plug it in, and drops into any web page.' },
      ] },
      // source: docs/controllers.md § "Play one in a page" (the two lines of HTML, "That is the whole integration.", the Web MIDI sentence)
      { q: 'Can I embed a MIDI controller on my own website?', more: { label: 'MIDI controllers & embedding', href: 'docs/#controllers-play-one-in-a-page' }, a: [
        { src: 'docs/controllers.md', code: true, text: '<script type="module" src="https://openaudiovisual.com/packages/midi/element.js"></script>\n<oav-controller profile="akai-lpd8" readout></oav-controller>' },
        { src: 'docs/controllers.md', code: false, text: 'That is the whole integration. The element works without Web MIDI (Safari, iPad): it plays and fires events; only hardware and MIDI out report that they are unavailable.' },
      ] },
      // source: this page, agents.lede; README.md § "Agent-native" (the MCP sentence)
      { q: 'Can an AI agent build a world for me?', more: { label: 'For AI agents', href: '#agents' }, a: [
        { src: 'tools/home/en.mjs', code: false, text: 'Worlds are code, and coding agents are good at code. A person describes a performance in words, the agent writes the world, and the framework runs the show.' },
        { src: 'README.md', code: false, text: 'An MCP server ships in the box (`.mcp.json`, zero-dependency stdio)' },
      ] },
      // source: README.md § "License" (first sentence); this page, footer.artworks
      { q: 'What does it cost and what is the license?', more: { label: 'License on GitHub', href: 'https://github.com/frank890417/open-audiovisual/blob/main/LICENSE' }, a: [
        { src: 'README.md', code: false, text: 'MIT: build shows, teach classes, fork worlds. Attribution appreciated, not required.' },
        { src: 'tools/home/en.mjs', code: false, text: 'Examples 05 to 07 integrate artworks © Che-Yu Wu, all rights reserved.' },
      ] },
    ],
  },

  agents: {
    eyebrow: '05 · For AI agents',
    title: 'For AI agents',
    lede: 'Worlds are code, and coding agents are good at code. A person describes a performance in words, the agent writes the world, and the framework runs the show.',
    promptTitle: 'Paste this into Claude Code, Cursor or any coding agent',
    prompt: [
      'Clone https://github.com/frank890417/open-audiovisual and read AGENTS.md first.',
      'Run `node serve.js` and open http://localhost:8080/examples/01-hello-particles/ to see the smallest complete show.',
      `Create examples/${facts.nextExampleNumber}-<name>/ by copying 01-hello-particles (or call the openav MCP tool scaffold_world), then write a World in its main.js for this piece:`,
      '',
      '  <describe the performance, e.g. "a jellyfish world that blooms on consonant chords">',
      '',
      'Rules from AGENTS.md: continuous control goes through params, and the mapper routes signals to them. Never edit packages/* to make one example look right.',
      'Done means: npm test passes, and the new example loads with zero console errors.',
    ],
    mcpTitle: 'Connect the MCP server',
    mcpText: 'The repo ships a zero-dependency MCP server over stdio. Claude Code picks it up from <code>.mcp.json</code> when you open the repo. For other clients, point at the file:',
    toolsTitle: 'Tools',
    tools: {
      list_examples: 'which works exist, with a one-line summary each',
      read_doc: 'architecture, writing-a-world, signals, show-control, agents',
      scaffold_world: 'copy a donor example into a new numbered example',
      run_checks: 'run the test suite, the same gate CI uses',
      list_controllers: 'every MIDI controller profile, with its control mix and unverified count',
      read_profile: 'one profile in full, plus a readable MIDI map',
      validate_profile: 'check a profile JSON and catch clashes with shipped ones',
      scaffold_profile: 'a valid skeleton for a new controller, every number marked unverified',
    },
    filesTitle: 'Machine-readable',
    files: {
      llms: 'what this is, the concepts, every doc and example, in llmstxt.org format',
      llmsFull: 'README, AGENTS.md and the docs in one file',
      agentsMd: 'the layer contracts and the two rules an agent must not break',
      skill: 'a Claude Code skill that scaffolds a world from a description',
      ld: 'this page carries SoftwareSourceCode JSON-LD',
      alt: 'this page in Traditional Chinese',
    },
  },

  lineage: {
    eyebrow: '06 · Lineage',
    title: 'Extracted from a show',
    p1: 'The core of open-audiovisual comes from <a href="https://cheyuwu.com/exhibition/the-last-input"><cite>The Last Input</cite></a> (Che-Yu Wu, 2026), a 49.4-channel spatial sound performance at the IRCAM residency × C-LAB in Taipei, where a pianist feeds a living digital world. Its timeline, chord semantics, many-to-many MIDI learn and OSC batching drove a real 14-scene show before they were generalized here. The rule since then: the framework only grows features a real show asked for.',
    p2: 'The mapping layer descends from <a href="http://libmapper.github.io/">libmapper</a>\'s research on signal namespaces. The sister project <a href="https://github.com/frank890417/WebToe">WebToe</a> is a node-based dataflow engine that imports TouchDesigner projects. WebToe is the engine, open-audiovisual is the show.',
    quote: 'Hydra gives you improvisation. cables gives you a platform. Tone gives you sound. <strong>open-audiovisual gives you a show, and the layer under it that nobody has to build again.</strong>',
    quoteCite: 'README',
    nextTitle: 'Next, from the roadmap',
    next: [
      'Record the full signal stream of a performance and replay it into any world',
      'npm packages, and a docs site built on the framework itself',
      'A WebGPU world adapter for particle and agent worlds',
      'An NDI gateway so browser output enters professional video pipelines',
      'Several machines sharing one signal space over WebRTC',
      'Agents that subscribe to signals and play alongside people',
    ],
    roadmapLink: 'Full roadmap',
  },

  // the "next step" blocks at the end of a page's main content (tools/site/next-step.mjs), on every page of the site
  next: {
    label: 'Next step',
    made: made.meta.ogDescription,   // the sentence /made-with/ already says about itself
    // The one course line at the end of the homepage, here and in zh.mjs. Empty either field and nothing is rendered.
    course: { label: 'The author’s online course on Hahow (taught in Chinese)', url: 'https://hahow.in/cr/creative-code?utm_source=openaudiovisual&utm_medium=site&utm_campaign=home' },
  },

  footer: {
    pages: 'Pages',
    homeLink: 'Home',
    examples: 'Examples',
    p5: 'p5.js in one line',
    changelog: 'Changelog',
    made: 'Made with',
    license: 'MIT license. Made by <a href="https://cheyuwu.com">Che-Yu Wu 吳哲宇</a>.',
    artworks: 'Examples 05 to 07 integrate artworks © Che-Yu Wu, all rights reserved.',
    machine: 'For machines',
  },
};
