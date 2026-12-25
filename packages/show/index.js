// @openav/show — createShow(): the one-call assembly factory.
//
// Before this existed, every example hand-wired ~40 lines of shell (signals,
// params, midi, keys, sound, console, monitor, loop) — and every new framework
// feature meant editing every example. Now the shell is DECLARED:
//
//   const show = await createShow({
//     world: myWorld,
//     timeline: { total, automation, scenes, loop, onCue },   // keyframes [t, value, curve?] · loop: true|'scene'|{from,to}
//     routes: [{ source: 'audio/kick/env', target: 'pump' }],
//     modules: { keys: { base: 48 }, sound: true, audio: 'mic', hands: true, pose: true, leap: true,
//                remote: { room: 'main' },     // phones/iPads become controllers (packages/remote); on a static host: the public relay, a random room, a QR code
//                midi: { controllers: { profile: 'arturia-minilab3' } } },  // on-screen MIDI controller (packages/midi)
//     // modules.song: 'music.mp3' — one song the show is on time with: it is read before it plays (beats, hits), the timeline runs
//     // on the seconds the audience hears, and song/* signals land on the frame. { url, map, at, lead, bpm, first, volume } (packages/audio)
//     artwork: { title: '3D Cylinder Earth', artist: 'Che-Yu Wu 吳哲宇', year: 2020 },
//     // a show with structure: segments as lengths, modules that perform them (packages/score)
//     score: { cuts: [{ id: 'full', segments: [{ id: 'dawn', dur: 20 }, …] }, { id: 'short', from: 'full', scale: 0.5 }],
//              modules: [{ id: 'dawn', enter, update, exit }] },        // ?cut=short in the URL picks a version
//   });
//
// One factory, so every work evolves together: add a module to the framework,
// declare it, and all shows have it. The side panel is generated layer-aligned
// (Layers → L1 Input → L2 Mapping → L3 Params → L4 Output → Signals), and
// artwork credits render automatically (artist demos stay strictly attributed).
//
// Who drives the frames, the backstage feed and the desk's keys are options too:
//     loop: 'manual',                      // no requestAnimationFrame: you call show.loop.step(dt) (record frame by frame, test, run headless)
//     monitor: false,                      // no backstage feed (or { url: 'wss://…', hz }: another relay address)
//     console: { keys: { reset: 'F6', perf: 'F7', fullscreen: 'F8', midi: 'F9' } },   // move the desk's R T F M off the piano's letters
//
// Several pages, one show (packages/sync): one page leads, the others follow its clock; a follower takes no input of its own.
//     sync: { role: 'leader' | 'follower', channel: 'hall' },            // same browser, same machine: a BroadcastChannel
//     sync: { role: 'follower', channel: 'hall', url: 'ws://leader.local:8080/relay' },   // another machine: the room relay (url: true = this page's /relay)
//     // extra: () => data that travels with the clock · state: (hello) => data for a page that joins late · follow: { jump, lostAfter, … }
//
// A clean output (packages/output): the same page at ?output (?output=front&crop=0,0,0.5,1&follow=oav-output …) shows the
// stage alone on black, no desk, no piano, no overlays, with that output's saved corners; &follow=<channel> makes it a
// sync follower of the show page, &play starts the timeline. The address to give a kiosk browser, OBS or TouchDesigner.
//
// createShow returns { signals, params, stage, timeline, mapper, midi, keys,
// sound, audio, song, hands, pose, leap, remote, score, director, sync, loop, monitor, console } — every part reachable, nothing
// hidden. It also sets window.openav for devtools (with a score: window.openav.show.goto('dusk'), .table(), …).

import { Signals, Params, Loop, VERSION, sign } from '../core/index.js?v=ec41e332f';
import { Midi } from '../midi/index.js?v=ec41e332f';
import { mountKeys } from '../keys/index.js?v=ec41e332f';
import { AudioAnalyzer, loadSong } from '../audio/index.js?v=ec41e332f';
import { ChordDetector } from '../chord/index.js?v=ec41e332f';
import { mountDrums } from '../drums/index.js?v=ec41e332f';
import { PoseTracker, HandTracker } from '../pose/index.js?v=ec41e332f';
import { Mapper, loadMapUrl } from '../mapping/index.js?v=ec41e332f';
import { Timeline } from '../timeline/index.js?v=ec41e332f';
import { Stage } from '../stage/index.js?v=ec41e332f';
import { mountConsole, resolveKeys, keyLabel } from '../console/index.js?v=ec41e332f';
import { MonitorFeed, snapshotOf } from '../monitor/index.js?v=ec41e332f';
import { track } from '../midi/telemetry.js?v=ec41e332f';
import { SHELL_CSS } from './layout.js?v=ec41e332f';
import { loopOptions, monitorOptions, songOptions, syncOptions, syncModules } from './options.js?v=ec41e332f';
import { writesMode } from '../core/src/writes.js?v=ec41e332f';
import { outputQuery } from '../output/url.js?v=ec41e332f';
import { adoptOverrides, PARAMS_EXTRA } from '../output/follow.js?v=ec41e332f';

export async function createShow({
  world = null,
  worlds = [],
  timeline: timelineIn = null,   // default { total: 120 }, or the length of modules.song
  routes = [],
  modules = {},
  artwork = null,
  hint = '',
  profile = null,
  map = null,              // a map file to load on start: a URL (same origin or https); default = ?map=<url> in the page address; false = ignore ?map= (docs/mapping.md)
  onFrame = null,          // (dt, show) per-frame hook — assembly-layer logic (envelopes…)
  mount = null,            // { stage, side } elements/selectors; omitted = generated layout
  telemetry = true,        // one anonymous oav_show_start hit per page (packages/midi/telemetry.js); false = none
  signature = true,        // <meta name="generator" content="open-audiovisual <version>"> in the page's head; sends nothing; false = no tag (packages/core)
  score: scoreCfg = null,  // { cuts, cut, modules, api, onStatus, onCue, maxStep, midi } — the show's structure (packages/score); ?cut=<id> picks the version
  loop: loopCfg = 'auto',  // 'auto' (requestAnimationFrame) · 'manual' (you call show.loop.step(dt)) · { clock, raf, maxDt, heartbeat } for new Loop() — packages/core
  monitor: monitorCfg = true,   // the backstage feed: true (this machine, :7457) · false (none) · { url, hz } — packages/monitor
  console: consoleOpts = null,  // options of the desk, mountConsole's: { keys: { reset: 'F6', … } | false, layers, signals, learnOrder } — packages/console
  sync: syncCfg = null,    // several pages, one show: { role: 'leader' | 'follower', channel, url?, input?, extra?, state?, follow? } — packages/sync
  writes = 'hold',         // who wins when a hand and a re-pusher touch one value: 'hold' (a hand holds until released) · 'legacy' (0.10.0) — docs/mapping.md#who-holds-a-value
} = {}) {
  // ?output: this page is a clean output (packages/output/url.js). Read first, because it changes what is built: no desk keys
  // (Space, T, R mean nothing on a projector), and with &follow=<channel> the page follows that leader's clock and held values
  const outQ = typeof location !== 'undefined' ? outputQuery(location.search) : null;
  let params = null;
  if (outQ) {
    consoleOpts = { ...(consoleOpts || {}), keys: false };
    if (outQ.follow) {
      const held = new Set(), adopt = (m) => { if (params) adoptOverrides(params, m?.extra?.[PARAMS_EXTRA], held); };
      syncCfg = { role: 'follower', channel: outQ.follow, url: outQ.via, follow: syncCfg?.follow, onFrame: adopt, onState: adopt };
    }
  }
  // options that are data are checked first: a typo must stop the show before it touches the page
  const writesOpt = writesMode(writes, 'createShow({ writes })');
  const loopOpts = loopOptions(loopCfg);
  const monitorOpts = monitorOptions(monitorCfg);
  const keyMap = resolveKeys(consoleOpts?.keys);
  const syncOpts = syncOptions(syncCfg);
  const songOpts = songOptions(modules.song);
  if (syncOpts) modules = syncModules(modules, syncOpts);      // a follower plays nothing of its own: no keyboard piano, MIDI, microphone, camera, phones
  track('oav_show_start', { oav_kind: 'show' }, { enabled: telemetry !== false });
  if (signature !== false) sign();
  // ---------- DOM shell (fix the layout once, every show is fixed) ----------
  if (!document.getElementById('openav-shell-css')) {
    const st = document.createElement('style');
    st.id = 'openav-shell-css';
    st.textContent = SHELL_CSS;
    document.head.appendChild(st);
  }
  const el = (x) => typeof x === 'string' ? document.querySelector(x) : x;
  let stageEl = mount?.stage ? el(mount.stage) : null;
  let sideEl = mount?.side ? el(mount.side) : null;
  if (!stageEl) { stageEl = document.createElement('div'); document.body.appendChild(stageEl); }
  if (!sideEl) { sideEl = document.createElement('div'); document.body.appendChild(sideEl); }
  stageEl.classList.add('oav-stage');
  sideEl.classList.add('oav-side');
  if (outQ) document.body.classList.add('oav-clean');               // the desk, the piano and the stage's overlays stay hidden (layout.js)
  const keysSlot = document.createElement('div');
  keysSlot.className = 'oav-keys-slot';
  const desk = document.createElement('div');
  desk.className = 'oav-desk';
  sideEl.append(keysSlot, desk);
  if (hint) {
    const h = document.createElement('div');
    h.className = 'oav-hint';
    h.innerHTML = hint;
    stageEl.appendChild(h);
  }
  if (artwork) {
    const c = document.createElement('div');
    c.className = 'oav-credit';
    c.innerHTML = `artwork © <b>${artwork.artist}</b>${artwork.year ? ' · ' + artwork.year : ''}` +
      `<br>${artwork.title ? '“' + artwork.title + '” · ' : ''}${artwork.note || 'integrated as a demo — all rights reserved for the artwork'}`;
    stageEl.appendChild(c);
    const meta = document.createElement('meta');
    meta.name = 'artwork';
    meta.content = `${artwork.title || ''} — ${artwork.artist}${artwork.year ? ', ' + artwork.year : ''}`;
    document.head.appendChild(meta);
  }

  // ---------- core ----------
  const signals = new Signals();
  params = new Params();
  const stage = new Stage({ container: stageEl, params, signals });
  stage.layer.classList.add('oav-world');                           // what a clean output keeps of the stage (with the credit)
  const allWorlds = world ? [world, ...worlds] : worlds;
  for (const w of allWorlds) stage.register(w);
  if (allWorlds.length) await stage.activate(allWorlds[0].name);

  // ---------- the score: structure as segment lengths, performed by segment modules (loaded only when declared) ----------
  let score = null, director = null, scoreMidi = null;
  if (scoreCfg) {
    const { Score, Director } = await import('../score/index.js?v=ec41e332f');
    const cutId = new URLSearchParams(location.search).get('cut') || scoreCfg.cut;
    const known = new Score({ cuts: scoreCfg.cuts, cut: scoreCfg.cut }).cuts.map((c) => c.id);
    if (cutId && !known.includes(cutId)) console.warn(`[score] ?cut=${cutId} is not a cut of this show (${known.join(', ')}); playing ${scoreCfg.cut || known[0]}`);
    score = new Score({ cuts: scoreCfg.cuts, cut: known.includes(cutId) ? cutId : scoreCfg.cut });
    director = new Director({
      score, modules: scoreCfg.modules || [], maxStep: scoreCfg.maxStep, onStatus: scoreCfg.onStatus,
      // the modules reach the show through `api`: yours (an object, or a function of the show), or the show itself
      api: () => (typeof scoreCfg.api === 'function' ? scoreCfg.api(show) : scoreCfg.api ?? show),
      onCue: (c) => { scoreMidi?.cue(c); scoreCfg.onCue?.(c); },
    });
  }
  // ---------- the song: read before the show starts, because the timeline's length and the first beat come from it ----------
  let song = null;
  if (songOpts) {
    const { url, ...rest } = songOpts;
    // a follower page and a frame-by-frame recording have the beats without the sound: another clock moves their timeline
    song = await loadSong(url, { silent: syncOpts?.role === 'follower' || !!loopOpts.manual, ...rest, signals });
  }
  // the song's own length, unless the show says; without a song, what it always was (a `timeline` with no total keeps Timeline's default)
  const timelineCfg = song ? { ...timelineIn, total: timelineIn?.total ?? song.at + song.duration } : timelineIn ?? { total: 120 };
  const timeline = new Timeline({ params, ...timelineCfg, score });
  if (director) {
    timeline.layer = (key, value, t) => director.param(key, value, t);                 // modules rewrite params; a performer's override still wins
    timeline.onSeek((t, kind) => (kind === 'reset' ? director.reset() : director.seek(t)));
    timeline.onSceneChange((i, scene, info) => scoreMidi?.segment({ index: i, id: scene?.id, cause: info?.cause }));
  }
  // base：時間軸「現在」的值（不含覆寫）。trim／pickup 疊在它上面、平滑從它起跳；沒接上時會退回參數的 def（G2）
  const mapper = new Mapper({ signals, params, profile: profile || allWorlds[0]?.name || 'show', base: () => timeline.state(), writes: writesOpt });
  const loaded = profile !== false && mapper.load();
  if (!loaded) {
    for (const r of routes) mapper.addRoute(r);
  } else {
    // merge: a saved profile keeps the user's edits, but newly DECLARED routes
    // must still arrive — otherwise code updates lose to yesterday's localStorage
    const have = new Set(mapper.routes.map(r => r.source + '→' + r.target));
    for (const r of routes) if (!have.has(r.source + '→' + r.target)) mapper.addRoute(r);
  }
  // several pages, one show: the leader broadcasts its clock every frame, a follower's timeline chases it (loaded only when declared)
  let sync = null;
  if (syncOpts) {
    const { createSync } = await import('../sync/index.js?v=ec41e332f');
    const { role, channel, url, input, ...rest } = syncOpts;
    sync = createSync({ role, channel, url, timeline, score, ...rest });
  }
  // profile: false = this show keeps no memory of its mapping: no 3 s save, and the mapper's own saves (learn, import, clear) go nowhere
  if (profile === false) mapper.save = () => {};
  else setInterval(() => mapper.save(), 3000);
  // ?map=<url>: an explicit wiring beats the remembered one. Async and failure-proof: the show starts
  // regardless, and a bad address or file is reported in the L2 · Mapping panel.
  if (map !== false && typeof location !== 'undefined') {
    const mapParam = map || new URLSearchParams(location.search).get('map');
    if (mapParam) loadMapUrl(mapper, mapParam);
  }

  // ---------- L1 modules ----------
  const midi = modules.midi === false ? null : new Midi({ signals });
  midi?.enable();
  // the score → MIDI out (off unless declared): segment changes and cues leave as notes / CCs so a DAW can follow the show
  if (scoreCfg?.midi && midi) {
    const { ScoreMidi } = await import('../midi/score-out.js?v=ec41e332f');
    scoreMidi = new ScoreMidi({ midi, ...(typeof scoreCfg.midi === 'object' ? scoreCfg.midi : {}) });
  }
  // on-screen MIDI controllers: plug a known device in and it appears on screen and moves; no device → play it here.
  // Its signals (midi/<device>/<control>) reach params through `routes` — controllerRoutes() writes them.
  let controllers = null, midiPanel = null;
  const ctlCfg = modules.midi && typeof modules.midi === 'object' ? modules.midi.controllers : null;
  if (ctlCfg) {
    const { MidiControllers, mountMidiPanel, PROFILES } = await import('../midi/index.js?v=ec41e332f');
    const o = typeof ctlCfg === 'object' ? ctlCfg : {};
    controllers = new MidiControllers({ profiles: o.profiles || PROFILES, signals, midi, initial: new URLSearchParams(location.search).get('profile') || o.profile });
    midiPanel = mountMidiPanel(stageEl, controllers, { mode: 'dock', contained: true, open: o.open !== false, id: 'oav-midi' });
    const btn = document.createElement('button');
    btn.textContent = '🎹 MIDI'; btn.title = 'on-screen MIDI controller' + (keyLabel(keyMap, 'midi') ? ` (${keyLabel(keyMap, 'midi')})` : '');
    btn.style.cssText = 'position:absolute;right:12px;top:12px;z-index:6;padding:6px 12px;border-radius:10px;border:1px solid #283044;background:rgba(10,12,17,.8);color:#cfd6e4;font:600 12px system-ui;cursor:pointer';
    btn.onclick = () => midiPanel.toggle();
    stageEl.appendChild(btn);
  }
  const keys = modules.keys === false ? null
    : mountKeys(keysSlot, { signals, base: 48, octaves: 2, ...(typeof modules.keys === 'object' ? modules.keys : {}) });
  // drum machine: the drum sibling of the simulated performer — publishes
  // drum/* signals in the analyzer's shape, synthesizes its own kit (L4)
  const drums = modules.drums
    ? mountDrums(keysSlot, { signals, ...(typeof modules.drums === 'object' ? modules.drums : {}) })
    : null;
  if (!keys && !drums) keysSlot.remove();

  const audio = modules.audio ? new AudioAnalyzer({ ...(typeof modules.audio === 'object' ? modules.audio : {}), signals }) : null;
  // audio: { knock: true }: the show's own sound is not somebody at the table. The song is compared as it plays; what the sound module
  // plays is announced note by note. Your own synthesizer: show.audio.own(node)
  if (audio?.knock) {
    if (song?.gain) audio.own(song.gain);
    if (modules.sound) signals.on('midi/note/on', () => audio.expect());
    if (drums) for (const lane of ['kick', 'snare', 'hat', 'clap']) signals.on(`drum/${lane}`, () => audio.expect());
  }
  // chord is an ANALYZER (L1.5): it subscribes to signals and publishes richer
  // signals — the canonical middle level between raw sources and mapping
  let chord = null;
  if (modules.chord) {
    chord = new ChordDetector({ signals, ...(typeof modules.chord === 'object' ? modules.chord : {}) });
    signals.on('midi/note/on', ({ note, vel }) => chord.noteOn(note, vel ?? 0.8));
    signals.on('midi/note/off', ({ note }) => chord.noteOff(note));
  }
  // modules.hands: true · { thresholds, gestures, mirror } — the thresholds are retuned per room, so a show passes them here
  const hands = modules.hands ? new HandTracker({ ...(typeof modules.hands === 'object' ? modules.hands : {}), signals }) : null;
  const pose = modules.pose ? new PoseTracker({ signals }) : null;
  // Leap Motion through the machine's leap-bridge (packages/leap/bridge). Loaded only when declared.
  // modules.leap: true · { url, simulate, fingers, box } — simulate: mouse/touch over the stage become hands
  let leap = null;
  if (modules.leap) {
    const { LeapInput } = await import('../leap/index.js?v=ec41e332f');
    const o = typeof modules.leap === 'object' ? modules.leap : {};
    const q = new URLSearchParams(location.search).get('leap');   // ?leap=sim · ?leap=ws://host:port/v6.json
    leap = new LeapInput({ signals, ...o, ...(q && /^wss?:\/\//.test(q) ? { url: q } : {}) });
    leap.simTarget = stageEl;
    if (o.simulate || q === 'sim') leap.simulate({ target: stageEl }); else leap.connect();
  }

  // ---------- audience devices: phones/iPads as controllers (relay + surface) ----------
  // Loaded lazily so shows that don't declare it pay nothing. The World stays
  // ignorant: its params become the phone's control panel (surface/autoSurface).
  let remote = null;
  if (modules.remote) {
    const { mountRemoteHost, mountJoinCard } = await import('../remote/host.js?v=ec41e332f');
    const { pickRelay } = await import('../remote/relay-pick.js?v=ec41e332f');
    const o = typeof modules.remote === 'object' ? modules.remote : {};
    // which relay and room: this machine's own on `node serve.js`; the public relay with a random room on a static host
    // (openaudiovisual.com); ?relay=wss://… or ?relay=off override; ?room=… always wins
    let storage = null; try { storage = localStorage; } catch { /* blocked */ }
    const pick = pickRelay({ hostname: location.hostname, search: location.search, declared: o, storage });
    if (pick.mode !== 'off') {
      const { relay: _r, ...rest } = o;
      remote = mountRemoteHost({ signals, params, mapper, world: allWorlds[0], ...rest, room: pick.room, url: pick.url, mode: pick.mode, controllers });
      mountJoinCard(stageEl, remote);
      remote.connect();
    }
  }

  // ---------- L4 audio branch ----------
  // loaded only when declared, so shows without sound never fetch the instrument library.
  // modules.sound: true · 'piano' · { instrument, remember, picker, engine, …toneEngine options }
  let sound = null;
  if (modules.sound) {
    const { Sound, toneEngine, soundOptions } = await import('../sound/index.js?v=ec41e332f');
    const o = soundOptions(modules.sound);
    // samples come from this copy of the framework (the published default is openaudiovisual.com)
    const engine = o.engine || toneEngine({ baseUrl: new URL('../sound/samples/', import.meta.url).href, ...o.engineOptions });
    sound = new Sound({ signals, params, engine, instrument: o.instrument, remember: o.remember, picker: o.picker, writes: writesOpt });
  }

  // ---------- desk + backstage ----------
  // midiPanel is in `app` so the desk's own key map can toggle it (the M key, or the one the show moved it to)
  const app = { timeline, params, mapper, signals, midi, controllers, midiPanel, sound, stage, keys, drums, audio, hands, pose, leap, chord, remote, artwork, score, director, song };
  const consoleUI = mountConsole(desk, app, consoleOpts);
  const monitor = monitorOpts ? new MonitorFeed(monitorOpts) : null;     // monitor: false → no feed, and no socket
  monitor?.connect();
  if (sync && monitor) monitor.extra(() => sync.monitor());     // the backstage sees the sync: error, silence, a red LOST

  const show = { signals, params, stage, timeline, mapper, midi, controllers, midiPanel, keys, drums, sound, audio, hands, pose, leap, chord, remote, score, director, song, scoreMidi, sync, monitor, console: consoleUI, app, loop: null };
  if (score) show.show = scoreControls(timeline, score, director);
  const loop = app.loop = new Loop((dt) => {
    keys?.update(dt);
    drums?.update(dt);
    audio?.update();
    onFrame?.(dt, show);
    timeline.advance(song ? song.drive(timeline, dt) : dt);                              // with a song: the seconds the audience heard
    song?.update(timeline.t);
    sync?.frame();                                                                       // 1a. leader: say where we are · follower: hello again if nobody answered
    director?.update(timeline.t, dt, { holding: timeline.holding, playing: timeline.playing });   // 1b. the segment modules perform the segment
    mapper.update(dt);
    const state = stage.frame(dt, timeline.state());
    sound?.update(state);
    remote?.frame(dt, state);
    consoleUI.render(state);
    monitor?.frame(snapshotOf({ timeline, params, signals, stage, loop }, state));
  }, loopOpts);
  show.loop = loop;
  // a clean output: the stage moves into an output surface (corners, crop, blackout, test pattern); show.output drives it
  if (outQ) {
    const { mountOutputPage } = await import('../output/page.js?v=ec41e332f');
    show.output = mountOutputPage(show, outQ);
  }
  if (song && !song.silent) {      // sound may start after a click or a key: the first one anywhere on the page (Space, which also plays, counts)
    const wake = () => { song.enable().catch(() => {}); };
    for (const n of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(n, wake, true);
    wake();
  }
  loop.start();
  show.version = VERSION;      // window.openav.version: which open-audiovisual this page runs
  window.openav = show;
  return show;
}

/**
 * window.openav.show — the score at the devtools console (or a rehearsal script):
 *   table()        the segments as a table        goto('dusk') / goto('dusk.glow') / goto(2)   jump to a segment or a cue
 *   seek(T)        jump to show seconds           cue('dusk.glow')   the cue's show seconds (jumps nowhere)
 *   status()       current segment, next one + countdown, modules that are off    next() / prev()   → / ←
 */
function scoreControls(timeline, score, director) {
  return {
    table() { const rows = score.table(); console.table(rows); return rows; },
    goto(where) {
      const T = typeof where === 'number' ? score.segments[where]?.start : score.cueTime(String(where));
      if (!Number.isFinite(T)) { console.warn(`[score] cut "${score.cut}" has no segment or cue "${where}". Segments: ${score.segments.map((s) => s.id).join(', ')}`); return false; }
      timeline.seek(T, 'jump'); return true;
    },
    seek(T) { timeline.seek(T); return timeline.t; },
    cue(name) { return score.cueTime(name); },
    status() { return director.status(); },
    next() { return timeline.next(); },
    prev() { return timeline.prev(); },
    cuts: score.cuts,
  };
}
