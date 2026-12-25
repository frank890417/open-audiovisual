import * as log from './log.js?v=ec41e332f';
import * as udpJson from './udp-json.js?v=ec41e332f';
import * as osc from './osc.js?v=ec41e332f';
import * as ddp from './ddp.js?v=ec41e332f';
import * as serial from './serial.js?v=ec41e332f';
import * as artnet from './artnet.js?v=ec41e332f';
import * as sacn from './sacn.js?v=ec41e332f';
import * as enttec from './enttec.js?v=ec41e332f';

/** sink name (as written in the config) → module with create(cfg, ctx) */
export const SINKS = { log, 'udp-json': udpJson, osc, ddp, serial, artnet, sacn, enttec };
