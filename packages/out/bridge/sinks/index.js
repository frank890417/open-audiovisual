import * as log from './log.js?v=e485d57c5';
import * as udpJson from './udp-json.js?v=e485d57c5';
import * as osc from './osc.js?v=e485d57c5';
import * as ddp from './ddp.js?v=e485d57c5';
import * as serial from './serial.js?v=e485d57c5';
import * as artnet from './artnet.js?v=e485d57c5';
import * as sacn from './sacn.js?v=e485d57c5';
import * as enttec from './enttec.js?v=e485d57c5';

/** sink name (as written in the config) → module with create(cfg, ctx) */
export const SINKS = { log, 'udp-json': udpJson, osc, ddp, serial, artnet, sacn, enttec };
