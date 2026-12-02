import * as log from './log.js?v=a3325fee';
import * as udpJson from './udp-json.js?v=a3325fee';
import * as osc from './osc.js?v=a3325fee';
import * as ddp from './ddp.js?v=a3325fee';
import * as serial from './serial.js?v=a3325fee';
import * as artnet from './artnet.js?v=a3325fee';
import * as sacn from './sacn.js?v=a3325fee';
import * as enttec from './enttec.js?v=a3325fee';

/** sink name (as written in the config) → module with create(cfg, ctx) */
export const SINKS = { log, 'udp-json': udpJson, osc, ddp, serial, artnet, sacn, enttec };
