// Faceplates drawn by hand for controllers imported from QLC+. A .qxi has no layout, so tools/qlc/import.mjs generates one
// (face.auto) that does not look like the unit; a controller whose real panel someone has seen gets its drawing here, keyed by
// the .qxi file, so that importing QLC+ again keeps it. Each entry says which picture it was drawn from.
//
// Face units: the plate is 100 wide and as tall as the unit's proportions; sections place the controls by id (the ids the
// importer gives: slider-1, knob-3, …). tests/qlc-import.test.js checks that the profile on disk carries exactly this drawing.

export const FACES = {
  'PMJ-9-Faders-Controller.qxi': {
    // PMJ's own product page "Superficie de control midi de 9 faders" (SKU v19f), its photos S19F_2, S19F_3 and S19F_5:
    // one row of nine long faders on a black acrylic plate of 200 × 120 mm, yellow scale marks, the PMJ mark at top right.
    // Left to right they are the sliders the maker's QLC+ profile names Slider 1 to Slider 9 (CC 1, 6, 2, 3, 4, 7, 8, 9, 5).
    drawnFrom: 'https://web.archive.org/web/20231203133548/https://pmjcontroller.es/producto/v19f/',
    face: { w: 100, h: 60, label: 'PMJ', body: '#111214' },
    sections: [{ id: 'fader', label: '', x: 7, y: 9, w: 86, h: 46, cols: 9, rows: 1,
      controls: ['slider-1', 'slider-2', 'slider-3', 'slider-4', 'slider-5', 'slider-6', 'slider-7', 'slider-8', 'slider-9'] }],
  },
};
