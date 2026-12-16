(() => {
  'use strict';
  const S = window.SITE;
  const T = 16, COLS = 14, ROWS = 11;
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
  // W wall/frame, . floor, r rug, m door mat (walkable). Compact room in a dark frame.
  const MAP = [
    'WWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWW',
    'W............W',
    'W............W',
    'W............W',
    'W...rrrrr....W',
    'W...rrrrr....W',
    'W...rrrrr....W',
    'W............W',
    'W............W',
    'WWWWWWmmWWWWWW'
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
    R(g, 2, 10 + bob, 10, 7, hood); R(g, 2, 16 + bob, 10, 1, hoodD); R(g, 10, 10 + bob, 2, 6, '#b8251b'); R(g, 3, 10 + bob, 1, 5, '#f05a48');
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
    R(g, 1, 0 + bob, 12, 4, hair); R(g, 3, 0 + bob, 5, 1, '#4f382c');
    if (dir === 'up') { R(g, 1, 2 + bob, 12, 8, hair); R(g, 3, 2 + bob, 6, 1, '#4f382c'); R(g, 10, 3 + bob, 2, 6, '#1d140f'); }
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
    R(g, 3, 9 + bob, 8, 6, top); R(g, 3, 14 + bob, 8, 1, topD); R(g, 9, 9 + bob, 2, 5, topD); R(g, 3, 9 + bob, 1, 5, '#f4c75a'); R(g, 3, 17 + bob, 8, 1, '#232c45');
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
  // Shaded box: outline, base, light top/left edge, dark bottom/right edge.
  const sb = (c, x, y, w, h, base, lt, dk) => { box(c, x, y, w, h, base); R(c, x + 1, y + 1, w - 2, 1, lt); R(c, x + 1, y + 1, 1, h - 2, lt); R(c, x + 1, y + h - 2, w - 2, 1, dk); R(c, x + w - 2, y + 1, 1, h - 2, dk); };
  const shadow = (c, x, y, w, h) => { c.fillStyle = 'rgba(40,24,30,.28)'; c.fillRect(x, y, w, h); };
  const WOOD = ['#b8743f', '#d4955a', '#8c5430'], WOODL = ['#c98a52', '#e2ab72', '#9c6138'];

  // Tile rects. Every object is solid. "say" lines show in the text box; "@id" then opens that pop-up.
  const objects = [
    { id: 'closet', x: 1, y: 2, w: 2, h: 1, say: ['A wardrobe full of fits. And brand designs!', '@closet'],
      draw(c) {
        const X = this.x * T, top = 3, bot = this.y * T + 15;
        shadow(c, X + 2, bot, 30, 3);
        sb(c, X, top, 32, bot - top, ...WOOD);
        R(c, X + 1, top + 1, 30, 4, '#e2ab72'); R(c, X, top + 5, 32, 1, OUT);
        sb(c, X + 3, top + 8, 13, bot - top - 13, ...WOODL); sb(c, X + 16, top + 8, 13, bot - top - 13, ...WOODL);
        for (let i = 0; i < 3; i++) { R(c, X + 6, top + 13 + i * 6, 7, 1, '#b07443'); R(c, X + 19, top + 13 + i * 6, 7, 1, '#b07443'); }
        R(c, X + 13, top + 18, 2, 5, OUT); R(c, X + 17, top + 18, 2, 5, OUT); R(c, X + 13, top + 18, 1, 4, '#f6d77a'); R(c, X + 17, top + 18, 1, 4, '#f6d77a');
        R(c, X + 2, bot - 3, 28, 2, '#6e3f22');
      } },
    { id: 'shelf', x: 4, y: 2, w: 1, h: 1, say: ['A bookshelf packed with IT manuals and old textbooks.'],
      draw(c) {
        const X = this.x * T, top = 6, bot = this.y * T + 15;
        shadow(c, X + 2, bot, 14, 3);
        sb(c, X, top, 16, bot - top, ...WOOD);
        const books = [['#d64933', '#2f6fd6', '#f2c14e', '#4aa35a', '#8a4fc0'], ['#2f6fd6', '#e8e1cf', '#d64933', '#f2c14e', '#3a3a48'], ['#4aa35a', '#f2c14e', '#e8e1cf', '#d64933', '#2f6fd6']];
        books.forEach((row, r) => {
          const y = top + 3 + r * 7; R(c, X + 2, y + 5, 12, 1, '#6e3f22');
          row.forEach((col, i) => { const h = 5 - ((i + r) % 2); R(c, X + 2 + i * 2 + (i > 2 ? 1 : 0), y + 5 - h, 2, h, col); R(c, X + 2 + i * 2 + (i > 2 ? 1 : 0), y + 5 - h, 1, 1, 'rgba(255,255,255,.5)'); });
        });
      } },
    { id: 'resume', x: 6, y: 1, w: 1, h: 1, wall: true, say: ['A resume is pinned to the wall.', '@resume'],
      draw(c) {
        const X = this.x * T + 2, Y = 6;
        R(c, X + 2, Y + 2, 13, 17, 'rgba(40,30,60,.25)');
        box(c, X, Y, 12, 16, '#fffdf4'); R(c, X + 1, Y + 14, 10, 1, '#e7e1cf');
        R(c, X + 4, Y - 1, 4, 3, OUT); R(c, X + 5, Y, 2, 1, '#e8453a');
        R(c, X + 2, Y + 3, 6, 2, '#2a2733'); for (let i = 0; i < 3; i++) R(c, X + 2, Y + 7 + i * 2, 8 - (i % 2) * 3, 1, '#9aa0b0');
      } },
    { id: 'computer', x: 8, y: 2, w: 2, h: 1, say: ["It's In Woo's PC. The fans are humming.", '@computer'],
      draw(c, t) {
        const X = this.x * T, Y = this.y * T;
        shadow(c, X + 2, Y + 15, 30, 3);
        sb(c, X, Y - 1, 32, 9, '#e9e2d3', '#ffffff', '#c7bea9');      // desk top
        box(c, X + 1, Y + 7, 4, 9, '#c7bea9'); box(c, X + 18, Y + 7, 13, 9, '#d8d0bd'); R(c, X + 19, Y + 11, 11, 1, '#a99f88'); R(c, X + 23, Y + 9, 3, 1, '#8a826d');
        // monitor
        sb(c, X + 6, Y - 18, 20, 15, '#3a3d4c', '#5a5e72', '#24262f');
        const on = Math.floor(t * 2) % 2;
        R(c, X + 8, Y - 16, 16, 10, '#1e6f9f'); R(c, X + 8, Y - 16, 16, 3, '#3a9fd6');
        for (let i = 0; i < 2; i++) R(c, X + 10, Y - 12 + i * 3, 4 + ((i * 5 + Math.floor(t * 3)) % 9), 1, i && on ? '#1e6f9f' : '#c9f1ff');
        R(c, X + 14, Y - 3, 4, 2, '#24262f');
        box(c, X + 5, Y + 2, 16, 4, '#f4f4f6'); R(c, X + 6, Y + 3, 14, 1, '#c9c9d4');
        box(c, X + 23, Y + 2, 4, 4, '#f4f4f6');
      } },
    { id: 'cart', x: 11, y: 4, w: 2, h: 1, say: ['A rolling cart. Badges are lined up on it!', '@cart'],
      draw(c) {
        const X = this.x * T, Y = this.y * T;
        shadow(c, X + 2, Y + 15, 30, 3);
        sb(c, X + 1, Y - 12, 30, 22, '#cfd5de', '#eef1f5', '#9aa3b2');
        R(c, X + 2, Y - 2, 28, 1, '#9aa3b2');
        const cols = [['#3f73d9', '#7ea6ff'], ['#3f73d9', '#7ea6ff'], ['#3a3a48', '#7a7a90'], ['#3a3a48', '#7a7a90'], ['#3a3a48', '#7a7a90'], ['#d93f33', '#ff8a7a'], ['#d93f33', '#ff8a7a'], ['#d93f33', '#ff8a7a']];
        cols.forEach(([col, hi], i) => { const bx = X + 4 + (i % 4) * 6, by = Y - 9 + Math.floor(i / 4) * 9; R(c, bx + 1, by, 3, 5, OUT); R(c, bx, by + 1, 5, 3, OUT); R(c, bx + 1, by + 1, 3, 3, col); R(c, bx + 1, by + 1, 1, 1, hi); });
        box(c, X + 3, Y + 10, 5, 5, '#3a3a48'); box(c, X + 24, Y + 10, 5, 5, '#3a3a48'); R(c, X + 4, Y + 11, 1, 1, '#9aa3b2'); R(c, X + 25, Y + 11, 1, 1, '#9aa3b2');
      } },
    { id: 'camera', x: 10, y: 6, w: 1, h: 1, say: ['A camera on a tripod. The red light is blinking.', '@camera'],
      draw(c, t) {
        const X = this.x * T + 8, Y = this.y * T + 14;
        c.fillStyle = 'rgba(40,24,30,.25)'; c.fillRect(X - 7, Y - 1, 14, 3);
        R(c, X - 1, Y - 13, 2, 12, '#4a4a58'); R(c, X - 6, Y - 3, 2, 4, '#4a4a58'); R(c, X + 4, Y - 3, 2, 4, '#4a4a58'); R(c, X - 5, Y - 4, 10, 2, '#4a4a58');
        sb(c, X - 7, Y - 23, 14, 10, '#33343f', '#55576a', '#1f2028');
        box(c, X - 3, Y - 21, 7, 7, '#55576a'); R(c, X - 1, Y - 19, 3, 3, '#6fb8ff'); R(c, X - 1, Y - 19, 1, 1, '#ffffff');
        if (Math.floor(t * 1.5) % 2 === 0) R(c, X + 4, Y - 22, 2, 2, '#ff4136');
      } },
    { id: 'bed', x: 1, y: 7, w: 2, h: 3, say: ["In Woo's bed. Not sleepy yet."],
      draw(c) {
        const X = this.x * T, Y = this.y * T;
        shadow(c, X + 2, Y + 46, 30, 3);
        sb(c, X, Y - 8, 32, 12, ...WOOD);
        sb(c, X + 1, Y, 30, 46, '#f6f1e8', '#ffffff', '#d9d2c3');
        sb(c, X + 5, Y + 2, 22, 10, '#ffffff', '#ffffff', '#dcdce6');
        box(c, X + 1, Y + 15, 30, 31, '#e86f8e'); R(c, X + 2, Y + 16, 28, 3, '#ffa3ba');
        for (let yy = 0; yy < 3; yy++) for (let xx = 0; xx < 3; xx++) { const qx = X + 4 + xx * 9, qy = Y + 22 + yy * 8; R(c, qx, qy, 6, 5, (xx + yy) % 2 ? '#ffa3ba' : '#c9506f'); }
        R(c, X + 1, Y + 44, 30, 2, '#b23f5c');
        sb(c, X, Y + 45, 32, 4, ...WOOD);
      } },
    { id: 'walkman', x: 3, y: 7, w: 1, h: 1, say: ['A Walkman with headphones plugged in.', '@walkman'],
      draw(c, t) {
        const X = this.x * T, Y = this.y * T;
        shadow(c, X + 2, Y + 15, 13, 3);
        sb(c, X + 1, Y + 1, 14, 9, ...WOOD); box(c, X + 2, Y + 9, 12, 7, '#9c6138'); R(c, X + 6, Y + 12, 4, 1, '#f6d77a');
        sb(c, X + 2, Y - 4, 7, 6, '#e8eaee', '#ffffff', '#aeb4c0'); R(c, X + 3, Y - 3, 4, 2, '#3a3a48');
        R(c, X + 9, Y - 6, 6, 1, OUT); box(c, X + 8, Y - 5, 3, 5, '#d93f33'); box(c, X + 13, Y - 5, 3, 5, '#d93f33');
        if (music.playing) { const k = Math.floor(t * 4) % 2; R(c, X + 11 + k, Y - 14 - k, 1, 5, OUT); R(c, X + 12 + k, Y - 14 - k, 2, 1, OUT); R(c, X + 10 + k, Y - 10 - k, 2, 2, OUT); }
      } },
    { id: 'plant', x: 12, y: 9, w: 1, h: 1, say: ['A plant. It looks well watered.'],
      draw(c) {
        const X = this.x * T, Y = this.y * T;
        shadow(c, X + 3, Y + 15, 11, 2);
        sb(c, X + 3, Y + 5, 10, 11, '#c8643a', '#e88a5c', '#94431f'); R(c, X + 2, Y + 4, 12, 3, OUT); R(c, X + 3, Y + 5, 10, 1, '#e88a5c');
        const leaf = (x, y, w, h) => { box(c, x, y, w, h, '#3d9c4d'); R(c, x + 1, y + 1, w - 2, 1, '#6cc46f'); };
        leaf(X + 1, Y - 8, 6, 7); leaf(X + 9, Y - 10, 6, 8); leaf(X + 5, Y - 14, 6, 9); leaf(X + 2, Y - 2, 5, 5); leaf(X + 10, Y - 3, 5, 5);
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
    R(c, 0, 0, bg.width, bg.height, '#0f0c14');
    const inX = T, inW = (COLS - 2) * T, floorY = 2 * T, floorH = (ROWS - 3) * T;
    // back wall: panels, top trim and ceiling edge, baseboard
    R(c, inX, 2, inW, 2 * T - 2, '#b9c6da');
    R(c, inX, 2, inW, 3, '#e9eef6'); R(c, inX, 5, inW, 1, '#8e9bb3');
    for (let x = inX; x < inX + inW; x += 8) { R(c, x, 8, 1, 2 * T - 14, '#a6b4cc'); R(c, x + 1, 8, 1, 2 * T - 14, '#cbd6e6'); }
    R(c, inX, 2 * T - 6, inW, 1, '#8e9bb3'); R(c, inX, 2 * T - 5, inW, 5, '#9b6a45'); R(c, inX, 2 * T - 5, inW, 1, '#c08a5d'); R(c, inX, 2 * T - 1, inW, 1, '#5e3a22');
    R(c, inX, 0, inW, 2, '#5a6378');
    // window with curtains
    const wx = 10 * T + 10, wy = 6;
    box(c, wx - 1, wy, 30, 21, '#f4f1ea'); R(c, wx + 2, wy + 3, 24, 15, '#8fd0ff'); R(c, wx + 2, wy + 3, 24, 5, '#bfe6ff'); R(c, wx + 2, wy + 13, 24, 5, '#7fc46a');
    R(c, wx + 13, wy + 3, 2, 15, '#f4f1ea'); R(c, wx + 2, wy + 10, 24, 1, '#f4f1ea');
    box(c, wx - 4, wy - 1, 7, 24, '#f08a7a'); box(c, wx + 25, wy - 1, 7, 24, '#f08a7a'); R(c, wx - 3, wy, 2, 22, '#ffb3a6'); R(c, wx + 26, wy, 2, 22, '#ffb3a6');
    R(c, wx - 5, wy - 2, 38, 2, '#9b6a45');
    // wood planks: horizontal boards, staggered seams, grain
    for (let y = floorY; y < floorY + floorH; y += 6) {
      const row = (y - floorY) / 6;
      R(c, inX, y, inW, 6, row % 2 ? '#c88a52' : '#cf9259');
      R(c, inX, y, inW, 1, '#dea56c'); R(c, inX, y + 5, inW, 1, '#9a6036');
      for (let x = inX + ((row * 29) % 40); x < inX + inW; x += 40) { R(c, x, y, 1, 6, '#9a6036'); R(c, x + 1, y + 1, 1, 4, '#dea56c'); }
      for (let x = inX + ((row * 13) % 23) + 5; x < inX + inW; x += 23) R(c, x, y + 3, 5, 1, '#b77a46');
    }
    // patterned rug
    const rug = []; MAP.forEach((row, y) => [...row].forEach((ch, x) => ch === 'r' && rug.push([x, y])));
    const rx = Math.min(...rug.map(p => p[0])) * T, ry = Math.min(...rug.map(p => p[1])) * T;
    const rw = (Math.max(...rug.map(p => p[0])) + 1) * T - rx, rh = (Math.max(...rug.map(p => p[1])) + 1) * T - ry;
    box(c, rx, ry, rw, rh, '#e9eef6'); R(c, rx + 3, ry + 3, rw - 6, rh - 6, '#3d6ec4');
    R(c, rx + 3, ry + 3, rw - 6, 1, '#5d8be0');
    for (let y = ry + 6; y < ry + rh - 6; y += 8) for (let x = rx + 6; x < rx + rw - 6; x += 8) {
      const odd = ((x - rx) / 8 + (y - ry) / 8) % 2;
      R(c, x + 3, y, 2, 1, '#8fb3ee'); R(c, x + 2, y + 1, 4, 1, '#8fb3ee'); R(c, x + 1, y + 2, 6, 2, odd ? '#8fb3ee' : '#5d8be0'); R(c, x + 2, y + 4, 4, 1, '#8fb3ee'); R(c, x + 3, y + 5, 2, 1, '#8fb3ee');
      R(c, x + 3, y + 2, 2, 2, '#2b4f97');
    }
    for (let x = rx + 2; x < rx + rw - 2; x += 3) { R(c, x, ry - 1, 1, 1, '#e9eef6'); R(c, x, ry + rh, 1, 1, '#e9eef6'); }
    R(c, 0, floorY, inX, floorH, '#0f0c14'); R(c, inX + inW, floorY, T, floorH, '#0f0c14');
    // sunlight from the window
    c.fillStyle = 'rgba(255,246,210,.16)';
    c.beginPath(); c.moveTo(wx, floorY); c.lineTo(wx + 28, floorY); c.lineTo(wx + 6, floorY + 50); c.lineTo(wx - 24, floorY + 50); c.closePath(); c.fill();
    // ambient shadows under the back wall and along the sides
    c.fillStyle = 'rgba(30,20,40,.18)'; c.fillRect(inX, floorY, inW, 3); c.fillRect(inX, floorY, 3, floorH); c.fillRect(inX + inW - 3, floorY, 3, floorH);
    // door mat
    MAP.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch !== 'm') return; const X = x * T, Y = y * T;
      R(c, X, Y, T, T, '#0f0c14'); box(c, X, Y, T, 10, '#6a9a52'); R(c, X + 1, Y + 1, 14, 1, '#8cc06e'); R(c, X + 3, Y + 4, 10, 1, '#4e7a3c'); R(c, X + 3, Y + 7, 10, 1, '#4e7a3c');
    }));
    // frame edges
    R(c, inX - 1, 0, 1, bg.height - T, '#2c2534'); R(c, inX + inW, 0, 1, bg.height - T, '#2c2534'); R(c, inX, floorY + floorH, inW, 1, '#2c2534');
  })();


  // ---------- Actors ----------
  const mk = (name, x, y, dir) => ({ name, x, y, px: x, py: y, fx: x, fy: y, t: 1, dir, step: 0 });
  const hero = mk('hero', 6, 4, 'down');
  const nori = mk('nori', 6, 3, 'down');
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
    cam.x = COLS * T <= VW ? Math.round((COLS * T - VW) / 2) : Math.max(0, Math.min(COLS * T - VW, Math.round(hx - VW / 2)));
    cam.y = ROWS * T <= VH ? Math.round((ROWS * T - VH) / 2) : Math.max(0, Math.min(ROWS * T - VH, Math.round(hy - VH / 2)));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    R(ctx, 0, 0, VW, VH, '#0f0c14');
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
