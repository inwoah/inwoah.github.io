(() => {
  'use strict';
  const S = window.SITE;
  const T = 16, COLS = 18, ROWS = 13;
  let VW = 240, VH = 160;                   // handheld-style viewport: 15 x 10 tiles, or 11 x 13 on tall phones
  const STEP = 0.2;                         // seconds per tile
  const OUT = '#1a1420';                    // sprite outline

  const cv = document.getElementById('room');
  cv.width = VW; cv.height = VH;
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const stage = document.getElementById('stage');
  const gameEl = document.getElementById('game');
  const touch = matchMedia('(pointer: coarse)').matches;

  // ---------- Map ----------
  // W wall, . floor, r rug, m door mat (walkable)
  const MAP = [
    'WWWWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWW',
    'W................W',
    'W................W',
    'W................W',
    'W................W',
    'W....rrrrrrr.....W',
    'W....rrrrrrr.....W',
    'W....rrrrrrr.....W',
    'W................W',
    'W................W',
    'W................W',
    'WWWWWWWWmmWWWWWWWW'
  ];

  // ---------- Pixel helpers ----------
  const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x | 0, y | 0, w | 0, h | 0); };
  // Box with a 1px dark outline, like handheld-era furniture
  const box = (c, x, y, w, h, fill) => { R(c, x, y, w, h, OUT); R(c, x + 1, y + 1, w - 2, h - 2, fill); };
  function outlined(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w + 2; c.height = h + 2;
    const g = c.getContext('2d'); g.translate(1, 1); draw(g);
    const img = g.getImageData(0, 0, c.width, c.height), d = img.data, a = i => d[i * 4 + 3] > 0;
    const out = [];
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      const i = y * c.width + x; if (a(i)) continue;
      if ((x > 0 && a(i - 1)) || (x < c.width - 1 && a(i + 1)) || (y > 0 && a(i - c.width)) || (y < c.height - 1 && a(i + c.width))) out.push(i);
    }
    for (const i of out) { d[i * 4] = 0x1a; d[i * 4 + 1] = 0x14; d[i * 4 + 2] = 0x20; d[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0);
    return c;
  }

  // ---------- Characters (original designs) ----------
  // Sprite frames: 14 x 22, feet at the bottom. frame 0 = stand, 1/2 = steps.
  function drawHero(g, dir, f) {
    const bob = f ? 1 : 0, skin = '#f0b98a', hair = '#2a1d18', hood = '#d62d20', hoodD = '#a11d14', pants = '#2b3a5c', shoe = '#f4f4f4';
    // legs
    const lL = f === 1 ? -1 : 0, lR = f === 2 ? -1 : 0;
    if (dir === 'left' || dir === 'right') {
      R(g, 4 + (f === 1 ? -1 : f === 2 ? 1 : 0), 16, 3, 5 + lL, pants); R(g, 7 + (f === 1 ? 1 : f === 2 ? -1 : 0), 16, 3, 5 + lR, pants);
      R(g, 4 + (f === 1 ? -1 : f === 2 ? 1 : 0), 20 + lL, 3, 2, shoe); R(g, 7 + (f === 1 ? 1 : f === 2 ? -1 : 0), 20 + lR, 3, 2, shoe);
    } else {
      R(g, 3, 16, 3, 5 + lL, pants); R(g, 8, 16, 3, 5 + lR, pants);
      R(g, 3, 20 + lL, 3, 2, shoe); R(g, 8, 20 + lR, 3, 2, shoe);
    }
    // body
    R(g, 2, 10 + bob, 10, 7, hood); R(g, 2, 16 + bob, 10, 1, hoodD);
    if (dir === 'down') { R(g, 5, 11 + bob, 1, 3, '#fff'); R(g, 8, 11 + bob, 1, 3, '#fff'); R(g, 4, 14 + bob, 6, 2, hoodD); }
    if (dir === 'up') R(g, 3, 9 + bob, 8, 3, hoodD); // hood
    if (dir === 'left' || dir === 'right') {
      const s = dir === 'right' ? 1 : -1, ax = 6 + (f === 1 ? 2 * s : f === 2 ? -2 * s : 0);
      R(g, ax, 11 + bob, 3, 5, hoodD); R(g, ax, 15 + bob, 3, 2, skin);
    } else {
      R(g, 0, 11 + bob + (f === 1 ? 1 : 0), 2, 5, hoodD); R(g, 12, 11 + bob + (f === 2 ? 1 : 0), 2, 5, hoodD);
      R(g, 0, 16 + bob + (f === 1 ? 1 : 0), 2, 1, skin); R(g, 12, 16 + bob + (f === 2 ? 1 : 0), 2, 1, skin);
    }
    // head
    R(g, 2, 2 + bob, 10, 9, skin);
    R(g, 1, 0 + bob, 12, 4, hair);
    if (dir === 'up') R(g, 1, 2 + bob, 12, 8, hair);
    else if (dir === 'down') {
      R(g, 1, 3 + bob, 2, 5, hair); R(g, 11, 3 + bob, 2, 5, hair); R(g, 3, 4 + bob, 3, 1, hair); R(g, 8, 4 + bob, 2, 1, hair);
      R(g, 4, 6 + bob, 1, 2, OUT); R(g, 9, 6 + bob, 1, 2, OUT); R(g, 3, 8 + bob, 1, 1, '#f39a8a'); R(g, 10, 8 + bob, 1, 1, '#f39a8a');
    } else {
      const right = dir === 'right';
      R(g, right ? 1 : 7, 2 + bob, 6, 7, hair);
      R(g, right ? 9 : 4, 6 + bob, 1, 2, OUT);
      R(g, right ? 10 : 3, 8 + bob, 1, 1, '#f39a8a');
    }
  }

  // Nori: a quiet, shy companion. Long plum hair, mustard cardigan, red hair clip.
  function drawNori(g, dir, f) {
    const bob = f ? 1 : 0, skin = '#f6c9a6', hair = '#3a2448', hairL = '#56356a', top = '#e3a92b', topD = '#b8841a', skirt = '#33405e', sock = '#f4f4f4', shoe = '#5a3a2a';
    const lL = f === 1 ? -1 : 0, lR = f === 2 ? -1 : 0;
    // hair behind body (long)
    if (dir !== 'up') { R(g, 1, 4 + bob, 12, 11, hair); }
    // legs
    R(g, 4, 17, 2, 4 + lL, sock); R(g, 8, 17, 2, 4 + lR, sock);
    R(g, 4, 20 + lL, 2, 2, shoe); R(g, 8, 20 + lR, 2, 2, shoe);
    // skirt + top
    R(g, 3, 14 + bob, 8, 4, skirt);
    R(g, 3, 9 + bob, 8, 6, top); R(g, 3, 14 + bob, 8, 1, topD);
    if (dir === 'down') { R(g, 6, 9 + bob, 2, 5, '#fff'); R(g, 6, 11 + bob, 2, 1, '#d62d20'); }
    // arms held close (shy)
    if (dir === 'down') { R(g, 2, 10 + bob, 2, 4, topD); R(g, 10, 10 + bob, 2, 4, topD); R(g, 5, 13 + bob, 4, 1, skin); }
    else if (dir === 'up') { R(g, 2, 10 + bob, 2, 4, topD); R(g, 10, 10 + bob, 2, 4, topD); }
    else { const ax = 6 + (dir === 'right' ? 1 : -1) * (f === 1 ? 1 : f === 2 ? -1 : 0); R(g, ax, 10 + bob, 2, 4, topD); R(g, ax, 14 + bob, 2, 1, skin); }
    // head
    R(g, 2, 2 + bob, 10, 8, skin);
    R(g, 1, 0 + bob, 12, 4, hair); R(g, 3, 0 + bob, 4, 1, hairL);
    if (dir === 'up') { R(g, 1, 0 + bob, 12, 12, hair); R(g, 2, 12 + bob, 10, 2, hair); R(g, 4, 1 + bob, 3, 1, hairL); R(g, 9, 1 + bob, 2, 2, '#d62d20'); }
    else if (dir === 'down') {
      R(g, 1, 3 + bob, 2, 10, hair); R(g, 11, 3 + bob, 2, 10, hair); R(g, 2, 3 + bob, 10, 2, hair);
      R(g, 3, 5 + bob, 2, 1, hair); R(g, 9, 5 + bob, 2, 1, hair);
      R(g, 4, 6 + bob, 2, 1, OUT); R(g, 8, 6 + bob, 2, 1, OUT);       // soft, lowered eyes
      R(g, 3, 8 + bob, 2, 1, '#f39a8a'); R(g, 9, 8 + bob, 2, 1, '#f39a8a');
      R(g, 10, 1 + bob, 2, 2, '#d62d20');                              // hair clip
    } else {
      const right = dir === 'right';
      R(g, right ? 1 : 6, 2 + bob, 7, 12, hair);
      R(g, right ? 2 : 3, 2 + bob, 9, 2, hair);
      R(g, right ? 9 : 3, 6 + bob, 2, 1, OUT);
      R(g, right ? 10 : 2, 8 + bob, 1, 1, '#f39a8a');
      R(g, right ? 3 : 9, 1 + bob, 2, 2, '#d62d20');
    }
  }

  const DIRS = ['down', 'up', 'left', 'right'];
  const sprites = {};
  for (const [name, fn] of [['hero', drawHero], ['nori', drawNori]])
    for (const d of DIRS) for (const f of [0, 1, 2]) sprites[`${name}-${d}-${f}`] = outlined(14, 22, g => fn(g, d, f));

  // ---------- Furniture ----------
  // Tile rects. Every object is solid. "say" lines show in the text box; "@id" then opens that pop-up.
  const objects = [
    { id: 'computer', x: 2, y: 2, w: 3, h: 1, say: ["It's In Woo's PC. The fans are humming.", '@computer'],
      draw(c, t) {
        const X = this.x * T, Y = this.y * T;
        box(c, X, Y - 2, 48, 12, '#c4874f'); R(c, X + 1, Y - 1, 46, 2, '#dba26b');
        box(c, X + 2, Y + 9, 4, 8, '#8a5630'); box(c, X + 42, Y + 9, 4, 8, '#8a5630'); box(c, X + 26, Y + 9, 14, 7, '#a56a3d');
        R(c, X + 31, Y + 12, 4, 1, '#f1d2a2');
        box(c, X + 12, Y - 22, 24, 18, '#2a2733');
        const on = Math.floor(t * 2) % 2;
        R(c, X + 14, Y - 20, 20, 13, '#2c7fa0');
        for (let i = 0; i < 3; i++) R(c, X + 16, Y - 18 + i * 4, 5 + ((i * 5 + Math.floor(t * 3)) % 12), 2, on && i === 2 ? '#2c7fa0' : '#bdf2ff');
        R(c, X + 22, Y - 4, 4, 2, '#2a2733');
        box(c, X + 10, Y + 1, 26, 4, '#e8e8ee'); box(c, X + 38, Y + 1, 4, 4, '#e8e8ee');
      } },
    { id: 'resume', x: 6, y: 1, w: 2, h: 1, wall: true, say: ['A resume is pinned to the wall.', '@resume'],
      draw(c) {
        const X = this.x * T + 7, Y = 6;
        box(c, X, Y, 18, 22, '#fdfcf6'); R(c, X + 7, Y - 1, 4, 3, '#d62d20');
        R(c, X + 3, Y + 4, 9, 2, '#2a2733'); for (let i = 0; i < 4; i++) R(c, X + 3, Y + 9 + i * 3, 12 - (i % 2) * 4, 1, '#9a9aa6');
      } },
    { id: 'closet', x: 10, y: 2, w: 2, h: 1, say: ['A closet full of fits. And brand designs!', '@closet'],
      draw(c) {
        const X = this.x * T, top = 4, bot = this.y * T + 16;
        box(c, X, top, 32, bot - top, '#7a4f8e'); R(c, X + 1, top + 1, 30, 3, '#966aab');
        box(c, X + 3, top + 6, 13, bot - top - 10, '#8b5fa0'); box(c, X + 16, top + 6, 13, bot - top - 10, '#8b5fa0');
        R(c, X + 13, top + 18, 2, 5, '#f2cd5c'); R(c, X + 17, top + 18, 2, 5, '#f2cd5c');
      } },
    { id: 'bed', x: 15, y: 2, w: 2, h: 3, say: ["In Woo's bed. Not sleepy yet."],
      draw(c) {
        const X = this.x * T, Y = this.y * T;
        box(c, X, Y - 10, 32, 14, '#6b4126');
        box(c, X + 1, Y, 30, 46, '#f1ece2'); box(c, X + 5, Y + 3, 22, 9, '#ffffff');
        box(c, X + 1, Y + 16, 30, 30, '#2f5fd0'); R(c, X + 2, Y + 17, 28, 3, '#5a86ea');
        for (let i = 0; i < 3; i++) R(c, X + 4 + i * 9, Y + 26, 4, 4, '#5a86ea');
      } },
    { id: 'walkman', x: 15, y: 5, w: 1, h: 1, say: ['A Walkman with headphones plugged in.', '@walkman'],
      draw(c, t) {
        const X = this.x * T, Y = this.y * T;
        box(c, X, Y + 2, 16, 8, '#b07a48'); box(c, X + 2, Y + 9, 3, 6, '#7d5232'); box(c, X + 11, Y + 9, 3, 6, '#7d5232');
        box(c, X + 1, Y - 4, 8, 7, '#e4e6ea'); R(c, X + 3, Y - 2, 4, 2, '#2a2733');
        R(c, X + 9, Y - 6, 6, 1, OUT); box(c, X + 8, Y - 5, 3, 5, '#d62d20'); box(c, X + 13, Y - 5, 3, 5, '#d62d20');
        if (music.playing) { const k = Math.floor(t * 4) % 2; R(c, X + 11 + k, Y - 14 - k, 1, 5, OUT); R(c, X + 12 + k, Y - 14 - k, 2, 1, OUT); R(c, X + 10 + k, Y - 10 - k, 2, 2, OUT); }
      } },
    { id: 'camera', x: 14, y: 7, w: 1, h: 1, say: ['A camera on a tripod. The red light is blinking.', '@camera'],
      draw(c, t) {
        const X = this.x * T + 8, Y = this.y * T + 14;
        R(c, X - 1, Y - 14, 2, 14, '#3a3a44'); R(c, X - 6, Y - 2, 2, 3, '#3a3a44'); R(c, X + 4, Y - 2, 2, 3, '#3a3a44'); R(c, X - 5, Y - 3, 10, 2, '#3a3a44');
        box(c, X - 7, Y - 24, 14, 10, '#2a2733'); box(c, X - 3, Y - 22, 7, 7, '#4a4a58'); R(c, X - 1, Y - 20, 3, 3, '#7cc0ff');
        if (Math.floor(t * 1.5) % 2 === 0) R(c, X + 4, Y - 23, 2, 2, '#ff4136');
      } },
    { id: 'cart', x: 1, y: 7, w: 2, h: 1, say: ['A rolling cart. Badges are lined up on it!', '@cart'],
      draw(c) {
        const X = this.x * T, Y = this.y * T;
        box(c, X + 1, Y - 14, 30, 24, '#c9ced6'); R(c, X + 2, Y - 13, 28, 2, '#e6e9ee');
        const cols = ['#2f5fd0', '#2f5fd0', '#2a2733', '#2a2733', '#2a2733', '#d62d20', '#d62d20', '#d62d20'];
        cols.forEach((col, i) => { const bx = X + 4 + (i % 4) * 7, by = Y - 9 + Math.floor(i / 4) * 8; R(c, bx + 1, by, 3, 5, col); R(c, bx, by + 1, 5, 3, col); R(c, bx + 1, by + 1, 1, 1, '#ffffff'); });
        R(c, X + 2, Y - 2, 28, 1, '#9aa0ab');
        box(c, X + 3, Y + 10, 5, 5, '#2a2733'); box(c, X + 24, Y + 10, 5, 5, '#2a2733');
      } },
    { id: 'plant', x: 16, y: 10, w: 1, h: 1, say: ['A plant. It looks well watered.'],
      draw(c) {
        const X = this.x * T, Y = this.y * T;
        box(c, X + 3, Y + 6, 10, 10, '#c8643a'); R(c, X + 4, Y + 7, 8, 2, '#e07e52');
        R(c, X + 5, Y - 6, 2, 12, '#2f8a3e'); R(c, X + 9, Y - 8, 2, 14, '#38a14a'); box(c, X + 1, Y - 4, 6, 4, '#38a14a'); box(c, X + 9, Y - 10, 6, 4, '#2f8a3e');
      } }
  ];
  const objAt = (x, y) => objects.find(o => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h);
  const walkable = (x, y) => {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return false;
    if (MAP[y][x] === 'W') return false;
    return !objAt(x, y);
  };

  // ---------- Room drawing (cached) ----------
  const bg = document.createElement('canvas'); bg.width = COLS * T; bg.height = ROWS * T;
  (function paintRoom() {
    const c = bg.getContext('2d');
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const X = x * T, Y = y * T, ch = MAP[y][x];
      if (ch === 'W') {
        if (y <= 1 && x > 0 && x < COLS - 1) {
          R(c, X, Y, T, T, '#efe6d2');
          R(c, X, Y, T, 1, '#e2d6bc'); if (x % 2 === 0) R(c, X + 7, Y + 3, 2, 2, '#e2d6bc');
          if (y === 1) { R(c, X, Y + 11, T, 5, '#8f5a33'); R(c, X, Y + 11, T, 1, OUT); R(c, X, Y + 12, T, 1, '#b07446'); }
        } else R(c, X, Y, T, T, '#3b2f3f');
        continue;
      }
      // wood floor
      R(c, X, Y, T, T, (x + y) % 2 ? '#d9a66c' : '#d39f64');
      R(c, X, Y + 7, T, 1, '#b9844c'); R(c, X, Y + 15, T, 1, '#b9844c');
      R(c, X + ((y % 2) ? 4 : 11), Y, 1, 7, '#b9844c'); R(c, X + ((y % 2) ? 12 : 2), Y + 8, 1, 7, '#b9844c');
      if (ch === 'r') {
        R(c, X, Y, T, T, '#d62d20');
        const edge = (dx, dy) => MAP[y + dy] && MAP[y + dy][x + dx] === 'r';
        if (!edge(0, -1)) R(c, X, Y, T, 2, '#f4e6d4'); if (!edge(0, 1)) R(c, X, Y + 14, T, 2, '#f4e6d4');
        if (!edge(-1, 0)) R(c, X, Y, 2, T, '#f4e6d4'); if (!edge(1, 0)) R(c, X + 14, Y, 2, T, '#f4e6d4');
        if ((x + y) % 2) R(c, X + 6, Y + 6, 4, 4, '#a81f15');
      }
      if (ch === 'm') { R(c, X, Y, T, T, '#3b2f3f'); box(c, X + 1, Y + 1, 14, 12, '#5d8a4a'); R(c, X + 3, Y + 4, 10, 1, '#78a862'); R(c, X + 3, Y + 8, 10, 1, '#78a862'); }
    }
    // side walls' inner edge shadow
    R(c, T, 2 * T, 2, 10 * T, 'rgba(0,0,0,.12)'); R(c, (COLS - 1) * T - 2, 2 * T, 2, 10 * T, 'rgba(0,0,0,.12)');
    R(c, T, 2 * T, (COLS - 2) * T, 3, 'rgba(0,0,0,.1)');
    // window on the back wall
    box(c, 3 * T + 2, 4, 26, 20, '#8f5a33'); R(c, 3 * T + 4, 6, 22, 16, '#a8dcff'); R(c, 3 * T + 4, 6, 22, 5, '#c9ebff');
    R(c, 3 * T + 14, 6, 2, 16, '#8f5a33'); R(c, 3 * T + 4, 13, 22, 2, '#8f5a33');
  })();

  // ---------- Actors ----------
  const mk = (name, x, y, dir) => ({ name, x, y, px: x, py: y, fx: x, fy: y, t: 1, dir, step: 0 });
  const hero = mk('hero', 9, 5, 'down');
  const nori = mk('nori', 9, 4, 'down');
  const DV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  function startMove(a, nx, ny) { a.fx = a.x; a.fy = a.y; a.x = nx; a.y = ny; a.t = 0; a.step = a.step === 1 ? 2 : 1; }
  const moving = a => a.t < 1;
  const dirTo = (a, x, y) => x > a.x ? 'right' : x < a.x ? 'left' : y > a.y ? 'down' : 'up';

  let held = null, turnT = 0, lastDir = null;
  function tryStep(dir) {
    if (moving(hero)) return;
    if (hero.dir !== dir && lastDir !== dir) { hero.dir = dir; turnT = 0.09; lastDir = dir; return; }
    if (turnT > 0) return;
    hero.dir = dir; lastDir = dir;
    const [dx, dy] = DV[dir], nx = hero.x + dx, ny = hero.y + dy;
    if (!walkable(nx, ny)) { bump(); return; }
    const ox = hero.x, oy = hero.y;
    startMove(hero, nx, ny);
    if (!(nori.x === ox && nori.y === oy)) { nori.dir = dirTo(nori, ox, oy); startMove(nori, ox, oy); }
    if (MAP[ny][nx] === 'm') pendingMat = true;
  }
  let bumpT = 0; function bump() { bumpT = 0.25; }
  let pendingMat = false;

  // ---------- Text box ----------
  const dlg = document.getElementById('dialog'), dlgText = document.getElementById('dialogText');
  const talk = { lines: null, i: 0, shown: 0, after: null };
  function say(lines, after) { talk.lines = lines; talk.i = 0; talk.shown = 0; talk.after = after || null; dlg.hidden = false; held = null; render(); }
  function render() { const l = talk.lines[talk.i]; dlgText.textContent = l.slice(0, Math.floor(talk.shown)); dlg.classList.toggle('done', talk.shown >= l.length); }
  function advance() {
    const l = talk.lines[talk.i];
    if (talk.shown < l.length) { talk.shown = l.length; render(); return; }
    talk.i++;
    const next = talk.lines[talk.i];
    if (next === undefined) { endTalk(); return; }
    if (next.startsWith('@')) { endTalk(); open(next.slice(1)); return; }
    talk.shown = 0; render();
  }
  function endTalk() { talk.lines = null; dlg.hidden = true; if (talk.after) { const f = talk.after; talk.after = null; f(); } }
  const talking = () => !!talk.lines;

  const NORI_LINES = [
    ['Nori: ...', '(She gives a tiny wave.)'],
    ['Nori: ...h-hi.', "(She looks away, but she's smiling.)"],
    ['Nori: ...', '(She points at the computer. Maybe check it out?)'],
    ['Nori: ...the badges are cool.', '(She hides behind her hair.)']
  ];
  let noriIdx = 0;
  function interact() {
    if (talking()) { advance(); return; }
    if (modalOpen || moving(hero)) return;
    const [dx, dy] = DV[hero.dir], fx = hero.x + dx, fy = hero.y + dy;
    if (nori.x === fx && nori.y === fy) {
      nori.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[hero.dir];
      say(NORI_LINES[noriIdx++ % NORI_LINES.length]); return;
    }
    const o = objAt(fx, fy);
    if (o) { say(o.say); return; }
  }

  // ---------- Input: keyboard ----------
  const keyDir = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' };
  const keysDown = [];
  addEventListener('keydown', e => {
    if (document.body.classList.contains('classic-on')) return;
    if (modalOpen) { if (e.key === 'Escape') closeModal(); return; }
    const k = e.key.toLowerCase();
    if (keyDir[k]) { e.preventDefault(); if (!keysDown.includes(keyDir[k])) keysDown.push(keyDir[k]); }
    else if (['e', 'z', 'enter', ' '].includes(k)) { e.preventDefault(); if (!e.repeat) interact(); }
  });
  addEventListener('keyup', e => { const d = keyDir[e.key.toLowerCase()]; if (d) keysDown.splice(keysDown.indexOf(d), 1); });

  // ---------- Input: hold-anywhere joystick ----------
  const joy = document.getElementById('joy'), knob = joy.querySelector('.knob');
  const JR = 44;
  let jp = null;
  gameEl.addEventListener('pointerdown', e => {
    if (e.target.closest('button,a') || modalOpen) return;
    e.preventDefault();
    gameEl.setPointerCapture(e.pointerId);
    jp = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
    resumeAudio();
    if (talking()) return;
    joy.style.left = e.clientX + 'px'; joy.style.top = e.clientY + 'px';
    knob.style.transform = 'translate(-50%,-50%)';
    joy.hidden = false;
  });
  gameEl.addEventListener('pointermove', e => {
    if (!jp || e.pointerId !== jp.id || talking()) return;
    let dx = e.clientX - jp.x, dy = e.clientY - jp.y; const d = Math.hypot(dx, dy);
    if (d > 10) jp.moved = true;
    if (d > JR) { dx = dx / d * JR; dy = dy / d * JR; }
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    held = d > 12 ? (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')) : null;
    joy.dataset.dir = held || '';
  });
  const release = e => {
    if (!jp || e.pointerId !== jp.id) return;
    const tap = !jp.moved && performance.now() - jp.t < 300;
    jp = null; held = null; joy.hidden = true; joy.dataset.dir = '';
    if (tap) interact();
  };
  gameEl.addEventListener('pointerup', release);
  gameEl.addEventListener('pointercancel', release);

  // ---------- Loop ----------
  let modalOpen = false, last = performance.now(), cam = { x: 0, y: 0 }, bubbleT = 4;
  function update(dt) {
    turnT = Math.max(0, turnT - dt); bumpT = Math.max(0, bumpT - dt);
    for (const a of [hero, nori]) if (a.t < 1) {
      a.t = Math.min(1, a.t + dt / STEP);
      a.px = a.fx + (a.x - a.fx) * a.t; a.py = a.fy + (a.y - a.fy) * a.t;
      if (a.t >= 1) { a.px = a.x; a.py = a.y; }
    }
    if (pendingMat && !moving(hero)) { pendingMat = false; say(["Not heading out yet. There's more to see in here!"]); }
    const want = talking() || modalOpen ? null : (keysDown[keysDown.length - 1] || held);
    if (want) tryStep(want); else if (!moving(hero)) lastDir = null;
    bubbleT -= dt; if (bubbleT < -1.6) bubbleT = 5 + Math.random() * 5;
  }
  function frameOf(a) { return a.t < 1 ? (a.t < 0.5 ? a.step : 0) : 0; }
  function draw(t) {
    const hx = hero.px * T + 8, hy = hero.py * T + 8;
    cam.x = Math.max(0, Math.min(COLS * T - VW, Math.round(hx - VW / 2)));
    cam.y = Math.max(0, Math.min(ROWS * T - VH, Math.round(hy - VH / 2)));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    R(ctx, 0, 0, VW, VH, '#1a1420');
    ctx.setTransform(1, 0, 0, 1, -cam.x, -cam.y);
    ctx.drawImage(bg, 0, 0);
    const list = [];
    for (const o of objects) list.push({ z: (o.y + o.h) * T - (o.wall ? 100 : 0), f: () => o.draw(ctx, t) });
    for (const a of [nori, hero]) list.push({ z: a.py * T + T + (a === hero ? 0.5 : 0), f: () => {
      const x = Math.round(a.px * T) + 1 - 0, y = Math.round(a.py * T) + T - 23;
      ctx.fillStyle = 'rgba(26,20,32,.25)'; ctx.fillRect(Math.round(a.px * T) + 3, Math.round(a.py * T) + 13, 10, 3);
      ctx.drawImage(sprites[`${a.name}-${a.dir}-${frameOf(a)}`], x, y);
      if (a === nori && bubbleT < 0 && !talking()) {
        const bx = x + 9, by = y - 9; box(ctx, bx, by, 13, 9, '#ffffff'); R(ctx, bx + 3, by + 4, 1, 1, OUT); R(ctx, bx + 6, by + 4, 1, 1, OUT); R(ctx, bx + 9, by + 4, 1, 1, OUT); R(ctx, bx + 2, by + 8, 2, 2, '#ffffff');
      }
    } });
    list.sort((a, b) => a.z - b.z).forEach(i => i.f());
  }
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (talking()) { const l = talk.lines[talk.i]; if (talk.shown < l.length) { talk.shown = Math.min(l.length, talk.shown + dt * 45); render(); } }
    update(dt); draw(now / 1000);
    requestAnimationFrame(loop);
  }

  function fit() {
    const g = gameEl.getBoundingClientRect();
    const tall = g.height > g.width * 1.15;
    VW = tall ? 11 * T : 15 * T; VH = tall ? 13 * T : 10 * T;
    if (cv.width !== VW || cv.height !== VH) { cv.width = VW; cv.height = VH; ctx.imageSmoothingEnabled = false; }
    let s = Math.min((g.width - 24) / VW, (g.height - 64) / VH);
    if (s >= 2) s = Math.floor(s);
    s = Math.max(1, s);
    cv.style.width = Math.round(VW * s) + 'px'; cv.style.height = Math.round(VH * s) + 'px';
    stage.style.setProperty('--s', s);
  }
  addEventListener('resize', fit);

  // ---------- Pop-ups ----------
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const views = {
    computer: () => ({
      kicker: 'COMPUTER', title: "Things I've built",
      body: '<div class="list">' + S.projects.map(p =>
        `<a class="item" href="${esc(p.url)}" target="_blank" rel="noopener"><span class="meta">GITHUB</span><h3>${esc(p.name)}</h3><p>${esc(p.text)}</p></a>`).join('') + '</div>'
    }),
    camera: () => ({
      kicker: 'CAMERA', title: 'On camera',
      body: S.videos.length
        ? '<div class="list">' + S.videos.map(v => `<div class="item"><iframe class="video" src="https://www.youtube-nocookie.com/embed/${esc(v.id)}" title="${esc(v.title)}" allowfullscreen loading="lazy"></iframe><h3>${esc(v.title)}</h3></div>`).join('') + '</div>'
        : '<p class="empty">Videos coming soon.' + (S.links.youtube ? ` Meanwhile, see the <a href="${esc(S.links.youtube)}" target="_blank" rel="noopener">channel</a>.` : '') + '</p>'
    }),
    closet: () => ({
      kicker: 'CLOSET', title: "What I've designed",
      body: S.designs.length
        ? '<div class="list">' + S.designs.map(d => `<${d.url ? `a href="${esc(d.url)}" target="_blank" rel="noopener"` : 'div'} class="item design">${d.image ? `<img src="${esc(d.image)}" alt="${esc(d.name)}">` : ''}<h3>${esc(d.name)}</h3><p>${esc(d.text || '')}</p></${d.url ? 'a' : 'div'}>`).join('') + '</div>'
        : '<p class="empty">Brand designs coming soon.</p>'
    }),
    resume: () => ({
      kicker: 'RESUME', title: S.name,
      body: `<div class="resume"><p>${esc(S.title)}. ${esc(S.intro)}</p><div class="btns"><a class="primary" href="${esc(S.links.resume)}" target="_blank" rel="noopener">Open resume</a><a href="mailto:${esc(S.email)}">Email me</a><a href="${esc(S.links.linkedin)}" target="_blank" rel="noopener">LinkedIn</a><a href="${esc(S.links.github)}" target="_blank" rel="noopener">GitHub</a></div><p class="small">${esc(S.email)}</p></div>`
    }),
    cart: () => ({
      kicker: 'ACHIEVEMENTS', title: 'Badge case',
      body: '<p class="legend"><span><i style="background:#2f5fd0"></i>Education</span><span><i style="background:#2a2733"></i>Work</span><span><i style="background:#d62d20"></i>Certification</span></p><div class="badges">' +
        S.achievements.map(a => `<div class="badge ${esc(a.kind)}"><div class="gem"><span>${esc(a.year)}</span></div><h3>${esc(a.name)}</h3><p>${esc(a.text)}</p></div>`).join('') + '</div>'
    })
  };

  const modal = document.getElementById('modal');
  let lastFocus = null;
  function open(id) {
    if (id === 'walkman') {
      music.toggle();
      say([music.playing ? 'Put on the headphones. Now playing: ' + music.current() + '.' : 'Took off the headphones.']);
      return;
    }
    const v = views[id] && views[id]();
    if (!v) return;
    document.getElementById('modalKicker').textContent = v.kicker;
    document.getElementById('modalTitle').textContent = v.title;
    document.getElementById('modalBody').innerHTML = v.body;
    lastFocus = document.activeElement;
    modal.hidden = false; modalOpen = true; held = null; keysDown.length = 0;
    document.getElementById('modalClose').focus();
  }
  function closeModal() {
    modal.hidden = true; modalOpen = false;
    document.getElementById('modalBody').innerHTML = '';
    if (lastFocus) lastFocus.focus();
  }
  document.getElementById('modalClose').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

  // ---------- Music ----------
  let actx = null;
  function resumeAudio() { if (actx && actx.state === 'suspended') actx.resume(); }
  const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
  const CHIP = [
    { title: 'Server Room Sunrise', tempo: 132, mel: [[72,1],[76,1],[79,1],[76,1],[74,1],[77,1],[81,2],[79,1],[76,1],[72,1],[74,1],[76,2],[0,2]], bass: [48,48,55,55,53,53,55,55] },
    { title: 'Ticket Queue Shuffle', tempo: 116, mel: [[67,0.5],[69,0.5],[72,1],[69,1],[67,1],[64,1],[67,2],[72,0.5],[74,0.5],[76,1],[74,1],[72,1],[69,1],[72,2]], bass: [45,45,52,52,43,43,50,50] },
    { title: 'Island Uptime', tempo: 100, mel: [[76,1.5],[74,0.5],[72,1],[67,1],[69,2],[72,1],[74,1],[76,1],[79,1],[77,2],[76,2]], bass: [48,52,53,55,48,52,50,55] }
  ];
  const music = {
    playing: false, queue: [], idx: 0, audio: null, timer: null, master: null,
    list() { return S.music.length ? S.music : CHIP; },
    current() { const tr = this.list()[this.queue[this.idx]]; return tr.title + (tr.artist ? ' by ' + tr.artist : ''); },
    shuffle(n) { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    toggle() { this.playing ? this.stop() : this.start(); },
    start() { this.queue = this.shuffle(this.list().length); this.idx = 0; this.playing = true; this.play(); },
    play() {
      this.clear();
      const tr = this.list()[this.queue[this.idx]];
      setNP(this.current());
      if (S.music.length) { this.audio = new Audio(tr.src); this.audio.play().catch(() => {}); this.audio.onended = () => this.next(); }
      else this.chip(tr);
    },
    chip(tr) {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      resumeAudio();
      const beat = 60 / tr.tempo, t0 = actx.currentTime + 0.05;
      const master = actx.createGain(); master.gain.value = 0.08; master.connect(actx.destination); this.master = master;
      const tone = (f, s, d, type, vol) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(0.001, s + d * 0.95);
        o.connect(g).connect(master); o.start(s); o.stop(s + d);
      };
      let total = 0;
      for (let rep = 0; rep < 4; rep++) {
        let t = t0 + total;
        for (const [n, b] of tr.mel) { if (n) tone(NOTE(n), t, b * beat, 'square', 0.6); t += b * beat; }
        tr.bass.forEach((n, i) => tone(NOTE(n), t0 + total + i * beat * 2, beat * 1.8, 'triangle', 1));
        total += Math.max(tr.mel.reduce((s, m) => s + m[1], 0), tr.bass.length * 2) * beat;
      }
      this.timer = setTimeout(() => this.next(), total * 1000 + 300);
    },
    next() { this.idx = (this.idx + 1) % this.queue.length; if (this.idx === 0) this.queue = this.shuffle(this.queue.length); this.play(); },
    clear() { clearTimeout(this.timer); if (this.audio) { this.audio.pause(); this.audio = null; } if (this.master) { this.master.disconnect(); this.master = null; } },
    stop() { this.clear(); this.playing = false; setNP(null); }
  };
  const musicBtn = document.getElementById('musicBtn');
  function setNP(text) {
    const np = document.getElementById('nowPlaying');
    if (text) { document.getElementById('npText').textContent = 'Now playing: ' + text; np.hidden = false; musicBtn.textContent = 'Music: on'; }
    else { np.hidden = true; musicBtn.textContent = 'Music: off'; }
  }
  musicBtn.addEventListener('click', () => music.toggle());
  document.getElementById('npSkip').addEventListener('click', () => music.next());
  document.getElementById('npStop').addEventListener('click', () => music.stop());

  // ---------- Classic view ----------
  const classic = document.getElementById('classic');
  const classicBtn = document.getElementById('classicBtn');
  function renderClassic() {
    const sec = id => { const v = views[id](); return `<section><h2>${esc(v.title)}</h2>${v.body}</section>`; };
    classic.innerHTML = `<p class="kicker">${esc(S.title)}</p><h1 class="hero">${esc(S.name)}<span>.</span></h1><p class="lead">${esc(S.intro)}</p>` +
      ['resume', 'computer', 'cart', 'camera', 'closet'].map(sec).join('');
  }
  function setClassic(on) {
    document.body.classList.toggle('classic-on', on);
    classic.hidden = !on; gameEl.hidden = on;
    classicBtn.textContent = on ? 'Back to the room' : 'Classic view';
    if (on) { renderClassic(); scrollTo(0, 0); } else fit();
    history.replaceState(null, '', on ? '#classic' : location.pathname);
  }
  classicBtn.addEventListener('click', () => setClassic(!document.body.classList.contains('classic-on')));
  document.getElementById('brand').addEventListener('click', e => { e.preventDefault(); setClassic(false); });
  if (location.hash === '#classic') setClassic(true);

  document.getElementById('hint').textContent = touch
    ? 'Hold anywhere and drag to walk. Tap to check things and talk.'
    : 'Arrow keys or WASD to walk. E, Z or Space to check things. You can also hold the mouse and drag.';

  fit();
  say([
    "Welcome to In Woo's room!",
    touch ? 'Hold anywhere and drag to walk. Tap to check things.' : 'Walk with the arrow keys. Press E or Z to check things.',
    "Nori's tagging along. She's shy, but say hi."
  ]);
  requestAnimationFrame(loop);
})();
