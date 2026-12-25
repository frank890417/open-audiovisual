// @openav/remote · phone-midi — what a phone in the room plays, as MIDI bytes for a port on this computer.
// Pure (no DOM, no socket, no Web MIDI): /controllers/web-midi/ joins it to the relay and to the port.
//
// The design, in ten lines:
//   1. Room   the computer page is the room's runner, the phone its controller. The room name is in the QR code: random on the
//             public relay, so whoever has the code can play, and nobody else.
//   2. In     the relay's own messages, nothing new on the wire but `from`, the phone's id, so two phones can be told apart, and
//             `again` on the once-a-second repeat, so a repeat can be told from a move.
//   3. Panel  surface/<page>/<id> = 0..1 goes through `control`, the page's own table: the phone's fader sends what the page's does.
//   4. Pads   a note starts on …/hit (a pulse, at once) and ends on …/<n> = 0. The level alone never starts one: it is re-sent.
//   5. Keys   midi/virtual carries the bytes. midi/note/… and midi/cc/… are the same press again, so they are not read.
//   6. No     SysEx, clock or any system message (status 0xF0 and up), and nothing malformed: a stranger's bytes reach real gear.
//   7. Again  a repeat moves nothing: the last hand to move a control has it, on this page or on any phone. A move is told to
//             `onMove`, so the page can show it and pass it on to the other phones.
//   8. Rate   `rate` messages a second for the whole room. Past it a control keeps its newest value until there is room, a new
//             note is dropped, and a note off always goes out.
//   9. Hung   every note is remembered; release() ends them all (a phone left, the relay dropped, the page closes).
//  10. Timers none needed: TouchDesigner is in front, so this tab is in the background, where timers crawl but messages arrive.

const isData = (b) => Number.isInteger(b) && b >= 0 && b <= 127;
const MAX_HELD = 256, MAX_SEEN = 2048;
/** One waiting place per control: a CC or a key's pressure by its number, anything else by its status byte. */
const keyOf = (b) => ((b[0] & 0xf0) === 0xa0 || (b[0] & 0xf0) === 0xb0 ? `${b[0]}:${b[1]}` : String(b[0]));

/** The bytes if they are one whole channel message, else null: 0x80–0xEF, 7-bit data, the right length. */
export function channelMessage(data) {
  if (!Array.isArray(data)) return null;
  const s = data[0];
  if (!Number.isInteger(s) || s < 0x80 || s >= 0xf0) return null;
  const n = (s & 0xe0) === 0xc0 ? 2 : 3;                          // program change and channel pressure have one data byte
  return data.length === n && data.slice(1).every(isData) ? data.slice() : null;
}

export class PhoneMidi {
  /**
   * @param {object} o
   * @param {(name:string, value:number)=>number[]|null} o.control   a panel signal → the bytes it means, or null
   * @param {(name:string, value:number)=>void} [o.onMove]   a hand on a phone moved a panel control (a repeat is not a move)
   * @param {number} [o.channel=1]   1–16, where the phone's keyboard tab plays. A device on its MIDI tab keeps its own channels
   * @param {number} [o.rate=400]    messages a second, all phones together
   * @param {()=>number} [o.now]     a clock in ms
   */
  constructor({ control = () => null, onMove = () => {}, channel = 1, rate = 400, now = () => performance.now() } = {}) {
    Object.assign(this, { control, onMove, channel, rate, now });
    this.held = new Map();       // "phone|what" → [channel 0–15, note] as it went out
    this.pedals = new Set();     // channels (0–15) whose sustain pedal is down
    this.pending = new Map();    // "status:number" → bytes waiting for room
    this.seen = new Map();       // name → the last value from a phone page too old to mark its repeats
    this.stats = { received: 0, refused: 0, dropped: 0 };
    this._tokens = rate; this._at = now();
  }

  /** One signal from the relay → the MIDI messages to send now, in order (often none). */
  receive(name, value, msg = null) {
    const out = this.flush();
    if (typeof name !== 'string' || name.length > 128) return out;
    const from = typeof msg?.from === 'string' ? msg.from.slice(0, 64) : '';
    if (name === 'midi/virtual') this._raw(from, value, out);
    else if (name.startsWith('surface/')) this._panel(from, name, value, !!msg?.again, out);
    return out;
  }

  /** Values that were waiting for room under the rate. receive() does this first; call it now and then as well. */
  flush() {
    const out = [];
    for (const [k, bytes] of this.pending) { if (!this._take()) break; this.pending.delete(k); out.push(bytes); }
    return out;
  }

  /** The page itself sent these bytes: an older value a phone left waiting for that control is out of date. */
  overtake(bytes) { this.pending.delete(keyOf(bytes)); }

  /** End everything the phones hold: a note off for each note, the pedal up where it is down. Control values still waiting stay. */
  release() {
    const out = [];
    for (const k of [...this.held.keys()]) this._off(k, out);
    for (const ch of this.pedals) { out.push([0xb0 | ch, 64, 0]); this.pending.delete(`${0xb0 | ch}:64`); }
    this.pedals.clear();
    return out;
  }

  _raw(from, value, out) {
    const b = channelMessage(value?.data);
    if (!b) { this.stats.refused++; return; }
    this.stats.received++;
    if (value.device === 'surface') b[0] = (b[0] & 0xf0) | (this.channel - 1);
    const kind = b[0] & 0xf0, id = `${from}|${value.data[0] & 15}:${b[1]}`;   // the channel it came in on: the page's may change while a key is down
    if (kind === 0x90 && b[2] > 0) this._on(id, b, out);
    else if (kind === 0x90 || kind === 0x80) this._off(id, out);
    else this._value(b, out);
  }

  _panel(from, name, value, again, out) {
    if (name.endsWith('/hit')) {
      if (!Number.isInteger(value?.pad) || !(value.vel > 0)) return;
      const pad = name.slice(0, -3) + value.pad, b = this.control(pad, Math.min(1, value.vel));
      if (b && (b[0] & 0xf0) === 0x90) { this.stats.received++; this._on(`${from}|${pad}`, b, out); }
      return;
    }
    if (typeof value !== 'number' || !(value >= 0 && value <= 1)) return;
    const k = `${from}|${name}`;
    if (again) { if (value === 0) this._off(k, out); return; }    // a repeat; but a pad's 0 still ends a note whose first 0 was lost
    if (!from) {                                                  // a phone page from before `from` and `again`: guess by the value
      if (this.seen.get(name) === value) return;
      if (this.seen.size >= MAX_SEEN && !this.seen.has(name)) this.seen.delete(this.seen.keys().next().value);
      this.seen.set(name, value);
    }
    this.onMove(name, value);
    const b = this.control(name, value);
    if (!b) return;
    const kind = b[0] & 0xf0;
    if (kind === 0x90) return;                                    // the pad's level: its hit has already played it
    this.stats.received++;
    if (kind === 0x80) this._off(k, out); else this._value(b, out);
  }

  _on(id, b, out) {
    this._off(id, out);                                           // hit again before the release arrived: a new note, not a longer one
    if (this.held.size >= MAX_HELD || !this._take()) { this.stats.dropped++; return; }
    this.held.set(id, [b[0] & 15, b[1]]);
    out.push(b);
  }

  _off(id, out) {
    const h = this.held.get(id);
    if (!h) return;                                               // it did not start here
    this.held.delete(id);
    for (const [ch, note] of this.held.values()) if (ch === h[0] && note === h[1]) return;   // another finger still has it
    out.push([0x80 | h[0], h[1], 0]);
  }

  _value(b, out) {
    if ((b[0] & 0xf0) === 0xb0 && b[1] === 64) { if (b[2] >= 64) this.pedals.add(b[0] & 15); else this.pedals.delete(b[0] & 15); }
    const k = keyOf(b);
    this.pending.delete(k);
    if (this._take()) out.push(b); else this.pending.set(k, b);
  }

  _take() {
    const t = this.now();
    this._tokens = Math.min(this.rate, this._tokens + Math.max(0, t - this._at) * this.rate / 1000); this._at = t;
    if (this._tokens < 1) return false;
    this._tokens--;
    return true;
  }
}
