// 32 · a song, on time — the picture knows the music before it plays.
//
// Every microphone example reacts: something sounds, then something moves. Here the song is READ first (packages/audio,
// loadSong): each beat and each hit has its second, so a ring can set out early and arrive exactly when the beat is heard.
//
//   · modules.song      the song runs the timeline's clock: Space plays, ← → jump, the picture stays on the sound
//   · song/* signals    beats, low / mid / high hits, loudness: routes to params like any other input
//   · song.map          the whole reading as data: what is coming, not only what is here
//   · Stall 1 s         blocks the page on purpose. The sound goes on; watch the rings land where they should afterwards
//   · Open a song       your own file: it is read in this page and sent nowhere
//
// ?song=<address> plays that file · ?lead=0.08 draws 80 ms early, for a projector that is 80 ms late

import { createShow } from '@openav/show';
import { createCanvas } from '@openav/stage';
import { loadSong } from '@openav/audio';
import { renderTune, BPM } from './tune.js?v=e485d57c5';

const q = new URLSearchParams(location.search), TAU = Math.PI * 2;
const COLORS = { low: '#ff7a3d', mid: '#ffd166', high: '#7cc7ff' };

const rings = {
  name: 'song-on-time',
  params: [
    { key: 'thump', label: 'Thump', min: 0, max: 1, def: 0 },
    { key: 'spark', label: 'Spark', min: 0, max: 1, def: 0 },
    { key: 'glow',  label: 'Glow',  min: 0, max: 1, def: 0.2 },
    { key: 'ahead', label: 'Seconds ahead', min: 0.5, max: 6, def: 2.5 },
  ],
  init({ container }) { this.view = createCanvas(container); this.map = null; this.t = 0; },
  update(dt, s) { this.s = s; },
  render() {
    const { ctx } = this.view, { w, h } = this.view.fit(), s = this.s, m = this.map, t = this.t;
    ctx.fillStyle = '#0b0b0c'; ctx.fillRect(0, 0, w, h);
    if (!m || !s) return;
    const x = w / 2, y = h * 0.47, unit = Math.min(w, h), R = unit * 0.13, out = unit * 0.36 / s.ahead;
    // beats on their way in: the radius is the time left, so each one touches the core on its beat
    ctx.lineWidth = 1.5;
    for (const [i, b] of m.beats.entries()) {
      const left = b - t; if (left < 0 || left > s.ahead) continue;
      ctx.globalAlpha = (1 - left / s.ahead) * (i % 4 ? 0.45 : 0.9); ctx.strokeStyle = '#e8e6e1';
      ctx.beginPath(); ctx.arc(x, y, R + left * out, 0, TAU); ctx.stroke();
    }
    // hits fly in along their own third of the circle, sized by strength, and flash for a moment where they land
    for (const o of m.onsets) {
      const left = o.t - t; if (left < -0.25 || left > s.ahead) continue;
      const a = { low: 0.25, mid: 0.583, high: 0.917 }[o.band] * TAU + Math.sin(o.t * 37) * 0.85, r = R + Math.max(0, left) * out;
      ctx.globalAlpha = left < 0 ? 1 + left * 4 : 0.25 + 0.75 * (1 - left / s.ahead); ctx.fillStyle = COLORS[o.band];
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, unit * (0.004 + 0.009 * o.strength) * (left < 0 ? 1 - left * 6 : 1), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // the core: what is heard now, through the params
    const core = R * (0.62 + 0.3 * s.thump), g = ctx.createRadialGradient(x, y, 0, x, y, core * (1.5 + s.glow));
    g.addColorStop(0, `rgba(255,${150 + 90 * s.thump},90,${0.5 + 0.5 * s.glow})`); g.addColorStop(0.55, `rgba(255,110,50,${0.25 + 0.4 * s.glow})`); g.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = `rgba(124,199,255,${0.15 + 0.85 * s.spark})`; ctx.lineWidth = 2 + 4 * s.spark; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke();
    // the whole song along the bottom: loudness, and where we are
    const W = Math.min(w * 0.6, 900), x0 = (w - W) / 2, y0 = h * 0.93, H = h * 0.05, L = m.curves.level;
    for (let i = 0; i < W; i += 3) { const u = i / W, v = L[Math.floor(u * L.length)]; ctx.fillStyle = u * m.duration < t ? '#ff7a3d' : '#4a4a50'; ctx.fillRect(x0 + i, y0 - v * H, 2, 1 + v * H); }
  },
  dispose() { this.view.dispose(); },
};

// the built-in song's tempo is known, so it is said; a file of yours is read without help
const ctx = new AudioContext({ latencyHint: 'playback' });
const lead = Number(q.get('lead')) || 0;
const own = q.get('song');

const show = await createShow({
  world: rings,
  modules: { keys: false, midi: false, song: own ? { url: own, ctx, lead } : { url: renderTune(ctx), bpm: BPM, ctx, lead } },
  routes: [
    { source: 'song/hit/low/env', target: 'thump' },
    { source: 'song/hit/high/env', target: 'spark' },
    { source: 'song/level', target: 'glow', smooth: 0.2 },
  ],
  profile: 'song-on-time',
  onFrame: (dt, { timeline, song }) => { rings.map = song.map; rings.t = timeline.t - song.at; tell(); },
});

// ── the strip under the title: what was read, three buttons ──
const bar = document.getElementById('bar'), says = document.getElementById('says'), play = document.getElementById('play');
let note = '';
function tell() {
  if (!says) return;
  const { map, clock } = show.song, on = show.timeline.playing;
  const text = note || `${map.bpm ? `${map.bpm} bpm` : 'no steady beat found'} · ${map.beats.length} beats · ${map.onsets.length} hits · sound leaves ${Math.round(clock.latency * 1000)} ms after it is computed`;
  if (says.textContent !== text) says.textContent = text;
  play.textContent = on ? '❚❚ Pause' : '▶ Play';
}
play.onclick = () => (show.timeline.playing ? show.timeline.pause() : (show.timeline.t >= show.timeline.total && show.timeline.seek(0), show.timeline.play()));
document.getElementById('stall').onclick = () => { const end = performance.now() + 1000; while (performance.now() < end); };
document.getElementById('file').onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  show.timeline.pause();
  try {
    show.song.use(await loadSong(f, { ctx, onProgress: (p) => { note = `reading ${f.name} … ${Math.round(p * 100)} %`; tell(); } }));
    show.timeline.total = show.song.duration; show.timeline.seek(0); note = ''; show.timeline.play();
  } catch (err) { note = err.message; }
};
bar.hidden = false;
