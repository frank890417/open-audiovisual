// @openav/record — the performance video: the work + the performer's camera, composited
// into one canvas of an exact size (vertical 1080p … 4K), recorded with the work's own sound
// by one MediaRecorder (picture and sound in sync by construction), plus an event log and
// MIDI takes (record what you play, play it back into the show, save it as .mid).
//
// Pure (unit-tested): layout.js · mime.js · events.js · take.js · smf.js.
// Browser: compositor.js · recorder.js · audio.js · camera.js · take-player.js (clock-injectable).

export { LAYOUTS, PRESETS, presetById, resolveSize, layoutRects, framePoint, recommendedFps, recommendedBitrate } from './layout.js?v=569950c3a';
export { VIDEO_MIMES, AUDIO_MIMES, pickMime, extFor } from './mime.js?v=569950c3a';
export { EventLog, cleanValue } from './events.js?v=569950c3a';
export { TAKE_VERSION, normalizeTake, validateTake, trimSilence, quantizeTake, takeStats, midiEventsOf, signalsOfMidi, noteOf, noteOffFor } from './take.js?v=569950c3a';
export { toMidiFile, fromMidiFile } from './smf.js?v=569950c3a';
export { TakeRecorder, TakePlayer } from './take-player.js?v=569950c3a';
export { Compositor } from './compositor.js?v=569950c3a';
export { Recorder, mixTracks } from './recorder.js?v=569950c3a';
export { AudioTap } from './audio.js?v=569950c3a';
export { cameraConstraints, listCameras, listMicrophones, openCamera } from './camera.js?v=569950c3a';
