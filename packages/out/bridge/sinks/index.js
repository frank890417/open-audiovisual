import * as log from './log.js?v=1c681d41f';
import * as udpJson from './udp-json.js?v=1c681d41f';
import * as osc from './osc.js?v=1c681d41f';
import * as ddp from './ddp.js?v=1c681d41f';
import * as serial from './serial.js?v=1c681d41f';
import * as artnet from './artnet.js?v=1c681d41f';
import * as sacn from './sacn.js?v=1c681d41f';
import * as enttec from './enttec.js?v=1c681d41f';

/** sink name (as written in the config) → module with create(cfg, ctx) */
export const SINKS = { log, 'udp-json': udpJson, osc, ddp, serial, artnet, sacn, enttec };
