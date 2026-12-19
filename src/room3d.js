// The secret party room, in cozy low-poly 3D. Built into ../room3d.js with:
//   npx esbuild src/room3d.js --bundle --minify --format=esm --outfile=room3d.js
// The 2D game still owns the grid, collisions and input; this file only draws what it is told each frame.
import {
  Scene, PerspectiveCamera, WebGLRenderer, Color, Group, Mesh, BoxGeometry, SphereGeometry, CylinderGeometry, ConeGeometry,
  TorusGeometry, PlaneGeometry, CapsuleGeometry, Vector3, MeshLambertMaterial, MeshBasicMaterial, HemisphereLight, DirectionalLight, PCFShadowMap,
  DoubleSide, SRGBColorSpace
} from 'three';

const mats = {};
const mat = (hex, extra) => { const k = hex + (extra ? JSON.stringify(extra) : ''); return mats[k] || (mats[k] = new MeshLambertMaterial({ color: hex, flatShading: true, ...extra })); };
function part(geo, color, x = 0, y = 0, z = 0, parent, extra) {
  const m = new Mesh(geo, typeof color === 'object' ? color : mat(color, extra)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m); return m;
}
const box = (w, h, d) => new BoxGeometry(w, h, d);
const BEAT = 113 / 60;   // the song's tempo, in beats per second

// grid (col, row) -> world (x, z); one tile = one unit
const gx = c => c - 5 + 0.5, gz = r => r - 4.5 + 0.5;

function buildRoom(scene) {
  // Out the door: a cozy autumn backyard. Grass, a stone path, a fence, apple trees and pumpkins, a wooden deck with a light-up dance floor.
  const ground = part(new PlaneGeometry(40, 40), '#9ccc65', 0, -0.2, 0, scene); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
  for (let r = 1; r <= 7; r++) for (let c = 1; c <= 9; c++) { const g = part(box(1, 0.2, 1), (c * 7 + r * 3) % 5 ? '#8bc34a' : '#9ccc65', gx(c), -0.1, gz(r), scene); g.castShadow = false; }
  // stone path from the door down the middle
  for (const r of [1, 2, 6]) for (const c of [4, 5]) { const st = part(new CylinderGeometry(0.36, 0.4, 0.08, 7), r % 2 ? '#d7ccc8' : '#cfd8dc', gx(c) + (r % 2 ? 0.05 : -0.05), 0.04, gz(r)); scene.add(st); st.rotation.y = r + c; }
  // the house you just walked out of: warm cream wall, wood trim, red double door, windows with planters
  part(box(10.6, 3, 0.5), '#ffe0a8', 0, 1.5, gz(0) + 0.2, scene);
  part(box(10.6, 0.25, 0.6), '#a0643a', 0, 0.12, gz(0) + 0.22, scene); part(box(10.8, 0.3, 0.8), '#c0583f', 0, 3.05, gz(0) + 0.25, scene);
  for (const x of [-3.4, -2, 2, 3.4]) {
    part(box(1, 0.9, 0.08), '#8d5a34', x, 1.6, gz(0) + 0.48, scene); part(box(0.8, 0.7, 0.09), '#fff3c4', x, 1.6, gz(0) + 0.49, scene);
    part(box(0.05, 0.7, 0.1), '#8d5a34', x, 1.6, gz(0) + 0.5, scene); part(box(1.05, 0.18, 0.25), '#8d5a34', x, 1.08, gz(0) + 0.6, scene);
    for (let k = 0; k < 3; k++) part(new SphereGeometry(0.09, 6, 5), ['#ff7043', '#ffca28', '#ec407a'][k], x - 0.3 + k * 0.3, 1.24, gz(0) + 0.62, scene);
  }
  for (const x of [-0.42, 0.42]) { part(box(0.8, 1.9, 0.1), '#d64535', x, 0.95, gz(0) + 0.5, scene); part(box(0.5, 0.7, 0.11), '#f6d9a8', x, 1.35, gz(0) + 0.51, scene); part(box(0.06, 0.35, 0.08), '#3b2a20', x > 0 ? 0.08 : -0.08, 0.95, gz(0) + 0.58, scene); }
  part(box(2.2, 0.12, 0.6), '#a0643a', 0, 0.06, gz(0) + 0.6, scene);
  part(box(1.9, 0.05, 0.85), '#d32f2f', 0, 0.03, gz(1), scene);
  // wooden fence around the yard (left, right and front), with rope rails
  const post = (x, z) => { part(new CylinderGeometry(0.09, 0.1, 0.9, 7), '#b07a45', x, 0.45, z, scene); part(new CylinderGeometry(0.1, 0.1, 0.06, 7), '#8d5a34', x, 0.9, z, scene); };
  for (let r = 1; r <= 8; r++) { post(gx(0) + 0.45, gz(r) - 0.5); post(gx(10) - 0.45, gz(r) - 0.5); }
  for (let c = 0; c <= 10; c++) if (c !== 5) post(gx(c) - 0.5, gz(8) - 0.45);
  for (const [x, z, len, rot] of [[gx(0) + 0.45, 0.5, 7.2, 0], [gx(10) - 0.45, 0.5, 7.2, 0], [-2.6, gz(8) - 0.45, 4.2, 1], [2.6, gz(8) - 0.45, 4.2, 1]])
    for (const y of [0.4, 0.68]) { const rail = part(new CylinderGeometry(0.025, 0.025, len, 5), '#8d6e63', x, y, z, scene); rail.rotation.x = rot ? 0 : Math.PI / 2; rail.rotation.z = rot ? Math.PI / 2 : 0; }
  // apple trees and pumpkins just outside the fence
  const tree = (x, z, s = 1) => { part(new CylinderGeometry(0.16 * s, 0.24 * s, 1.2 * s, 7), '#8d6239', x, 0.6 * s, z, scene);
    for (const [dx, dy, dz, r] of [[0, 1.6, 0, 0.75], [0.4, 1.35, 0.2, 0.5], [-0.4, 1.4, -0.1, 0.55], [0, 2.05, 0.1, 0.5]]) part(new SphereGeometry(r * s, 16, 12), soft(dy > 1.9 ? '#8bc34a' : '#7cb342'), x + dx * s, dy * s, z + dz * s, scene);
    for (let k = 0; k < 4; k++) part(new SphereGeometry(0.09 * s, 6, 5), '#e53935', x + Math.cos(k * 1.7) * 0.6 * s, 1.5 * s + (k % 2) * 0.3 * s, z + 0.45 * s, scene); };
  tree(gx(-1), gz(2), 1.1); tree(gx(11), gz(2.5), 1.15); tree(gx(-1.2), gz(7), 1); tree(gx(11.2), gz(6.5), 0.95);
  const pumpkin = (x, z, col = '#fb8c00', s = 1) => { for (let k = 0; k < 5; k++) { const lob = part(new SphereGeometry(0.17 * s, 8, 6), col, x + Math.cos(k * 1.26) * 0.08 * s, 0.14 * s, z + Math.sin(k * 1.26) * 0.08 * s, scene); lob.scale.y = 0.8; }
    part(new CylinderGeometry(0.03 * s, 0.04 * s, 0.12 * s, 5), '#5d4037', x, 0.3 * s, z, scene); };
  pumpkin(gx(0) - 0.1, gz(4)); pumpkin(gx(0) - 0.2, gz(4.6), '#ffb74d', 0.8); pumpkin(gx(10) + 0.1, gz(4.2), '#f5f5dc'); pumpkin(gx(10) + 0.2, gz(4.8), '#43a047', 0.85);
  pumpkin(gx(1) + 0.1, gz(8) + 0.2, '#fb8c00', 1.1); pumpkin(gx(8.5), gz(8) + 0.25, '#ffca28');
  // bunting strung from the house to the fence posts
  const flags = ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff', '#e040fb'];
  for (const side of [-1, 1]) for (let i = 0; i < 9; i++) { const k = i / 8, x = side * (0.6 + k * 3.6), z = gz(0) + 0.6 + k * 2.8, y = 2.4 - Math.sin(k * Math.PI) * 0.35 - k * 0.9;
    const f = part(new ConeGeometry(0.13, 0.28, 3), flags[i % 5], x, y, z, scene, { side: DoubleSide }); f.rotation.x = Math.PI; f.castShadow = false; }
  // wooden deck with the light-up dance floor (cols 3-6, rows 3-5)
  part(box(4.3, 0.1, 3.3), '#c68b59', gx(4.5), 0.03, gz(4), scene);
  const tiles = [];
  for (let r = 3; r <= 5; r++) for (let c = 3; c <= 6; c++) { const m = new MeshLambertMaterial({ color: '#ffffff', emissive: '#000000' });
    const t = part(box(0.92, 0.06, 0.92), m, gx(c), 0.1, gz(r), scene); t.userData = { c, r }; tiles.push(t); }
  // boombox (cols 7-8, row 1) on a little crate
  const bb = new Group(); bb.position.set((gx(7) + gx(8)) / 2, 0, gz(1) - 0.1); scene.add(bb);   // against the house wall, right of the door
  part(box(1.5, 0.25, 0.6), '#b07a45', 0, 0.12, 0, bb);
  part(box(1.4, 0.6, 0.45), '#37474f', 0, 0.55, 0, bb); part(box(0.8, 0.07, 0.08), '#263238', 0, 0.9, 0, bb);
  part(box(0.45, 0.18, 0.05), '#80deea', 0, 0.68, 0.24, bb);
  const spk = [-0.45, 0.45].map(x => { const s = part(new CylinderGeometry(0.18, 0.18, 0.06, 12), '#212121', x, 0.52, 0.24, bb); s.rotation.x = Math.PI / 2;
    part(new CylinderGeometry(0.07, 0.07, 0.07, 10), '#ffd740', 0, 0.01, 0, s); return s; });
  return { tiles, spk, bb };
}

// Soft, rounded materials for the characters (smooth shading reads as "cute"; the scenery stays a little faceted)
const soft = (hex, extra) => { const k = 's' + hex + (extra ? JSON.stringify(extra) : ''); return mats[k] || (mats[k] = new MeshLambertMaterial({ color: hex, ...extra })); };
const ball = (r, seg = 20) => new SphereGeometry(r, seg, Math.round(seg * 0.75));
const pill = (r, h) => new CapsuleGeometry(r, h, 6, 14);
function face(head, r, z0) {   // big shiny eyes, blush and a tiny smile on the front of a round head
  for (const sx of [-1, 1]) {
    const eye = part(ball(r * 0.17, 14), soft('#2b2230'), sx * r * 0.36, -r * 0.02, z0, head); eye.scale.set(0.8, 1.15, 0.5);
    part(ball(r * 0.06, 10), soft('#ffffff'), sx * r * 0.36 + r * 0.05, r * 0.08, z0 + r * 0.07, head);
    const blush = part(ball(r * 0.13, 12), soft('#ff9eb5', { transparent: true, opacity: 0.75 }), sx * r * 0.58, -r * 0.27, z0 - r * 0.12, head); blush.scale.set(1.2, 0.6, 0.35);
  }
  const m = part(new TorusGeometry(r * 0.08, r * 0.025, 6, 12, Math.PI), soft('#7a3b3b'), 0, -r * 0.3, z0 - r * 0.02, head); m.rotation.z = Math.PI;
}
// A blocky pickaxe in the spirit of a voxel game: a brown stick and a chunky cyan head made of little cubes (generic, not any game's sprite)
function pickaxe() {
  const g = new Group(), u = 0.085;
  const cube = (x, y, col) => part(box(u, u, u * 1.1), col, x * u, y * u, 0, g);
  for (let i = 0; i < 9; i++) cube(i * 0.7 - 2.5, i * 0.7 - 2.5, i % 2 ? '#8a5a2b' : '#6e4520');
  const head = [[-3, 3], [-2, 4], [-1, 4], [0, 4], [1, 4], [2, 4], [3, 3], [4, 2], [-4, 2], [0, 3], [1, 3], [-1, 3]];
  head.forEach(([x, y], k) => cube(x * 0.9 + 2.4, y * 0.9 + 1.2, k % 3 === 0 ? '#5ff0e6' : k % 3 === 1 ? '#2fd1d1' : '#9ffaf2'));
  g.rotation.z = Math.PI / 4; return g;
}
// An original chibi kid: huge round head, tiny round body, stubby limbs, soft spiky black hair, black tee
function buildHero() {
  const g = new Group(), body = new Group(); g.add(body);
  const skin = '#ffd9bd';
  const legL = part(pill(0.075, 0.12), soft('#3a3f52'), -0.08, 0.14, 0, body), legR = part(pill(0.075, 0.12), soft('#3a3f52'), 0.08, 0.14, 0, body);
  for (const l of [legL, legR]) { const sh = part(ball(0.085, 12), soft('#ffffff'), 0, -0.11, 0.03, l); sh.scale.set(1, 0.6, 1.3); }
  const torso = part(ball(0.2, 18), soft('#24242b'), 0, 0.36, 0, body); torso.scale.set(1, 1.05, 0.85);
  const armL = new Group(), armR = new Group(); armL.position.set(-0.19, 0.42, 0); armR.position.set(0.19, 0.42, 0); body.add(armL, armR);
  for (const a of [armL, armR]) { part(pill(0.055, 0.1), soft('#24242b'), 0, -0.07, 0, a); part(ball(0.06, 12), soft(skin), 0, -0.17, 0, a); }
  const head = new Group(); head.position.y = 0.82; body.add(head);
  const hr = 0.36; const sk = part(ball(hr, 26), soft(skin), 0, 0, 0, head); sk.scale.set(1.05, 0.95, 1);
  face(head, hr, hr * 0.86);
  // hair: a soft cap plus rounded spikes and swoopy bangs
  const cap = part(new SphereGeometry(hr * 1.06, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), soft('#1b1b22'), 0, hr * 0.02, -0.02, head); cap.scale.set(1.04, 1, 1.02);
  const back = part(ball(hr * 0.98, 20), soft('#1b1b22'), 0, -0.02, -0.07, head); back.scale.set(1.02, 0.95, 0.9);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, sp = part(new ConeGeometry(0.1, 0.26, 10), soft('#1b1b22'), Math.cos(a) * 0.22, hr * 0.72, Math.sin(a) * 0.2 - 0.04, head);
    sp.rotation.z = -Math.cos(a) * 0.9; sp.rotation.x = Math.sin(a) * 0.9; }
  for (let i = 0; i < 4; i++) { const b = part(new ConeGeometry(0.075, 0.2, 10), soft('#1b1b22'), -0.17 + i * 0.11, hr * 0.5, hr * 0.78, head); b.rotation.x = 2.35; b.rotation.z = (i - 1.5) * 0.18; }
  const tool = pickaxe(); tool.position.set(0.02, -0.2, 0.08); tool.rotation.y = -0.3; armR.add(tool);
  return { g, body, legL, legR, armL, armR, head };
}

// A friendly chibi neighbor in a little beige trench coat with a tall wavy quiff, doing the side-to-side two-step
function buildDancer() {
  const g = new Group(), body = new Group(); g.add(body);
  const coat = '#e3c08e', skin = '#ffd6b8';
  const legL = part(pill(0.075, 0.12), soft('#3b3550'), -0.08, 0.14, 0, body), legR = part(pill(0.075, 0.12), soft('#3b3550'), 0.08, 0.14, 0, body);
  for (const l of [legL, legR]) { const sh = part(ball(0.085, 12), soft('#5a3a24'), 0, -0.11, 0.03, l); sh.scale.set(1, 0.6, 1.3); }
  const torso = part(new CylinderGeometry(0.17, 0.25, 0.42, 20), soft(coat), 0, 0.38, 0, body);
  part(ball(0.17, 18), soft(coat), 0, 0.58, 0, body);
  part(box(0.07, 0.16, 0.02), soft('#ffffff'), 0, 0.5, 0.18, body); part(new TorusGeometry(0.22, 0.022, 6, 24), soft('#a07a4a'), 0, 0.36, 0, body).rotation.x = Math.PI / 2;
  const armL = new Group(), armR = new Group(); armL.position.set(-0.2, 0.55, 0); armR.position.set(0.2, 0.55, 0); body.add(armL, armR);
  for (const a of [armL, armR]) { part(pill(0.06, 0.12), soft(coat), 0, -0.08, 0, a); part(ball(0.06, 12), soft(skin), 0, -0.19, 0, a); }
  const head = new Group(); head.position.y = 0.95; body.add(head);
  const hr = 0.34; part(ball(hr, 26), soft(skin), 0, 0, 0, head);
  face(head, hr, hr * 0.86);
  const cap = part(new SphereGeometry(hr * 1.05, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.48), soft('#8a5432'), 0, 0.02, -0.02, head);
  part(ball(hr * 0.97, 20), soft('#8a5432'), 0, -0.01, -0.08, head);
  const q1 = part(ball(0.17, 16), soft('#8a5432'), 0.02, hr * 0.9, 0.08, head); q1.scale.set(1.3, 0.9, 1);
  const q2 = part(ball(0.12, 14), soft('#9c623c'), -0.08, hr * 1.12, 0.12, head); q2.scale.set(1.2, 0.8, 1);
  return { g, body, legL, legR, armL, armR, head };
}

export function create(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.outputColorSpace = SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(); scene.background = new Color('#9fdcff');
  const cam = new PerspectiveCamera(40, 176 / 144, 0.1, 80); cam.position.set(0, 6.4, 7.4); cam.lookAt(0, 0.55, 0.2); const camT = { x: 0, z: -1.2 };
  scene.add(new HemisphereLight('#fff6e0', '#c8a46a', 1.5));
  const sun = new DirectionalLight('#ffe2b0', 2.0); sun.position.set(-5, 9, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 }); sun.shadow.bias = -0.0015; scene.add(sun);
  const room = buildRoom(scene), hero = buildHero(), dancer = buildDancer();
  scene.add(hero.g, dancer.g); dancer.g.position.set(gx(4.5), 0.13, gz(4)); hero.g.scale.setScalar(1.45); dancer.g.scale.setScalar(1.4);
  const pal = ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff', '#e040fb', '#ff9100'];
  const yaw = { down: 0, up: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 };
  let cur = 0;
  function resize(w, h) { renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  function render(s) {
    const t = s.t, beat = t * BEAT, b = Math.floor(beat);
    room.tiles.forEach(m => { const col = pal[(m.userData.c * 3 + m.userData.r * 5 + b) % 6]; m.material.color.set(col); m.material.emissive.set(col).multiplyScalar(0.35); });
    room.spk.forEach(sp => sp.scale.setScalar(1 + 0.12 * Math.max(0, Math.cos((beat % 1) * Math.PI))));
    // dancer: weight shifts side to side, arms pump opposite, little bounce on every beat
    const ph = beat * Math.PI, sway = Math.sin(ph);
    dancer.body.position.x = sway * 0.14; dancer.body.position.y = Math.abs(Math.cos(ph)) * 0.05; dancer.body.rotation.z = -sway * 0.08;
    dancer.legL.rotation.z = Math.max(0, sway) * 0.35; dancer.legR.rotation.z = Math.min(0, sway) * 0.35;
    dancer.armL.rotation.x = -1.1 + sway * 0.7; dancer.armR.rotation.x = -1.1 - sway * 0.7; dancer.armL.rotation.z = 0.3; dancer.armR.rotation.z = -0.3; dancer.head.rotation.z = sway * 0.12;
    dancer.g.rotation.y = Math.sin(t * 0.6) * 0.3;
    // player
    hero.g.position.set(gx(s.x), 0, gz(s.y));
    // the camera drifts after you, close and a little above, like a cozy life-sim (clamped so it never leaves the yard)
    const tx = Math.max(-1.4, Math.min(1.4, gx(s.x) * 0.5)), tz = Math.max(-1.2, Math.min(0.8, gz(s.y) * 0.6));
    const k = Math.min(1, s.dt * 4); camT.x += (tx - camT.x) * k; camT.z += (tz - camT.z) * k;
    cam.position.set(camT.x, 7.8, camT.z + 8.4); cam.lookAt(camT.x, 0.5, camT.z + 0.6);
    const want = yaw[s.dir] ?? 0; let d = want - cur; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; cur += d * Math.min(1, s.dt * 14);
    hero.g.rotation.y = cur;
    const w = s.walking ? Math.sin(t * (s.run ? 22 : 15)) : 0;
    hero.legL.rotation.x = w * 0.6; hero.legR.rotation.x = -w * 0.6; hero.armL.rotation.x = -w * 0.7; hero.armR.rotation.x = -0.5 + w * 0.25;
    hero.body.position.y = s.walking ? Math.abs(w) * 0.06 : Math.sin(t * 2) * 0.01; hero.head.rotation.z = s.walking ? 0 : Math.sin(t * 1.3) * 0.05;
    renderer.render(scene, cam);
  }
  // where to hang a speech bubble: just above a character's head, in canvas CSS pixels
  const v = new Vector3();
  function anchor(who) {
    const o = who === 'dancer' ? dancer.g : who === 'boombox' ? room.bb : hero.g, h = who === 'boombox' ? 1.1 : who === 'dancer' ? 2.05 : 1.9;
    o.getWorldPosition(v); v.y += h; v.project(cam);
    const r = renderer.domElement.getBoundingClientRect(); return { x: (v.x + 1) / 2 * r.width, y: (1 - v.y) / 2 * r.height };
  }
  return { render, resize, anchor };
}
