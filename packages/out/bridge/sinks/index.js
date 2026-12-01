import * as log from './log.js?v=40df065c';
import * as udpJson from './udp-json.js?v=40df065c';
import * as osc from './osc.js?v=40df065c';
import * as ddp from './ddp.js?v=40df065c';
import * as serial from './serial.js?v=40df065c';
import * as artnet from './artnet.js?v=40df065c';
import * as sacn from './sacn.js?v=40df065c';
import * as enttec from './enttec.js?v=40df065c';

/** sink name (as written in the config) → module with create(cfg, ctx) */
export const SINKS = { log, 'udp-json': udpJson, osc, ddp, serial, artnet, sacn, enttec };
