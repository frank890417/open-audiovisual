import * as log from './log.js?v=bac705389';
import * as udpJson from './udp-json.js?v=bac705389';
import * as osc from './osc.js?v=bac705389';
import * as ddp from './ddp.js?v=bac705389';
import * as serial from './serial.js?v=bac705389';
import * as artnet from './artnet.js?v=bac705389';
import * as sacn from './sacn.js?v=bac705389';
import * as enttec from './enttec.js?v=bac705389';

/** sink name (as written in the config) → module with create(cfg, ctx) */
export const SINKS = { log, 'udp-json': udpJson, osc, ddp, serial, artnet, sacn, enttec };
