// The secret backyard, in cozy toy-like 3D. Built into ../room3d.js with:
//   npx esbuild src/room3d.js --bundle --minify --format=esm --outfile=room3d.js
// The 2D game still owns the grid, collisions and input; this file only draws what it is told each frame.
// Look: soft banded "toon" shading, warm sun, a world that rolls away over the horizon, chunky rounded shapes.
// Every model here is original and built from simple shapes in code.
import {
  Scene, PerspectiveCamera, WebGLRenderer, Color, Group, Mesh, BoxGeometry, SphereGeometry, CylinderGeometry, ConeGeometry,
  TorusGeometry, PlaneGeometry, CapsuleGeometry, CircleGeometry, Vector3, MeshToonMaterial, MeshBasicMaterial, HemisphereLight, DirectionalLight,
  PCFShadowMap, DoubleSide, SRGBColorSpace, DataTexture, RedFormat, LinearFilter, CanvasTexture, RepeatWrapping, Object3D, Fog,
  InstancedMesh, Matrix4, Quaternion, Euler, NearestFilter, OctahedronGeometry, IcosahedronGeometry, Shape, ExtrudeGeometry
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const BEAT = 113 / 60;   // dance tempo, in beats per second
// grid (col, row) -> world (x, z); one tile = one unit
const gx = c => c - 5 + 0.5, gz = r => r - 4.5 + 0.5;

// ---------- materials ----------
// A soft 8-step light ramp: shadows stay bright and warm, the lit side goes flat and creamy.
const ramp = new DataTexture(new Uint8Array([150, 158, 178, 208, 232, 246, 255, 255]), 8, 1, RedFormat);
ramp.minFilter = ramp.magFilter = LinearFilter; ramp.needsUpdate = true;
// The rolling world: everything bends down the further it is from the camera, so the yard sits on a little planet.
const BEND_K = window.__bendK || 0.06, BEND_D0 = 10;
function bend(m) {
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>',
      `#include <project_vertex>
      { float dd = max(0.0, -mvPosition.z - ${BEND_D0.toFixed(2)}); mvPosition.y -= dd * dd * ${BEND_K.toFixed(4)}; gl_Position = projectionMatrix * mvPosition; }`);
  };
  return m;
}
const mats = {};
const toon = (hex, extra) => { const k = hex + (extra ? JSON.stringify(extra) : '');
  return mats[k] || (mats[k] = bend(new MeshToonMaterial({ color: hex, gradientMap: ramp, ...extra }))); };

// ---------- geometry helpers ----------
const ball = (r, seg = 16) => new SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7)));
const cyl = (rt, rb, h, seg = 12) => new CylinderGeometry(rt, rb, h, seg);
const box = (w, h, d) => new BoxGeometry(w, h, d);
const pill = (r, h) => new CapsuleGeometry(r, h, 6, 14);
function part(geo, color, x = 0, y = 0, z = 0, parent, extra) {   // a live mesh (things that move)
  const m = new Mesh(geo, typeof color === 'object' ? color : toon(color, extra)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m); return m;
}
// Static scenery is merged into one mesh per colour so a phone only draws a few dozen things.
const buckets = {}, tmp = new Object3D();
function S(geo, color, x = 0, y = 0, z = 0, o = {}) {
  tmp.position.set(x, y, z); tmp.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); tmp.scale.set(o.sx || 1, o.sy || 1, o.sz || 1); tmp.updateMatrix();
  geo.applyMatrix4(tmp.matrix); if (geo.index === null) return;
  const k = color + (o.noShadow ? '|n' : ''); (buckets[k] || (buckets[k] = [])).push(geo);
}
function flush(scene) {
  for (const k in buckets) { const [color, flag] = k.split('|'); const m = new Mesh(mergeGeometries(buckets[k]), toon(color));
    m.castShadow = flag !== 'n'; m.receiveShadow = true; scene.add(m); delete buckets[k]; }
}
// a tiny seeded random, so the yard looks the same on every visit
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function grassTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#93d46d'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { const x = rnd() * 256, y = rnd() * 256, r = 16 + rnd() * 26;   // soft light and dark patches
    const gr = g.createRadialGradient(x, y, 0, x, y, r); const col = rnd() < 0.5 ? '134,204,98' : '160,222,120';
    gr.addColorStop(0, `rgba(${col},0.55)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 160; i++) { const x = rnd() * 256, y = rnd() * 256;   // little v-shaped grass tufts
    g.fillStyle = rnd() < 0.6 ? '#7cc25a' : '#aee588';
    for (const [ox, oy] of [[0, 0], [256, 0], [0, 256], [-256, 0], [0, -256]]) { g.beginPath(); g.moveTo(ox + x, oy + y);
      g.lineTo(ox + x - 3, oy + y - 7); g.lineTo(ox + x, oy + y - 3); g.lineTo(ox + x + 3, oy + y - 7); g.closePath(); g.fill(); } }
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(14, 14); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}
function skyTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#6ec3f0'); gr.addColorStop(0.55, '#a9defa'); gr.addColorStop(1, '#fff1d8');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}

// ---------- scenery pieces ----------
function roundTree(x, z, s, leaf, leaf2, fruit) {   // a fat, soft fruit tree
  S(cyl(0.13 * s, 0.24 * s, 1.1 * s, 10), '#9b6b43', x, 0.55 * s, z);
  S(cyl(0.3 * s, 0.34 * s, 0.12 * s, 10), '#8a5d39', x, 0.06 * s, z);
  S(ball(0.9 * s, 20), leaf, x, 1.6 * s, z, { sy: 0.82 });
  for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2 + 0.3;
    S(ball(0.46 * s, 14), k % 2 ? leaf2 : leaf, x + Math.cos(a) * 0.7 * s, 1.45 * s + (k % 3) * 0.12 * s, z + Math.sin(a) * 0.62 * s, { sy: 0.85 }); }
  S(ball(0.55 * s, 16), leaf2, x - 0.1 * s, 2.1 * s, z, { sy: 0.8 });
  if (fruit) for (let k = 0; k < 5; k++) { const a = -0.9 + k * 0.45; S(ball(0.11 * s, 10), fruit, x + Math.sin(a) * 0.85 * s, 1.35 * s + (k % 2) * 0.35 * s, z + Math.cos(a) * 0.72 * s); }
}
function pineTree(x, z, s, leaf) {   // a tiered evergreen with soft, rounded layers
  S(cyl(0.11 * s, 0.17 * s, 0.6 * s, 8), '#8a5d39', x, 0.3 * s, z);
  for (let i = 0; i < 3; i++) { const r = (0.85 - i * 0.22) * s;
    S(new ConeGeometry(r, 0.95 * s, 14), leaf, x, 0.85 * s + i * 0.55 * s, z);
    S(ball(r * 0.98, 14), leaf, x, 0.5 * s + i * 0.55 * s, z, { sy: 0.28 }); }
}
function bush(x, z, s, col, dots) {
  for (const [dx, dz, r] of [[0, 0, 0.42], [0.34, 0.08, 0.32], [-0.33, 0.06, 0.3], [0.05, 0.25, 0.28]])
    S(ball(r * s, 12), col, x + dx * s, r * s * 0.8, z + dz * s, { sy: 0.85 });
  if (dots) for (let k = 0; k < 6; k++) S(ball(0.055 * s, 8), dots, x + (rnd() - 0.5) * 0.8 * s, 0.25 * s + rnd() * 0.3 * s, z + 0.15 * s + rnd() * 0.2 * s);
}
function flower(x, z, col, h = 0.16) {
  S(cyl(0.012, 0.012, h, 4), '#4e9a3c', x, h / 2, z, { noShadow: true });
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; S(ball(0.05, 8), col, x + Math.cos(a) * 0.055, h, z + Math.sin(a) * 0.055, { sy: 0.55, noShadow: true }); }
  S(ball(0.035, 8), '#ffe27a', x, h + 0.02, z, { noShadow: true });
  S(ball(0.05, 6), '#5fae44', x + 0.04, 0.03, z, { sx: 1.4, sy: 0.4, noShadow: true });
}
function tulip(x, z, col) {
  S(cyl(0.012, 0.012, 0.2, 4), '#4e9a3c', x, 0.1, z, { noShadow: true });
  S(ball(0.065, 10), col, x, 0.22, z, { sy: 1.25, noShadow: true });
  S(ball(0.06, 6), '#5fae44', x - 0.05, 0.05, z, { sx: 0.5, sy: 1.2, rz: 0.5, noShadow: true });
}
function pumpkin(x, z, col = '#f08a24', s = 1) {
  for (let k = 0; k < 6; k++) S(ball(0.17 * s, 12), col, x + Math.cos(k * 1.05) * 0.09 * s, 0.15 * s, z + Math.sin(k * 1.05) * 0.09 * s, { sy: 0.82 });
  S(cyl(0.03 * s, 0.045 * s, 0.14 * s, 6), '#6b4a2b', x, 0.32 * s, z, { rz: 0.2 });
  S(ball(0.07 * s, 8), '#5fae44', x + 0.08 * s, 0.3 * s, z, { sx: 1.4, sy: 0.4 });
}
function rock(x, z, s, col = '#c8c3bb') { S(ball(0.3 * s, 9), col, x, 0.08 * s, z, { sy: 0.55, ry: rnd() * 3 }); }
function cloud(x, y, z, s) {   // clouds are plain, non-bending meshes floating over the horizon
  const g = new Group(); g.position.set(x, y, z);
  const m = new MeshToonMaterial({ color: '#ffffff', gradientMap: ramp, emissive: '#e8f4ff', emissiveIntensity: 0.45, fog: false });
  for (const [dx, dy, r] of [[0, 0, 1], [0.95, -0.2, 0.75], [-0.95, -0.25, 0.7], [0.45, 0.45, 0.7], [-0.4, 0.35, 0.65]]) {
    const b = new Mesh(ball(r * s, 14), m); b.position.set(dx * s, dy * s, 0); b.scale.z = 0.6; g.add(b); }
  return g;
}

function buildYard(scene) {
  // ground: one big soft-grass plane that rolls over the horizon
  const gt = grassTexture();
  const ground = new Mesh(new PlaneGeometry(70, 70, 70, 70), bend(new MeshToonMaterial({ color: '#ffffff', map: gt, gradientMap: ramp })));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // a sandy path from the door, around the deck and out the gate
  const sand = '#ecd9a6';
  for (const [x, z, r] of [[-0.05, -2.9, 0.62], [0.35, -2.35, 0.55], [-0.3, -2.0, 0.5], [0.1, 2.0, 0.55], [-0.25, 2.55, 0.6], [0.25, 3.1, 0.62], [0, 3.7, 0.6], [0.2, 4.4, 0.65], [-0.15, 5.2, 0.7]])
    S(new CircleGeometry(r, 18), sand, x, 0.012, z, { rx: -Math.PI / 2, sx: 1.25, noShadow: true });
  for (let i = 0; i < 9; i++) S(ball(0.04, 6), '#d9c18a', (rnd() - 0.5) * 1.2, 0.01, -3 + rnd() * 1.2 + (i > 4 ? 5 : 0), { sy: 0.3, noShadow: true });

  // ---- the house you came out of ----
  const wz = gz(0) + 0.2, front = wz + 0.26;   // wall center and front face
  S(box(11, 2.9, 0.5), '#fff1cf', 0, 1.45, wz);
  for (let i = 0; i < 6; i++) S(box(11.02, 0.04, 0.02), '#ead5a8', 0, 0.35 + i * 0.45, front, { noShadow: true });   // siding lines
  S(box(11.1, 0.3, 0.56), '#b77b4a', 0, 0.15, wz + 0.02);   // base trim
  // big soft roof that slopes away, with a chunky eave
  const roofA = 0.5;
  S(box(11.8, 0.26, 3.6), '#e0644f', 0, 2.95 + Math.sin(roofA) * 1.75, wz - 0.1 - Math.cos(roofA) * 1.55, { rx: roofA });
  S(cyl(0.2, 0.2, 11.9, 12), '#c94f3d', 0, 2.95, wz + 0.38, { rz: Math.PI / 2 });
  for (let i = 1; i < 6; i++) S(box(11.82, 0.05, 0.06), '#c94f3d', 0, 2.95 + Math.sin(roofA) * i * 0.6 + 0.14, wz + 0.25 - Math.cos(roofA) * i * 0.6 + 0.08, { rx: roofA, noShadow: true });
  S(box(0.7, 1.2, 0.7), '#c9a27e', 3.4, 4.1, wz - 1.6); S(box(0.85, 0.16, 0.85), '#9b6b43', 3.4, 4.72, wz - 1.6);
  // windows with shutters and flower boxes
  for (const x of [-3.6, -2.1, 2.1, 3.6]) {
    S(box(0.95, 0.95, 0.1), '#ffffff', x, 1.65, front + 0.02);
    S(box(0.78, 0.78, 0.11), '#bfe6f5', x, 1.65, front + 0.03);
    S(box(0.05, 0.78, 0.12), '#ffffff', x, 1.65, front + 0.04); S(box(0.78, 0.05, 0.12), '#ffffff', x, 1.65, front + 0.04);
    S(box(0.12, 0.25, 0.02), '#ffffff', x - 0.2, 1.85, front + 0.09, { noShadow: true, sx: 1.6 });   // window shine
    for (const sx of [-1, 1]) S(box(0.26, 0.98, 0.08), '#5aa6c9', x + sx * 0.62, 1.65, front + 0.03);
    S(box(1.05, 0.2, 0.3), '#b77b4a', x, 1.1, front + 0.14);
    for (let k = 0; k < 4; k++) S(ball(0.09, 8), ['#ff7a8a', '#ffd166', '#ffffff', '#ff9f43'][k], x - 0.36 + k * 0.24, 1.26, front + 0.18);
  }
  // double door with round windows under a striped awning
  for (const sx of [-1, 1]) {
    S(box(0.78, 1.85, 0.1), '#b86e3e', sx * 0.41, 0.95, front + 0.03);
    S(box(0.62, 1.65, 0.02), '#a35f33', sx * 0.41, 0.92, front + 0.09, { noShadow: true });
    S(cyl(0.17, 0.17, 0.04, 16), '#bfe6f5', sx * 0.41, 1.4, front + 0.1, { rx: Math.PI / 2 });
    S(torusG(0.17, 0.03), '#8a5d39', sx * 0.41, 1.4, front + 0.11);
    S(ball(0.05, 8), '#ffd166', sx * 0.12, 0.95, front + 0.12);
  }
  S(box(1.8, 0.1, 0.12), '#8a5d39', 0, 1.9, front + 0.06);
  for (let i = 0; i < 7; i++) S(box(0.32, 0.05, 0.75), i % 2 ? '#ffffff' : '#ef6b6b', -0.96 + i * 0.32, 2.12, front + 0.3, { rx: 0.35 });
  for (let i = 0; i < 7; i++) S(ball(0.16, 10), i % 2 ? '#ffffff' : '#ef6b6b', -0.96 + i * 0.32, 1.98, front + 0.62, { sy: 0.6 });
  // wall lamps by the door
  for (const sx of [-1, 1]) { S(box(0.12, 0.3, 0.12), '#5b4636', sx * 1.15, 1.55, front + 0.08); }
  // welcome mat and doorstep
  S(box(2.1, 0.1, 0.5), '#c99a6d', 0, 0.05, front + 0.25);
  S(box(1.6, 0.03, 0.7), '#e8b04a', 0, 0.015, gz(1) + 0.05, { noShadow: true }); S(box(1.3, 0.035, 0.45), '#d8623f', 0, 0.02, gz(1) + 0.05, { noShadow: true });
  // flower bed along the wall (left of the door) and some by the boombox
  for (let i = 0; i < 9; i++) (i % 2 ? tulip : flower)(-4.3 + i * 0.36, front + 0.25, ['#ff6f91', '#ffd166', '#ffffff', '#c38cff', '#ff9f43'][i % 5]);
  for (let i = 0; i < 4; i++) flower(3.35 + i * 0.32, front + 0.22, ['#ffffff', '#ff6f91', '#ffd166', '#c38cff'][i]);

  // ---- fence: chunky wooden posts with rounded caps and two rails ----
  const post = (x, z, h = 0.85) => { S(cyl(0.1, 0.11, h, 8), '#c4925f', x, h / 2, z); S(ball(0.11, 10), '#b07a45', x, h, z, { sy: 0.6 }); };
  const L = gx(0) + 0.45, R = gx(10) - 0.45, F = gz(8) - 0.45;
  for (let r = 1; r <= 8; r++) { post(L, gz(r) - 0.5); post(R, gz(r) - 0.5); }
  for (let c = 0; c <= 10; c++) if (c !== 5 && c !== 6) post(gx(c) - 0.5, F, 0.6);
  for (const y of [0.38, 0.66]) {
    for (const x of [L, R]) S(box(0.07, 0.11, 7.5), '#d8a56e', x, y, gz(1) - 0.5 + 3.75);
    S(box(4.6, 0.11, 0.07), '#d8a56e', -2.75, y * 0.72, F); S(box(4.6, 0.11, 0.07), '#d8a56e', 2.75, y * 0.72, F);
  }
  // inside the fence: flowers in the corners, a few pebbles
  for (const [x, z] of [[L + 0.3, gz(1.6)], [L + 0.28, gz(2.2)], [L + 0.35, gz(6.4)], [L + 0.3, gz(7)], [R - 0.3, gz(3.2)], [R - 0.32, gz(6.6)], [R - 0.28, gz(7.2)], [L + 0.4, gz(4.1)]])
    flower(x, z, ['#ff6f91', '#ffd166', '#ffffff', '#c38cff'][Math.floor(rnd() * 4)]);
  for (let i = 0; i < 18; i++) { const x = (rnd() - 0.5) * 8.2, z = -2.6 + rnd() * 5.8; if (Math.abs(x) < 2.3 && z > -1.7 && z < 1.7) continue;
    S(ball(0.05, 6), '#e6f7c8', x, 0.005, z, { sx: 1.2, sy: 0.25, noShadow: true }); S(ball(0.04, 6), '#ffffff', x + 0.06, 0.03, z, { noShadow: true }); }
  // ---- outside the fence: trees, bushes, pumpkins, rocks ----
  roundTree(gx(-1.1), gz(1.6), 1.05, '#7fc35a', '#8fd16a', '#ef4b4b'); roundTree(gx(11.1), gz(2.2), 1.1, '#f2a33a', '#f7c04a');
  pineTree(gx(-1.6), gz(4.4), 1.25, '#4f9f63'); roundTree(gx(-1.2), gz(7.3), 0.95, '#f2a33a', '#ffcf5a');
  pineTree(gx(11.5), gz(5.1), 1.15, '#4f9f63'); roundTree(gx(11.3), gz(7.6), 1, '#7fc35a', '#8fd16a', '#ffb347');
  // far trees beyond the house, rolling away over the hill
  for (let i = 0; i < 11; i++) { const x = -9 + i * 1.8 + (rnd() - 0.5) * 0.8, z = -8 - rnd() * 3;
    (i % 3 === 1 ? pineTree : (a, b, c, d) => roundTree(a, b, c, d, d === '#f2a33a' ? '#f7c04a' : '#8fd16a'))(x, z, 1.1 + rnd() * 0.5, i % 3 === 1 ? '#4f9f63' : i % 2 ? '#f2a33a' : '#7fc35a'); }
  for (let i = 0; i < 6; i++) { roundTree(-7.4 - (i % 2), -3 + i * 2.1, 1 + rnd() * 0.3, i % 2 ? '#7fc35a' : '#e9853a', i % 2 ? '#8fd16a' : '#f7a64a'); roundTree(7.4 + (i % 2), -2.4 + i * 2.1, 1 + rnd() * 0.3, i % 2 ? '#f2a33a' : '#7fc35a', i % 2 ? '#ffcf5a' : '#8fd16a'); }
  roundTree(-6.6, -5.6, 1.6, '#7fc35a', '#8fd16a', '#ef4b4b'); pineTree(6.8, -5.8, 1.7, '#4f9f63'); roundTree(-8.4, -4, 1.4, '#e9853a', '#f7a64a'); roundTree(8.6, -3.6, 1.4, '#f2a33a', '#ffcf5a');
  bush(gx(-0.4), gz(3), 0.9, '#5fae44', '#ff6f91'); bush(gx(10.4), gz(4), 0.9, '#5fae44', '#ffffff'); bush(gx(-0.3), gz(5.8), 0.8, '#6cbb4e');
  bush(gx(2.2), gz(8.7), 0.9, '#5fae44', '#ffd166'); bush(gx(8), gz(8.8), 1, '#6cbb4e', '#ff6f91');
  pumpkin(gx(-0.2), gz(2.6)); pumpkin(gx(-0.35), gz(3.5), '#ffb34d', 0.8); pumpkin(gx(10.2), gz(5.9), '#f4ecd2'); pumpkin(gx(10.35), gz(6.6), '#78b84e', 0.8);
  pumpkin(gx(1.2), gz(8.6), '#f08a24', 1.1); pumpkin(gx(9.1), gz(8.5), '#ffc845');
  rock(gx(-0.5), gz(6.6), 0.8); rock(gx(10.6), gz(3.1), 0.7, '#b9b2a8');
  // ---- wooden deck with the light-up dance floor (cols 3-6, rows 3-5) ----
  for (let i = 0; i < 9; i++) S(box(0.47, 0.1, 3.35), i % 2 ? '#d49a63' : '#c98d58', gx(2.55) + 0.24 + i * 0.48, 0.05, gz(4));
  for (const [x, z] of [[gx(2.55), gz(2.55)], [gx(6.45), gz(2.55)], [gx(2.55), gz(5.45)], [gx(6.45), gz(5.45)]]) { S(cyl(0.07, 0.07, 1.4, 8), '#9b6b43', x, 0.7, z); S(ball(0.13, 10), '#fff0b3', x, 1.45, z, { noShadow: true }); }
  flush(scene);
  const tiles = [];
  for (let r = 3; r <= 5; r++) for (let c = 3; c <= 6; c++) { const m = bend(new MeshToonMaterial({ color: '#ffffff', emissive: '#000000', gradientMap: ramp }));
    const t = part(box(0.9, 0.05, 0.9), m, gx(c), 0.12, gz(r), scene); t.castShadow = false; t.userData = { c, r }; tiles.push(t); }
  // string lights over the deck that glow with the beat
  const bulbs = [];
  for (const [x0, z0, x1, z1] of [[gx(2.55), gz(2.55), gx(6.45), gz(2.55)], [gx(2.55), gz(5.45), gx(6.45), gz(5.45)]])
    for (let i = 0; i <= 8; i++) { const k = i / 8, m = new MeshBasicMaterial({ color: '#fff3b0' }); bend(m);
      const bl = new Mesh(ball(0.055, 8), m); bl.position.set(x0 + (x1 - x0) * k, 1.4 - Math.sin(k * Math.PI) * 0.28, z0 + (z1 - z0) * k); scene.add(bl); bulbs.push(bl); }
  // ---- boombox (cols 7-8, row 1) on a crate, against the house ----
  const bb = new Group(); bb.position.set((gx(7) + gx(8)) / 2, 0, gz(1) - 0.1); scene.add(bb);
  part(box(1.5, 0.3, 0.62), '#c98d58', 0, 0.15, 0, bb); part(box(1.52, 0.05, 0.64), '#b07a45', 0, 0.31, 0, bb);
  const body = part(new CapsuleGeometry(0.28, 0.85, 6, 16), '#ff8f6b', 0, 0.62, 0, bb); body.rotation.z = Math.PI / 2; body.scale.z = 0.75;
  const handle = part(new TorusGeometry(0.3, 0.04, 8, 20, Math.PI), '#5b4636', 0, 0.88, 0, bb);
  part(box(0.42, 0.16, 0.05), '#bff3ff', 0, 0.72, 0.22, bb);
  const spk = [-0.4, 0.4].map(x => { const s = part(cyl(0.17, 0.17, 0.06, 16), '#fff4e2', x, 0.6, 0.2, bb); s.rotation.x = Math.PI / 2;
    part(cyl(0.09, 0.09, 0.07, 14), '#5b4636', 0, 0.01, 0, s); return s; });
  void handle;
  return { tiles, spk, bb, bulbs };
}
function torusG(r, t) { return new TorusGeometry(r, t, 6, 18); }

// ---------- characters ----------
function face(head, r, z0) {   // tall shiny eyes, blush and a little smile
  for (const sx of [-1, 1]) {
    const eye = part(ball(r * 0.15, 14), '#2a2230', sx * r * 0.34, -r * 0.02, z0, head); eye.scale.set(0.82, 1.25, 0.5); eye.castShadow = false;
    part(ball(r * 0.055, 8), '#ffffff', sx * r * 0.34 + r * 0.045, r * 0.09, z0 + r * 0.07, head).castShadow = false;
    const blush = part(ball(r * 0.12, 12), toon('#ff9db1', { transparent: true, opacity: 0.7 }), sx * r * 0.56, -r * 0.27, z0 - r * 0.12, head); blush.scale.set(1.3, 0.6, 0.35); blush.castShadow = false;
  }
  const m = part(new TorusGeometry(r * 0.075, r * 0.022, 6, 12, Math.PI), '#7a3b3b', 0, -r * 0.28, z0 - r * 0.02, head); m.rotation.z = Math.PI; m.castShadow = false;
}
// A chunky voxel-style pickaxe: brown handle and a gem-blue head, built cube by cube (an original design).
function pickaxe() {
  const g = new Group(), u = 0.06;
  const cube = (x, y, col) => { const m = part(box(u, u, u * 1.2), col, x * u, y * u, 0, g); return m; };
  for (let i = -2; i <= 9; i++) cube(0, i, i % 2 ? '#8a5a2b' : '#6e4520');
  const head = [[-5, 8], [-4, 9], [-3, 10], [-2, 10], [-1, 10], [0, 10], [1, 10], [2, 10], [3, 10], [4, 9], [5, 8], [-1, 9], [0, 9], [1, 9], [0, 11]];
  head.forEach(([x, y], k) => cube(x, y, (x + y) % 3 === 0 ? '#9ffaf2' : (x + y) % 3 === 1 ? '#3fd8d2' : '#22b3b8'));
  cube(-5, 7, '#1d8f96'); cube(5, 7, '#1d8f96');
  return g;
}
// The player: an original chibi kid with a big round head, soft spiky black hair and a black tee.
function buildHero() {
  const g = new Group(), body = new Group(); g.add(body);
  const skin = '#ffdcc2';
  const legL = part(pill(0.07, 0.1), '#3a3f52', -0.08, 0.13, 0, body), legR = part(pill(0.07, 0.1), '#3a3f52', 0.08, 0.13, 0, body);
  for (const l of [legL, legR]) { const sh = part(ball(0.082, 12), '#ffffff', 0, -0.1, 0.03, l); sh.scale.set(1, 0.6, 1.35); }
  const torso = part(ball(0.19, 18), '#26262e', 0, 0.34, 0, body); torso.scale.set(1, 1.05, 0.85);
  part(box(0.1, 0.06, 0.02), '#ffd166', 0.05, 0.38, 0.16, body).castShadow = false;   // tiny star patch on the tee
  const armL = new Group(), armR = new Group(); armL.position.set(-0.18, 0.42, 0); armR.position.set(0.18, 0.42, 0); body.add(armL, armR);
  for (const a of [armL, armR]) { part(pill(0.05, 0.09), '#26262e', 0, -0.07, 0, a); part(ball(0.058, 12), skin, 0, -0.16, 0, a); }
  const head = new Group(); head.position.y = 0.84; body.add(head);
  const hr = 0.4; const sk = part(ball(hr, 28), skin, 0, 0, 0, head); sk.scale.set(1.05, 0.95, 1);
  const fc = new Group(); fc.position.y = -hr * 0.08; head.add(fc); face(fc, hr, hr * 0.93);
  part(ball(hr * 0.07, 8), '#ffc4a3', 0, -hr * 0.2, hr * 0.94, head).castShadow = false;   // little nose
  for (const sx of [-1, 1]) part(ball(hr * 0.13, 10), skin, sx * hr * 1.02, -hr * 0.05, 0, head);   // ears
  const hair = '#1d1d25';
  const cap = part(new SphereGeometry(hr * 1.06, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), hair, 0, hr * 0.03, -0.04, head); cap.scale.set(1.04, 1, 1.02); cap.rotation.x = -0.38;   // tipped back so the face shows
  const back = part(ball(hr * 0.98, 20), hair, 0, -0.02, -0.08, head); back.scale.set(1.03, 0.96, 0.9);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, sp = part(new ConeGeometry(0.11, 0.28, 10), hair, Math.cos(a) * 0.24, hr * 0.74, Math.sin(a) * 0.22 - 0.05, head);
    sp.rotation.z = -Math.cos(a) * 0.95; sp.rotation.x = Math.sin(a) * 0.95; }
  for (let i = 0; i < 5; i++) { const b = part(new ConeGeometry(0.07, 0.17, 10), hair, -0.22 + i * 0.11, hr * 0.66 - Math.abs(i - 2) * 0.02, hr * 0.74, head); b.rotation.x = 2.15; b.rotation.z = (i - 2) * 0.22; }
  // The pickaxe sits in the right hand: handle angled forward and out, the head sticking up and away from the body.
  const grip = new Group(); grip.position.set(0.01, -0.16, 0.02); armR.add(grip);
  const tool = pickaxe(); tool.position.set(0, -0.06, 0); tool.rotation.set(0.65, 0, -0.6); grip.add(tool);
  return { g, body, legL, legR, armL, armR, head, grip };
}

// A friendly chibi neighbour in a little tan trench coat with a tall wavy quiff
function buildDancer() {
  const g = new Group(), body = new Group(); g.add(body);
  const coat = '#e6c38f', skin = '#ffd8bb';
  const legL = part(pill(0.07, 0.1), '#3b3550', -0.08, 0.13, 0, body), legR = part(pill(0.07, 0.1), '#3b3550', 0.08, 0.13, 0, body);
  for (const l of [legL, legR]) { const sh = part(ball(0.082, 12), '#6b4430', 0, -0.1, 0.03, l); sh.scale.set(1, 0.6, 1.35); }
  part(cyl(0.16, 0.24, 0.4, 20), coat, 0, 0.36, 0, body);
  part(ball(0.165, 18), coat, 0, 0.55, 0, body);
  part(box(0.07, 0.15, 0.02), '#ffffff', 0, 0.48, 0.17, body); part(new TorusGeometry(0.21, 0.022, 6, 24), '#a07a4a', 0, 0.34, 0, body).rotation.x = Math.PI / 2;
  const armL = new Group(), armR = new Group(); armL.position.set(-0.19, 0.53, 0); armR.position.set(0.19, 0.53, 0); body.add(armL, armR);
  for (const a of [armL, armR]) { part(pill(0.055, 0.11), coat, 0, -0.08, 0, a); part(ball(0.058, 12), skin, 0, -0.18, 0, a); }
  const head = new Group(); head.position.y = 0.95; body.add(head);
  const hr = 0.38; part(ball(hr, 28), skin, 0, 0, 0, head);
  face(head, hr, hr * 0.86);
  for (const sx of [-1, 1]) part(ball(hr * 0.13, 10), skin, sx * hr * 1.0, -hr * 0.05, 0, head);
  part(new SphereGeometry(hr * 1.05, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.48), '#8a5432', 0, 0.02, -0.02, head);
  part(ball(hr * 0.97, 20), '#8a5432', 0, -0.01, -0.08, head);
  const q1 = part(ball(0.19, 16), '#8a5432', 0.02, hr * 0.9, 0.08, head); q1.scale.set(1.3, 0.9, 1);
  const q2 = part(ball(0.13, 14), '#9c623c', -0.08, hr * 1.12, 0.13, head); q2.scale.set(1.2, 0.8, 1);
  return { g, body, legL, legR, armL, armR, head };
}

// ---------- little living details ----------
function makeLeaves(scene) {   // autumn leaves drifting down across the yard
  const n = 22, geo = new SphereGeometry(0.07, 6, 4); geo.scale(1, 0.25, 0.6);
  const im = new InstancedMesh(geo, bend(new MeshToonMaterial({ color: '#ffffff', gradientMap: ramp, side: DoubleSide })), n);
  const cols = ['#f2a33a', '#e9653a', '#ffcf5a', '#d9483b'].map(c => new Color(c));
  const L = []; for (let i = 0; i < n; i++) { L.push({ x: (rnd() - 0.5) * 12, y: rnd() * 4, z: -4 + rnd() * 9, s: 0.4 + rnd() * 0.5, p: rnd() * 6 }); im.setColorAt(i, cols[i % 4]); }
  scene.add(im); const m = new Matrix4(), q = new Quaternion(), e = new Euler(), v = new Vector3(), one = new Vector3(1, 1, 1);
  return dt => { const t = performance.now() / 1000;
    L.forEach((l, i) => { l.y -= dt * l.s * 0.5; if (l.y < 0.02) { l.y = 3.5 + rnd(); l.x = (rnd() - 0.5) * 12; l.z = -4 + rnd() * 9; }
      v.set(l.x + Math.sin(t * 1.3 + l.p) * 0.4, l.y, l.z + Math.cos(t + l.p) * 0.2); e.set(Math.sin(t * 2 + l.p), t + l.p, Math.cos(t * 1.7 + l.p) * 0.8);
      m.compose(v, q.setFromEuler(e), one); im.setMatrixAt(i, m); });
    im.instanceMatrix.needsUpdate = true; };
}
function makeButterfly(scene, col) {
  const g = new Group(), mtl = bend(new MeshToonMaterial({ color: col, gradientMap: ramp, side: DoubleSide }));
  const wings = [-1, 1].map(sx => { const p = new Group(), w = new Mesh(new CircleGeometry(0.09, 10), mtl); w.position.x = sx * 0.08; w.rotation.x = -Math.PI / 2; p.add(w); g.add(p); return p; });
  g.add(new Mesh(pill(0.015, 0.08), toon('#4a3a33'))).rotation.x = Math.PI / 2; scene.add(g);
  const ph = rnd() * 10;
  return t => { const a = t * 0.35 + ph; g.position.set(Math.sin(a) * 3.2, 0.9 + Math.sin(t * 2.1 + ph) * 0.25, -0.5 + Math.sin(a * 1.7) * 2.2);
    g.rotation.y = Math.atan2(Math.cos(a) * 3.2, Math.cos(a * 1.7) * 3.7); const f = Math.sin(t * 18 + ph) * 0.9; wings[0].rotation.z = f; wings[1].rotation.z = -f; };
}
function makePuffs(scene) {   // little dust puffs when you run
  const pool = []; for (let i = 0; i < 10; i++) { const m = bend(new MeshToonMaterial({ color: '#fffaf0', gradientMap: ramp, transparent: true, opacity: 0 }));
    const p = new Mesh(ball(0.08, 8), m); p.visible = false; scene.add(p); pool.push({ p, life: 0 }); }
  let k = 0;
  return { spawn(x, z) { const o = pool[k++ % pool.length]; o.life = 1; o.p.position.set(x + (rnd() - 0.5) * 0.15, 0.06, z + (rnd() - 0.5) * 0.15); o.p.visible = true; },
    tick(dt) { for (const o of pool) if (o.life > 0) { o.life -= dt * 2.2; o.p.scale.setScalar(1 + (1 - o.life) * 1.4); o.p.position.y += dt * 0.25;
      o.p.material.opacity = Math.max(0, o.life) * 0.8; if (o.life <= 0) o.p.visible = false; } } };
}

// ---------- the diamond ore cube: hold A to mine it ----------
// A chunky stone block with blue gem chunks set into every face (an original 16x16 pixel texture made here),
// a crack overlay that grows while you mine, a pop of crumbs when it breaks, and the rolled item floating where it stood.
function oreTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d');
  const stone = ['#8e8c88', '#9d9a95', '#7f7d79', '#a9a6a0'];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = stone[Math.floor(rnd() * 4)]; g.fillRect(x, y, 1, 1); }
  const gems = [[2, 2], [9, 3], [5, 8], [11, 10], [2, 12], [12, 1]];
  for (const [x, y] of gems) {
    g.fillStyle = '#1f6f7a'; g.fillRect(x, y, 3, 3);
    g.fillStyle = '#3fd8e6'; g.fillRect(x, y, 2, 2); g.fillRect(x + 1, y + 1, 2, 2);
    g.fillStyle = '#c8fbff'; g.fillRect(x, y, 1, 1);
  }
  const t = new CanvasTexture(c); t.magFilter = NearestFilter; t.minFilter = NearestFilter; t.colorSpace = SRGBColorSpace; return t;
}
function crackTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
  const t = new CanvasTexture(c); t.magFilter = t.minFilter = NearestFilter; t.colorSpace = SRGBColorSpace;
  const lines = []; for (let i = 0; i < 9; i++) { let x = 16 + (rnd() - 0.5) * 6, y = 16 + (rnd() - 0.5) * 6; const a = rnd() * Math.PI * 2, seg = [];
    for (let k = 0; k < 7; k++) { x += Math.cos(a + (rnd() - 0.5) * 1.2) * 2.2; y += Math.sin(a + (rnd() - 0.5) * 1.2) * 2.2; seg.push([Math.round(x), Math.round(y)]); } lines.push(seg); }
  let stage = -1;
  return { t, set(n) { if (n === stage) return; stage = n; g.clearRect(0, 0, 32, 32); g.fillStyle = 'rgba(30,25,25,0.85)';
    lines.slice(0, Math.round(n * 2.2)).forEach(seg => seg.slice(0, 2 + n).forEach(([x, y]) => g.fillRect(x, y, 1, 1))); t.needsUpdate = true; } };
}
const LOOT_LOOK = {   // what each find looks like floating in the air
  coal: ['#3a3a42', 'lump'], copper: ['#e08a4a', 'lump'], iron: ['#dfe4ea', 'ingot'], gold: ['#ffcf3a', 'ingot'],
  emerald: ['#36d483', 'gem'], amethyst: ['#b47cff', 'cluster'], diamond: ['#8ff6ff', 'gem'], star: ['#ffe566', 'star']
};
function itemMesh(id) {
  const [col, kind] = LOOT_LOOK[id] || LOOT_LOOK.coal, g = new Group();
  const m = bend(new MeshToonMaterial({ color: col, gradientMap: ramp, emissive: col, emissiveIntensity: kind === 'gem' || kind === 'star' || kind === 'cluster' ? 0.45 : 0.12 }));
  if (kind === 'lump') { const a = new Mesh(new IcosahedronGeometry(0.2, 0), m); a.scale.set(1.1, 0.9, 1); g.add(a); const b = new Mesh(new IcosahedronGeometry(0.12, 0), m); b.position.set(0.15, -0.05, 0.05); g.add(b); }
  if (kind === 'ingot') { const a = new Mesh(new CylinderGeometry(0.15, 0.22, 0.14, 4), m); a.rotation.y = Math.PI / 4; a.scale.set(1.6, 1, 0.8); g.add(a); }
  if (kind === 'gem') { const a = new Mesh(new OctahedronGeometry(0.22, 0), m); a.scale.set(1, 1.35, 1); g.add(a); }
  if (kind === 'cluster') for (const [x, y, r, s] of [[0, 0, 0, 1], [-0.12, -0.06, 0.5, 0.7], [0.13, -0.07, -0.5, 0.65]]) { const a = new Mesh(new OctahedronGeometry(0.14 * s, 0), m); a.scale.set(1, 2, 1); a.position.set(x, y, 0); a.rotation.z = r; g.add(a); }
  if (kind === 'star') { const sh = new Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.11 : 0.25; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const geo = new ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 }); geo.center(); g.add(new Mesh(geo, m)); g.userData.rainbow = m; }
  for (let i = 0; i < 3; i++) { const sp = new Mesh(new OctahedronGeometry(0.035, 0), new MeshBasicMaterial({ color: '#ffffff' })); bend(sp.material); sp.userData.k = i; g.add(sp); g.userData.sparks = (g.userData.sparks || []).concat(sp); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function makeOre(scene, x, z) {
  const root = new Group(); root.position.set(x, 0, z); scene.add(root);
  const cube = new Group(); root.add(cube);
  const tex = oreTexture(), body = new Mesh(new BoxGeometry(0.82, 0.82, 0.82), bend(new MeshToonMaterial({ map: tex, gradientMap: ramp })));
  body.position.y = 0.41; body.castShadow = body.receiveShadow = true; cube.add(body);
  for (const [px, py, pz] of [[0.42, 0.55, 0.12], [-0.2, 0.83, 0.15], [0.1, 0.3, 0.42], [-0.42, 0.4, -0.1], [0.25, 0.65, 0.42], [0.2, 0.83, -0.2]]) {   // little gem chunks poking out
    const gm = new Mesh(new OctahedronGeometry(0.07, 0), toon('#5fe6f0', { emissive: '#2bb8c8', emissiveIntensity: 0.35 })); gm.position.set(px, py, pz); gm.castShadow = true; cube.add(gm); }
  const cr = crackTexture(), crack = new Mesh(new BoxGeometry(0.83, 0.83, 0.83), bend(new MeshBasicMaterial({ map: cr.t, transparent: true, depthWrite: false })));
  crack.position.y = 0.41; cube.add(crack); cr.set(0);
  // crumbs that burst out when it breaks
  const crumbs = []; for (let i = 0; i < 26; i++) { const c = new Mesh(box(0.1, 0.1, 0.1), toon(i % 4 ? ['#8e8c88', '#a9a6a0', '#7f7d79'][i % 3] : '#3fd8e6')); c.visible = false; c.castShadow = true; root.add(c); crumbs.push({ c, v: new Vector3(), life: 0 }); }
  let pop = 0, item = null, itemId = null, shake = 0, bornT = 0;
  return {
    root,
    update(o, t, dt, mining, strike) {
      const ore = o || { present: true, crack: 0, pop: 0, item: null };
      cube.visible = !!ore.present; cr.set(Math.min(5, Math.floor((ore.crack || 0) * 6)));
      if (strike) shake = 1; shake = Math.max(0, shake - dt * 6);
      cube.position.x = Math.sin(t * 60) * 0.03 * shake; cube.scale.set(1 + shake * 0.05, 1 - shake * 0.06, 1 + shake * 0.05);
      if (ore.pop !== pop) { pop = ore.pop; if (pop) for (const c of crumbs) { c.life = 1 + rnd() * 0.4; c.c.visible = true; c.c.position.set((rnd() - 0.5) * 0.6, 0.2 + rnd() * 0.6, (rnd() - 0.5) * 0.6);
        c.v.set((rnd() - 0.5) * 3.2, 2 + rnd() * 2.5, (rnd() - 0.5) * 3.2); c.c.scale.setScalar(0.6 + rnd() * 0.9); } }
      for (const c of crumbs) if (c.life > 0) { c.life -= dt; c.v.y -= 9 * dt; c.c.position.addScaledVector(c.v, dt);
        if (c.c.position.y < 0.05) { c.c.position.y = 0.05; c.v.y *= -0.35; c.v.x *= 0.6; c.v.z *= 0.6; }
        c.c.rotation.x += dt * 8; c.c.rotation.z += dt * 6; if (c.life < 0.3) c.c.scale.multiplyScalar(0.85); if (c.life <= 0) c.c.visible = false; }
      if ((ore.item || null) !== itemId) { if (item) root.remove(item); itemId = ore.item || null; item = itemId ? itemMesh(itemId) : null; if (item) { root.add(item); bornT = t; } }
      if (item) { const k = Math.min(1, (t - bornT) / 0.5), e = 1 - Math.pow(1 - k, 3);
        item.position.y = 0.3 + e * 0.55 + Math.sin(t * 2.4) * 0.07; item.rotation.y = t * 1.8; item.scale.setScalar(0.4 + e * 0.95 + (k < 1 ? Math.sin(k * Math.PI) * 0.3 : 0));
        if (item.userData.rainbow) item.userData.rainbow.color.setHSL((t * 0.25) % 1, 0.9, 0.62), item.userData.rainbow.emissive.copy(item.userData.rainbow.color);
        (item.userData.sparks || []).forEach(sp => { const a = t * 2.2 + sp.userData.k * 2.1; sp.position.set(Math.cos(a) * 0.38, Math.sin(t * 3 + sp.userData.k) * 0.18, Math.sin(a) * 0.38); sp.scale.setScalar(0.6 + 0.5 * Math.abs(Math.sin(t * 5 + sp.userData.k))); }); }
    }
  };
}

export function create(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.outputColorSpace = SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(); scene.background = skyTexture(); scene.fog = new Fog('#dff1ff', 16, 34);
  const cam = new PerspectiveCamera(38, 176 / 144, 0.1, 90); const camT = { x: 0, z: -1.2, y: 1.8 };
  scene.add(new HemisphereLight('#fff7e6', '#a8cf85', 1.55));
  const sun = new DirectionalLight('#fff0d2', 1.9); sun.position.set(-4, 10, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 30 }); sun.shadow.bias = -0.002; sun.shadow.radius = 3;
  scene.add(sun);
  const yard = buildYard(scene), hero = buildHero(), dancer = buildDancer();
  for (const [x, y, z, s] of [[-9, 3.2, -34, 2.2], [3, 4.4, -40, 2.8], [12, 2.6, -32, 1.8], [-1, 1.6, -30, 1.3]]) scene.add(cloud(x, y, z, s));
  const tickLeaves = makeLeaves(scene), flies = [makeButterfly(scene, '#ffe066'), makeButterfly(scene, '#ffffff')], puffs = makePuffs(scene);
  const ore = makeOre(scene, gx(7), gz(6));
  scene.add(hero.g, dancer.g); dancer.g.position.set(gx(5), 0.14, gz(4)); hero.g.scale.setScalar(1.45); dancer.g.scale.setScalar(1.4);
  const pal = ['#ff8fa3', '#ffd166', '#7ee0a6', '#7cc8f2', '#c9a0ff', '#ffab6b'];
  const yaw = { down: 0, up: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 };
  let cur = 0, puffT = 0, lastX = null, lastY = null, swingPrev = 0;
  function resize(w, h) { renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  function render(s) {
    const t = s.t, dt = Math.min(0.1, s.dt || 0.016), beat = t * BEAT, b = Math.floor(beat), pulse = Math.max(0, Math.cos((beat % 1) * Math.PI));
    yard.tiles.forEach(m => { const col = pal[(m.userData.c * 3 + m.userData.r * 5 + b) % 6]; m.material.color.set(col); m.material.emissive.set(col).multiplyScalar(0.25 + pulse * 0.2); });
    yard.spk.forEach(sp => sp.scale.setScalar(1 + 0.14 * pulse));
    yard.bulbs.forEach((bl, i) => bl.material.color.set((i + b) % 3 ? '#fff3b0' : '#ffd0e0'));
    // dancer: weight shifts side to side, arms pump opposite, little bounce on every beat
    const ph = beat * Math.PI, sway = Math.sin(ph);
    dancer.body.position.x = sway * 0.14; dancer.body.position.y = Math.abs(Math.cos(ph)) * 0.05; dancer.body.rotation.z = -sway * 0.08;
    dancer.legL.rotation.z = Math.max(0, sway) * 0.35; dancer.legR.rotation.z = Math.min(0, sway) * 0.35;
    dancer.armL.rotation.x = -1.1 + sway * 0.7; dancer.armR.rotation.x = -1.1 - sway * 0.7; dancer.armL.rotation.z = 0.3; dancer.armR.rotation.z = -0.3; dancer.head.rotation.z = sway * 0.12;
    dancer.g.rotation.y = Math.sin(t * 0.6) * 0.3;
    // player
    const hx = gx(s.x), hz = gz(s.y); hero.g.position.set(hx, 0, hz);
    // the camera drifts after you from a low, friendly angle, so the world rolls away over the horizon behind the house
    const tx = Math.max(-1.4, Math.min(1.4, hx * 0.5)), tz = Math.max(-1.2, Math.min(1.5, hz * 0.6)), ty = Math.max(0, 3.6 - s.y) * 1.7;
    const k = Math.min(1, dt * 4); camT.x += (tx - camT.x) * k; camT.z += (tz - camT.z) * k; camT.y += (ty - camT.y) * k * 0.8;
    const C = window.__cam || [6.2, 9.4, 0.7, -1.3]; // a little higher when you're up by the house, so the dancer never hides you
    cam.position.set(camT.x, C[0] + camT.y, camT.z + C[1] - camT.y * 0.9); cam.lookAt(camT.x, C[2], camT.z + C[3]);
    const want = yaw[s.dir] ?? 0; let d = want - cur; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; cur += d * Math.min(1, dt * 14);
    hero.g.rotation.y = cur;
    // hold the pickaxe in whichever hand is toward the camera, so it never hides behind the body
    const hand = s.dir === 'right' ? hero.armL : hero.armR; if (hero.grip.parent !== hand) { hand.add(hero.grip); hero.grip.scale.x = hand === hero.armL ? -1 : 1; }
    const w = s.walking ? Math.sin(t * (s.run ? 22 : 15)) : 0;
    hero.legL.rotation.x = w * 0.6; hero.legR.rotation.x = -w * 0.6; hero.armL.rotation.x = -w * 0.7; hero.armR.rotation.x = w * 0.7; (s.dir === 'right' ? hero.armL : hero.armR).rotation.x = -0.35 + w * 0.2;
    // mining: raise the pickaxe slowly, bring it down fast, three and a half swings a second
    let strike = false;
    if (s.mining) { const sw = (t * 3.5) % 1, a = sw < 0.68 ? -2.5 * (sw / 0.68) : -2.5 + 2.9 * ((sw - 0.68) / 0.32);
      const tA = s.dir === 'right' ? hero.armL : hero.armR, oA = tA === hero.armL ? hero.armR : hero.armL; tA.rotation.x = a; oA.rotation.x = a * 0.4; hero.body.rotation.x = sw < 0.68 ? -0.08 : 0.15; strike = sw < swingPrev; swingPrev = sw; }
    else swingPrev = 0;
    hero.body.position.y = s.walking ? Math.abs(w) * 0.06 : Math.sin(t * 2.2) * 0.012;
    hero.body.scale.set(1, s.walking ? 1 - Math.abs(w) * 0.03 : 1 + Math.sin(t * 2.2) * 0.012, 1);   // a soft squash as you bounce
    hero.head.rotation.z = s.walking ? w * 0.04 : Math.sin(t * 1.3) * 0.05;
    if (!s.mining) hero.body.rotation.x = s.walking ? (s.run ? 0.16 : 0.07) : 0;
    const moved = lastX !== null && (Math.abs(s.x - lastX) + Math.abs(s.y - lastY) > 0.001); lastX = s.x; lastY = s.y;
    puffT -= dt; if (s.walking && moved && puffT <= 0) { puffs.spawn(hx, hz); puffT = s.run ? 0.09 : 0.22; }
    ore.update(s.ore, t, dt, s.mining, strike);
    puffs.tick(dt); tickLeaves(dt); flies.forEach(f => f(t));
    renderer.render(scene, cam);
  }
  // where to hang a speech bubble: just above a character's head, in canvas CSS pixels
  const v = new Vector3();
  function anchor(who) {
    const o = who === 'dancer' ? dancer.g : who === 'boombox' ? yard.bb : who === 'ore' ? ore.root : hero.g, h = who === 'boombox' ? 1.15 : who === 'dancer' ? 2.15 : who === "ore" ? 2.2 : 2.0;
    o.getWorldPosition(v); v.y += h; v.applyMatrix4(cam.matrixWorldInverse);
    const dd = Math.max(0, -v.z - BEND_D0); v.y -= dd * dd * BEND_K; v.applyMatrix4(cam.projectionMatrix);   // same bend as the shader
    const r = renderer.domElement.getBoundingClientRect(); return { x: (v.x + 1) / 2 * r.width, y: (1 - v.y) / 2 * r.height };
  }
  return { render, resize, anchor };
}
