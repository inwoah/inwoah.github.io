// The secret party room, in cozy low-poly 3D. Built into ../room3d.js with:
//   npx esbuild src/room3d.js --bundle --minify --format=esm --outfile=room3d.js
// The 2D game still owns the grid, collisions and input; this file only draws what it is told each frame.
import {
  Scene, PerspectiveCamera, WebGLRenderer, Color, Group, Mesh, BoxGeometry, SphereGeometry, CylinderGeometry, ConeGeometry,
  TorusGeometry, PlaneGeometry, MeshLambertMaterial, MeshBasicMaterial, HemisphereLight, DirectionalLight, PCFShadowMap,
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
    for (const [dx, dy, dz, r] of [[0, 1.6, 0, 0.75], [0.4, 1.35, 0.2, 0.5], [-0.4, 1.4, -0.1, 0.55], [0, 2.05, 0.1, 0.5]]) part(new SphereGeometry(r * s, 8, 6), dy > 1.9 ? '#7cb342' : '#689f38', x + dx * s, dy * s, z + dz * s, scene);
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
  // boombox (cols 8-9, row 6) on a little crate
  const bb = new Group(); bb.position.set((gx(8) + gx(9)) / 2, 0, gz(6)); scene.add(bb);
  part(box(1.5, 0.25, 0.6), '#b07a45', 0, 0.12, 0, bb);
  part(box(1.4, 0.6, 0.45), '#37474f', 0, 0.55, 0, bb); part(box(0.8, 0.07, 0.08), '#263238', 0, 0.9, 0, bb);
  part(box(0.45, 0.18, 0.05), '#80deea', 0, 0.68, 0.24, bb);
  const spk = [-0.45, 0.45].map(x => { const s = part(new CylinderGeometry(0.18, 0.18, 0.06, 12), '#212121', x, 0.52, 0.24, bb); s.rotation.x = Math.PI / 2;
    part(new CylinderGeometry(0.07, 0.07, 0.07, 10), '#ffd740', 0, 0.01, 0, s); return s; });
  return { tiles, spk };
}

// An original chibi kid: big round head, spiky black hair, black tee, holding a bug net.
function buildHero() {
  const g = new Group(), body = new Group(); g.add(body);
  const skin = '#f2c9a5';
  const legL = part(box(0.13, 0.32, 0.14), '#2f3542', -0.09, 0.16, 0, body), legR = part(box(0.13, 0.32, 0.14), '#2f3542', 0.09, 0.16, 0, body);
  part(box(0.15, 0.07, 0.2), '#f5f5f5', 0, -0.13, 0.03, legL); part(box(0.15, 0.07, 0.2), '#f5f5f5', 0, -0.13, 0.03, legR);
  part(box(0.36, 0.34, 0.24), '#1d1d22', 0, 0.48, 0, body);                                   // black tee
  const armL = new Group(), armR = new Group(); armL.position.set(-0.23, 0.6, 0); armR.position.set(0.23, 0.6, 0); body.add(armL, armR);
  part(box(0.1, 0.28, 0.12), '#1d1d22', 0, -0.1, 0, armL); part(box(0.09, 0.1, 0.1), skin, 0, -0.27, 0, armL);
  part(box(0.1, 0.28, 0.12), '#1d1d22', 0, -0.1, 0, armR); part(box(0.09, 0.1, 0.1), skin, 0, -0.27, 0, armR);
  const head = new Group(); head.position.y = 0.92; body.add(head);
  part(new SphereGeometry(0.3, 12, 10), skin, 0, 0, 0, head);
  part(box(0.05, 0.09, 0.02), '#222', -0.1, -0.02, 0.29, head); part(box(0.05, 0.09, 0.02), '#222', 0.1, -0.02, 0.29, head);
  part(box(0.07, 0.03, 0.02), '#f48fb1', -0.17, -0.1, 0.26, head); part(box(0.07, 0.03, 0.02), '#f48fb1', 0.17, -0.1, 0.26, head);
  part(new SphereGeometry(0.315, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), '#141418', 0, 0.02, -0.01, head);   // hair cap
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, s = part(new ConeGeometry(0.09, 0.26, 5), '#141418', Math.cos(a) * 0.2, 0.24, Math.sin(a) * 0.2 - 0.02, head);
    s.rotation.z = -Math.cos(a) * 0.7; s.rotation.x = Math.sin(a) * 0.7; }
  for (let i = 0; i < 4; i++) { const b = part(new ConeGeometry(0.07, 0.2, 4), '#141418', -0.16 + i * 0.1, 0.17, 0.24, head); b.rotation.x = 2.3; }   // pointed bangs
  // bug net in the right hand: a wooden pole, a hoop, and a see-through bag
  const net = new Group(); net.position.set(0, -0.27, 0.05); net.rotation.set(-0.5, 0, -0.35); armR.add(net);
  part(new CylinderGeometry(0.025, 0.025, 1.1, 6), '#c58b4a', 0, 0.45, 0, net);
  const hoop = part(new TorusGeometry(0.2, 0.025, 6, 16), '#e0e0e0', 0, 1.18, 0, net); hoop.rotation.x = Math.PI / 2;
  const bag = new Mesh(new ConeGeometry(0.2, 0.36, 12, 1, true), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, side: DoubleSide }));
  bag.position.set(0, 1.0, 0); net.add(bag);
  return { g, body, legL, legR, armL, armR, head };
}

// A generic dancer in a beige trench coat doing the side-to-side two-step.
function buildDancer() {
  const g = new Group(), body = new Group(); g.add(body);
  const coat = '#cfae7c', skin = '#f0c8a8';
  const legL = part(box(0.13, 0.36, 0.14), '#2a2733', -0.1, 0.18, 0, body), legR = part(box(0.13, 0.36, 0.14), '#2a2733', 0.1, 0.18, 0, body);
  part(new CylinderGeometry(0.2, 0.27, 0.62, 8), coat, 0, 0.62, 0, body);
  part(box(0.1, 0.24, 0.02), '#f7f7f2', 0, 0.8, 0.2, body); part(box(0.46, 0.05, 0.5), '#8a6c44', 0, 0.56, 0, body);
  const armL = new Group(), armR = new Group(); armL.position.set(-0.27, 0.86, 0); armR.position.set(0.27, 0.86, 0); body.add(armL, armR);
  for (const a of [armL, armR]) { part(box(0.12, 0.34, 0.13), coat, 0, -0.14, 0, a); part(box(0.1, 0.1, 0.1), skin, 0, -0.34, 0, a); }
  const head = new Group(); head.position.y = 1.15; body.add(head);
  part(new SphereGeometry(0.24, 12, 10), skin, 0, 0, 0, head);
  part(box(0.04, 0.07, 0.02), '#222', -0.08, 0, 0.235, head); part(box(0.04, 0.07, 0.02), '#222', 0.08, 0, 0.235, head);
  part(box(0.1, 0.03, 0.02), '#b0604a', 0, -0.1, 0.225, head);
  part(new SphereGeometry(0.26, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), '#7a4a2a', 0, 0.03, -0.02, head);
  part(new SphereGeometry(0.15, 10, 8), '#7a4a2a', 0.02, 0.24, 0.04, head);                    // tall wavy quiff
  return { g, body, legL, legR, armL, armR };
}

export function create(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.outputColorSpace = SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(); scene.background = new Color('#9fdcff');
  const cam = new PerspectiveCamera(38, 176 / 144, 0.1, 80); cam.position.set(0, 9.4, 11.2); cam.lookAt(0, 0.2, 0.2);
  scene.add(new HemisphereLight('#fff6e0', '#c8a46a', 1.5));
  const sun = new DirectionalLight('#ffe2b0', 2.0); sun.position.set(-5, 9, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 }); sun.shadow.bias = -0.0015; scene.add(sun);
  const room = buildRoom(scene), hero = buildHero(), dancer = buildDancer();
  scene.add(hero.g, dancer.g); dancer.g.position.set(gx(4.5), 0.13, gz(4)); hero.g.scale.setScalar(1.3); dancer.g.scale.setScalar(1.2);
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
    dancer.armL.rotation.x = -0.9 + sway * 0.6; dancer.armR.rotation.x = -0.9 - sway * 0.6; dancer.armL.rotation.z = 0.25; dancer.armR.rotation.z = -0.25;
    dancer.g.rotation.y = Math.sin(t * 0.6) * 0.3;
    // player
    hero.g.position.set(gx(s.x), 0, gz(s.y));
    const want = yaw[s.dir] ?? 0; let d = want - cur; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; cur += d * Math.min(1, s.dt * 14);
    hero.g.rotation.y = cur;
    const w = s.walking ? Math.sin(t * (s.run ? 22 : 15)) : 0;
    hero.legL.rotation.x = w * 0.6; hero.legR.rotation.x = -w * 0.6; hero.armL.rotation.x = -w * 0.5; hero.armR.rotation.x = 0.2 + w * 0.2;
    hero.body.position.y = s.walking ? Math.abs(w) * 0.05 : Math.sin(t * 2) * 0.01; hero.head.rotation.z = s.walking ? 0 : Math.sin(t * 1.3) * 0.05;
    renderer.render(scene, cam);
  }
  return { render, resize };
}
