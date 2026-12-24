import * as log from './log.js?v=0e2180deb';
import * as udpJson from './udp-json.js?v=0e2180deb';
import * as osc from './osc.js?v=0e2180deb';
import * as ddp from './ddp.js?v=0e2180deb';
import * as serial from './serial.js?v=0e2180deb';
import * as artnet from './artnet.js?v=0e2180deb';
import * as sacn from './sacn.js?v=0e2180deb';
import * as enttec from './enttec.js?v=0e2180deb';

/** sink name (as written in the config) → module with create(cfg, ctx) */
export const SINKS = { log, 'udp-json': udpJson, osc, ddp, serial, artnet, sacn, enttec };
