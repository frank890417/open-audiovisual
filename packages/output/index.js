// @openav/output — the stage on a projector or a second screen: an output window, four-corner correction, crops for
// several projectors, blackout and brightness as params, and a clean address for a kiosk browser, OBS or TouchDesigner.
//
//   import { createOutputs } from '@openav/output';
//   const outputs = createOutputs(show, { outputs: [{ name: 'front' }], aspect: 16 / 9 });   // params + an L4 · Output panel
//   button.onclick = () => outputs.open('front');                                            // from a click
//
// The world never knows: the output takes the stage's canvas as it is (mode 'mirror'), or runs the same page again at its
// clean address as a follower (mode 'page'). Docs: https://openaudiovisual.com/docs/output/
//
// Nothing here touches the page when it is imported: the pure parts (pin, crop, layout, url, params) run in node.

export { cornerPin, toMatrix3d } from './pin.js?v=e516f9f76';
export { cropBox } from './crop.js?v=e516f9f76';
export { OUTPUT_FORMAT, parseOutputLayout } from './layout.js?v=e516f9f76';
export { outputParams } from './params.js?v=e516f9f76';
export { outputQuery, outputUrl } from './url.js?v=e516f9f76';
export { openOutput, createOutputs } from './window.js?v=e516f9f76';
