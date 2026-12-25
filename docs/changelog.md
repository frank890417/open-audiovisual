# Changelog

What changed, newest first: what you can do now, and where the handbook explains it. **oav-p5**, the one line
for p5.js sketches ([p5.js in one line](p5.md)), has its own version: 🎹 → 🩺 shows it on any sketch that loads
it. **The framework and the site** are listed by day. Every entry links its commit; the whole history is the
[commit log](https://github.com/frank890417/open-audiovisual/commits/main).

## oav-p5

### 0.8.5

2026-11-06 · [a330b30](https://github.com/frank890417/open-audiovisual/commit/a330b30)

- **The controllers imported from QLC+ work here too.** Plug in a BCF2000 or a nanoPAD2, or set `profile` to one of their ids, and `knob1`, `fader1` and `pad1` follow that device: its one file is fetched when it is needed. [profile](https://openaudiovisual.com/docs/reference/#option-profile)

### 0.8.4

2026-10-20 · [e9ad495](https://github.com/frank890417/open-audiovisual/commit/e9ad495)

- **🥁 opens the drums quiet.** 🥁 in the 🎹 panel, and the drums it brings back after a reload, show the grid with its play box
  unticked: nothing sounds until someone ticks it. A sketch that calls `startDrums()` itself still plays at once. [startDrums](https://openaudiovisual.com/docs/reference/#startDrums)

### 0.8.3

2026-10-20 · [8a9be83](https://github.com/frank890417/open-audiovisual/commit/8a9be83)

- **How many frames ago.** `lastKickFrameCount`, `lastSnareFrameCount`, `lastHatFrameCount`, `lastBeatFrameCount` and
  `lastNoteFrameCount` are the `frameCount` of the frame that saw the hit: `frameCount - lastKickFrameCount` is 0 in the
  frame where `kickIsDetected` is true, then 1, 2, 3 …, for a shape that lasts a fixed number of frames. [lastKickFrameCount](https://openaudiovisual.com/docs/reference/#lastKickFrameCount)

### 0.8.2

2026-10-20 · [b0ebbd7](https://github.com/frank890417/open-audiovisual/commit/b0ebbd7)

- **A hit as a value, like `mouseIsPressed`.** `kickIsDetected`, `snareIsDetected` and `hatIsDetected` are true in the one
  frame after a kick, a snare or a hat (the drum machine's, or the microphone's when no drums play). `lag()` takes `true` as 1,
  so `lag(kickIsDetected, 0, 0.3)` is a number that flashes to 1 and fades: an alpha, a size. [kickIsDetected](https://openaudiovisual.com/docs/reference/#kickIsDetected)
- **When the last one came.** `lastKickTs`, `lastSnareTs`, `lastHatTs`, `lastBeatTs` and `lastNoteTs` are on the `millis()`
  clock, so `millis() - lastKickTs` is how many ms ago; `-Infinity` until the first. [lastKickTs](https://openaudiovisual.com/docs/reference/#lastKickTs)

### 0.8.1

2026-10-20 · [096914f](https://github.com/frank890417/open-audiovisual/commit/096914f)

- **The 🎹 panel goes where you want it.** Two buttons on the panel: **Dock** cycles bottom → top → floating (drag a
  floating panel by its bar), **Size** cycles small → medium → large. This browser remembers both. With no `dock` option
  the panel now opens at the bottom, OpenProcessing included: at the top it covered the sketch. The 🎹 moves out of the
  panel's way only when they share an edge. [dock](https://openaudiovisual.com/docs/reference/#option-dock)
- **A reload brings back what you had on.** Cmd+Enter on OpenProcessing (or any reload of the same page) opens the panel
  again if it was open, and restarts drums you started from its 🥁 on the line and tempo you ended on. A sketch that
  starts its own drums keeps its own; close the panel or stop the drums and they stay off.
- **With the drums playing, a kick is one kick.** The microphone's kick, snare, hat and beat no longer reach the sketch
  while the drum machine plays: it mostly heard the drums out of the speakers, so `snareDetected` fired on kicks.
  `micLevel` and the three bands still follow the microphone. [kickDetected](https://openaudiovisual.com/docs/reference/#kickDetected)
- **OpenProcessing's console stays shut.** It opens over the sketch for every console line, so there oav-p5 no longer
  prints what it says on its own (the wiring, a hint that is on a card, "sound on"). An error in your code, a call made
  wrong and 🩺 still print; `debug` brings the rest back.

### 0.8.0

2026-10-16 · [9bdde95](https://github.com/frank890417/open-audiovisual/commit/9bdde95)

- **Note names wherever a note number goes.** `noteIsDown('C4')` is `noteIsDown(60)`, `midi.play('C#4', 0.8)` sends note 61,
  and the new `midi.isDown('Eb3')` asks a key by name. `C4`, `c#4`, `Db3`, `F♯2`, `C-1` (0) up to `G9` (127); C4 is 60
  (some software, Ableton and Yamaha among them, calls 60 "C3"). Strudel's lower-case spelling (`c4 e4 g4`) works. A name
  that is not one stops with a card saying how to write it. Numbers behave exactly as before, and `notePressed(note, velocity)`
  still gets a number. [Note names](p5.md#note-names)
- **Three converters:** `noteNumber('C4')` gives `60`, `noteName(61)` gives `'C#4'` (`{ flats: true }` for `'Db4'`,
  `{ octave: false }` for `'C#'`), `noteFreq('A4')` gives `440` Hz for a sketch that makes its own sound.
- Ready-made sketch: `p5/examples/note-names/` (example 24).

### 0.7.0

2026-10-15 · [89c05ac](https://github.com/frank890417/open-audiovisual/commit/89c05ac)

- **The grid and the line of rhythm are one thing.** Click a cell and the line is rewritten the way a person would write
  it (`bd*4`, `bd(3,8)`, `[~ sd]*2`); type in the line and the grid follows once you pause. A typo is marked red and the
  drums keep playing the last line that worked. ↶ or ⌘Z steps back, Copy gives you `startDrums("…", 120)`, and Open in
  Strudel takes the same rhythm to strudel.cc. [One line of rhythm](p5.md#one-line-of-rhythm)
- **`drawRhythm(x, y, w, h, 'circle')`:** the rhythm drawn on the canvas in three styles (`grid`, `circle`, `spiral`),
  turning with `drumPhase`, so a recording has it. [The rhythm on the canvas](p5.md#the-rhythm-on-the-canvas)
- **Values over time, like TouchDesigner's CHOPs:** `lag(micLevel, 0.03, 0.4)` (Lag CHOP, in TouchDesigner's seconds:
  about the time to follow 90%), `env('kick', 0.01, 0.3)` (Trigger), `speed()`, `spring()`, `trail()`, `slope()`,
  `count()`, one call each in `draw()`, nothing to declare; `scope(value, 'label')` plots a value in a corner (never
  recorded) and `drawTrail()` plots it on the canvas. New package `@openav/chop`.
- **With Strudel:** load the line in strudel.cc and the knobs, a phone and the microphone become Strudel's parameters;
  notes Strudel sends with `.midi('OAV Virtual MIDI')` reach `notePressed` at their timestamps (4.5 ms at most, measured),
  its clock leads the drum machine and `drumPhase`, and `link=<room>` carries notes and clock to another tab or computer.
  New page: [With Strudel](strudel.md).
- Ready-made sketches: `p5/examples/rhythm-visual/`, `p5/examples/lag/`, `p5/examples/with-strudel/`.

### 0.6.0

2026-10-15 · [5e75007](https://github.com/frank890417/open-audiovisual/commit/5e75007)

- **The drums keep time when the picture is heavy.** The drum machine is scheduled ahead on the audio clock: with a
  `draw()` that keeps the page busy 30 ms a frame, the kick-to-kick interval varies by 0.000 ms (0.5.0: 15 ms).
  In a background tab the drums keep playing and the bars keep counting. `?oav_drums=frame` brings back the 0.5
  drum machine. [Drum machine](p5.md#drum-machine)
- **One line of rhythm:** `startDrums("bd*4, [~ sd]*2, hh*8")`. The notation comes from TidalCycles and Strudel;
  OAV implements it independently, from the public documentation (`@openav/pattern`). A typo gets a card that says
  which word and why. [One line of rhythm](p5.md#one-line-of-rhythm)
- **The drum card** names its tracks in the browser's language, shows the bar number, and lights the word of the
  line that is playing.
- **`drumPhase` and `beatPhase`:** how far into the bar and into the beat, 0 to 1, continuous.
  `rotate(drumPhase * TWO_PI)` turns once a bar.
- Ready-made sketch: `p5/examples/rhythm/`.

### 0.5.0

2026-10-15 · [02aa19c](https://github.com/frank890417/open-audiovisual/commit/02aa19c)

- **Record a video with its sound:** `startRecording()`, `stopRecording()`, `recordingSaved(info)`. ⏺ and 📷 in the
  🎹 panel need no code. [Recording](p5.md#recording-a-video-with-its-sound)
- The canvas and every sound the line makes (`startSound()`, the drums, an open microphone, p5.sound 1.x) go into
  one file: MP4 where the browser can record it, WebM elsewhere. On a phone, the card's **Share** button saves it
  to the photo library.
- Every take is checked: no sound, WebM, an all-black video, a nearly empty file. The card says what happened and why.
- 📷 saves the canvas as a PNG.
- Ready-made sketch: `p5/examples/record/`.

### 0.4.0

2026-10-15 · [e629115](https://github.com/frank890417/open-audiovisual/commit/e629115)

- **Sound:** `startSound('piano')`. Every note from a keyboard, the 🎹 on screen or a phone is heard; 🔊 in the
  panel switches instruments. [Sound](p5.md#sound-what-is-played-is-heard)
- **A drum machine:** `startDrums()`, a 16-step grid with four tracks and five patterns. Each hit calls the
  microphone's own `kickDetected()`, `snareDetected()` and `hatDetected()`, so a microphone sketch follows the
  drums unchanged. [Drum machine](p5.md#drum-machine)
- **A timeline of bars:** `cue(5, 'bloom')` → `cueFired()`, `barStarted()`, `stepStarted()`.
  [Timeline](p5.md#timeline-bars-and-cues)
- **What went wrong, said on the page:** a card beside the 🎹, in the browser's language: what happened, why, what
  to press. [When something goes wrong](p5.md#when-something-goes-wrong)
- **🩺 Check-up:** 🩺 in the panel (or `OAVp5.check()`) puts the version, the microphone, MIDI, sound, drums and
  the wiring on one card to screenshot.
- `micLevel` follows how loud it sounds, with the room's own noise as 0; `micSensitivity()` sets how sensitive.
  A knob the sketch reads itself is no longer also wired to an OPC slider: one knob, one job.
- Ready-made sketches: `p5/examples/keys/`, `p5/examples/drums/`.

### 0.3.0

2026-10-15 · [d874044](https://github.com/frank890417/open-audiovisual/commit/d874044)

- **The microphone, in the same line:** `micLevel`, `bass` / `mid` / `treble`, `beatDetected()`. No p5.sound, p5
  1.x and 2.x. Nothing asks for the microphone until the sketch reads one of these names.
  [The microphone](p5.md#the-microphone)
- **In Hydra too:** load the same file with `loadScript()`, then `osc(10, 0.1, () => knob1 * 2).out()`.
  [In Hydra](p5.md#in-hydra)
- Ready-made sketch: `p5/examples/mic/`.

### 0.2.4

2026-10-14 · [d2572c3](https://github.com/frank890417/open-audiovisual/commit/d2572c3) · tag `p5-v0.2.4`

The first tagged version; it gathers 0.1 to 0.2.4 (from 2026-10-13).

- **Read a controller the way p5 reads the mouse:** `knob1` … `knob8`, `fader1` …, `pad1` …, `notePressed()`.
  A MIDI controller, the controller on screen (🎹) and a phone all come in as the same MIDI.
  [Read it like the mouse](p5.md#read-it-like-the-mouse)
- **OpenProcessing:** OP Configurator variables follow the knobs, in the order they are declared.
  [With OP Configurator](p5.md#with-op-configurator)
- The handbook chapter, in English and Chinese. Tested on openprocessing.org with p5 2.3.4.
- Ready-made sketches: `p5/examples/particles/`, `p5/examples/opc/`.

## Framework and site

### 2026-12-26

- **0.15.0, and a tag a CDN will take.** A page pinned to this version gets the song, the microphone and the phone entries here and under 2026-12-25. The tag now holds the framework, `p5`, the examples and the handbook's sources without the website (about 12.5 MB): jsDelivr refuses a version over 50 MB, and 0.13.0 and 0.14.0 are over it. Those two tags are unchanged. The one-file starter is pinned to 0.15.0 now; a copy you saved earlier keeps its own version. [One file, no clone](getting-started.md#one-file-no-clone)
- **Take a p5 example with you.** Examples 16 to 26 have **Copy this sketch** and **Download as one file**, the other examples link to their source, and controller pages link to the p5 page and the handbook. [p5.js in one line](p5.md)
- **Controller and device pages answer what you searched for** in the title and the first paragraph. [Controllers](https://openaudiovisual.com/controllers/)
- **The reference loads faster.** The index is one line per name (about a tenth of its old size) and each package has its own page with the full text. Old links land on the new place. [Reference](https://openaudiovisual.com/docs/reference/)
- **A phone plays into TouchDesigner.** On the [Web MIDI controller](https://openaudiovisual.com/controllers/web-midi/#wm-phone) press **Use a phone** and scan the code: the phone gets the same panel, and what you play on it leaves the computer as MIDI through the IAC Driver or loopMIDI. Its keys and MIDI tabs work too. The phone, a second phone and the computer can share a control: the last move counts and every panel follows. SysEx is refused, the rate is limited, and notes end when the phone leaves. Tried between two browser tabs with a stand-in MIDI port; a real phone into a running TouchDesigner is still to be tried. [Phone to TouchDesigner](remote.md#phone-to-touchdesigner)

### 2026-12-25

- **A song the picture is on time with.** `modules: { song: 'music.mp3' }` reads the file before the show starts (tempo, beats, hits, loudness) and runs the timeline on the seconds the audience hears. A dropped second, a pause, a jump or Bluetooth's delay no longer pulls the picture off the music. `lead` allows for a late projector. [A song you already have](inputs.md#a-song-you-already-have), [example 32](https://openaudiovisual.com/examples/32-song-on-time/)
- **The microphone's kick fades in the same time at every frame rate.** Its envelope took 633 ms to fall at 30 fps and 132 ms at 144; now it takes 306 to 333 ms from 24 to 144 fps. At 60 fps nothing changed, and faster screens find the same hits as before; below 60 fps more kicks are found. [Microphone](inputs.md#microphone)
- **`hits: 'rise'` hears kicks over a bass.** On a synthesized loop with a held bass at 128 bpm and 60 fps, the default finds 9 of 41 kicks; `'rise'` finds them all, with about 10 extra. It is off unless you ask. [Microphone](inputs.md#microphone)
- **A knock is not the show's own piano.** `audio: { knock: true }` publishes `audio/knock` for a hit in the room that the show did not make; `own(node)` tells it what is yours. `Together` turns knocks into how many people, not how many times. [A knock on the table](inputs.md#a-knock-on-the-table)
- **Every controller page starts with your sketch.** Right under the faceplate there is a whole p5.js sketch for that device, with names that device really moves: copy it and run it. After you play something, a row offers the same sketch as a copy or as one file, and on a phone sends it to your computer. Everything that was on the page is still there. [Arturia MiniLab 3](https://openaudiovisual.com/controllers/arturia-minilab3/#p5-start)
- **The one-file starter tells you what went wrong.** When a file does not load, `show.html` tries once more by itself, then shows which address failed, where it used to stay blank. It is pinned to 0.14.0 now, and a copy you saved earlier keeps its own version. [One file, no clone](getting-started.md#one-file-no-clone)
- **Where it came from.** Reading [audiorective](https://github.com/rytho-ai/audiorective) (MIT): the ideas of a heard clock and of reading the song first are theirs, the code is ours. What we took, what we left and why, and what comes next: [the study](https://github.com/frank890417/open-audiovisual/blob/main/docs/evolve/2026-12-25-audiorective.md) (in Chinese).

### 2026-12-24

- **What you play on a controller reaches TouchDesigner: 0.14.0.** A page pinned to this version gets everything under 2026-12-01 below: `<oav-controller>` with `midi-out="virtual"` or `midi-out="ask"`, Release all, the `sent` event, and nine new names in `@openav/midi`. Nothing was renamed or removed. [MIDI controllers & embedding](https://openaudiovisual.com/docs/controllers/)
- **Two things to know when you move from 0.13.0.** With `midi-out="ask"`, the button now opens the first virtual cable (IAC Driver, loopMIDI) by itself, where before it waited for a choice in the port menu; the menu is still there. Changing or closing the output now sends one note-off for every note that went out through it since the last Release all. A show pinned to an older version is not touched.
- **The M-VAVE SMC-Mixer is confirmed on the unit, all 59 controls.** jcguevarap turned encoders 2 to 8 on the verification page and sent the report as [#10](https://github.com/frank890417/open-audiovisual/pull/10), merged. [M-VAVE SMC-Mixer](https://openaudiovisual.com/controllers/m-vave-smc-mixer/)
- **Controller pages say how to plug the unit in.** The connector, the power, the maker's own words about drivers and a link to where they were read, for the units whose maker publishes them; what could not be read says so. The PMJ 9 Faders Controller is drawn as it is: one row of nine faders. [AKAI LPD8](https://openaudiovisual.com/controllers/akai-lpd8/#connect)
- **What a phone does not do, written down.** What you play on a phone's MIDI tab does not leave the computer as MIDI, so it does not reach TouchDesigner that way. The Phones chapter says why, and that mapping it to params and sending OSC is the way open today (not tried end to end yet). [Phones](https://openaudiovisual.com/docs/phones/)

### 2026-12-01

- **No controller? The browser is one.** [The Web MIDI controller](https://openaudiovisual.com/controllers/web-midi/) is a page of faders, knobs, an XY pad and eight pads that send real MIDI through a virtual cable (the IAC Driver on a Mac, loopMIDI on Windows) into TouchDesigner, Ableton or Resolume. Every move shows what was sent and the channel name TouchDesigner's MIDI In CHOP shows for it (`ch1ctrl20`, `ch1n36`, measured on TouchDesigner 2025.33230). The numbers can be changed on the page or in its link (`?ch=1&cc=20,21,22,23&xy=74,71&note=36`). [Web MIDI controller](https://openaudiovisual.com/controllers/web-midi/)
- **Every controller page plays into TouchDesigner.** Under each faceplate, **Send MIDI** (off until pressed) sends what you play there through the IAC Driver or loopMIDI with the real unit's channels and numbers, so a mapping made with the page still works when the unit is plugged in. It picks a virtual cable by itself, never a hardware port; the channel can stay the unit's or move to one; **Release all** ends the notes the page sent and nothing else; and the MIDI table has a TouchDesigner column with the channel name of every control. [AKAI LPD8](https://openaudiovisual.com/controllers/akai-lpd8/#send-midi)
- **The same in an embed.** `<oav-controller midi-out="ask">` picks the first virtual cable after its click, `midi-out="virtual"` opens it at once, and the iframe takes `?out=ask`, `?out=virtual` or `?out=iac`; with an output the toolbar has a port menu and Release all, the readout ends with the TouchDesigner name, and a `sent` event `{ bytes, message, port, td }` follows every message that left. New in `@openav/midi`: `setOutputChannel()`, `releaseSent()`, `tdChannel()`, `tdMap()`, `virtualPort()`, `isVirtualPort()`, `VIRTUAL_PORTS`, `rechannel()` and `SentNotes`. [MIDI controllers & embedding](https://openaudiovisual.com/docs/controllers/)
- **The iframe embed loads the element of the day.** Its `import '…/element.js'` had no `from`, so the release stamp never reached it and it kept loading the element of an old stamp; the stamp now covers an `import` of that form too.

### 2026-11-25

- **Projector and LED alignment: 0.13.0.** A new package, `@openav/align`, the alignment module art-align made public. A wall of several outputs, two projectors with a blend band, an LED band folded into two 4K ports, a room corner on a splitter, is written once as one layout file (`open-audiovisual/align@1`), and three things read only the table of tiles `computeMapping()` makes of it: the test patterns (`drawPattern`: cells, grid, edges, crosshair, three kinds of bars, each tile clipped to its place and drawn in art pixels), the vendor's 1:1 chart of each output (`drawChart`: the splitter's cuts, every block's first and last pixel, masks, which side is up) and the work's output (`createBlitter`, and `createWarpRenderer` through a calibration; three.js is passed in, never imported). A pattern that is right on the wall means the work is right on the wall. `node tools/check-align-layout.mjs` reads a layout the way the venue needs it. Files written for art-align (`art-align/v1`, `art-align-cal/v1`) load unchanged, and the documented names kept their names. 0.13.0 also carries `@openav/tile` (below) and the output bridge. [Projector and LED alignment](https://openaudiovisual.com/docs/align/)
- **A calibration by hand on the venue day.** Per projector, four corners, a 2-9 point mesh, feathered edges, a gain and masks (`open-audiovisual/align-calibration@1`), edited in the align mode (`createAlignUI`: drag the handles or nudge 1 px, C corners, G mesh, E feather, K masks, P the next picture; English, or Chinese) and kept by `createCalStore` a second after every change, with 20 backups in the browser; an identification screen (`drawIdent`) says which surface is which on arrival. [Calibrate by hand on the venue day](https://openaudiovisual.com/docs/align/#align-calibrate-by-hand-on-the-venue-day)
- **The Gray-code frames, and only those.** For camera-in-the-loop alignment the package has the pattern generator: channel-separated Gray code (`graySequence`, `drawGrayFrame`, `channelPlan`: each projector in its own colour channel, one photo per frame measures three, drawn in output pixels, never warped) and the bits → coordinate arithmetic, tested for every coordinate of a 1920 × 1200 projector. Capturing the camera, decoding photos, the camera ↔ projector correspondence, solving a mesh and a measured blend are not built; the chapter lists them as the roadmap. [What is not built yet](https://openaudiovisual.com/docs/align/#align-what-is-not-built-yet)
- **An align calibration in an output window.** When a tile fills its output, an align zone's four corners and an `@openav/output` room are one homography: `zoneToRoom()` and `roomToZone()` convert one into the other, checked against output's own `pinnedBox()` for every turn and flip, and list what the other side cannot carry. `createOutputs(show, { align: outputsFromAlign(layout) })` declares the layout's projectors as output windows, and its Import layout then takes the align mode's file too. Without `align` nothing in `@openav/output` changed. A mesh, a feather or a mask in an output window needs WebGL: that is the next step, not done. [Output, tile and align](https://openaudiovisual.com/docs/align/#align-output-tile-and-align)
- **Example 31, Align.** Two projectors with a blend band on one screen: a world of light bands goes out through `createWarpRenderer` (three.js 0.170.0 from jsDelivr), the align mode drags corners, a mesh, feathers and masks over the desktop preview, the picture list switches to the patterns and the identification screen, Gray code steps through the frames, Chart shows the vendor charts, and the calibration is saved, exported and loaded. `?layout=` picks one of the five example layouts, all invented. [Align](https://openaudiovisual.com/examples/31-align/)
- **Every name of `@openav/align` in the API reference.** 66 names in 64 entries (`CONTRACT` and `CAL_CONTRACT` are aliases), each pure one with an example that runs. `normalizeLayout` is now in two packages, so surface's is [#surface-normalizeLayout](https://openaudiovisual.com/docs/reference/#surface-normalizeLayout) and align's `#align-normalizeLayout`; `validateLayout` is in three (`#align-validateLayout`). [computeMapping](https://openaudiovisual.com/docs/reference/#computeMapping)
- **The search dialog answers sooner.** Its index outgrew its 800 KiB budget with this chapter (840 KiB gzipped in one file). The body text a record is also found by, the lowest match and four fifths of the bytes, moved to `assets/search/text.json`: the dialog's first fetch is now `index.json` alone, names, keywords and summaries, 166 KiB gzipped, and the text is fetched right after and folded in when it lands. Nothing was cut.
- **Checked in headless Chromium, never on a projector.** Example 31 with each layout, a dragged corner changing the rendered warp, the calibration after a reload, the Gray-code frames, the panel in Chinese; every example of the 66 entries. No real projector, LED processor, splitter, desktop of several physical outputs or camera has seen any of it, and the WebGL warp has run only on the browser's software renderer.
- **Several screens on a table, one canvas.** A new package, `@openav/tile`, from frank890417's [#3](https://github.com/frank890417/open-audiovisual/pull/3), merged. Phones, tablets and laptops lying flat, of any size, turned any way, partly on top of each other, each show a page of small ArUco markers; one photo from above, taken on the camera page `packages/tile/?room=<name>`, finds them, and from then on every screen draws only its own piece of one shared canvas. A dot that leaves one screen comes out of the next one where it really is, at the same size. Nothing is streamed: every screen computes its frame from one clock, kept with the relay's own pong time (the quickest round trip of the last minute), and one seed. `joinTile()` joins a room, `tileWorld()` wraps any world and adds the param `tileMarkers`, `tileView()` gives the piece to draw for a 2D canvas, p5 or CSS, and `solveLayout()` turns marker corners into `layout.json` (a normalized DLT per screen, a similarity per screen on one plane, refined together; fewer than 4 markers is reported, never thrown). The relay is unchanged and no other package changed. Tile ships in framework 0.13.0 (above), which is not tagged yet: a page pinned to v0.12.0 does not have it. [Several screens, one canvas](https://openaudiovisual.com/docs/tile/)
- **OpenCV.js on the camera page only.** The markers are found by OpenCV.js 4.12.0's ArUco detector (`@techstark/opencv-js@4.12.0-release.1` from jsDelivr, pinned, about 3 MB over the wire), loaded when the first photo comes in. The screens never load it: their marker bits are drawn out of that build into `packages/tile/dict.js`, credited in NOTICE (Apache-2.0), and a test walks every package entry and example to check that only the camera page can reach it. `packages/tile/?demo=1` runs the detection and the solve on a synthetic photo with no hardware.
- **Example 30, Tile dot.** One dot and its sparks across every screen of a room, every position a function of the shared time and the seed; without `?room=` it is one screen with the console. On a phone the site's "send this page" bar stays off a tiled screen. [Tile dot](https://openaudiovisual.com/examples/30-tile-dot/)
- **Every name of `@openav/tile` in the API reference.** 46 entries, with an example that runs for each pure one. Its `validateLayout` shares a name with `@openav/surface`'s, so both are qualified now: surface's is [#surface-validateLayout](https://openaudiovisual.com/docs/reference/#surface-validateLayout), tile's `#tile-validateLayout`. [solveLayout](https://openaudiovisual.com/docs/reference/#solveLayout)
- **Checked in headless Chromium, never on a real table.** Example 30 alone, the camera page's demo (three synthetic screens within 0.2°, 0.5 % and 2 px of the truth) and a live room of three tile pages the size of a laptop, a tablet and a phone over `node serve.js` (every tile within 1 mm of where it lies, clocks within 1 ms, timelines on the shared clock). No phone, tablet or laptop has lain on a real table under a real photo yet, and fullscreen and the wake lock have not been tried on an iPhone or an Android phone.
- **The stage on a projector: 0.12.0.** A new package, `@openav/output`. `createOutputs(show, { outputs, aspect })` declares a show's outputs at load and `outputs.open('main')`, from a click, opens an output window: black, no console, the cursor gone after two seconds, F for fullscreen, and on a computer with several screens a list of them to go fullscreen on (the Window Management API, asked only from a click in that window). By default the window mirrors the stage's canvas (one render, the same frames, at the canvas's own size); `{ mode: 'page' }` opens the same page again at its clean address, following this page's clock and held values. [Projection and video out](https://openaudiovisual.com/docs/output/)
- **Corner-pin, and a layout that survives the venue.** E in the output window shows four handles: drag them onto the screen's corners (or 1 to 4 and the arrows) and the picture bends to fit, one CSS `matrix3d` homography (`cornerPin()`, `toMatrix3d()`), with H and V to flip for rear projection, O to turn 90°, [ ] for a black border, a soft edge, and G for a test pattern bent the same way. It is saved per output name in the browser, and **Export layout** / **Import layout** carry it as a file (`open-audiovisual/output@1`). [Corner pin](https://openaudiovisual.com/docs/output/#output-corner-pin)
- **Blackout and brightness are params, and one canvas can feed two projectors.** Each output has `output/<name>/blackout` and `output/<name>/brightness`, so the console, a MIDI fader and the timeline reach the projector; crops (`{ x, y, w, h }`) split one 32:9 stage over two 16:9 projectors (no edge blending). [Two projectors from one canvas](https://openaudiovisual.com/docs/output/#output-two-projectors-from-one-canvas)
- **A clean address for every show.** Any `createShow()` page at `?output` shows the stage alone on black with the saved corners, no desk, piano, hints or guide; `&follow=oav-output` (and `&via=relay` across browsers) makes it follow the show page, `&play` starts its timeline. That is the address for a kiosk browser, OBS's Browser Source and TouchDesigner's Web Render TOP, and the chapter has the three recipes with the venue checklist. The OBS and TouchDesigner steps are written from their documentation and the installed apps' own labels and are marked to be confirmed: they have not been run in either app, nor on a real projector. [The clean address](https://openaudiovisual.com/docs/output/#output-the-clean-address)
- **Example 29, Projector output.** A world of rings in its canvas's own shape, an Open output window button, the edit mode and the test pattern, a fade to black at the end of the timeline, `?pair` for two projectors. [Projector output](https://openaudiovisual.com/examples/29-projector-output/)
- **A value set by hand stays set: 0.11.0.** One rule now decides who wins when several writers touch one param or one engine value, and every writer in the framework follows it: the last deliberate change wins, and a repetition is not a change. A hand (the console's slider, `params.override()`, the new `params.hold()` and `sound.set()`, ✕) holds the value until it is released or a source really moves. A source that sends the same reading again (the relay refreshes every phone control once a second), a smoothed route's glide and the push of `sound/*` into the sound engine can no longer undo it. `sound.update()` hands the engine a value when it changed, not every value every frame (an installation counted 181 writes of an unchanged volume in 3 seconds), and a trim writes only when its sum moves. `params.holder(key)` says who holds a param, and so does the Params panel: a name held by a hand is yellow with ✋, one held by a route blue with ⇄, the source in its tooltip. [Who holds a value](https://openaudiovisual.com/docs/mapping/#mapping-who-holds-a-value)
- **Upgrading to 0.11.0.** What a work can see differently: a custom sound engine (`modules.sound: { engine }`) gets `set(key, value)` when a value changes, and every value once after `enable()` and after an instrument change, instead of every frame, so a value written into the engine stays until its param moves. After ✕, a slider or `params.override()`, a route takes its param again only when its source changes by more than 0.1% of its window: the same reading sent again no longer takes it back. A route added while a hand holds its param (learned, imported, loaded) takes it from its second reading on. A glide stops for any other write, the very number it is passing included. Without a hand in the way the values are the same as before, frame for frame. A work leaned on the old way if its engine's `set()` has to run every frame, if it counts on a phone, OSC or relay re-send to put a param back after ✕, or if its code overrides a param at start and expects a route's first reading to replace that. One line brings 0.10.0 back exactly, with a deprecation warning: `createShow({ writes: 'legacy' })` (or `writes: 'legacy'` on `new Mapper()` and `new Sound()`). Nothing was removed or renamed. New: `params.hold()`, `params.holder()`, `sound.set()`, `sound.release()` and the `writes` option. [The 0.10.0 rule](https://openaudiovisual.com/docs/mapping/#mapping-the-0-10-0-rule)
- **Fixed, from a review on 2026-11-15.** `new Timeline({ anchor: 0 })`, an epoch of 0 ms, was taken as no anchor. A `cut` function that threw in `SyncLeader` stopped the rest of every frame (segment modules, the mapper, the stage); now the frame goes out without a cut and the error is logged once. `SyncLeader.status().followers` only grew, so a reloaded follower page counted twice: a follower now says it is still there every 2 s (`aliveEvery`) and says goodbye on `close()`, and the leader forgets one it has not heard for 6 s (`forgetAfter`). A follower of 0.10.0 says neither, and is counted as before.
- **On a phone: send the page to your computer, and find a controller first.** The homepage, /p5/, the example pages, /controllers/ and every controller page show one small bar on a narrow touch screen, "Send this page to your computer": it opens the phone's share sheet, or copies the link where there is none; × hides it for the rest of the visit, and a press is counted as `oav_send_to_desktop` (share or copy). [/controllers/](https://openaudiovisual.com/controllers/) starts with a search box and a manufacturer filter over every controller page, and on a phone draws a faceplate only when it comes near the screen (the HTML is the same). The on-screen controllers already answered a finger (pointer events): checked with a touch screen.
- **A page for every oav-p5 name.** Each of the 174 names of `oav-p5.js` (its variables, functions, events, `OAVp5.*` members and loading options) has its own page, `/docs/reference/<name>/` (`micLevel` is [/docs/reference/mic-level/](https://openaudiovisual.com/docs/reference/mic-level/)), with its whole entry, every example running live as before, related names as links, the examples whose sketch uses it, and its own title and description. The [API reference](https://openaudiovisual.com/docs/reference/) stays the index of every name, with its search: an oav-p5 name there is a short card (signature and summary) whose heading links its page, and every `#name` link still lands on that card. The package exports keep their full entries on the index. The cheat sheet, /p5/ and the site search link the name pages.
- **A page for every chapter of the handbook.** Each of the 21 chapters has its own address, `/docs/<chapter>/` (the p5 chapter's is [/p5/](https://openaudiovisual.com/p5/), which already carried it), with its own title, a description taken from its first paragraph, the previous and next chapter, and the same contents and copy buttons as before. [/docs/](https://openaudiovisual.com/docs/) is now the contents: every chapter with its first sentence and its sections. Every link into the one-page handbook (`/docs/#mapping-curves`) still lands on its heading: the site's own pages link the chapter pages directly, and a short script on /docs/ forwards an old link from anywhere else.
- **Every device on one page, and a page for each fixture.** [/devices/](https://openaudiovisual.com/devices/) lists the whole collection by kind, 127 devices, with a filter by kind and manufacturer and a search over names and aliases that needs no request; every row links its page, and the controllers keep their own addresses. Each of the 49 DMX fixtures has a page: every mode's channel table, a virtual fixture whose sliders go through the real patch and colour split and show the bytes channel by channel, code that patches it from `device('<id>')` and prints the bytes the page says, and the fixture file. Twenty-two other devices (the AG06, the MX Brio, the Dante Virtual Soundcard, the Leap Motion Controller 2, WLED, the ENTTEC DMX USB Pro and the 16 parts of the electronics library) have one too: the facts with their sources, setup, known problems, code, and the record, a part's JSON or an out-bridge config to take. A camera or an audio input can be looked for and opened from its page, only when a button is pressed. A device gets a page when it offers two of these three: something to try, code, a file; the Brother QL-810W has only its record and stays a row. [Devices](https://openaudiovisual.com/devices/)
- **Forty-two DMX fixtures from the Open Fixture Library.** LED pars and bars, small moving heads, washes and spots, two strobes, no smoke machines, from Chauvet DJ, ADJ, Eurolite, Showtec, Stairville, Cameo, Varytec and others, converted at OFL commit 849343f6 (MIT, credited on each page) and all unverified. The importer now refuses a fixture the engine would get wrong on a real light (an upside-down dimmer, a channel a property cannot reach, a mode that stays dark or shut at rest, no manual to check against), as well as matrix and switching channels; colour and gobo wheel slots keep their names. They load one at a time: `loadImportedFixture(id)` or `device(id)`. [SlimPAR T12 BT](https://openaudiovisual.com/fixtures/chauvet-dj-slimpar-t12-bt/)
- **One collection of show devices, one way in.** A new package, `@openav/devices`: every MIDI controller profile (the hand-written ones and the ones imported from QLC+), every DMX fixture and every part of the electronics library, plus hand-written records for the Yamaha AG06, the Logitech MX Brio, the Dante Virtual Soundcard, the Leap Motion Controller 2, WLED, the ENTTEC DMX USB Pro and the Brother QL-810W, under one record format (`open-audiovisual/device@1`, with a schema) in which every fact cites the manufacturer page it was read from. Nothing is copied: each record is read off the profile, fixture or part it describes, and listing loads no profile. `devices({ kind, q })` searches by name, alias, maker or id; `device(id)` hands one over ready for its package: a controller's routes, a fixture that patches itself, a camera or audio input found by name and opened only when you ask. None of the new records is verified on a unit yet. [Devices](https://openaudiovisual.com/docs/devices/)
- **A next step at the end of the pages people land on.** Each device page ends with that controller in a p5.js sketch, `window.OAV_P5 = { profile: '<id>', panel: 'open' }`, the loader line and a sketch, with a Copy button, a link to the p5.js page and one example for what the device has (keys: 16, pads: 18, knobs and faders: 09). The cheat sheet and the API reference end with the examples whose code uses each group of names, read from the examples themselves, and Made with. An example's guide card names the next example on its route, or the next route at the end of one, and example 15 lists its chapter. The homepage ends with Made with. [AKAI LPD8](https://openaudiovisual.com/controllers/akai-lpd8/#next-step)
- **What visitors do on the site, counted.** Besides page views, the site's own pages now send eight Google Analytics events: a copy (the loader line, other code, an import map), a link off the site (GitHub, a maker's manual, a work, OpenProcessing), the first move on an on-screen controller, a QLC+, Mixxx or JSON download, the first click or key in an example, a next-step link, a search and the language switch. Each param is a short word or an id: never what was copied or typed, never a link's path or query. The script, `assets/track.js`, runs only on openaudiovisual.com, and `p5/oav-p5.js`, `packages/` and `embed/` do not load it, so a page built with the framework sends nothing new. [The site's own pages](https://openaudiovisual.com/docs/controllers/#controllers-the-site-s-own-pages)
- **DMX lighting from a page: 0.10.0.** A new package, `@openav/dmx`: fixture profiles (`open-audiovisual/fixture@1`, eight generic ones and a schema, and `tools/import-ofl.mjs` to convert a fixture from the Open Fixture Library), a patch that turns dimmer, colour, pan and tilt into each light's bytes, and an engine that renders every light at any moment as a function of time: scenes, cues with fades, chases on beats, effects, live values, submasters, master and blackout. It writes the bytes of Art-Net, sACN (E1.31) and the Enttec DMX USB Pro. `dmxTransport()` sends them to memory, through the out-bridge or by Web Serial, `dmxParams()` lets MIDI, the timeline and the microphone drive the lights like any param, and `mountDmxMonitor()` shows the rig with no hardware. The handbook has a new chapter for it: the three ways out of the computer, which universe is which, fixtures and the patch, the looks, driving lights from sound and a controller, safety, and a check with TouchDesigner. [DMX lighting](https://openaudiovisual.com/docs/dmx/)
- **No light flashes more than 3 times a second.** The cap is held per fixture, in two layers. The engine slows the effects and chases that flash one light until they add up to 3 Hz there (`state(t).slowed` says which). Every `dmxTransport()` then puts each frame through a flash guard that holds what each fixture really emits, live values included: a kick drum on a dimmer at 180 bpm sixteenths, 12 flashes a second, leaves as 3. Blackout is never held back. Switching the guard off takes `{ flashGuard: false }`, and the monitor then shows FLASH GUARD OFF. [Safety](https://openaudiovisual.com/docs/dmx/#dmx-safety)
- **Three DMX sinks in the out-bridge.** `artnet` (unicast to the node by default, as Art-Net 4 asks), `sacn` (multicast or unicast, a priority, "stream terminated" on a clean stop) and `enttec` (an Enttec DMX USB Pro on a serial device): 40 frames a second while values change, a keep-alive each second, safe values when the page goes away (`"hold"` keeps a moving head where it points). Each holds every channel to 3 flashes a second, on by default; `"flashGuard": false` or an `exempt` list on the route for a head's pan and tilt, which a per-channel guard would otherwise make step.
- **Example 28, DMX lights.** One world draws a stage and drives 8 pars and 2 moving heads from the same params, with the monitor under it, on a simulated rig unless you ask for the bridge or an Enttec. [DMX lights](https://openaudiovisual.com/examples/28-dmx-lights/)
- **Fixed in `@openav/out`.** The page's heartbeat was skipped while values were queued, so a light that kept changing was put back on its safe value after half a second. The bridge read only the first 1024 items of a batch (now 4096). `install.sh` did not copy the DMX encoders, so an installed bridge with a DMX route did not start.
- **Not tested on real hardware.** No real fixture, Art-Net node, sACN receiver or Enttec interface has received any of this yet. The bytes follow the published layouts, and the tests decode every packet on this machine.
- **The first check on a unit from outside the project: the M-VAVE SMC-Mixer.** jcguevarap went through the verification page with one (firmware V012) and reported it in [#7](https://github.com/frank890417/open-audiovisual/issues/7). Every fader, strip button, transport button and arrow sent what the QLC+ profile lists, and the encoders count relative with a sign bit (1 one way, 65 the other), where the file had encoder 1 as absolute and encoders 2–8 as buttons. All eight are relative encoders now, and 52 of the 59 controls are marked checked on hardware, with that run in the file's `verifications`. Encoders 2–8 stay unverified until a run turns them. The file moved from `profiles/imported/` to `profiles/`, so a new import from QLC+ cannot undo the correction. [M-VAVE SMC-Mixer](https://openaudiovisual.com/controllers/m-vave-smc-mixer/)
- **The SMC-Mixer looks like the unit and lights up.** jcguevarap's [#9](https://github.com/frank890417/open-audiovisual/pull/9), merged: the faceplate is drawn from the unit (the encoders, the M, S, R and □ rows, the faders, the bottom row of 11, and BT and SHIFT, which send nothing), the labels are the manual's (□ is Select, II is Stop, « and » are Bank − and +), and 37 buttons have LED feedback, the four strip rows and Play, Stop, Record, Rewind and Forward: a Note On on the button's own note, 127 on and 0 off. The QLC+ file carries all 37, the Mixxx mapping the 13 it gives a job. The lights are his report from his unit, logged with his MIDI-monitor sitting of 2026-11-23 in the file's `verifications`; this project has not seen them. The marks stay the verification page's: 52 of 59, with encoders 2–8 unconfirmed until a run on the page turns them. A device page says "layout generated" only when nobody drew the layout, so a file from QLC+ with a drawn faceplate keeps its licence line without that note. [M-VAVE SMC-Mixer](https://openaudiovisual.com/controllers/m-vave-smc-mixer/)
- **The site's generators run on Windows.** There `node tools/build-home.mjs`, `node tools/build-docs.mjs` and `tools/export-controller.mjs` exited 0 having written nothing: their "was I run directly" check compared a file URL with a Windows path. Every command in `tools/` now asks one function, `isMain()` in `tools/site/is-main.mjs`, which also copes with a space in a folder's name and a symlinked checkout. Reported in [#8](https://github.com/frank890417/open-audiovisual/issues/8). The tests read Windows paths on macOS: nobody has run it on a Windows machine yet.
- **A Windows clone gets the same bytes.** A `.gitattributes` (`* text=auto eol=lf`, images, audio and fonts as binary) checks every text file out with LF line endings even where `core.autocrlf` is on: there the files came out CRLF and the tests that compare generated files byte for byte failed. jcguevarap suggested it in [#8](https://github.com/frank890417/open-audiovisual/issues/8). Nothing in the repository changed: every text file was LF already. Not tried on a Windows machine here yet.
- **The out-bridge's tests no longer depend on how busy the machine is.** `tests/out.test.js` had stopped a release at least four times: the bridge, the page and the test share one event loop, so a pause longer than the watchdog's `timeoutMs` let the watchdog look before a heartbeat already on its way was read. `startBridge()` now takes a `now` clock and its result has `tick()`, one look of the watchdog, so the tests move the bridge's time by hand (one test keeps the real clock and timer), and `OutClient` says how often it beats in `beatMs`. With the test process frozen at random for 0.3 to 1.5 s at a time, the old file failed 10 runs of 10 and the new one none. [startBridge](https://openaudiovisual.com/docs/reference/#out-startBridge)

### 2026-11-24

- **Hands, read the way a performer plays them.** `HandTracker` now names seven gestures per hand (fist, open, point, thumb up, thumb down, victory, I love you) and turns a pinch into an event: `hand/<side>/pinch-start` and `pinch-end`, only with the other three fingers out, so a fist is not a pinch. Each hand also gives its index fingertip, thumb to every fingertip, how open it is and its angle, and both hands their distance, midpoint and tilt. Every state starts once and ends once (two thresholds and an 80 ms hold). The numbers are the TouchDesigner `hand_features` module's, tuned on real hands. [Body and hands](https://openaudiovisual.com/docs/inputs/#inputs-body-and-hands)
- **See what the camera sees.** `hands.overlay(ctx, w, h, { video: true })` draws the camera picture, the skeleton, the pinch line and its value, the angle, the gesture and the distance between the hands. `hands.feed(result)` plays recorded or made-up hands through the same signals. Example 27, Hand gestures, shows all of it, with two simulated hands until the camera is on.
- **MediaPipe 1.2.3.** Hands and body load MediaPipe Tasks Vision 1.2.3 instead of 0.10.14: on the same frames it gave the same landmarks, gestures and body, in about the same time. `hand/<side>/pinch/index`, `pinch/middle` and `spread` keep their old values.

### 2026-11-15

- **The framework has a version, and an address that stays put: 0.9.0.** A page of your own imports one file, `packages/openav.js`, from an address with the version in it, and that address never changes. No clone, no build. [Pin a version](https://openaudiovisual.com/docs/quick-start/#quick-start-pin-a-version)
- **A show in one file.** Save `show.html`, serve the folder, open it: a World, a timeline, the console and the piano, from one `import`. [One file, no clone](https://openaudiovisual.com/docs/quick-start/#quick-start-one-file-no-clone)
- **Made with.** A page of the works, tools and classes that run on open-audiovisual, each added by the person who made it, with a badge and a form to add yours. [Made with](https://openaudiovisual.com/made-with/)
- **A page says what it runs on, and sends nothing to say it.** `createShow()` leaves `<meta name="generator" content="open-audiovisual 0.9.0">` in the page and `window.openav.version` on the show; `signature: false` leaves the tag out. [Telemetry](https://openaudiovisual.com/docs/controllers/#controllers-telemetry)
- **The curves panel.** `C` on the desk opens the whole show's automation as curves: the segments along the top, a cursor at now, the values you have overridden by hand and a way back for each. Click to seek. [The curves panel](https://openaudiovisual.com/docs/show-control/#show-control-the-curves-panel)
- **Several pages, one show.** One page leads and the others follow its clock, in one browser or across machines over the relay: `createShow({ sync: { role: 'leader', channel: 'hall' } })`. New package `@openav/sync`. [Several pages, one show](https://openaudiovisual.com/docs/show-control/#show-control-several-pages-one-show)
- **Curves written per segment.** Automation can be written against a segment of the score (`p` from 0 to 1 inside it), so a shorter cut moves every curve with it; automation saves and loads as JSON; a timeline can be anchored to the wall clock and reports its drift. [Lanes](https://openaudiovisual.com/docs/show-control/#show-control-lanes-curves-written-per-segment)
- **A knob that nudges, and one that waits.** A route can `trim` the timeline's value instead of replacing it, or `pickup` only once the knob reaches the value on screen, and `release` hands the param back. [Trim, pickup and release](https://openaudiovisual.com/docs/mapping/#mapping-trim-pickup-and-release)
- **Frames you drive yourself, keys you choose.** `createShow({ loop: 'manual' })` steps the show frame by frame (recording, tests, headless); `console: { keys }` moves the desk's letters off the piano's; `monitor: false` or `{ url }` chooses the backstage feed, which can now carry the work's own numbers.
- **`keepAwake()` on an iPad.** It asks for the wake lock again on the first tap, because Safari only grants it after a touch. Not yet checked on a real iPad.

### 2026-11-06

- **Imported controllers are recognised when plugged in.** The library fetches that one file and shows the device, after the shipped profiles have had their say. Port patterns are whole model names, so a near name stays unmatched. [Library](https://openaudiovisual.com/controllers/#imported)
- **The verification page checks the lights and keeps your place.** After the controls it lights every LED it can reach, then goes one at a time if something stayed dark, and a run comes back after a reload. [Verify](https://openaudiovisual.com/controllers/verify/)

### 2026-11-05

- **Check a controller with your own hands.** [Verify](https://openaudiovisual.com/controllers/verify/) lights one control at a time, compares what your unit
  sends with the file, and hands back the updated JSON with your name, date and firmware beside each result. Nothing but a real unit
  can mark a control as verified: a profile refuses `verified: true` without a hardware entry in its new `verifications` log.
- **SysEx, when you ask for it.** Seven controllers now list their mode switches, templates and LED messages as data, each with the page of the manual it comes from, and
  a device's page shows them with a Send button. `<oav-controller sysex>` adds a button that switches SysEx on, sets the unit up on every connect, and makes `setLedColor()` work. Nothing asks for the permission by itself. [Launchpad Pro MK3](https://openaudiovisual.com/controllers/novation-launchpad-pro-mk3/#sysex)
- **The same controller, in other software.** Each device page has a QLC+ input profile and a Mixxx mapping to download, and `tools/export-controller.mjs` writes them from any profile. [Launchpad Pro MK3](https://openaudiovisual.com/controllers/novation-launchpad-pro-mk3/#other-software)
- **28 more controllers, from QLC+.** Its input profiles (Apache-2.0) are converted with their source and commit in each file, with generated layouts and every control marked unverified until someone checks one. [Library](https://openaudiovisual.com/controllers/#imported)
- **Room in the format for more.** A profile can now carry `sysex` (mode switches, templates, LED colours, each message citing its source) and `palette`
  (the LED colour table), and [`profile.schema.json`](https://openaudiovisual.com/packages/midi/profile.schema.json) describes the format for software that does not run this package.

### 2026-10-15

- **MIDI controller library:** every controller has its own page with its full MIDI map, in English and Chinese.
  New: Novation Launchkey 25 and 37 MK4, Launchpad Pro MK3, DJ TechTools Midi Fighter Twister, AKAI APC40 mkII,
  and the teenage engineering OP-1 field (contributed by Miffy Chen, pull request #2). How to choose a controller,
  LED feedback, a request form. [Controllers](https://openaudiovisual.com/controllers/)
- **Examples:** fifteen examples in five routes, each with a guide card. New: 14 timeline and 15 p5.js in one
  line; 02 chord garden now grows The Last Input's L-system branches. [Examples](https://openaudiovisual.com/examples/)
- **New pages:** [/p5/](https://openaudiovisual.com/p5/) and [/check/](https://openaudiovisual.com/check/), what
  this device supports. The handbook says what each browser can do, and the homepage says so when a device has
  no Web MIDI.
- **Mapping and timeline:** mappings export, import and load from `?map=`. The timeline package has curves, loops,
  cues that fire and recording.
- **Phones:** the live examples take a phone remote over the public relay, with a QR code; in portrait the stage
  stays on top.
- **New packages:** `@openav/pattern` (one line of rhythm), `@openav/fab` (can it be 3D-printed: a check, and STL,
  OBJ, GLB, STEP files), `@openav/out` (page parameters to WLED lights, serial motor boards and OSC, with a
  watchdog). [Packages](packages.md)
- **For agents and search engines:** llms.txt in English and Chinese, one sitemap, and MCP tools for controller
  profiles: `list_controllers`, `read_profile`, `validate_profile`, `scaffold_profile`.
- A new README, and `tools/release.sh`: every change ships in one fixed order.
- **The site catches up with oav-p5**: this page (the changelog), "oav-p5 version · framework version" on the home page and the handbook headers, a fourth door on the home page ("I use p5.js / OpenProcessing"), the ready-made sketches listed on /p5/, and example paths in the handbook that you can click. The entry script (`/p5/oav-p5.js`) reaches every sketch about a minute after a release.
- **The site catches up with oav-p5, part two:** the ready-made p5 sketches are examples now, each with a guide card
  and a thumbnail: 16 keys with sound, 17 microphone, 18 drums and bars, 19 one line of rhythm, 20 rhythm you can see,
  21 record a video, 22 lag, 23 with Strudel ([Examples](https://openaudiovisual.com/examples/)). Three more questions
  on the home page (sound, drums and video; smoothing like a Lag CHOP; Strudel), a link from /p5/ to
  [With Strudel](strudel.md), and the quick start, troubleshooting, roadmap and README now say what oav-p5 does.
