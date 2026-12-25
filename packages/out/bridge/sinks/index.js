import * as log from './log.js?v=196b60a1c';
import * as udpJson from './udp-json.js?v=196b60a1c';
import * as osc from './osc.js?v=196b60a1c';
import * as ddp from './ddp.js?v=196b60a1c';
import * as serial from './serial.js?v=196b60a1c';
import * as artnet from './artnet.js?v=196b60a1c';
import * as sacn from './sacn.js?v=196b60a1c';
import * as enttec from './enttec.js?v=196b60a1c';

/** sink name (as written in the config) → module with create(cfg, ctx) */
export const SINKS = { log, 'udp-json': udpJson, osc, ddp, serial, artnet, sacn, enttec };
