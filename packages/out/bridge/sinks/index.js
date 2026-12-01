import * as log from './log.js?v=638f96c8';
import * as udpJson from './udp-json.js?v=638f96c8';
import * as osc from './osc.js?v=638f96c8';
import * as ddp from './ddp.js?v=638f96c8';
import * as serial from './serial.js?v=638f96c8';
import * as artnet from './artnet.js?v=638f96c8';
import * as sacn from './sacn.js?v=638f96c8';
import * as enttec from './enttec.js?v=638f96c8';

/** sink name (as written in the config) → module with create(cfg, ctx) */
export const SINKS = { log, 'udp-json': udpJson, osc, ddp, serial, artnet, sacn, enttec };
