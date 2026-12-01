// The HOBIzone hall as three.js objects (Janno 26.11.2026, photos): walls as pictures, the ceiling
// slopes and ribs, the RC track's jumps and tubes, the benches, the pilots' rail. Shared by the track
// page's 3D (track.html) and the HOBIzone sim (sim.hobizone.org, Janno 28.11.2026), so the hall looks
// the same in both. Pure drawing from hall.js; THREE is the global from three.min.js (or the sim's own).
// buildHall(scene, V): V(x, y, z) maps a hall point (x across, y up the hall, z up, metres) to a
// THREE.Vector3; sizes are in metres, so a caller that needs another scale scales the group it passes.
import { HALL, RAILS } from './trackgen.js';
import { SIDE, CEIL, COL, WALLS, PROPS, TUBES, RAIL, END_ART, WALL_NAMES, WINDOW_ART, PIT } from './hall.js';

let V = null;
export const CSS = (n) => '#' + n.toString(16).padStart(6, '0');
const vault = (x) => CEIL.side + (CEIL.middle - CEIL.side) * (1 - Math.abs((x + SIDE) - (HALL.w / 2 + SIDE)) / (HALL.w / 2 + SIDE));
function wallPicture(wall, len, h, flip, from = 0) { // items' at = metres in the track frame; the picture starts at from
  const K = 110, c = document.createElement('canvas');
  c.width = Math.min(4096, Math.round(len * K)); c.height = Math.round(h * K);
  const k = c.width / len, g = c.getContext('2d');
  const X = (a) => (flip ? len - (a - from) : a - from) * k, Y = (z) => (h - z) * k;
  const paint = wall.paint === 'orange' ? CSS(COL.orange) : wall.paint === 'black' ? CSS(COL.black) : wall.paint === 'cream' ? '#e6dcc4' : wall.paint === 'blue' ? '#b9c7d4' : CSS(COL.white);
  g.fillStyle = paint; g.fillRect(0, 0, c.width, c.height);
  if (wall.paint === 'orange') { g.fillStyle = CSS(COL.white); g.fillRect(0, 0, c.width, Y(2.3)); }    // the white band under the ceiling
  else if (wall.paint !== 'black') { g.fillStyle = 'rgba(0,0,0,.05)'; for (let i = 0; i < 40; i++) g.fillRect(Math.random() * c.width, Y(0.2 + Math.random() * 1.8), 2 + Math.random() * 6, 8 + Math.random() * 40); }
  if (wall.skirting === 'red') { g.fillStyle = CSS(COL.red); g.fillRect(0, Y(0.12), c.width, 0.12 * k); }
  const sign = (a, z, text) => {
    const w = 0.24 * k, x = X(a) - w / 2, y = Y(z + 0.36);
    g.fillStyle = '#fff'; g.fillRect(x, y, w, 0.36 * k);
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#fff' : CSS(COL.red); g.fillRect(x + i * w / 4, y, w / 4, 0.05 * k); g.fillRect(x + i * w / 4, y + 0.31 * k, w / 4, 0.05 * k); }
    g.fillStyle = '#111'; g.font = `600 ${0.17 * k}px Archivo, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, X(a), y + 0.18 * k);
  };
  for (const it of wall.items) {
    const x0 = X(it.at - (it.w || 0) / 2), x1 = X(it.at + (it.w || 0) / 2), L = Math.min(x0, x1), W = Math.abs(x1 - x0);
    if (it.kind === 'window' && it.view === 'street') {   // no blinds: the grey sky and the red shop across the road
      g.fillStyle = CSS(COL.white); g.fillRect(L - 0.06 * k, Y(it.z + it.h + 0.06), W + 0.12 * k, (it.h + 0.12) * k);
      const sky = g.createLinearGradient(0, Y(it.z + it.h), 0, Y(it.z)); sky.addColorStop(0, '#4d5b74'); sky.addColorStop(1, '#9aa6b8');
      g.fillStyle = sky; g.fillRect(L, Y(it.z + it.h), W, it.h * k);
      g.fillStyle = '#d8232a'; g.fillRect(L, Y(it.z + it.h * 0.48), W, it.h * 0.36 * k);
      g.fillStyle = '#b81c22'; for (let x = L; x < L + W; x += 0.03 * k) g.fillRect(x, Y(it.z + it.h * 0.42), 1, it.h * 0.3 * k);
      g.fillStyle = '#5a5e64'; g.fillRect(L, Y(it.z + it.h * 0.12), W, it.h * 0.12 * k);
      g.fillStyle = '#e9e6df'; g.fillRect(L + W / 2 - 0.03 * k, Y(it.z + it.h), 0.06 * k, it.h * k);
    } else if (it.kind === 'window') {
      g.fillStyle = CSS(COL.white); g.fillRect(L - 0.06 * k, Y(it.z + it.h + 0.06), W + 0.12 * k, (it.h + 0.12) * k);
      g.fillStyle = '#b9bcc0'; g.fillRect(L, Y(it.z + it.h), W, it.h * k);
      g.fillStyle = '#8d9196'; for (let z = it.z; z < it.z + it.h; z += 0.035) g.fillRect(L, Y(z), W, 1);
      g.fillStyle = '#6f7378'; g.fillRect(L + W / 2 - 1, Y(it.z + it.h), 2, it.h * k);
    } else if (it.kind === 'door' && it.open) {   // an open doorway: the dark room beyond, the wooden door swung in
      g.fillStyle = '#5b3a24'; g.fillRect(L - 0.06 * k, Y(it.h + 0.06), W + 0.12 * k, (it.h + 0.06) * k);
      g.fillStyle = '#1a2340'; g.fillRect(L, Y(it.h), W, it.h * k);
      g.fillStyle = '#2b44a8'; g.fillRect(L, Y(0.02) - 0.25 * k, W, 0.25 * k);
      g.fillStyle = '#c99a52'; g.fillRect(L, Y(it.h), 0.08 * k, it.h * k);
    } else if (it.kind === 'door') {
      g.fillStyle = it.color === 'red' ? '#9b1d17' : it.color === 'wood' ? '#c99a52' : '#f4f4f4'; g.fillRect(L, Y(it.h), W, it.h * k);
      g.strokeStyle = '#222'; g.lineWidth = 3; g.strokeRect(L, Y(it.h), W, it.h * k);
      if (it.glass && it.double) { g.fillStyle = '#8f9aa6'; g.fillRect(L + 0.08 * k, Y(it.h - 0.1), W / 2 - 0.12 * k, (it.h - 0.2) * k); g.fillRect(L + W / 2 + 0.04 * k, Y(it.h - 0.1), W / 2 - 0.12 * k, (it.h - 0.2) * k); g.fillStyle = '#c6ccd2'; g.fillRect(L + 0.08 * k, Y(it.h * 0.55), W - 0.16 * k, 0.05 * k); }
      else if (it.glass) { g.fillStyle = '#2b3138'; g.fillRect(L + 0.1 * k, Y(it.h - 0.15), W - 0.2 * k, (it.h - 0.9) * k); }
      if (it.wc) { g.fillStyle = '#fff'; g.fillRect(L + 0.15 * k, Y(1.85), W - 0.3 * k, 0.3 * k); g.fillStyle = '#111'; g.font = `700 ${0.2 * k}px Archivo, sans-serif`; g.textAlign = 'center'; g.fillText('WC', X(it.at), Y(1.64)); }
      if (it.lit) { g.fillStyle = '#3346c8'; g.fillRect(L + 0.1 * k, Y(it.h - 0.1), W - 0.2 * k, (it.h - 0.2) * k); g.fillStyle = '#fff'; g.font = `800 ${0.18 * k}px Archivo, sans-serif`; g.textAlign = 'center'; g.fillText('5€', X(it.at), Y(1.2)); }
    } else if (it.kind === 'curtain') {   // a doorway hung with black curtains, the next room lit beyond
      g.fillStyle = '#c8cdd8'; g.fillRect(L, Y(it.h), W, it.h * k);
      g.fillStyle = '#2f4fb8'; g.fillRect(L, Y(0.6), W, 0.6 * k);
      g.fillStyle = '#0d0d0f'; g.fillRect(L - 0.15 * k, Y(it.h + 0.05), W * 0.42 + 0.15 * k, (it.h + 0.05) * k); g.fillRect(L + W * 0.62, Y(it.h + 0.05), W * 0.38 + 0.15 * k, (it.h + 0.05) * k);
      g.fillStyle = 'rgba(255,255,255,.06)'; for (let x = L - 0.1 * k; x < L + W + 0.1 * k; x += 0.09 * k) g.fillRect(x, Y(it.h), 2, it.h * k);
    } else if (it.kind === 'trophies') {   // a white sill with cups along it
      g.fillStyle = '#f0f0ec'; g.fillRect(L, Y(it.z), W, 0.05 * k);
      for (let x = L + 0.06 * k, i = 0; x < L + W - 0.06 * k; x += 0.13 * k, i++) { const h = (0.18 + (i * 7 % 5) * 0.05) * k; g.fillStyle = i % 3 ? '#c9ccd0' : '#d8b25a'; g.fillRect(x, Y(it.z) - h, 0.07 * k, h * 0.7); g.beginPath(); g.ellipse(x + 0.035 * k, Y(it.z) - h, 0.06 * k, 0.04 * k, 0, 0, 7); g.fill(); }
    } else if (it.kind === 'grid') {   // the white wire grid: a red ring with a whoop in it, first-aid bags
      g.strokeStyle = '#e8e8e4'; g.lineWidth = 2; for (let x = L; x <= L + W; x += 0.07 * k) { g.beginPath(); g.moveTo(x, Y(it.z + it.h)); g.lineTo(x, Y(it.z)); g.stroke(); } for (let z = it.z; z <= it.z + it.h; z += 0.07) { g.beginPath(); g.moveTo(L, Y(z)); g.lineTo(L + W, Y(z)); g.stroke(); }
      g.strokeStyle = '#d92b2b'; g.lineWidth = 0.05 * k; g.beginPath(); g.arc(L + W * 0.25, Y(it.z + it.h * 0.65), 0.25 * k, 0, 7); g.stroke();
      g.fillStyle = '#444'; g.fillRect(L + W * 0.25 - 0.1 * k, Y(it.z + it.h * 0.7), 0.2 * k, 0.12 * k);
      g.fillStyle = '#d92b2b'; g.fillRect(L + W * 0.62, Y(it.z + it.h * 0.95), 0.35 * k, 0.45 * k); g.fillRect(L + W * 0.66, Y(it.z + it.h * 0.55), 0.3 * k, 0.32 * k);
      g.fillStyle = '#fff'; g.fillRect(L + W * 0.62 + 0.15 * k, Y(it.z + it.h * 0.95) + 0.12 * k, 0.05 * k, 0.15 * k); g.fillRect(L + W * 0.62 + 0.1 * k, Y(it.z + it.h * 0.95) + 0.17 * k, 0.15 * k, 0.05 * k);
    } else if (it.kind === 'kitchen') {   // the niche: a yellow-green wall, white cupboards and the stove, the fridge
      g.fillStyle = '#f6f6f2'; g.fillRect(L - 0.12 * k, Y(it.h + 0.12), W + 0.24 * k, (it.h + 0.12) * k);
      g.fillStyle = '#b9b72a'; g.fillRect(L, Y(it.h), W, it.h * k);
      g.fillStyle = '#f2f2ee'; g.fillRect(L + 0.05 * k, Y(1.55), 0.45 * k, 1.55 * k);
      g.fillStyle = '#f2f2ee'; g.fillRect(L + 0.55 * k, Y(0.88), W - 0.6 * k, 0.88 * k); g.fillStyle = '#2b2b2b'; g.fillRect(L + 0.55 * k, Y(0.9), W - 0.6 * k, 0.03 * k);
      g.fillStyle = '#111'; g.fillRect(L + 0.65 * k, Y(0.65), 0.4 * k, 0.28 * k);
      g.fillStyle = '#777'; for (let x = L + 1.15 * k; x < L + W - 0.1 * k; x += 0.2 * k) g.fillRect(x, Y(0.75), 0.12 * k, 0.012 * k);
      g.fillStyle = '#c22'; g.fillRect(L + 0.6 * k, Y(1.45), 0.1 * k, 0.25 * k);
      // HOBIshop over it
      g.fillStyle = '#16213d'; g.font = `900 ${0.3 * k}px Impact, "Big Shoulders", sans-serif`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText('HOBI', L - 0.05 * k, Y(it.h + 0.2));
      g.font = `400 ${0.32 * k}px Archivo, sans-serif`; g.fillText('shop', L + 0.72 * k, Y(it.h + 0.2)); g.font = `400 ${0.12 * k}px Archivo, sans-serif`; g.fillText('*saue', L + 1.45 * k, Y(it.h + 0.48));
    } else if (it.kind === 'clubLogo') {   // HOBIZONE RC RACING CLUB, BUILD. RACE. CRASH. REPEAT., painted on the wall
      g.fillStyle = '#26282d'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.font = `900 italic ${0.36 * k}px Impact, "Big Shoulders", sans-serif`; g.fillText('HOBIZONE', X(it.at), Y(it.z));
      g.font = `800 italic ${0.08 * k}px Archivo, sans-serif`; g.fillText('RC RACING CLUB', X(it.at) + 0.3 * k, Y(it.z + 0.3)); g.fillText('BUILD. RACE. CRASH. REPEAT.', X(it.at) - 0.15 * k, Y(it.z - 0.12));
    } else if (it.kind === 'art') {   // the skull drawn on a board
      g.fillStyle = '#f1ead6'; g.fillRect(X(it.at) - 0.18 * k, Y(it.z + 0.7), 0.36 * k, 0.7 * k);
      g.strokeStyle = '#111'; g.lineWidth = 0.012 * k; g.beginPath(); g.arc(X(it.at), Y(it.z + 0.48), 0.11 * k, 0, 7); g.stroke();
      g.strokeStyle = '#d04ab0'; g.beginPath(); g.arc(X(it.at), Y(it.z + 0.48), 0.13 * k, 2, 4); g.stroke(); g.strokeStyle = '#3aa0e0'; g.beginPath(); g.arc(X(it.at), Y(it.z + 0.48), 0.14 * k, 4.2, 5.4); g.stroke();
    } else if (it.kind === 'shoes') {   // the green shoe rack
      g.strokeStyle = '#2f6b45'; g.lineWidth = 0.025 * k; for (let z = 0.3; z < 1.2; z += 0.25) { g.beginPath(); g.moveTo(L, Y(z)); g.lineTo(L + W, Y(z)); g.stroke(); }
      g.beginPath(); g.moveTo(L, Y(1.25)); g.lineTo(L, Y(0)); g.moveTo(L + W, Y(1.25)); g.lineTo(L + W, Y(0)); g.stroke();
      for (let z = 0.3, i = 0; z < 1.2; z += 0.25) for (let x = L + 0.08 * k; x < L + W - 0.15 * k; x += 0.26 * k, i++) { g.fillStyle = ['#222', '#bbb', '#3a8f8a', '#555'][i % 4]; g.fillRect(x, Y(z + 0.1), 0.18 * k, 0.09 * k); }
    } else if (it.kind === 'shop') {   // the old shop's white shelving with pegboards and high windows
      g.fillStyle = '#f1f1ee'; g.fillRect(L, Y(2.05), W, 2.05 * k);
      g.fillStyle = '#3b4553'; g.fillRect(L + 0.2 * k, Y(2.35), W * 0.38, 0.28 * k); g.fillRect(L + W * 0.55, Y(2.35), W * 0.38, 0.28 * k);
      g.fillStyle = '#9a9890'; for (let x = L + W * 0.45; x < L + W; x += 0.04 * k) for (let z = 0.5; z < 1.9; z += 0.04) g.fillRect(x, Y(z), 2, 2);
      g.fillStyle = '#e8e8e4'; g.fillRect(L, Y(0.95), W * 0.45, 0.04 * k); g.fillRect(L + W * 0.48, Y(1.35), W * 0.3, 0.03 * k);
      g.fillStyle = '#b7202a'; g.fillRect(L + W * 0.5, Y(1.52), 0.5 * k, 0.1 * k); g.fillStyle = '#222'; g.fillRect(L + W * 0.5 + 0.5 * k, Y(1.49), 0.6 * k, 0.02 * k);
      g.fillStyle = '#d8b25a'; g.fillRect(L + 0.4 * k, Y(1.4), 0.08 * k, 0.45 * k);
      g.fillStyle = '#1b6fd0'; for (let x = L + W * 0.55; x < L + W * 0.9; x += 0.12 * k) g.fillRect(x, Y(0.75), 0.08 * k, 0.12 * k);
    } else if (it.kind === 'results') {   // printed race results clipped to the wall
      for (let i = 0; i < 8; i++) { const x = L + (i % 4) * W / 4 + 0.03 * k, z = it.z + (i < 4 ? 0.45 : 0); g.fillStyle = '#fafafa'; g.fillRect(x, Y(z + 0.35), 0.24 * k, 0.33 * k); g.fillStyle = '#999'; for (let r = 0; r < 9; r++) g.fillRect(x + 0.02 * k, Y(z + 0.3 - r * 0.03), 0.2 * k, 1); g.fillStyle = '#111'; g.fillRect(x + 0.1 * k, Y(z + 0.37), 0.04 * k, 0.03 * k); }
    } else if (it.kind === 'posters') {   // two big recruiting boards leaning on the wall
      for (const [dx, col] of [[0, '#22336b'], [0.85, '#4a5a34']]) { g.fillStyle = col; g.fillRect(L + dx * k, Y(1.0), 0.8 * k, 1.0 * k); g.fillStyle = '#9fb4c4'; g.fillRect(L + dx * k + 0.1 * k, Y(0.88), 0.6 * k, 0.7 * k); g.fillStyle = '#fff'; g.fillRect(L + dx * k + 0.08 * k, Y(0.97), 0.64 * k, 0.04 * k); }
    } else if (it.kind === 'panel') {   // a painted panel; names: the club's history written on it; clock
      g.fillStyle = CSS(it.color); g.fillRect(L, Y(it.z + it.h), W, it.h * k);
      if (it.names) { g.fillStyle = 'rgba(40,20,0,.55)'; for (let z = it.z + it.h - 0.35, i = 0; z > 0.5; z -= 0.06, i++) g.fillRect(L + 0.1 * k + (i % 3) * 0.02 * k, Y(z), (0.25 + (i * 37 % 30) / 100) * k, 0.025 * k); }
      if (it.clock) { const cx = X(it.at) + 0.2 * k, cy = Y(1.75); g.fillStyle = '#fafafa'; g.beginPath(); g.arc(cx, cy, 0.17 * k, 0, 7); g.fill(); g.strokeStyle = '#333'; g.lineWidth = 0.015 * k; g.stroke(); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 0.08 * k, cy - 0.06 * k); g.moveTo(cx, cy); g.lineTo(cx - 0.02 * k, cy - 0.13 * k); g.stroke(); }
    } else if (it.kind === 'aircon') {
      g.fillStyle = '#c9ccd0'; g.fillRect(L, Y(it.z + 0.3), W, 0.3 * k); g.fillStyle = '#9ea2a7'; g.fillRect(L, Y(it.z + 0.06), W, 0.04 * k);
    } else if (it.kind === 'notice') {
      g.fillStyle = '#f5f2e8'; g.fillRect(X(it.at) - 0.22 * k, Y(it.z + 0.3), 0.44 * k, 0.3 * k);
      g.fillStyle = '#222'; g.font = `600 ${0.035 * k}px Archivo, sans-serif`; g.textAlign = 'center'; g.fillText(it.text, X(it.at), Y(it.z + 0.2));
    } else if (it.kind === 'pegboard') {
      g.fillStyle = '#eceae4'; g.fillRect(L, Y(it.z + it.h), W, it.h * k);
      g.fillStyle = '#9a9890'; for (let x = L + 0.03 * k; x < L + W; x += 0.04 * k) for (let z = it.z + 0.03; z < it.z + it.h; z += 0.04) g.fillRect(x, Y(z), 2, 2);
      g.fillStyle = '#c8261c'; g.beginPath(); g.arc(L + W * 0.25, Y(it.z + it.h * 0.55), 0.13 * k, 0, 7); g.lineWidth = 0.03 * k; g.strokeStyle = '#c8261c'; g.stroke();
    } else if (it.kind === 'whiteboard') {
      g.fillStyle = '#d7a91f'; g.fillRect(L - 0.4 * k, 0, W + 0.8 * k, c.height);
      g.fillStyle = '#f1f2f4'; g.fillRect(L, Y(it.z + it.h), W, it.h * k); g.strokeStyle = '#999'; g.lineWidth = 3; g.strokeRect(L, Y(it.z + it.h), W, it.h * k);
      g.strokeStyle = '#333'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 6; i++) { g.moveTo(L + 0.1 * k + i * 0.13 * k, Y(it.z + 0.3 + (i % 3) * 0.2)); g.quadraticCurveTo(L + 0.2 * k + i * 0.13 * k, Y(it.z + 0.6), L + 0.15 * k + i * 0.13 * k, Y(it.z + 0.9)); } g.stroke();
    } else if (it.kind === 'bodies') {   // RC car bodies hung on the wall over the bench, and the shelf under them
      g.fillStyle = '#a07040'; g.fillRect(L, Y(it.z - 0.25), W, 0.04 * k);
      for (let x = L + 0.1 * k, i = 0; x < L + W - 0.2 * k; x += (0.24 + (i * 13 % 7) / 60) * k, i++) {
        const col = ['#d8232a', '#f2f2f2', '#1d5bd8', '#f4c620', '#55c13a', '#222', '#ff7a1a', '#c0c4ca'][i * 5 % 8];
        g.fillStyle = col; const bw = 0.2 * k, bh = 0.4 * k, by = Y(it.z + 0.62) + (i % 2) * 0.05 * k;
        g.beginPath(); g.ellipse(x + bw / 2, by + bh / 2, bw / 2, bh / 2, 0, 0, 7); g.fill();
        g.fillStyle = 'rgba(20,30,40,.55)'; g.fillRect(x + bw * 0.22, by + bh * 0.3, bw * 0.56, bh * 0.16);
      }
    } else if (it.kind === 'column') {
      g.fillStyle = wall.paint === 'orange' && !it.white ? '#f39236' : '#f3f1ec'; g.fillRect(L, 0, W, c.height);
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(L, 0, 3, c.height); g.fillRect(L + W - 3, 0, 3, c.height);
      if (it.handle) { g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(X(it.at) - 0.1 * k, Y(1.75)); g.lineTo(X(it.at) + 0.08 * k, Y(1.3)); g.stroke(); }
      if (it.sign) sign(it.at, 1.4, it.sign);
    } else if (it.kind === 'pipe') {
      g.fillStyle = '#5d6266'; g.fillRect(X(it.at) - 0.06 * k, 0, 0.12 * k, Y(0.2));
      if (it.chequered) for (let z = 0.4; z < 2.2; z += 0.08) for (let i = 0; i < 2; i++) { g.fillStyle = (Math.round(z / 0.08) + i) % 2 ? '#222' : '#ddd'; g.fillRect(X(it.at) - 0.06 * k + i * 0.06 * k, Y(z + 0.08), 0.06 * k, 0.08 * k); }
    } else if (it.kind === 'tree') {
      for (let i = 0; i < 260; i++) { const z = Math.random() * 2.3, r = 0.25 + 0.15 * Math.sin(z * 2.3); g.fillStyle = `hsl(${100 + Math.random() * 30}, 35%, ${12 + Math.random() * 14}%)`; g.beginPath(); g.arc(X(it.at) + (Math.random() - 0.5) * 2 * r * k, Y(z), (0.03 + Math.random() * 0.05) * k, 0, 7); g.fill(); }
    } else if (it.kind === 'banner') {
      g.fillStyle = '#0a0a0a'; g.fillRect(L, Y(it.z + it.h), W, it.h * k); g.strokeStyle = '#444'; g.lineWidth = 3; g.strokeRect(L, Y(it.z + it.h), W, it.h * k);
      g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = `900 ${0.36 * k}px "Big Shoulders", Impact, sans-serif`;
      const t1 = 'HOBI', t2 = 'zone', w1 = g.measureText(t1).width, w2 = g.measureText(t2).width, sx = L + (W - w1 - w2) / 2;
      g.fillStyle = '#fff'; g.fillText(t1, sx, Y(it.z + 0.3)); g.fillStyle = CSS(COL.orange); g.fillText(t2, sx + w1, Y(it.z + 0.3));
      g.fillStyle = '#d8b25a'; g.font = `600 ${0.075 * k}px Archivo, sans-serif`; g.textAlign = 'center'; g.fillText(it.sub, L + W / 2, Y(it.z + 0.14));
    } else if (it.kind === 'mural') {
      g.fillStyle = '#1b2a55'; g.fillRect(L, Y(it.z + it.h), W, it.h * k);
      g.strokeStyle = '#cfd4dc'; g.lineWidth = 0.06 * k; for (const [dx, r] of [[-0.35, 0.45], [0.2, 0.38]]) { g.beginPath(); g.arc(X(it.at + dx), Y(it.z + it.h / 2), r * k, 0, 7); g.stroke(); }
      g.fillStyle = '#c8261c'; g.beginPath(); g.ellipse(X(it.at + 0.55), Y(it.z + 0.7), 0.35 * k, 0.2 * k, -0.3, 0, 7); g.fill();
    } else if (it.kind === 'sign') sign(it.at, it.z, it.text);
  }
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4;
  return tex;
}
// The black end wall's art (END_ART in hall.js): each logo a plane of its own just in front of the wall, so it
// stays sharp, drawn once its SVG has loaded (the plane is there, clear, until then).
const logoUrl = (file) => new URL('./logos/' + file, import.meta.url).href;
function wallArt(scene) {
  const y = HALL.l - 0.012;
  const plane = (cx, cz, w, h, draw, px) => {
    const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w);
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }));
    m.position.copy(V(cx, y, cz)); m.lookAt(V(cx, 0, cz)); scene.add(m);
    return { c, tex, done: () => { tex.needsUpdate = true; } };
  };
  const load = (file) => { const img = new Image(); img.src = logoUrl(file); return img.decode().then(() => img); };
  // HOBIzone, sprayed on: overspray round it, a grainy edge, a few drips under the letters
  const L = END_ART.logo, lw = L.w, lh = lw * 67 / 421, pad = 0.18;
  const sp = plane(L.at, L.z + lh / 2, lw + 2 * pad, lh + 2 * pad + 0.25, null, 2400);
  load(L.file).then((img) => {
    const { c } = sp, g = c.getContext('2d'), k = c.width / (lw + 2 * pad), ox = pad * k, oy = pad * k, W = lw * k, H = lh * k;
    let rnd = 7; const rand = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);   // the same spray every time
    if ('filter' in g) { g.filter = `blur(${Math.round(0.035 * k)}px)`; g.globalAlpha = 0.3; g.drawImage(img, ox, oy, W, H); g.filter = 'none'; }
    g.globalAlpha = 1; g.drawImage(img, ox, oy, W, H);
    const px = g.getImageData(0, 0, c.width, c.height).data, at = (x, yy) => (Math.round(yy) * c.width + Math.round(x)) * 4;
    // drips: from the bottom edge of a letter, straight down
    for (let n = 0, tries = 0; n < 26 && tries < 4000; tries++) {
      const x = ox + rand() * W, yy = oy + H * (0.3 + rand() * 0.7), i = at(x, yy), j = at(x, yy + 2);
      if (px[i + 3] < 200 || px[j + 3] > 40) continue;
      const len = (0.03 + rand() * rand() * 0.22) * k, wd = (0.004 + rand() * 0.006) * k;
      g.fillStyle = `rgba(${px[i]},${px[i + 1]},${px[i + 2]},0.85)`;
      g.fillRect(x - wd / 2, yy, wd, len); g.beginPath(); g.arc(x, yy + len, wd * 0.9, 0, 7); g.fill(); n++;
    }
    // mist: fine dots round the letters, in their own colours
    for (let n = 0; n < 2600; n++) {
      const x = ox + (rand() * 1.1 - 0.05) * W, yy = oy + (rand() * 1.4 - 0.2) * H, i = at(Math.min(c.width - 1, Math.max(0, x)), Math.min(c.height - 1, Math.max(0, yy)));
      const near = px[i + 3] > 0 ? 1 : 0.25;
      g.fillStyle = `rgba(${px[i + 3] ? px[i] : 255},${px[i + 3] ? px[i + 1] : 255},${px[i + 3] ? px[i + 2] : 255},${0.12 * near})`;
      g.fillRect(x, yy, 1 + rand() * 2, 1 + rand() * 2);
    }
    // grain: the paint didn't cover everywhere
    g.globalCompositeOperation = 'destination-out';
    for (let n = 0; n < 9000; n++) { g.fillStyle = `rgba(0,0,0,${0.25 + rand() * 0.6})`; g.fillRect(ox + rand() * W, oy + rand() * H, 1 + rand() * 2.2, 1 + rand() * 2.2); }
    g.globalCompositeOperation = 'source-over';
    sp.done();
  }).catch(() => {});
  // the supporters, as they are: one row, the website's order, its optical heights
  const S = END_ART.supporters, size = (o) => S.tallest * o.opt / Math.max(...S.logos.map((q) => q.opt));
  Promise.all(S.logos.map((o) => load(o.file).then((img) => ({ o, img, h: size(o), w: size(o) * img.naturalWidth / img.naturalHeight })).catch(() => null))).then((list) => {
    list = list.filter(Boolean);
    const total = list.reduce((a, q) => a + q.w, 0), gap = Math.max(0.15, (S.x1 - S.x0 - total) / Math.max(1, list.length - 1));
    let x = (S.x0 + S.x1) / 2 - (total + gap * (list.length - 1)) / 2;
    for (const q of list) {
      const p = plane(x + q.w / 2, S.z + S.tallest / 2, q.w, q.h, null, Math.min(1024, Math.round(q.w * 900)));
      p.c.getContext('2d').drawImage(q.img, 0, 0, p.c.width, p.c.height); p.done();
      x += q.w + gap;
    }
  });
}
// A supporter's logo on each window (WINDOW_ART), the light-background versions, in order round the hall.
function windowLogos(scene) {
  const S = END_ART.supporters.logos, top = Math.max(...S.map((q) => q.opt));
  const load = (file) => { const img = new Image(); img.src = logoUrl(file); return img.decode().then(() => img); };
  const imgs = S.map((o) => load(o.file.replace(/\.svg$/, WINDOW_ART.suffix + '.svg')).catch(() => null));
  let n = 0;
  for (const side of ['left', 'right']) {
    const x = side === 'left' ? -SIDE + 0.012 : HALL.w + SIDE - 0.012, toward = side === 'left' ? HALL.w : 0;
    for (const it of WALLS[side].items) {
      if (it.kind !== 'window') continue;
      const o = S[n % S.length], img = imgs[n % S.length]; n++;
      img.then((im) => {
        if (!im) return;
        let h = WINDOW_ART.tallest * o.opt / top, w = h * im.naturalWidth / im.naturalHeight;
        const room = it.w - 2 * WINDOW_ART.margin;
        if (w > room) { h *= room / w; w = room; }
        const c = document.createElement('canvas'); c.width = Math.min(1024, Math.round(w * 900)); c.height = Math.max(1, Math.round(c.width * h / w));
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }));
        const zm = it.z + it.h / 2;
        m.position.copy(V(x, it.at, zm)); m.lookAt(V(toward, it.at, zm)); scene.add(m);
      });
    }
  }
}
// The thank-you names on the orange wall (WALL_NAMES): white, a few sizes, a little tilt, shared out over the
// stretches by length. names: an array of strings, or a promise of one (the sim fetches them); the same list
// always lands the same way.
// The names' lettering is the kiosk's (Big Shoulders, heavy, capitals), loaded here from ./fonts so it is there
// whatever page draws the hall (the sim has no club fonts of its own).
const LATIN = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
const LATIN_EXT = 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF';
let wallFont = null;
function loadWallFont() {
  if (wallFont) return wallFont;
  if (typeof FontFace === 'undefined' || !document.fonts) return (wallFont = Promise.resolve(false));
  const face = (file, range) => new FontFace('HZ Wall', `url(${new URL('./fonts/' + file, import.meta.url).href}) format('woff2')`, { weight: '100 900', unicodeRange: range });
  wallFont = Promise.all([face('big-shoulders-display-latin-wght-normal.woff2', LATIN), face('big-shoulders-display-latin-ext-wght-normal.woff2', LATIN_EXT)]
    .map((f) => f.load().then((ff) => { document.fonts.add(ff); return true; }))).then(() => true).catch(() => false);
  return wallFont;
}
function wallNames(scene, names) {
  const list = (Array.isArray(names) ? names : []).map((n) => String(n ?? '').trim().toLocaleUpperCase('et')).filter(Boolean).slice(0, 120);
  if (!list.length) return;
  // a new order every time the hall is drawn (Janno 28.11.2026: "the names should be in random order")
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  const spans = WALL_NAMES.spans, H = WALL_NAMES.z1 - WALL_NAMES.z0, total = spans.reduce((a, [y0, y1]) => a + y1 - y0, 0);
  let seed = 0; for (const n of list) for (let i = 0; i < n.length; i++) seed = (seed * 31 + n.charCodeAt(i)) % 2147483647;
  let rnd = seed || 7; const rand = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
  const font = '"HZ Wall", "Big Shoulders", Impact, sans-serif';
  let from = 0;
  spans.forEach(([y0, y1], si) => {
    const share = si === spans.length - 1 ? list.length - from : Math.round(list.length * (y1 - y0) / total);
    const mine = list.slice(from, from + share); from += share;
    if (!mine.length) return;
    const k = 300, c = document.createElement('canvas'); c.width = Math.round((y1 - y0) * k); c.height = Math.round(H * k);
    const g = c.getContext('2d'), W = c.width, Hp = c.height;
    const words = mine.map((n) => ({ n, s: [1, 0.8, 0.64][Math.floor(rand() * 3)], tilt: (rand() - 0.5) * 0.08, dy: (rand() - 0.5) * 0.12, a: 0.82 + rand() * 0.18 }));
    // "Aitäh!" before the names and "Thank you!" after them, bigger, in black (the wall is the club's orange; Janno 28.11.2026)
    if (si === 0) words.unshift({ n: 'AITÄH!', s: 1.25, tilt: -0.03, dy: 0, a: 1, thanks: true });
    if (si === spans.length - 1) words.push({ n: 'THANK YOU!', s: 1.25, tilt: 0.03, dy: 0, a: 1, thanks: true });
    // the biggest size at which every name fits, in rows
    let B = Hp / 2, rows = null;
    for (; B > 8; B *= 0.92) {
      rows = []; let row = [], w = 0, ok = true;
      for (const wd of words) {
        g.font = `900 ${Math.round(B * wd.s)}px ${font}`; wd.w = g.measureText(wd.n).width; const gap = B * 0.35;
        if (w && w + gap + wd.w > W * 0.96) { rows.push({ row, w }); row = []; w = 0; }
        if (wd.w > W * 0.96) { ok = false; break; }
        w += (w ? gap : 0) + wd.w; row.push(wd);
      }
      if (!ok) continue;
      if (row.length) rows.push({ row, w });
      if (rows.length * B * 1.08 <= Hp * 0.94) break;
    }
    const lineH = B * 1.08, top = (Hp - rows.length * lineH) / 2;
    rows.forEach(({ row, w }, ri) => {
      let x = (W - w) / 2; const y = top + (ri + 0.5) * lineH;
      for (const wd of row) {
        g.save(); g.font = `900 ${Math.round(B * wd.s)}px ${font}`; g.textBaseline = 'middle'; g.fillStyle = wd.thanks ? '#111111' : `rgba(255,255,255,${wd.a.toFixed(2)})`;
        g.translate(x + wd.w / 2, y + wd.dy * B); g.rotate(wd.tilt); g.fillText(wd.n, -wd.w / 2, 0); g.restore();
        x += wd.w + B * 0.35;
      }
    });
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(y1 - y0, H), new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }));
    const x0 = HALL.w + SIDE - 0.012, ym = (y0 + y1) / 2, zm = WALL_NAMES.z0 + H / 2;
    m.position.copy(V(x0, ym, zm)); m.lookAt(V(0, ym, zm)); scene.add(m);
  });
}
function rampGeometry(pr) { // a side profile (along y, up z) pushed across x, placed in the hall
  const len = pr.y1 - pr.y0, sh = new THREE.Shape();
  sh.moveTo(0, 0); for (const [u, z] of pr.profile) sh.lineTo(u * len, z); sh.lineTo(len, 0); sh.lineTo(0, 0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: pr.x1 - pr.x0, bevelEnabled: false, curveSegments: 4 });
  geo.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, pr.x0 - HALL.w / 2, 0, 1, 0, 0, -1, 0, 0, HALL.l / 2 - pr.y0, 0, 0, 0, 1));
  return geo;
}
export function buildHall(scene, mapV, opts = {}) {
  V = mapV;
  const lam = (n, o = {}) => new THREE.MeshLambertMaterial({ color: n, ...o });
  const flat = (w, l, x, y, z, color, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), lam(color, o)); m.rotation.x = -Math.PI / 2; m.position.copy(V(x, y, z)); scene.add(m); return m; };
  // the floor: grey carpet, the 50 cm strips to the walls (red by the white wall, dark by the orange one), the pit.
  // Lifted off whatever ground the caller has (the sim's room has its own at 0) and layered with polygon
  // offsets as well as height, so nothing flickers from flying height (Janno 28.11.2026: "the floor flickers").
  const layer = (k) => ({ polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -4 * k });
  flat(HALL.w, HALL.l, HALL.w / 2, HALL.l / 2, 0.004, COL.carpet, layer(1));
  const grid = new THREE.GridHelper(HALL.l, Math.round(HALL.l), 0x4a4c52, 0x44464b);
  grid.scale.set(HALL.w / HALL.l, 1, 1); grid.position.copy(V(HALL.w / 2, HALL.l / 2, 0.009));
  for (const gm of [].concat(grid.material)) Object.assign(gm, layer(2));
  scene.add(grid);
  flat(SIDE, HALL.l, -SIDE / 2, HALL.l / 2, 0.004, COL.red, layer(1));
  flat(SIDE, HALL.l, HALL.w + SIDE / 2, HALL.l / 2, 0.004, 0x26272a, layer(1));
  for (const x of [0, HALL.w]) flat(0.05, HALL.l, x, HALL.l / 2, 0.014, 0xf4f4f4, layer(3));                        // the white board along the carpet's edges
  flat(HALL.w + 2 * SIDE, RAIL.grass, HALL.w / 2, RAIL.y + RAIL.grass / 2, 0.006, COL.turf, layer(2));
  // the pit: a strip of blue floor, or (opts.rooms, the sim's free flying, Janno 1.12.2026) the whole pit, the build
  // room and the lobby behind the rail (PIT in hall.js); the track pages keep the strip
  if (opts.rooms) buildPit(scene, lam, flat, layer);
  else flat(HALL.w + 2 * SIDE, RAIL.pitDepth, HALL.w / 2, RAIL.y - RAIL.pitDepth / 2, 0.004, COL.pit, layer(1));
  // the long walls and the black end wall
  const wallLen = HALL.l - RAIL.y, wallMid = (HALL.l + RAIL.y) / 2;
  const left = new THREE.Mesh(new THREE.PlaneGeometry(wallLen, CEIL.side), lam(0xffffff, { map: wallPicture(WALLS.left, wallLen, CEIL.side, false, RAIL.y) }));
  left.rotation.y = Math.PI / 2; left.position.copy(V(-SIDE, wallMid, CEIL.side / 2)); scene.add(left);
  const right = new THREE.Mesh(new THREE.PlaneGeometry(wallLen, CEIL.side), lam(0xffffff, { map: wallPicture(WALLS.right, wallLen, CEIL.side, true, RAIL.y) }));
  right.rotation.y = -Math.PI / 2; right.position.copy(V(HALL.w + SIDE, wallMid, CEIL.side / 2)); scene.add(right);
  const endW = HALL.w + 2 * SIDE, endTex = wallPicture(WALLS.end, endW, CEIL.middle, false, -SIDE);
  const es = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(endW, 0), new THREE.Vector2(endW, CEIL.side), new THREE.Vector2(endW / 2, CEIL.middle), new THREE.Vector2(0, CEIL.side)]);
  endTex.repeat.set(1 / endW, 1 / CEIL.middle);
  const end = new THREE.Mesh(new THREE.ShapeGeometry(es), lam(0xffffff, { map: endTex }));
  end.position.copy(V(-SIDE, HALL.l, 0)); scene.add(end);
  wallArt(scene);   // the sprayed HOBIzone logo and the supporters (END_ART)
  windowLogos(scene);   // a supporter on each window (WINDOW_ART)
  // the thank-you names on the orange wall: given now, or as a promise (the lettering loaded first)
  if (opts.names) { const Vnow = V; Promise.all([Promise.resolve(opts.names), loadWallFont()]).then(([n]) => { const keep = V; V = Vnow; wallNames(scene, n); V = keep; }).catch(() => {}); }
  // the ceiling: two slopes up to the middle, the ribs across it at 2.92 m, spotlights on the cables
  const half = HALL.w / 2 + SIDE, rise = CEIL.middle - CEIL.side, slope = Math.hypot(half, rise), tilt = Math.atan2(rise, half);
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(slope, wallLen), lam(COL.ceiling));
    m.rotation.order = 'ZXY'; m.rotation.x = Math.PI / 2; m.rotation.z = -s * tilt;
    m.position.copy(V(HALL.w / 2 + s * half / 2, wallMid, CEIL.side + rise / 2)); scene.add(m);
  }
  const ribMat = lam(0xc9c6bf);
  for (let y = HALL.l - 0.6; y > RAIL.y; y -= CEIL.ribEvery) {
    const rib = new THREE.Mesh(new THREE.PlaneGeometry(HALL.w + 2 * SIDE, CEIL.ribWidth), ribMat);
    rib.rotation.x = Math.PI / 2; rib.position.copy(V(HALL.w / 2, y, CEIL.rib)); scene.add(rib);
  }
  const lampBox = new THREE.BoxGeometry(0.26, 0.12, 0.2), lampMat = lam(0x111111), lit = new THREE.MeshBasicMaterial({ color: 0xfff6dc });
  // the spotlights hang on the rails' cables (Janno 26.11.2026), like the rings
  for (const x of RAILS) for (let y = 1.2 + (x === RAILS[1] ? 0.8 : 0); y < HALL.l; y += 1.6) {
    const b = new THREE.Mesh(lampBox, lampMat); b.position.copy(V(x, y, CEIL.rib - 0.14)); scene.add(b);
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), lit); d.rotation.x = Math.PI / 2; d.position.copy(V(x, y, CEIL.rib - 0.205)); scene.add(d);
  }
  // the RC track: its jumps and the white tubes along its edges, and the benches by the orange wall
  for (const pr of PROPS) {
    const mat = lam(COL[pr.color] ?? COL.carpet);
    if (pr.kind === 'quarter') {
      // 1.5 cm off the wall: in the wall's own plane its upright part flickered against it (Janno 28.11.2026)
      const seg = 14, pos = [], idx = [], r = pr.r, len = pr.y1 - pr.y0, x0 = pr.x0 + 0.015;
      const prof = []; for (let i = 0; i <= seg; i++) { const t = (i / seg) * Math.PI / 2; prof.push([x0 + r - r * Math.sin(t), r - r * Math.cos(t)]); }
      prof.push([x0, 2.2]);
      prof.forEach(([x, z]) => { pos.push(...V(x, pr.y0, z).toArray(), ...V(x, pr.y1, z).toArray()); });
      for (let i = 0; i < prof.length - 1; i++) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      scene.add(new THREE.Mesh(geo, lam(COL[pr.color], { side: THREE.DoubleSide }))); void len;
    } else if (pr.kind === 'stairs') {
      for (let i = 0; i < pr.steps; i++) {
        const h = pr.h * (i + 1) / pr.steps, y0 = pr.y0 + (pr.y1 - pr.y0) * i / pr.steps;
        const b = new THREE.Mesh(new THREE.BoxGeometry(pr.x1 - pr.x0, h, pr.y1 - y0), mat); b.position.copy(V((pr.x0 + pr.x1) / 2, (y0 + pr.y1) / 2, h / 2)); scene.add(b);
      }
    } else if (pr.profile) {
      scene.add(new THREE.Mesh(rampGeometry(pr), [lam(COL[pr.side || pr.color]), lam(COL[pr.top || pr.color])]));
    } else {
      const b = new THREE.Mesh(new THREE.BoxGeometry(pr.x1 - pr.x0, pr.h, pr.y1 - pr.y0), mat);
      b.position.copy(V((pr.x0 + pr.x1) / 2, (pr.y0 + pr.y1) / 2, pr.h / 2)); scene.add(b);
    }
  }
  const tubeMat = lam(COL.tube);
  for (const t of tubePaths()) scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(t.pts.map(([x, y]) => V(x, y, 0.03)), t.closed, 'catmullrom', 0.5), Math.max(24, t.pts.length * 14), 0.03, 6, t.closed), tubeMat));
  // the pilots' rail: orange posts, a wooden top, netting between, the sponsor's banner on it
  const postMat = lam(0xd2541c), wood = lam(0x8a6a44), net = new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
  for (let x = -SIDE + 0.1; x <= HALL.w + SIDE; x += RAIL.postEvery) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, RAIL.h, 0.09), postMat); p.position.copy(V(x, RAIL.y, RAIL.h / 2)); scene.add(p); }
  const top = new THREE.Mesh(new THREE.BoxGeometry(HALL.w + 2 * SIDE, 0.05, 0.3), wood); top.position.copy(V(HALL.w / 2, RAIL.y - 0.1, RAIL.h)); scene.add(top);
  const n = new THREE.Mesh(new THREE.PlaneGeometry(HALL.w + 2 * SIDE, RAIL.h - 0.1), net); n.position.copy(V(HALL.w / 2, RAIL.y, (RAIL.h - 0.1) / 2)); scene.add(n);
  { const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 160); g.fillStyle = '#111'; g.font = 'italic 900 92px Archivo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(RAIL.banner.text, 256, 72);
    g.fillStyle = '#c8261c'; g.fillRect(40, 128, 432, 8);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(RAIL.banner.w, RAIL.banner.w * 160 / 512), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c) }));
    b.position.copy(V(RAIL.banner.at, RAIL.y + 0.02, 0.62)); scene.add(b); }
}
// ---------- behind the rail: the pit, the workshop and the lobby (PIT in hall.js) ----------
function buildPit(scene, lam, flat, layer) {
  const P = PIT, W = HALL.w + 2 * SIDE, xr = HALL.w + SIDE;
  // a wall picture from (ax, ay) to (bx, by), h high, facing the point (fx, fy)
  const wall = (pic, ax, ay, bx, by, h, fx, fy) => {
    const len = Math.hypot(bx - ax, by - ay), m = new THREE.Mesh(new THREE.PlaneGeometry(len, h));
    m.position.copy(V((ax + bx) / 2, (ay + by) / 2, h / 2)); m.lookAt(V(fx, fy, h / 2));
    const along = ax === bx ? 'y' : 'x', a0 = along === 'y' ? Math.min(ay, by) : Math.min(ax, bx);
    const dir = V(along === 'x' ? 1 : 0, along === 'y' ? 1 : 0, 0).sub(V(0, 0, 0));
    const flip = new THREE.Vector3(1, 0, 0).applyQuaternion(m.quaternion).dot(dir) < 0;
    m.material = lam(0xffffff, { map: wallPicture(pic, len, h, flip, a0) }); scene.add(m); return m;
  };
  const ceiling = (x0, x1, y0, y1, z, color = 0xe4e2dc) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), lam(color)); m.rotation.x = Math.PI / 2; m.position.copy(V((x0 + x1) / 2, (y0 + y1) / 2, z)); scene.add(m); };
  const box = (x0, x1, y0, y1, z0, h, color, mat) => { const b = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1 - x0), h, Math.abs(y1 - y0)), mat || lam(color)); b.position.copy(V((x0 + x1) / 2, (y0 + y1) / 2, z0 + h / 2)); scene.add(b); return b; };
  const metal = lam(0xb9bcc0), black = lam(0x161616);
  const table = (f) => {
    box(f.x0, f.x1, f.y0, f.y1, f.h - 0.03, 0.03, f.color);
    for (const x of [f.x0 + 0.05, f.x1 - 0.05]) for (const y of [f.y0 + 0.05, f.y1 - 0.05]) box(x - 0.02, x + 0.02, y - 0.02, y + 0.02, 0, f.h - 0.03, 0, metal);
  };
  const group = (x, y, rot) => { const g = new THREE.Group(); g.position.copy(V(x, y, 0)); g.rotation.y = (rot || 0) * Math.PI / 180; scene.add(g); return g; };
  const part = (g, w, h, d, x, y, z, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); g.add(m); return m; };
  const CHAIR = { black: 0x1a1a1c, wood: 0xb8874e, office: 0x3a2030 };
  // chair: rot 0 = the sitter faces +y (toward the track)
  const chair = (c) => {
    const g = group(c.x, c.y, c.rot), seat = lam(CHAIR[c.c] ?? 0x222222);
    if (c.c === 'office') { part(g, 0.48, 0.07, 0.46, 0, 0.48, 0, seat); part(g, 0.46, 0.55, 0.06, 0, 0.82, 0.24, seat); part(g, 0.05, 0.42, 0.05, 0, 0.23, 0, metal); part(g, 0.6, 0.03, 0.06, 0, 0.03, 0, black); part(g, 0.06, 0.03, 0.6, 0, 0.03, 0, black); }
    else { part(g, 0.44, 0.05, 0.42, 0, 0.46, 0, seat); part(g, 0.42, 0.4, 0.04, 0, 0.72, 0.21, seat); for (const sx of [-0.19, 0.19]) for (const sz of [-0.18, 0.18]) part(g, 0.025, 0.46, 0.025, sx, 0.23, sz, metal); }
  };
  const stool = (x, y, top = 0x2a2a2c) => { const g = group(x, y); part(g, 0.36, 0.05, 0.36, 0, 0.75, 0, lam(top)); for (const sx of [-0.15, 0.15]) for (const sz of [-0.15, 0.15]) part(g, 0.025, 0.75, 0.025, sx, 0.375, sz, black); };
  const BODY = [0xd8232a, 0xf2f2f2, 0x1d5bd8, 0xf4c620, 0x55c13a, 0x222222, 0xff7a1a, 0xc0c4ca, 0xe23d8f];
  const bodies = (r, z) => {   // RC car bodies hanging on a cable under the ceiling
    const n = Math.max(2, Math.round(Math.hypot(r.x1 - r.x0, r.y1 - r.y0) / 0.42));
    const cable = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(r.x0, r.y0, z + 0.05), V(r.x1, r.y1, z + 0.05)]), new THREE.LineBasicMaterial({ color: 0x777777 })); scene.add(cable);
    for (let i = 0; i <= n; i++) {
      const t = i / n, g = group(r.x0 + (r.x1 - r.x0) * t, r.y0 + (r.y1 - r.y0) * t, (i * 47) % 360);
      g.position.y = V(0, 0, z - 0.24).y;
      const b = part(g, 0.19, 0.42, 0.07, 0, 0, 0, lam(BODY[(i * 5 + Math.round(r.x0 * 3)) % BODY.length])); b.rotation.x = 0.15;
    }
  };

  // --- floors and ceilings ---
  const pitL = RAIL.y - P.back;
  flat(W, pitL, HALL.w / 2, (RAIL.y + P.back) / 2, 0.004, P.floor, layer(1));
  if (P.rd) flat(P.rd.x1 - P.rd.x0, P.rd.y1 - P.rd.y0, (P.rd.x0 + P.rd.x1) / 2, (P.rd.y0 + P.rd.y1) / 2, 0.008, P.rd.color, layer(2));
  ceiling(-SIDE, xr, P.back, RAIL.y, P.ceil);
  for (let y = RAIL.y - 1.2; y > P.back; y -= P.beamEvery) box(-SIDE, xr, y - 0.15, y + 0.15, P.ceil - 0.28, 0.28, 0xd9d7d0);
  // the gable over the rail, where the hall's raised middle meets the pit's flat ceiling
  { const sh = new THREE.Shape([new THREE.Vector2(0, CEIL.side), new THREE.Vector2(W, CEIL.side), new THREE.Vector2(W / 2, CEIL.middle)]);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), lam(0xe9e6df, { side: THREE.DoubleSide })); m.position.copy(V(-SIDE, RAIL.y, 0)); m.rotation.y = Math.PI; m.position.x += W; scene.add(m); }
  // --- the pit's walls ---
  wall(P.left, -SIDE, P.back, -SIDE, RAIL.y, P.ceil, HALL.w / 2, (P.back + RAIL.y) / 2);
  wall(P.right, xr, P.back, xr, RAIL.y, P.ceil, HALL.w / 2, (P.back + RAIL.y) / 2);
  wall(P.backWall, -SIDE, P.back, xr, P.back, P.ceil, HALL.w / 2, 0);
  // --- the pit's furniture ---
  for (const f of P.furniture) {
    if (f.kind === 'table') table(f);
    else if (f.kind === 'counter') { box(f.x0, f.x1, f.y0, f.y1, f.h - 0.04, 0.04, 0x1b1b1d); for (let x = f.x0 + 0.3; x < f.x1; x += 1.6) box(x - 0.04, x + 0.04, f.y0 + 0.08, f.y0 + 0.16, 0, f.h, 0xc8401c); }
    else if (f.kind === 'planter') { box(f.x0, f.x1, f.y0, f.y1, 0, f.h, 0x8a6a44); flat(f.x1 - f.x0, f.y1 - f.y0 - 0.04, (f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2, f.h + 0.004, COL.turf, layer(1)); }
    else if (f.kind === 'desk') { table(f); if (f.pc) { box(f.x0 + 0.3, f.x0 + 0.85, f.y0 + 0.1, f.y0 + 0.14, f.h, 0.36, 0x111111); box(f.x0 + 0.1, f.x0 + 0.3, f.y0 + 0.2, f.y0 + 0.6, 0, 0.45, 0x1c1c1c); } }
    else if (f.kind === 'screen') {   // the big screen on its stand, facing the pit; its picture: tgiFlyDay's heat board
      box(f.x - 0.03, f.x + 0.03, f.y - 0.03, f.y + 0.03, 0, f.z, 0x2b2b2b); box(f.x - 0.35, f.x + 0.35, f.y - 0.25, f.y + 0.25, 0, 0.03, 0x2b2b2b);
      { const sg = group(f.x, f.y, f.rot || 0); part(sg, f.w, f.h, 0.06, 0, f.z + f.h / 2, 0.01, lam(0x0b0b0b)); }
      const c = document.createElement('canvas'); c.width = 290; c.height = 168; const g = c.getContext('2d');
      g.fillStyle = '#000'; g.fillRect(0, 0, 290, 168); g.fillStyle = '#ff6b00'; g.fillRect(0, 0, 290, 26); g.fillStyle = '#000'; g.font = '900 18px Impact, sans-serif'; g.fillText('HEAT 3', 10, 20);
      for (let i = 0; i < 4; i++) { g.fillStyle = '#1a1a1a'; g.fillRect(10 + i * 70, 40, 62, 90); g.fillStyle = ['#ff3b30', '#22c55e', '#3b82f6', '#f4c620'][i]; g.fillRect(10 + i * 70, 40, 62, 8); g.fillStyle = '#fff'; g.fillRect(18 + i * 70, 112, 46, 8); }
      g.fillStyle = '#22c55e'; g.font = '900 22px Impact, sans-serif'; g.fillText('1:24', 120, 160);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(f.w - 0.06, f.h - 0.06), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }));
      const a = (f.rot || 0) * Math.PI / 180, dx = -Math.sin(a), dy = -Math.cos(a);   // facing the pit, turned by rot
      s.position.copy(V(f.x + dx * 0.045, f.y + dy * 0.045, f.z + f.h / 2)); s.lookAt(V(f.x + dx * 5, f.y + dy * 5, f.z + f.h / 2)); scene.add(s);
    }
    else if (f.kind === 'gantry') {   // a white frame over the tables with a strip of light and boxes on top
      for (const x of [f.x0, f.x1]) for (const y of [f.y0, f.y1]) box(x - 0.05, x + 0.05, y - 0.05, y + 0.05, 0, f.h, 0xf0f0ec);
      box(f.x0 - 0.05, f.x1 + 0.05, f.y0 - 0.05, f.y1 + 0.05, f.h, 0.06, 0xf0f0ec);
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.1, f.y1 - f.y0), new THREE.MeshBasicMaterial({ color: 0xfff6dc })); strip.rotation.x = Math.PI / 2; strip.position.copy(V((f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2, f.h - 0.005)); scene.add(strip);
      for (let y = f.y0 + 0.4; y < f.y1 - 0.3; y += 1.1) box(f.x0 + 0.2, f.x0 + 0.7, y, y + 0.4, f.h + 0.06, 0.18, 0xe9e2d3);
      box(f.x1 - 0.3, f.x1 - 0.1, f.y1 - 0.5, f.y1 - 0.3, f.h + 0.06, 0.55, 0xd02020);   // the fire extinguisher
    }
    else if (f.kind === 'lockers') {   // the orange-and-blue lockers, the names taped down their side
      const c = document.createElement('canvas'); c.width = 96; c.height = 180; const g = c.getContext('2d');
      g.fillStyle = '#4a4e55'; g.fillRect(0, 0, 96, 180);
      for (let r = 0; r < 6; r++) for (let cI = 0; cI < 2; cI++) { g.fillStyle = (r + cI) % 2 ? '#e9663a' : '#2a49a0'; g.fillRect(4 + cI * 46, 6 + r * 28, 42, 26); g.fillStyle = '#ddd'; g.fillRect(8 + cI * 46, 24 + r * 28, 32, 4); }
      const side = document.createElement('canvas'); side.width = 48; side.height = 180; const sg = side.getContext('2d'); sg.fillStyle = '#4a4e55'; sg.fillRect(0, 0, 48, 180); sg.fillStyle = '#f2f0ea'; for (let i = 0; i < 70; i++) sg.fillRect(Math.random() * 44, Math.random() * 176, 3 + Math.random() * 14, 2 + Math.random() * 3);
      const fm = lam(0xffffff, { map: new THREE.CanvasTexture(c) }), sm = lam(0xffffff, { map: new THREE.CanvasTexture(side) }), gm = lam(0x4a4e55);
      box(f.x0, f.x1, f.y0, f.y1, 0.05, f.h, 0, [sm, sm, gm, gm, gm, fm]);
      box(f.x0 + 0.1, f.x0 + 0.6, f.y0 + 0.05, f.y1 - 0.05, f.h + 0.05, 0.3, 0x2a4ea0);   // boxes stacked on top
    }
    else if (f.kind === 'rack') { for (const x of [f.x0, f.x1]) box(x - 0.02, x + 0.02, f.y0, f.y1, 0, f.h, 0xb7bcc2); for (const z of [0.3, 0.75, 1.2, 1.55]) box(f.x0, f.x1, f.y0, f.y1, z, 0.02, 0x9aa0a6); for (const z of [0.32, 0.77]) box(f.x0 + 0.05, f.x1 - 0.05, f.y0 + 0.03, f.y1 - 0.03, z, 0.28, 0xdcdfe3, lam(0xdcdfe3, { transparent: true, opacity: 0.6 })); }
    else if (f.kind === 'armchair') { const g = group(f.x, f.y, f.rot), m = lam(0x5a1e22), w = lam(0xc99a52); part(g, 0.7, 0.18, 0.6, 0, 0.36, 0, m); part(g, 0.7, 0.6, 0.12, 0, 0.7, -0.26, m); for (const s of [-0.37, 0.37]) part(g, 0.05, 0.55, 0.65, s, 0.28, 0, w); }
    else box(f.x0, f.x1, f.y0, f.y1, 0, f.h, f.color);
  }
  for (let x = P.stools.x0; x <= P.stools.x1; x += P.stools.every) stool(x, P.stools.y);
  P.chairs.forEach(chair);
  P.bodies.forEach((r) => bodies(r, P.ceil - 0.3));
  // --- the workshop and the lobby ---
  for (const R of [P.workshop, P.lobby]) {
    flat(R.x1 - R.x0, R.y1 - R.y0, (R.x0 + R.x1) / 2, (R.y0 + R.y1) / 2, 0.004, R.floor, layer(1));
    for (const t of R.turf || []) flat(t.x1 - t.x0, t.y1 - t.y0, (t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2, 0.008, 0x3f6b2a, layer(2));
    ceiling(R.x0, R.x1, R.y0, R.y1, R.ceil, R === P.workshop ? 0xf0efea : 0xdedcd6);
    const cx = (R.x0 + R.x1) / 2, cy = (R.y0 + R.y1) / 2;
    wall(R.walls.left, R.x0, R.y0, R.x0, R.y1, R.ceil, cx, cy);
    wall(R.walls.right, R.x1, R.y0, R.x1, R.y1, R.ceil, cx, cy);
    wall(R.walls.back, R.x0, R.y0, R.x1, R.y0, R.ceil, cx, cy);
    wall(R.walls.front, R.x0, R.y1, R.x1, R.y1, R.ceil, cx, cy);
    if (R.block) {   // a closed room standing in the lobby: a box to the ceiling, its faces as wall pictures
      const B = R.block, mx = (B.x0 + B.x1) / 2, my = (B.y0 + B.y1) / 2;
      box(B.x0 + 0.01, B.x1 - 0.01, B.y0 + 0.01, B.y1 - 0.01, 0, R.ceil, 0xe9e6df);
      wall({ paint: 'white', items: B.faces.south || [] }, B.x0, B.y0 - 0.012, B.x1, B.y0 - 0.012, R.ceil, mx, B.y0 - 5);
      wall({ paint: 'white', items: B.faces.east || [] }, B.x1 + 0.012, B.y0, B.x1 + 0.012, B.y1, R.ceil, B.x1 + 5, my);
    }
    for (const f of R.furniture) {
      if (f.kind === 'bench') { box(f.x0, f.x1, f.y0, f.y1, f.h - 0.04, 0.04, 0xa87a48); box(f.x0 + 0.02, f.x1 - 0.02, f.y0 + 0.02, f.y1 - 0.02, f.h - 0.01, 0.012, 0x3a3d44); box(f.x0 + 0.1, f.x0 + 0.5, f.y0 + 0.1, f.y0 + 0.6, 0, 0.7, 0xc49a62); }
      else if (f.kind === 'shelves') { for (const x of [f.x0, f.x1]) box(x - 0.02, x + 0.02, f.y0, f.y1, 0, f.h, 0x9aa0a6); for (let z = 0.25; z < f.h; z += 0.38) { box(f.x0, f.x1, f.y0, f.y1, z, 0.03, 0x2e7a4e); for (let y = f.y0 + 0.15; y < f.y1 - 0.3; y += 0.45) box(f.x0 + 0.08, f.x1 - 0.08, y, y + 0.32, z + 0.03, 0.24, [0xc8a878, 0xdadde0, 0x2b2b2b, 0xb84040][Math.round(y * 7 + z * 3) % 4]); } }
      else if (f.kind === 'sofa') { box(f.x0, f.x1, f.y0, f.y1, 0.1, 0.32, f.color); box(f.x1 - 0.2, f.x1, f.y0, f.y1, 0.1, 0.75, f.color); for (const y of [f.y0, f.y1 - 0.18]) box(f.x0, f.x1, y, y + 0.18, 0.1, 0.55, f.color); }
      else if (f.kind === 'bartable') { const g = group(f.x, f.y); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 28), lam(0xc9ccd0)); top.position.y = 1.05; g.add(top); const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.03, 16), lam(0x1d3f8f)); leg.position.y = 0.52; g.add(leg); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.02, 6, 24), metal); ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; g.add(ring); }
      else if (f.kind === 'ottoman') box(f.x - 0.25, f.x + 0.25, f.y - 0.25, f.y + 0.25, 0, 0.42, 0x3a2418);
      else if (f.kind === 'coatrack') { box(f.x - 0.02, f.x + 0.02, f.y - 0.02, f.y + 0.02, 0, 1.65, 0x9aa0a6); box(f.x - 0.5, f.x + 0.5, f.y - 0.02, f.y + 0.02, 1.62, 0.03, 0x9aa0a6); for (let x = f.x - 0.4; x < f.x + 0.45; x += 0.2) box(x - 0.07, x + 0.07, f.y - 0.12, f.y + 0.12, 0.8, 0.8, [0x1a1a1a, 0xe7e2d8, 0x2b2b2b][Math.round((x - f.x) * 5 + 2) % 3]); }
      else if (f.kind === 'bookcase') box(f.x0, f.x1, f.y0, f.y1, 0, f.h, 0x1a1a1c);
      else box(f.x0, f.x1, f.y0, f.y1, 0, f.h, f.color);
    }
    for (const c of R.chairs || []) chair(c);
    for (const s of R.stools || []) stool(s.x, s.y, 0x8a6a3a);
  }
}
// the RC tubes as smooth paths; a tip ends a divider in a teardrop loop
export function tubePaths() {
  return TUBES.map((t) => {
    const pts = t.pts.slice();
    if (t.tip) {
      const [a, b] = [pts[pts.length - 2], pts[pts.length - 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d;
      const cx = b[0] + ux * t.tip, cy = b[1] + uy * t.tip, a0 = Math.atan2(-uy, -ux);
      for (let i = 1; i <= 10; i++) { const an = a0 - (i / 10) * 2 * Math.PI * 0.92; pts.push([cx + Math.cos(an) * t.tip, cy + Math.sin(an) * t.tip]); }
    }
    return { pts, closed: !!t.closed };
  });
}

