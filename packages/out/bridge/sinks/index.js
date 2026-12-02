import * as log from './log.js?v=e516f9f76';
import * as udpJson from './udp-json.js?v=e516f9f76';
import * as osc from './osc.js?v=e516f9f76';
import * as ddp from './ddp.js?v=e516f9f76';
import * as serial from './serial.js?v=e516f9f76';
import * as artnet from './artnet.js?v=e516f9f76';
import * as sacn from './sacn.js?v=e516f9f76';
import * as enttec from './enttec.js?v=e516f9f76';

/** sink name (as written in the config) → module with create(cfg, ctx) */
export const SINKS = { log, 'udp-json': udpJson, osc, ddp, serial, artnet, sacn, enttec };
