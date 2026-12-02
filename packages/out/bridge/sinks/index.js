import * as log from './log.js?v=24de9090f';
import * as udpJson from './udp-json.js?v=24de9090f';
import * as osc from './osc.js?v=24de9090f';
import * as ddp from './ddp.js?v=24de9090f';
import * as serial from './serial.js?v=24de9090f';
import * as artnet from './artnet.js?v=24de9090f';
import * as sacn from './sacn.js?v=24de9090f';
import * as enttec from './enttec.js?v=24de9090f';

/** sink name (as written in the config) → module with create(cfg, ctx) */
export const SINKS = { log, 'udp-json': udpJson, osc, ddp, serial, artnet, sacn, enttec };
