import * as log from './log.js?v=b950c899b';
import * as udpJson from './udp-json.js?v=b950c899b';
import * as osc from './osc.js?v=b950c899b';
import * as ddp from './ddp.js?v=b950c899b';
import * as serial from './serial.js?v=b950c899b';
import * as artnet from './artnet.js?v=b950c899b';
import * as sacn from './sacn.js?v=b950c899b';
import * as enttec from './enttec.js?v=b950c899b';

/** sink name (as written in the config) → module with create(cfg, ctx) */
export const SINKS = { log, 'udp-json': udpJson, osc, ddp, serial, artnet, sacn, enttec };
