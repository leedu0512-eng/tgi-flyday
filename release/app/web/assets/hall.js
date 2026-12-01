// HOBIzone's hall as it looks (Janno 26.11.2026: photos and measurements), for the track page's 3D
// and floor plan. Pure data, in the track frame of trackgen.js: x across the grey carpet (0 = the white
// wall's side, 9.5 = the orange wall's side), y up the hall (0 = the pilots' rail, 25.6 = the black end
// wall), z up, metres. Familiar, not exact: only the carpet (9.5 × 25.6), the 50 cm strips to the long
// walls and the ceiling heights are measured; everything else is placed by eye from the photos.
// None of it is in the way of the drones' line: the generator knows only the carpet and the clear height.

export const SIDE = 0.5;                       // carpet edge to the long walls
export const CEIL = { side: 2.92, middle: 3.26, rib: 2.92, ribEvery: 1.8, ribWidth: 0.22 };

// colours as in the photos
export const COL = {
  carpet: 0x3b3d42, white: 0xe9e6df, orange: 0xf07d1a, red: 0xc8261c, black: 0x0c0c10, blue: 0x2346c8,
  navy: 0x223066, ply: 0xcfa874, turf: 0x6e9e36, rubber: 0x1c1c1c, tube: 0xf2f2f2, ceiling: 0xd9d6cf, pit: 0x161d3d,
};

// Walls, drawn as a picture each, from the pilots' end up the hall (or left to right on the end wall).
// at = metres along the wall, w = width, z/h = bottom and height. Kinds: window (grey blinds), door,
// column (a pier standing out), pipe (downpipe), sign (the numbered marker), banner, tree, mural.
export const WALLS = {
  // the white wall (left, x = -SIDE), seen from inside: along = y
  left: {
    paint: 'white', skirting: 'red',
    items: [
      { kind: 'window', at: 1.6, w: 1.6, z: 1.15, h: 1.0 },
      { kind: 'window', at: 3.4, w: 1.6, z: 1.15, h: 1.0 },
      { kind: 'column', at: 5.2, w: 0.55, sign: '5' },
      { kind: 'window', at: 6.8, w: 1.5, z: 1.15, h: 1.0 },
      { kind: 'window', at: 8.6, w: 1.5, z: 1.15, h: 1.0 },
      { kind: 'column', at: 10.4, w: 0.5 },
      { kind: 'pipe', at: 10.0 },
      { kind: 'tree', at: 10.0 },
      { kind: 'window', at: 12.0, w: 1.4, z: 1.15, h: 1.0 },
      { kind: 'window', at: 13.7, w: 1.4, z: 1.15, h: 1.0 },
      { kind: 'door', at: 16.4, w: 0.9, h: 2.1, color: 'red' },
      { kind: 'column', at: 17.3, w: 0.5, sign: '2' },
      { kind: 'window', at: 18.6, w: 1.0, z: 1.15, h: 1.0 },
      { kind: 'window', at: 19.8, w: 1.0, z: 1.15, h: 1.0 },
      { kind: 'column', at: 21.0, w: 0.5, sign: '4' },
    ],
  },
  // the orange wall (right, x = 9.5 + SIDE), seen from inside: along = y
  right: {
    paint: 'orange', skirting: null,
    items: [
      { kind: 'door', at: 1.4, w: 0.9, h: 2.1, color: 'white', glass: true },
      { kind: 'window', at: 2.6, w: 0.8, z: 1.15, h: 1.0 },
      { kind: 'column', at: 3.6, w: 0.5, sign: '1 7' },
      { kind: 'window', at: 5.0, w: 1.5, z: 1.15, h: 1.0 },
      { kind: 'window', at: 6.8, w: 1.5, z: 1.15, h: 1.0 },
      { kind: 'column', at: 8.2, w: 0.5 },
      { kind: 'pipe', at: 9.3, chequered: true },
      { kind: 'window', at: 10.6, w: 1.5, z: 1.15, h: 1.0 },
      { kind: 'window', at: 13.2, w: 1.5, z: 1.15, h: 1.0 },
      { kind: 'column', at: 14.4, w: 0.55, handle: true },
      { kind: 'window', at: 15.8, w: 1.4, z: 1.15, h: 1.0 },
      { kind: 'window', at: 17.4, w: 1.4, z: 1.15, h: 1.0 },
      { kind: 'column', at: 18.6, w: 0.55, handle: true, sign: '6' },
      { kind: 'window', at: 19.9, w: 0.8, z: 1.15, h: 1.0 },
      { kind: 'window', at: 20.9, w: 0.8, z: 1.15, h: 1.0 },
      { kind: 'door', at: 22.6, w: 0.9, h: 2.1, color: 'white' },
    ],
  },
  // the black end wall (far, y = 25.6), seen from inside: along = x from the white wall to the orange one
  end: {
    paint: 'black', skirting: null,
    items: [
    ],
  },
};

// What is on the black end wall (Janno 28.11.2026: "almost like spray-painted with the big HOBIzone logo", and
// the supporters' logos on the walls). The files are the website's (hub files/logo, 28.11.2026), in ./logos next
// to hall3d.js: the HOBIzone logo for dark backgrounds, sprayed on (rough edge, overspray, a few drips; the letter
// shapes stay), and the five supporters' logos for dark backgrounds, as they are (never sprayed, recoloured or
// stretched), in the website's order, sized by its optical heights so they look equally heavy.
export const END_ART = {
  logo: { file: 'hobizone-on-dark.svg', at: 5.0, z: 0.92, w: 5.6 },
  supporters: { z: 2.24, x0: 2.2, x1: 7.8, tallest: 0.36, logos: [
    { name: 'Saue vald', file: 'supporter-saue-vald.svg', opt: 50 },
    { name: 'Velvet', file: 'supporter-velvet.svg', opt: 34 },
    { name: 'NordRC', file: 'supporter-nordrc.svg', opt: 40 },   // a little bigger than the website's 34 (Janno 28.11.2026)
    { name: 'Küberkaitseüksus', file: 'supporter-kky.svg', opt: 52 },
    { name: 'Eesti Mudellennuühendus', file: 'supporter-mudellend.svg', opt: 56 },
  ] },
};

// The supporters on the windows too (Janno 28.11.2026: "put the other supporters' logos also on the windows, one per
// window"): the website's versions for light backgrounds (-on-light, ink instead of white: the blinds are light
// grey), in the website's order round the hall from the pilots' end, at the website's optical heights (`tallest`
// for the heaviest), never wider than the window less a margin.
export const WINDOW_ART = { tallest: 0.4, margin: 0.14, suffix: '-on-light' };

// The club's thank-you names (the ones the kiosk's TrackDay screen shows) written in white on the orange wall
// (Janno 28.11.2026), a new set each week, none highlighted. Under the windows (they run 1.15 to 2.15 m; above
// 2.3 m the wall is white), in the stretches clear of the columns, the downpipe, the benches and their steps, and the green boxes.
export const WALL_NAMES = { z0: 0.16, z1: 1.06, spans: [[3.95, 7.85], [17.3, 18.25], [18.95, 21.95]] };

// Things standing on the floor (the RC track's jumps, the benches by the orange wall). Boxes and
// shapes: x0..x1 across, y0..y1 along, h height. profile: heights along y (0..1 of the length) for ramps.
export const PROPS = [
  // the plywood hump with green turf by the red door (Janno: 7 m long, 75 cm high), a black rubber
  // kicker on the pilots' side
  { name: 'hump', x0: 0.05, x1: 2.25, y0: 15.2, y1: 22.2, side: 'ply', top: 'turf',
    profile: [[0, 0], [0.05, 0.38], [0.12, 0.72], [0.2, 0.75], [0.3, 0.5], [0.4, 0.36], [1, 0]] },
  { name: 'kicker', x0: 0.1, x1: 2.2, y0: 14.2, y1: 15.3, color: 'rubber', profile: [[0, 0], [0.85, 0.35], [1, 0.3]] },
  // the blue backdrop curving up the white wall in the far corner
  { name: 'backdrop', kind: 'quarter', x0: -SIDE, x1: 1.6, y0: 22.4, y1: 25.4, color: 'blue', r: 1.6 },
  // the black rubber tabletop in the middle near the far end
  { name: 'table-far', x0: 3.9, x1: 6.1, y0: 19.6, y1: 21.8, color: 'rubber', profile: [[0, 0], [0.3, 0.28], [0.7, 0.28], [1, 0]] },
  // the grey tabletop with a wooden side by the white wall, at the pilots' end
  { name: 'table-near', x0: 0.2, x1: 3.0, y0: 1.2, y1: 5.2, color: 'carpet', side: 'ply', profile: [[0, 0], [0.3, 0.3], [0.75, 0.3], [1, 0]] },
  // the blue mats and the pallet table at the pilots' end, orange side
  { name: 'mats', x0: 5.6, x1: 9.3, y0: 0.5, y1: 3.4, color: 'blue', h: 0.05 },
  { name: 'pallet-table', x0: 6.2, x1: 7.8, y0: 3.4, y1: 4.5, color: 'navy', profile: [[0, 0], [0.4, 0.25], [1, 0.25]] },
  { name: 'mats-mid', x0: 3.1, x1: 5.6, y0: 0.5, y1: 3.0, color: 'navy', h: 0.12 },
  // the orange benches along the orange wall, stepping down toward the pilots, then two low green boxes
  { name: 'bench', x0: 9.2, x1: 9.5 + SIDE, y0: 11.0, y1: 16.2, color: 'orange', h: 0.8 },
  { name: 'step-2', x0: 9.2, x1: 9.5 + SIDE, y0: 10.4, y1: 11.0, color: 'orange', h: 0.55 },
  { name: 'step-1', x0: 9.2, x1: 9.5 + SIDE, y0: 9.8, y1: 10.4, color: 'orange', h: 0.3 },
  { name: 'green-boxes', x0: 9.3, x1: 9.5 + SIDE, y0: 16.2, y1: 17.2, color: 'turf', h: 0.35 },
  // the steps up in the far corner on the orange side
  { name: 'stairs', kind: 'stairs', x0: 8.4, x1: 9.5 + SIDE, y0: 24.0, y1: 25.6, color: 'black', h: 0.75, steps: 4 },
];

// The RC track's edges: white tubes on the carpet. Smooth lines through these points; loops are closed.
// Drawn by eye from the photos (Janno: "it does not have to be accurate, just familiar").
export const TUBES = [
  { pts: [[8.8, 19.6], [7.6, 18.2], [6.0, 16.6], [5.1, 14.5], [5.0, 10.0], [5.0, 6.6]], tip: 0.5 },   // the long middle divider, a teardrop at the pilots' end
  { pts: [[2.7, 5.2], [2.8, 10.5], [3.0, 13.6], [2.7, 15.0], [2.6, 22.0], [2.0, 23.4]] },             // along the hump to the blue backdrop
  { pts: [[7.0, 6.2], [7.5, 9.0], [8.0, 11.2]], tip: 0.55 },                                         // the coil by the orange benches
  { pts: [[3.6, 22.2], [3.9, 24.3], [6.0, 24.8], [7.8, 24.2], [8.3, 22.6], [7.2, 21.3]] },             // round the far table
  { pts: [[9.3, 4.7], [7.0, 4.8], [5.9, 4.3], [5.6, 2.2], [5.1, 0.7]] },                               // round the blue mats
  { pts: [[3.4, 9.2], [3.9, 11.0], [4.0, 12.6]] },
];

// The pilots' end: a wooden rail with orange posts and netting just behind y = 0, grass along it,
// the pit beyond (tables and PCs on a blue floor).
export const RAIL = { y: -0.35, h: 1.05, postEvery: 1.6, grass: 0.35, banner: { at: 6.4, w: 1.6, text: 'GEMFAN' }, pitDepth: 2.5 };

// Behind the rail (Janno 1.12.2026, ~50 photos; by eye, nothing measured): the pit, a blue-floored room the full
// width of the hall with long tables, chairs and RC car bodies hanging from cables under the ceiling; behind its back
// wall the workshop (white wall's side, benches round the walls under car bodies, green shelves) and the lobby
// (orange wall's side, a black floor: sofas, the old shop's pegboards and shelves, the kitchen niche under the
// HOBIshop sign, the WC, shoes and coats, the HOBIzone RC Racing Club logo), reached from the pit through a black
// curtain. Walls' items: at = the hall's y on side walls, x on back and front walls, as in WALLS.
export const PIT = {
  back: -7.4, ceil: 2.92, beamEvery: 2.4,                        // Janno's sketch (1.12.2026): the pit is 7 m deep
  floor: 0x2f4fb8, rd: null,                                      // layout from Janno's marked-up plan, 1.12.2026 19:03
  gaps: [[1.6, 2.5], [8.2, 9.4]],                                 // the pit's back wall: the build room's door, the curtain
  left: { paint: 'white', items: [          // x = -SIDE, the white wall's side
    { kind: 'panel', at: -1.0, w: 1.0, z: 0.8, h: 0.8, color: 0xc8261c },
    { kind: 'window', at: -3.0, w: 1.3, z: 1.1, h: 1.0, view: 'street' },
    { kind: 'column', at: -4.4, w: 0.5 },
    { kind: 'window', at: -5.8, w: 1.3, z: 1.1, h: 1.0, view: 'street' },
  ] },
  right: { paint: 'white', items: [         // x = 9.5 + SIDE: windows with blinds, trophies, the wire grid
    { kind: 'aircon', at: -1.2, z: 2.4, w: 0.9 },
    { kind: 'window', at: -2.7, w: 1.2, z: 1.2, h: 1.0 },
    { kind: 'trophies', at: -3.4, w: 2.4, z: 1.15 },
    { kind: 'window', at: -4.1, w: 1.2, z: 1.2, h: 1.0 },
    { kind: 'grid', at: -5.9, w: 1.6, z: 0.95, h: 1.4 },
  ] },
  backWall: { paint: 'white', items: [      // y = back, seen from the pit; along = x
    { kind: 'door', at: 2.05, w: 0.9, h: 2.05, color: 'wood', open: true },
    { kind: 'pegboard', at: 3.0, w: 0.7, z: 1.3, h: 0.7 },
    { kind: 'notice', at: 6.0, z: 1.3, text: 'Main Results' },
    { kind: 'curtain', at: 8.8, w: 1.2, h: 2.15 },
  ] },
  furniture: [
    { kind: 'counter', x0: -SIDE, x1: 9.5 + SIDE, y0: -0.62, y1: -0.36, h: 1.12 },
    { kind: 'planter', x0: -SIDE, x1: 9.5 + SIDE, y0: -0.36, y1: -0.04, h: 0.3 },
    { kind: 'desk', x0: -0.45, x1: 0.85, y0: -1.37, y1: -0.67, h: 0.74, color: 0xa8402a, pc: true },   // the L-shaped timing desk, reddish
    { kind: 'desk', x0: -0.45, x1: 0.28, y0: -2.4, y1: -1.37, h: 0.74, color: 0xa8402a },
    { kind: 'screen', x: 1.6, y: -1.07, w: 1.1, h: 0.66, z: 1.25, rot: 24 },                      // the big screen, angled
    { kind: 'table', x0: 8.28, x1: 8.97, y0: -1.96, y1: -0.67, h: 0.75, color: 0xe2e2dc },
    { kind: 'table', x0: 9.23, x1: 9.96, y0: -7.28, y1: -2.07, h: 0.75, color: 0xe2e2dc },        // by the windows
    { kind: 'table', x0: -0.43, x1: 2.02, y0: -4.18, y1: -2.98, h: 0.76, color: 0xd8431c },       // the red table
    { kind: 'table', x0: -0.43, x1: 2.02, y0: -6.21, y1: -5.0, h: 0.75, color: 0x55585e },          // covered in felt
    { kind: 'table', x0: 3.53, x1: 5.44, y0: -7.28, y1: -2.98, h: 0.75, color: 0xe2e2dc },        // the big white tables, pushed together
    { kind: 'gantry', x0: 3.4, x1: 5.57, y0: -7.1, y1: -3.15, h: 2.0 },
    { kind: 'table', x0: 6.96, x1: 7.63, y0: -4.39, y1: -3.11, h: 0.75, color: 0xe2e2dc },
    { kind: 'table', x0: 6.67, x1: 7.9, y0: -7.3, y1: -4.6, h: 0.75, color: 0x55585e },             // covered in felt
    { kind: 'lockers', x0: 0.55, x1: 1.5, y0: -7.38, y1: -6.9, h: 1.85 },
    { kind: 'rack', x0: -0.45, x1: 0.45, y0: -7.38, y1: -6.95, h: 1.6 },
  ],
  stools: { y: -0.95, x0: 2.6, x1: 8.0, every: 0.8 },
  chairs: [
    { x: 0.5, y: -1.75, rot: 90, c: 'office' }, { x: 1.2, y: -2.0, rot: 140, c: 'office' },
    ...[0.1, 0.9, 1.6].flatMap((x) => [{ x, y: -2.6, rot: 180, c: 'office' }, { x, y: -4.55, rot: 0, c: 'black' }, { x, y: -6.5, rot: 0, c: 'black' }]),
    ...[-3.5, -4.5, -5.5, -6.6].flatMap((y) => [{ x: 3.15, y, rot: -90, c: 'black' }, { x: 5.8, y, rot: 90, c: 'wood' }]),
    ...[-2.6, -3.6, -4.6, -5.6, -6.6].map((y) => ({ x: 8.85, y, rot: -90, c: 'black' })),
    { x: 7.3, y: -2.75, rot: 180, c: 'wood' }, { x: 8.0, y: -5.4, rot: 90, c: 'wood' }, { x: 8.0, y: -6.6, rot: 90, c: 'wood' },
  ],
  bodies: [ { x0: 0.4, y0: -6.6, x1: 5.0, y1: -6.6 }, { x0: 6.3, y0: -1.6, x1: 6.3, y1: -7.0 }, { x0: 8.3, y0: -2.2, x1: 8.3, y1: -7.0 }, { x0: 2.4, y0: -2.3, x1: 8.0, y1: -2.3 } ],
  // the build room (Janno's "building", 4 m wide), the lobby beside it, 7 m deep; the stairs, the way out and the
  // kitchen beyond them
  workshop: {
    x0: -SIDE, x1: 3.5, y0: -14.4, y1: -7.4, ceil: 2.6, floor: 0x2f4fb8,
    door: [-13.25, -12.35],                                     // into the lobby, near the back
    walls: {
      left: { paint: 'cream', items: [ { kind: 'window', at: -10.4, w: 1.4, z: 1.1, h: 0.9 }, { kind: 'window', at: -12.6, w: 1.0, z: 1.1, h: 0.9 }, { kind: 'bodies', at: -10.8, w: 6.0, z: 1.45 } ] },
      back: { paint: 'blue', items: [ { kind: 'bodies', at: 1.3, w: 3.0, z: 1.45 }, { kind: 'whiteboard', at: 3.05, w: 0.7, z: 0.9, h: 1.1 } ] },
      right: { paint: 'cream', items: [ { kind: 'door', at: -12.8, w: 0.9, h: 2.05, color: 'wood' } ] },
      front: { paint: 'cream', items: [ { kind: 'door', at: 2.05, w: 0.9, h: 2.05, color: 'wood', open: true }, { kind: 'pegboard', at: 0.8, w: 1.0, z: 0.95, h: 0.6 } ] },
    },
    furniture: [
      { kind: 'bench', x0: -SIDE, x1: 0.05, y0: -13.8, y1: -7.45, h: 0.86 },
      { kind: 'bench', x0: -SIDE, x1: 3.45, y0: -14.4, y1: -13.8, h: 0.86 },
      { kind: 'shelves', x0: 2.88, x1: 3.49, y0: -12.1, y1: -7.45, h: 2.2 },
    ],
    turf: [],
    chairs: [ { x: 0.55, y: -9.0, rot: 90, c: 'office' }, { x: 0.55, y: -10.5, rot: 90, c: 'office' }, { x: 0.55, y: -12.0, rot: 90, c: 'office' }, { x: 1.3, y: -13.3, rot: 180, c: 'office' }, { x: 2.4, y: -13.3, rot: 180, c: 'office' } ],
  },
  lobby: {
    x0: 3.5, x1: 9.5 + SIDE, y0: -14.4, y1: -7.4, ceil: 2.75, floor: 0x16171a,
    // the WC and the lift shaft in its corner by the pit and the build room (Janno: nobody goes in), a closed block
    block: { x0: 3.5, x1: 8.18, y0: -12.1, y1: -7.4, door: 4.4,
      faces: { south: [ { kind: 'door', at: 4.4, w: 0.85, h: 2.05, color: 'white', wc: true }, { kind: 'shoes', at: 6.4, w: 1.0 }, { kind: 'clubLogo', at: 6.6, z: 1.75 } ],
               east: [ { kind: 'results', at: -8.8, w: 1.6, z: 1.2 }, { kind: 'posters', at: -8.8, w: 1.6 }, { kind: 'art', at: -10.6, z: 1.2 } ] } },
    walls: {
      left: { paint: 'white', items: [ { kind: 'door', at: -12.8, w: 0.9, h: 2.05, color: 'wood' } ] },
      back: { paint: 'white', items: [ { kind: 'door', at: 4.75, w: 0.95, h: 2.05, color: 'white' }, { kind: 'kitchen', at: 9.0, w: 1.6, h: 2.1 } ] },
      right: { paint: 'white', items: [ { kind: 'shop', at: -8.7, w: 2.4 }, { kind: 'pegboard', at: -11.4, w: 1.5, z: 0.9, h: 1.2 }, { kind: 'aircon', at: -13.6, z: 2.35, w: 0.9 } ] },
      front: { paint: 'white', items: [ { kind: 'curtain', at: 8.8, w: 1.2, h: 2.15 } ] },
    },
    furniture: [
      { kind: 'sofa', x0: 9.3, x1: 10.0, y0: -12.2, y1: -10.5, color: 0x6e4a36 },
      { kind: 'sofa', x0: 9.3, x1: 10.0, y0: -13.9, y1: -12.4, color: 0xe8d9b5 },
      { kind: 'bartable', x: 9.1, y: -8.3 },
      { kind: 'ottoman', x: 8.6, y: -9.6 },
      { kind: 'coatrack', x: 6.0, y: -13.6 },
    ],
    turf: [ { x0: 3.52, x1: 4.6, y0: -14.35, y1: -12.1 } ],
    stools: [ { x: 8.6, y: -8.6 }, { x: 9.5, y: -8.9 } ],
  },
  beyond: { y0: -16.9, rooms: [ { name: 'STAIRS', x0: -SIDE, x1: 3.5 }, { name: 'WAY OUT', x0: 3.5, x1: 5.57 }, { name: 'KITCHEN', x0: 5.57, x1: 9.5 + SIDE } ] },
};

/** What a quad bumps into behind the rail when the rooms are on (the sim): boxes {x0, x1, y0, y1, z0, z1} in metres.
    The walls with their doorways, the lower ceilings, the beams, and the bigger furniture (not chairs or stools). The
    hall's own end wall too, as the sim's room reaches past it to stay centred on the hall. */
export function pitSolids() {
  const P = PIT, out = [], xr = 9.5 + SIDE, W = { y0: P.back - 0.05, y1: P.back + 0.05 };
  const add = (x0, x1, y0, y1, z0, z1) => { if (z1 - z0 > 0.02) out.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0: Math.min(y0, y1), y1: Math.max(y0, y1), z0, z1 }); };
  add(-SIDE, xr, 25.6, 25.85, 0, CEIL.middle + 0.1);                                   // the black end wall
  // the pit's back wall with the build room's door and the curtain
  const gaps = P.gaps; let x = -SIDE;
  for (const [g0, g1] of gaps) { add(x, g0, W.y0, W.y1, 0, P.ceil); add(g0, g1, W.y0, W.y1, 2.1, P.ceil); x = g1; }
  add(x, xr, W.y0, W.y1, 0, P.ceil);
  // the wall between the build room and the lobby, its door
  const R = P.workshop, L = P.lobby;
  const [d0, d1] = R.door;
  add(R.x1 - 0.05, R.x1 + 0.05, R.y0, d0, 0, P.ceil); add(R.x1 - 0.05, R.x1 + 0.05, d1, R.y1, 0, P.ceil); add(R.x1 - 0.05, R.x1 + 0.05, d0, d1, 2.05, P.ceil);
  if (L.block) add(L.block.x0, L.block.x1, L.block.y0, L.block.y1, 0, P.ceil);   // the closed room
  add(R.x0, R.x1, R.y0, R.y1, R.ceil, P.ceil + 0.1); add(L.x0, L.x1, L.y0, L.y1, L.ceil, P.ceil + 0.1);   // their lower ceilings
  for (let y = RAIL.y - 1.2; y > P.back; y -= P.beamEvery) add(-SIDE, xr, y - 0.15, y + 0.15, P.ceil - 0.28, P.ceil);
  for (const f of [...P.furniture, ...R.furniture, ...L.furniture]) {
    const k = f.kind;
    if (k === 'table' || k === 'desk') add(f.x0, f.x1, f.y0, f.y1, f.h - 0.04, f.h);
    else if (k === 'counter') add(f.x0, f.x1, f.y0 - 0.02, f.y1 + 0.3, 0, f.h);        // the counter and the rail under it
    else if (k === 'gantry') { add(f.x0 - 0.05, f.x1 + 0.05, f.y0 - 0.05, f.y1 + 0.05, f.h, f.h + 0.25); for (const gx of [f.x0, f.x1]) for (const gy of [f.y0, f.y1]) add(gx - 0.05, gx + 0.05, gy - 0.05, gy + 0.05, 0, f.h); }
    else if (k === 'screen') add(f.x - f.w / 2, f.x + f.w / 2, f.y - 0.25, f.y + 0.25, f.z, f.z + f.h);
    else if (k === 'armchair') add(f.x - 0.4, f.x + 0.4, f.y - 0.35, f.y + 0.35, 0, 0.75);
    else if (k === 'bench') add(f.x0, f.x1, f.y0, f.y1, f.h - 0.04, f.h);
    else if (k === 'sofa') add(f.x0, f.x1, f.y0, f.y1, 0, 0.75);
    else if (k === 'bartable') add(f.x - 0.42, f.x + 0.42, f.y - 0.42, f.y + 0.42, 1.0, 1.07);
    else if (k === 'ottoman') add(f.x - 0.25, f.x + 0.25, f.y - 0.25, f.y + 0.25, 0, 0.42);
    else if (f.h && f.x0 !== undefined && k !== 'coatrack') add(f.x0, f.x1, f.y0, f.y1, 0, f.h + (k === 'lockers' ? 0.35 : 0));
  }
  return out;
}

/** How high the floor is here: the top of a jump or mat a piece would stand on (0 = the carpet).
    A gate put on the hump goes on the hump (Janno 26.11.2026). */
export function floorAt(x, y) {
  let h = 0;
  for (const pr of PROPS) {
    if (pr.kind || x < pr.x0 || x > pr.x1 || y < pr.y0 || y > pr.y1) continue;
    if (pr.profile) {
      const u = (y - pr.y0) / (pr.y1 - pr.y0), p = pr.profile;
      for (let i = 1; i < p.length; i++) if (u <= p[i][0]) { const t = (u - p[i - 1][0]) / ((p[i][0] - p[i - 1][0]) || 1); h = Math.max(h, p[i - 1][1] + t * (p[i][1] - p[i - 1][1])); break; }
    } else if (pr.h) h = Math.max(h, pr.h);
  }
  return Math.round(h * 1000) / 1000;
}
