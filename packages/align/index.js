// @openav/align — one layout file drives the test patterns, the vendor's alignment chart and the real output mapping;
// a manual calibration (four corners, a mesh, feathered edges, masks, brightness) on top; and the pattern generator for
// camera-in-the-loop alignment (channel-separated Gray code). Pure ES modules, no dependencies; THREE is passed in.
//
//   import { computeMapping, drawPattern } from '@openav/align';
//   const M = computeMapping(layout);                      // layout: open-audiovisual/align@1 (art-align/v1 reads too)
//   drawPattern(canvas.getContext('2d'), M, 'tiles');      // the pattern the wall should show, tile by tile
//
// Automatic alignment is NOT here: no camera capture, no decoding of a photo, no solved mesh, no blend brightness field.
// What exists for it is the frame generator (graySequence, drawGrayFrame). The chapter's roadmap lists the rest.
// Docs: https://openaudiovisual.com/docs/align/

export { ALIGN_FORMAT, CONTRACT, LayoutError, validateLayout, normalizeLayout, findLayout, identityLayout, scaleArt } from './layout.js?v=9dcf21a3a';
export { computeMapping, blitPlan, composePlan, composeArtCanvas, artView, desktopToArt, artToDesktop, cellIdAt, analyzeOverlaps, blendWeight, vendorPlacements } from './mapping.js?v=9dcf21a3a';
export { rowLabel, cellSizeFor, cellAt, cellRect, eachCell } from './cells.js?v=9dcf21a3a';
export { ALIGN_PATTERNS, BAR_VARIANTS, drawPattern, withTile, highlightCell, drawOutputs } from './patterns.js?v=9dcf21a3a';
export { grayEncode, grayDecode, bitsFor, graySequence, grayBitAt, decodeGrayBits, grayRuns, channelPlan, drawGrayFrame, frameLabel } from './structured-light.js?v=9dcf21a3a';
export { normalizeAlignArgs } from './control.js?v=9dcf21a3a';
export { createBlitter } from './three-blit.js?v=9dcf21a3a';
export { CALIBRATION_FORMAT, CAL_CONTRACT, defaultZone, normalizeZone, normalizeCalibration, squareToQuad, warpPoint, featherAt, zoneGrid, rotateZone, quadOk } from './warp.js?v=9dcf21a3a';
export { createWarpRenderer } from './warp-gl.js?v=9dcf21a3a';
export { PATTERN_SOURCES, drawSource, createPatternTexture } from './pattern-texture.js?v=9dcf21a3a';
export { createCalStore } from './cal-store.js?v=9dcf21a3a';
export { createAlignUI } from './align-ui.js?v=9dcf21a3a';
export { drawChart } from './chart.js?v=9dcf21a3a';
export { drawIdent, drawIdentBase, drawIdentLive } from './ident.js?v=9dcf21a3a';
export { zoneToRoom, roomToZone, outputsFromAlign } from './bridge.js?v=9dcf21a3a';
