import * as log from './log.js?v=a5f77483f';
import * as udpJson from './udp-json.js?v=a5f77483f';
import * as osc from './osc.js?v=a5f77483f';
import * as ddp from './ddp.js?v=a5f77483f';
import * as serial from './serial.js?v=a5f77483f';
import * as artnet from './artnet.js?v=a5f77483f';
import * as sacn from './sacn.js?v=a5f77483f';
import * as enttec from './enttec.js?v=a5f77483f';

/** sink name (as written in the config) → module with create(cfg, ctx) */
export const SINKS = { log, 'udp-json': udpJson, osc, ddp, serial, artnet, sacn, enttec };
