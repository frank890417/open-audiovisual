// @openav/dmx — DMX lighting from a web page: fixture profiles, a patch, an engine that renders every light at any moment,
// and the bytes of Art-Net, sACN (E1.31) and the Enttec DMX USB Pro. Plain ES modules, no dependencies, no socket of their own:
// the same files run in a browser and in Node (only the monitor touches the DOM, and only when you mount it). The UDP itself
// leaves from the out-bridge (packages/out/bridge: the artnet, sacn and enttec sinks); Web Serial from the page.
//   const patch = new Patch(); patch.add({ id: 'par1', profile: 'generic-rgbw', mode: '6ch', address: 1, groups: ['front'] });
//   const engine = new DmxEngine(patch);
//   engine.scene('warm', { front: { dimmer: 1, color: [1, 0.6, 0.2] } }).base('warm');
//   engine.render(t).bytes(1)                → the 512 bytes of universe 1
//   encodeArtDmx(bytes, { universe: 1 })     → one UDP payload for port 6454
// and, to give it to people:
//   dmxTransport('sim' | 'bridge' | 'serial', { patch })   where the bytes go each frame (memory, the out-bridge, Web Serial),
//                                                 through the flash guard: no light flashes more than 3 times in any second
//   new FlashGuard(patch)                           that guard on its own, for a path of your own
//   mountDmxMonitor(el, { patch })                  the channels and the fixtures on the page, no light needed
//   dmxParams(engine, { groups, effects, chases })  the engine's control points as params (MIDI, the timeline, the mic drive them)
export { Universe, Universes } from './universe.js?v=569950c3a';
export { validateFixture, loadFixture } from './fixture.js?v=569950c3a';
export { rgbToChannels } from './color.js?v=569950c3a';
export { Patch } from './patch.js?v=569950c3a';
export { DmxEngine } from './engine.js?v=569950c3a';
export { encodeArtDmx, decodeArtDmx } from './protocol/artnet.js?v=569950c3a';
export { encodeSacn, decodeSacn, sacnAddress } from './protocol/sacn.js?v=569950c3a';
export { encodeEnttecDmx, decodeEnttecDmx } from './protocol/enttec.js?v=569950c3a';
export { FIXTURES, fixtureById } from './fixtures/index.js?v=569950c3a';
export { FlashGuard } from './flash-guard.js?v=569950c3a';
export { dmxTransport } from './transport.js?v=569950c3a';
export { mountDmxMonitor } from './monitor.js?v=569950c3a';
export { dmxParams } from './params.js?v=569950c3a';
