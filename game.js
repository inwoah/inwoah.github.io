(() => {
  'use strict';
  const S = window.SITE;
  const T = 16, COLS = 11, ROWS = 9;   // a snug room, so everything in it draws bigger
  const VW = COLS * T, VH = ROWS * T;        // the whole room, always on screen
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
  // W wall/frame, . floor, m door mat (walkable). Compact room in a dark frame.
  const MAP = [
    'WWWWWWWWWWW',
    'WWWWWWWWWWW',
    'W.........W',
    'W.........W',
    'W.........W',
    'W.........W',
    'W.........W',
    'W.........W',
    'WWWWmmWWWWW'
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
  // Tiny big-head overworld sprites, 14 x 19 before outline. Left = mirrored right.
  const PAL = {
    hero: { h: '#121014', H: '#3c3844', t: '#22222b', T: '#16161c', f: '#4f3d38', F: '#9c8070', s: '#f4c08e', k: '#2a1d18', p: '#f59a8c', w: '#f6f6f3', W: '#c8ccd6', b: '#1c1c24', r: '#d8252d', n: '#24242c' },
    komi: { h: '#241c38', H: '#5a4a8c', s: '#f9d6ba', k: '#2a2030', p: '#f7a3a3', c: '#2e3a7a', b: '#ffffff', d: '#222a5c', e: '#c0392b', g: '#f7a3b8', q: '#1d1a26', t: '#17151d', f: '#3a2a22' }
  };
  const ART = {
    hero: {   // black anime hair + black T-shirt
      down: ['hhhhhhhhhhhhhh', 'hhhHHhhhhHHhhh', 'hhHhhhhhhhhHhh', 'hhhhhhhhhhhhhh', 'hhhhshhhhshhhh', 'hhhssshhsssshh', 'hhhskshsskshhh', '.hhsksssskshh.', '.h.pssssssp.h.', '...ssssssss...',
             '...ttsssstt...', '..tttttttttt..', '.TttttttttttT.', '.stttttttttts.', '.s.tttttttt.s.', '...TTTTTTTT...'],
      up:   ['hhhhhhhhhhhhhh', 'hhhHHhhhhHHhhh', 'hhHhhHhhHhhHhh', 'hhhhhhhhhhhhhh', 'hhhHhhhhhhHhhh', 'hhhhhhhhhhhhhh', 'hhhhhhhhhhhhhh', '.hhhhhhhhhhhh.', '.hh.hhhhhh.hh.', '...h.hhhh.h...',
             '...tttttttt...', '..tttttttttt..', '.TttttttttttT.', '.stttttttttts.', '.s.tttttttt.s.', '...TTTTTTTT...'],
      right:['hhhhhhhhhhhhh.', 'hhhHHhhhhhHhh.', 'hhhhhhhhhhhhhh', 'hhhhhhhhhhhhh.', 'hhhhhhhhshhhs.', 'hhhhhhhsssshs.', '.hhhhhhssskss.', 'hhhhhhhssskss.', '.h.hhhhsssssp.', '...h.hssssss..',
             '....ttsstt....', '...ttttttttt..', '...ttttttttt..', '...ttttttttt..', '...tttssttt...', '....TTTTTT....']
    },
    komi: {
      down: ['....hhhhhh....', '..hhhhhhhhhh..', '.hhHHhhhhhhhh.', '.hhhhhhhhhhhh.', '.hhhhhhhhhhhh.', '.hssssssssssh.', '.hssksssskssh.', '.hssksssskssh.', '.hpssssssssph.', '.hhsssssssshh.',
             '.hhcccbbccchh.', '.hhcccccccchh.', '.hhcccccccchh.', '.hhsccccccshh.', '..heeeeeeeeh..', '...qqqqqqqq...'],
      up:   ['....hhhhhh....', '..hhhhhhhhhh..', '.hhHHhhhhhhhh.', '.hhhhhhhhhhhh.', '.hhhhhhhhhhhh.', '.hhhhhhhhhhhh.', '.hhhhhhhhhhhh.', '.hhhhhhhhhhhh.', '.hhhhhhhhhhhh.', '.hhhhhhhhhhhh.',
             '.hhhhhhhhhhhh.', '.hhhhhhhhhhhh.', '.chhhhhhhhhhc.', '.ehhhhhhhhhhe.', '..heeeeeeeeh..', '...qqqqqqqq...'],
      right:['.....hhhhh....', '...hhhhhhhhh..', '..hhHHhhhhhhh.', '..hhhhhhhhhhh.', '..hhhhhhhhhhh.', '..hhhhhhsssss.', '..hhhhhhsskss.', '..hhhhhhsskss.', '..hhhhhhssssp.', '..hhhhhhssss..',
             '..hhhhhcccc...', '..hhhhhccccc..', '..hhhhhccdcc..', '..hhhhhcecc...', '...heeeeeee...', '....qqqqqq....']
    }
  };
  // Legs: [stand, step A, step B]
  const LEGS = {
    hero: { front: [['...nnn..nnn...', '...nnn..nnn...', '...www..www...'], ['...nnn..nnn...', '...www..nnn...', '........www...'], ['...nnn..nnn...', '...nnn..www...', '...www........']],
            side:  [['....nnnnnn....', '....nn..nn....', '....ww..ww....'], ['...nnn..nnn...', '..www....www..', '..............'], ['....nnnnn.....', '.....nnn......', '.....www......']] },
    komi: { front: [['....tt..tt....', '....tt..tt....', '....ff..ff....'], ['....tt..tt....', '....ff..tt....', '........ff....'], ['....tt..tt....', '....tt..ff....', '....ff........']],
            side:  [['.....tt.tt....', '.....tt.tt....', '.....ff.ff....'], ['....tt...tt...', '...ff.....ff..', '..............'], ['.....tttt.....', '......tt......', '......ff......']] }
  };
  // Komi's cat ears sit on top of her head.
  const EARS = {
  hero: {   // black anime hair: tall spikes, pointed bangs, flared sideburns
    down:  ['...h....h.....', '..hh...hh..h..', '.hhh..hhh.hh..'],
    up:    ['.....h....h...', '..h..hh...hh..', '..hh.hhh.hhh..'],
    right: ['h....h...h....', 'hh..hhh.hh....', '.hhhhhhhhhhh..']
  },
  komi: {
    down:  ['..h........h..', '..hh......hh..', '..hgh....hgh..'],
    up:    ['..h........h..', '..hh......hh..', '..hhh....hhh..'],
    right: ['.....h...h....', '.....hh..hh...', '....hgh.hgh...']
  } };
  function spriteFrom(rows, pal, flip) {
    return outlined(14, rows.length, g => rows.forEach((row, y) => {
      const r = flip ? [...row].reverse().join('') : row;
      [...r].forEach((ch, x) => { if (ch !== '.' && pal[ch]) R(g, x, y, 1, 1, pal[ch]); });
    }));
  }
  const DIRS = ['down', 'up', 'left', 'right'];
  const sprites = {};
  for (const name of ['hero', 'komi']) for (const d of DIRS) for (const f of [0, 1, 2]) {
    const side = d === 'left' || d === 'right';
    const top = ART[name][side ? 'right' : d];
    const legs = LEGS[name][side ? 'side' : 'front'][f];
    const ears = EARS[name] ? EARS[name][side ? 'right' : d] : [];
    sprites[`${name}-${d}-${f}`] = spriteFrom([...ears, ...top, ...legs], PAL[name], d === 'left');
  }


  // ---------- Furniture ----------
  // Shaded box: outline, base, light top/left edge, dark bottom/right edge.
  const sb = (c, x, y, w, h, base, lt, dk) => { box(c, x, y, w, h, base); R(c, x + 1, y + 1, w - 2, 1, lt); R(c, x + 1, y + 1, 1, h - 2, lt); R(c, x + 1, y + h - 2, w - 2, 1, dk); R(c, x + w - 2, y + 1, 1, h - 2, dk); };
  const shadow = (c, x, y, w, h) => { c.fillStyle = 'rgba(40,24,30,.28)'; c.fillRect(x, y, w, h); };
  const WOOD = ['#b8743f', '#d4955a', '#8c5430'], WOODL = ['#c98a52', '#e2ab72', '#9c6138'];
  const WHITE = ['#f1f1ee', '#ffffff', '#cfcfc7'], WHITEL = ['#f8f8f5', '#ffffff', '#d9d9d2'];

  // Tile rects. Every object is solid. "say" lines show in the text box; "@id" then opens that pop-up.
  const objects = [
    { id: 'closet', x: 8, y: 7, w: 2, h: 1, px: (COLS - 1) * T - 24, pw: 24,   // 1.5 units wide each, drawn by pixel
      say: ['A wardrobe full of fits. And brand designs!', '@closet'],
      draw(c) {
        const X = this.px ?? this.x * T, W = this.pw ?? this.w * T, bot = (this.y + this.h) * T - 1, top = bot - 31;
        shadow(c, X + 2, bot, W - 2, 3);
        sb(c, X, top, W, bot - top, ...WHITE);
        // turned around: its doors face into the room, so from here we see the top and the plain back
        // one tile deep, so you can step behind it and vanish
        R(c, X + 1, top + 1, W - 2, 5, '#ffffff'); R(c, X + 2, top + 2, W - 4, 1, '#f1f1ee'); R(c, X, top + 6, W, 1, OUT);
        R(c, X + 1, top + 7, W - 2, bot - top - 8, '#ffffff');   // plain white back
      } },
    { id: 'resume', x: 4, y: 1, w: 1, h: 1, wall: true, say: ['A link tree is pinned to the wall.', '@resume'],
      draw(c) {
        const X = this.x * T + 2, Y = 6;
        R(c, X + 2, Y + 2, 13, 17, 'rgba(40,30,60,.25)');
        box(c, X, Y, 12, 16, '#fffdf4'); R(c, X + 1, Y + 14, 10, 1, '#e7e1cf');
        R(c, X + 4, Y - 1, 4, 3, OUT); R(c, X + 5, Y, 2, 1, '#e8453a');
        R(c, X + 2, Y + 3, 6, 2, '#2a2733'); for (let i = 0; i < 3; i++) R(c, X + 2, Y + 7 + i * 2, 8 - (i % 2) * 3, 1, '#9aa0b0');
      } },
    { id: 'computer', x: 7, y: 2, w: 3, h: 1, ox: 8,   // footprint covers the whole desk (cols 7-9); art anchored at col 8
      say: ["It's In Woo's PC. The fans are humming.", '@computer'],
      draw(c, t) {
        const X = (this.ox ?? this.x) * T, Y = this.y * T + 5;   // desk front sits on the edge of the next row
        shadow(c, X - 14, Y + 15, 46, 3);
        sb(c, X - 16, Y - 1, 48, 9, '#e9e2d3', '#ffffff', '#c7bea9');      // long desk top
        box(c, X - 15, Y + 7, 4, 9, '#c7bea9'); box(c, X + 18, Y + 7, 13, 9, '#d8d0bd'); R(c, X + 19, Y + 11, 11, 1, '#a99f88'); R(c, X + 23, Y + 9, 3, 1, '#8a826d');
        // 34" ultrawide: same height, twice as wide, white bezel and white stand
        // single monitor arm clamped at the back left of the desk, white with a soft gray edge so it blends in
        { const arm = (x, y, w, h) => { R(c, x, y, w, h, '#c4c4bc'); R(c, x + 1, y + 1, w - 2, h - 2, '#ffffff'); };
          arm(X - 9, Y - 2, 9, 3); arm(X - 7, Y - 9, 4, 8); arm(X - 6, Y - 9, 10, 3); }
        sb(c, X - 11, Y - 22, 38, 15, '#f6f6f2', '#ffffff', '#cfcfc7');
        paintStream(t); c.drawImage(streamCv, X - 9, Y - 20, 34, 10);   // a live stream; a finer-grained copy sits on top of this in the room (see placeStream)
        R(c, X + 2, Y + 1, 28, 6, '#2f5fb8'); R(c, X + 2, Y + 1, 28, 1, '#4a78cc');   // blue desk pad
        box(c, X + 5, Y + 2, 16, 4, '#6f9be8'); R(c, X + 6, Y + 3, 14, 1, '#4a78cc');  // blue keyboard
        box(c, X + 23, Y + 2, 4, 4, '#6f9be8');
      } },
    { id: 'camera', x: 6, y: 2, w: 1, h: 1, say: ['A Sony FX30 on a tripod, pointed at the room. The red light is blinking.', '@camera'],
      draw(c, t) {   // cinema camera on a tripod, just left of the desk
        const X = this.x * T, Y = this.y * T + 15;
        shadow(c, X + 1, Y, 15, 2);
        for (let i = 0; i < 12; i++) { R(c, X + 7 - Math.round(i * 0.5), Y - 11 + i, 1, 1, '#4a4a58'); R(c, X + 9 + Math.round(i * 0.5), Y - 11 + i, 1, 1, '#4a4a58'); }   // splayed legs
        R(c, X + 8, Y - 11, 1, 12, '#5a5d6a'); R(c, X + 2, Y, 2, 1, OUT); R(c, X + 14, Y, 2, 1, OUT); R(c, X + 7, Y + 1, 3, 1, OUT);   // centre leg + feet
        R(c, X + 5, Y - 13, 7, 2, '#3a3a48'); R(c, X + 3, Y - 14, 3, 1, '#3a3a48'); R(c, X + 1, Y - 15, 3, 1, '#3a3a48');                  // pan head + handle
        // facing the room: front view, lens pointing straight at you
        box(c, X + 2, Y - 25, 13, 12, '#2b2c34'); R(c, X + 3, Y - 24, 11, 1, '#4a4c5a'); R(c, X + 3, Y - 23, 2, 9, '#1d1e24');   // body + grip
        R(c, X + 5, Y - 28, 7, 1, OUT); R(c, X + 5, Y - 27, 1, 2, OUT); R(c, X + 11, Y - 27, 1, 2, OUT);                          // top handle
        box(c, X - 1, Y - 23, 3, 6, '#3a3d48'); R(c, X, Y - 22, 1, 4, '#7fb2d8');                                                    // flip-out screen
        { const cx = X + 9, cy = Y - 19, ring = (ws, col) => ws.forEach((w, i) => R(c, cx - (w >> 1), cy - (ws.length >> 1) + i, w, 1, col));
          ring([5, 7, 9, 9, 9, 9, 9, 7, 5], OUT); ring([3, 5, 7, 7, 7, 5, 3], '#c0c4cc'); ring([3, 5, 5, 5, 3], '#1f2026'); ring([1, 3, 1], '#3f7fc0');   // round lens
          R(c, cx - 1, cy - 1, 1, 1, '#ffffff'); R(c, cx, cy, 1, 1, '#6fb8ff'); }
        if (Math.floor(t * 1.5) % 2 === 0) R(c, X + 13, Y - 24, 1, 1, '#ff4136');                                                     // recording
      } },
    { id: 'cart', x: 5, y: 1, w: 1, h: 1, wall: true, say: ['Another sheet on the wall: a timeline of milestones.', '@cart'],
      draw(c) {   // achievements, pinned next to the resume
        const X = this.x * T + 2, Y = 6;
        R(c, X + 2, Y + 2, 13, 17, 'rgba(40,30,60,.25)');
        box(c, X, Y, 12, 16, '#fffdf4'); R(c, X + 1, Y + 14, 10, 1, '#e7e1cf');
        R(c, X + 4, Y - 1, 4, 3, OUT); R(c, X + 5, Y, 2, 1, '#3f73d9');
        R(c, X + 5, Y + 3, 1, 10, '#9aa0b0');
        for (let i = 0; i < 4; i++) { R(c, X + 4, Y + 3 + i * 3, 3, 1, i % 2 ? '#3f73d9' : '#e53935'); R(c, i % 2 ? X + 7 : X + 2, Y + 3 + i * 3, 3, 1, '#c9ccd6'); }
      } },
    { id: 'printer', x: 3, y: 5, w: 1, h: 1, say: ['A Snapmaker U1. Pick something to print.', '@printer'],
      draw(c, t) {   // boxy multi-toolhead 3D printer: dark frame, glass sides, spools on the side
        const X = this.x * T, TY = this.y * T;   // sits on the far end of the card table
        const Y = TY + 1;
        box(c, X, Y - 24, 15, 24, '#f6f6f2'); R(c, X + 2, Y - 22, 11, 19, '#ffffff'); R(c, X + 2, Y - 22, 11, 2, '#ececE6');   // frame + glass
        R(c, X + 1, Y - 23, 13, 1, '#ffffff'); R(c, X + 1, Y - 1, 13, 1, '#cfcfc7');
        [['#e53935', 0], ['#ffd54f', 3], ['#1e88e5', 6], ['#43a047', 9]].forEach(([col, i]) => R(c, X + 2 + i, Y - 21, 2, 2, col));   // four parked toolheads
        R(c, X + 2, Y - 8, 11, 1, '#3a3d48'); R(c, X + 2, Y - 7, 11, 2, '#22242b');                                         // print bed
        const hx = X + 3 + Math.round((Math.sin(t * 3) + 1) * 3.5); R(c, X + 2, Y - 15, 11, 1, '#3a3d48'); box(c, hx, Y - 16, 4, 3, '#e8eaee'); R(c, hx + 1, Y - 13, 1, 1, '#ff7043');
        R(c, X + 5, Y - 10, 5, 2, '#ff7043'); R(c, X + 6, Y - 11, 3, 1, '#ff7043');                                         // the part being printed
        box(c, X + 13, Y - 12, 4, 6, '#ffd54f'); R(c, X + 14, Y - 10, 2, 2, '#b8860b');                                      // spool on the side
        R(c, X + 1, Y - 2, 13, 1, '#3a3d48'); if (Math.floor(t * 2) % 2) R(c, X + 11, Y - 2, 2, 1, '#7CFC9A');
      } },
    { id: 'table', x: 1, y: 5, w: 2, h: 1, say: ['A booster box. Feeling lucky?', '@tcg'],
      draw(c, t) {
        const X = this.x * T, Y = this.y * T;
        shadow(c, X + 2, Y + 15, 46, 3);   // long table: card roller on the left, the 3D printer on the right end
        box(c, X + 3, Y + 6, 3, 10, '#c7bea9'); box(c, X + 42, Y + 6, 3, 10, '#c7bea9');   // same white as the computer desk
        sb(c, X, Y - 2, 48, 9, '#e9e2d3', '#ffffff', '#c7bea9');
        // a booster box with packs poking out, plus a couple of loose packs
        R(c, X + 4, Y - 16, 16, 3, '#1c2c6b');                                                                     // open lid behind
        [['#e53935', 0], ['#ffd54f', 3], ['#1e88e5', 6], ['#43a047', 9], ['#8e24aa', 12]].forEach(([col, i], k) => {
          const ph = k % 2 ? 0 : 1; box(c, X + 4 + i, Y - 15 - ph, 4, 7, col); R(c, X + 5 + i, Y - 14 - ph, 1, 4, 'rgba(255,255,255,.55)'); });
        box(c, X + 3, Y - 10, 18, 9, '#2a3f8f'); R(c, X + 4, Y - 9, 16, 1, '#4a63b8'); R(c, X + 4, Y - 6, 16, 2, '#ffd54f'); R(c, X + 9, Y - 6, 6, 2, '#e53935');
        if (Math.floor(t * 2) % 2) R(c, X + 18, Y - 9, 1, 1, '#ffffff');                                            // foil glint
        // a little stack of loose packs lying flat
        box(c, X + 21, Y - 2, 9, 5, '#e53935'); R(c, X + 22, Y - 1, 7, 1, 'rgba(255,255,255,.5)'); R(c, X + 21, Y - 2, 1, 5, '#b71c1c');
        box(c, X + 22, Y - 5, 9, 5, '#1e88e5'); R(c, X + 23, Y - 4, 7, 1, 'rgba(255,255,255,.5)'); R(c, X + 22, Y - 5, 1, 5, '#0d47a1');
      } },
    { id: 'bed', x: 1, y: 2, w: 3, h: 2, say: ["In Woo's queen bed. Not sleepy yet."],
      draw(c) {   // no headboard or footboard: just the mattress, pushed up against the wall, pillows on the left
        const X = this.x * T, Y = this.y * T - 8, W = this.w * T, H = 34;
        shadow(c, X + 2, Y + H, W - 2, 3);
        sb(c, X, Y, W, H, '#f6f1e8', '#ffffff', '#d9d2c3');                         // mattress
        sb(c, X + 2, Y + 2, 11, 14, '#ffffff', '#ffffff', '#dcdce6');              // two pillows
        sb(c, X + 2, Y + 17, 11, 14, '#ffffff', '#ffffff', '#dcdce6');
        box(c, X + 16, Y + 1, W - 17, H - 2, '#3d6ec4'); R(c, X + 17, Y + 2, 3, H - 4, '#7fa6ec');   // blue blanket
        for (let yy = 0; yy < 3; yy++) for (let xx = 0; xx < Math.floor((W - 21) / 8); xx++) { const qx = X + 21 + xx * 8, qy = Y + 4 + yy * 10; R(c, qx, qy, 5, 7, (xx + yy) % 2 ? '#7fa6ec' : '#2b4f97'); }
      } },
    { id: 'sill', x: COLS - 1, y: 3, w: 1, h: 2, behind: true, hit: [(COLS - 1) * T - 10, 3 * T, 10, 2 * T], say: ['@shelf'],   // lives in the wall column, so you can walk right up to it
      draw(c) {   // thin shelf flush against the right wall, tiny knickknacks pushed back against it
        const X = (COLS - 1) * T - 4, Y = this.y * T + 2, H = this.h * T + T - 2;
        box(c, X, Y, 4, H, '#f6f6f2'); R(c, X + 1, Y + 1, 1, H - 2, '#ffffff');
        const x = X + 1, y = Y + 2;
        R(c, x + 1, y, 1, 1, '#3a3a48'); R(c, x, y + 1, 3, 2, '#ff7043'); R(c, x + 1, y + 1, 1, 1, '#ffd54f'); R(c, x, y + 3, 3, 1, '#3a3a48');   // lava lamp
        R(c, x, y + 6, 3, 1, '#e53935'); R(c, x, y + 7, 3, 2, '#ffd54f'); R(c, x + 1, y + 8, 1, 1, '#2e9e4f');                                  // Brazil cup
        R(c, x, y + 12, 1, 1, '#1d1a26'); R(c, x, y + 13, 1, 1, '#9b59d0'); R(c, x + 2, y + 12, 1, 1, '#1d1a26'); R(c, x + 2, y + 13, 1, 1, '#ffffff');   // figures
        R(c, x, y + 17, 2, 3, '#3fbf5f'); R(c, x, y + 17, 2, 1, '#e53935'); R(c, x + 2, y + 16, 1, 1, '#1e6fd9'); R(c, x + 2, y + 17, 1, 2, '#2e9e4f'); R(c, x + 2, y + 19, 1, 1, '#1e6fd9');                                                              // notebook + crayon
        R(c, x, y + 23, 3, 1, '#1d1a26'); R(c, x, y + 24, 3, 1, '#f6c9a0'); R(c, x, y + 25, 3, 1, '#1f8a80');                               // chibi figure
      } },
    { id: 'walkman', x: COLS - 1, y: 5, w: 1, h: 1, behind: true, hit: [(COLS - 1) * T - 10, 5 * T, 10, T], say: ['A pink cassette player with headphones.', '@walkman'],
      draw(c, t) {   // at the end of the right windowsill
        const X = (COLS - 1) * T - 4, Y = this.y * T + 8;   // pink cassette player, half size, against the wall
        R(c, X + 1, Y - 6, 3, 1, OUT); R(c, X + 1, Y - 5, 1, 1, OUT); R(c, X + 3, Y - 5, 1, 1, OUT);
        box(c, X, Y - 4, 4, 5, '#f48fb1'); R(c, X + 1, Y - 3, 2, 1, '#3a3a48');
        if (music.playing) { const k = Math.floor(t * 4) % 2; R(c, X - 3 - k, Y - 13 - k, 1, 4, OUT); R(c, X - 2 - k, Y - 13 - k, 2, 1, OUT); R(c, X - 4 - k, Y - 10 - k, 2, 2, OUT); }
      } },
  ];

  // A second wardrobe right next to the first one.
  { const c1 = objects.find(o => o.id === 'closet'); objects.push({ ...c1, id: 'closet2', x: 7, w: 1, px: c1.px - c1.pw, say: ['Empty for now. Designs coming soon!'] }); }
  const objAt = (x, y) => objects.find(o => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h);
  const walkable = (x, y) => {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return false;
    if (scene === 'out') return MAP_OUT[y][x] !== 'W' && !(MAP_OUT[y][x] === 'O' && (ore.present || ore.item));
    if (MAP[y][x] === 'W') return false;
    return !objAt(x, y) && !(typeof komi !== 'undefined' && komi.x === x && komi.y === y);
  };

  // ---------- Room drawing (cached) ----------
  const bg = document.createElement('canvas'); bg.width = COLS * T; bg.height = ROWS * T;
  (function paintRoom() {
    const c = bg.getContext('2d');
    R(c, 0, 0, bg.width, bg.height, '#0f0c14');
    const inX = T, inW = (COLS - 2) * T, floorY = 2 * T, floorH = (ROWS - 3) * T;
    // back wall: panels, top trim and ceiling edge, baseboard
    R(c, inX, 2, inW, 2 * T - 2, '#f4f4f1');
    R(c, inX, 2, inW, 3, '#ffffff'); R(c, inX, 5, inW, 1, '#dcdcd5');
    for (let x = inX; x < inX + inW; x += 8) { R(c, x, 8, 1, 2 * T - 14, '#e8e8e3'); R(c, x + 1, 8, 1, 2 * T - 14, '#fbfbf8'); }
    R(c, inX, 2 * T - 6, inW, 1, '#d6d6cf'); R(c, inX, 2 * T - 5, inW, 5, '#ebebe5'); R(c, inX, 2 * T - 5, inW, 1, '#ffffff'); R(c, inX, 2 * T - 1, inW, 1, '#b9b9b0');
    R(c, inX, 0, inW, 2, '#5a6378');
    // big window (spans most of the right wall), panes, and a plain sill
    const wx = 6 * T, wy = 4, ww = 4 * T - 2, wh = 21;
    box(c, wx, wy, ww, wh, '#dcdcd4');
    R(c, wx + 2, wy + 2, ww - 4, wh - 4, '#8fd0ff'); R(c, wx + 2, wy + 2, ww - 4, 6, '#bfe6ff');
    R(c, wx + 2, wy + wh - 8, ww - 4, 2, '#a7d98f'); R(c, wx + 2, wy + wh - 6, ww - 4, 4, '#7fc46a');
    for (let i = 0; i < 3; i++) R(c, wx + 8 + i * 20, wy + wh - 12, 5, 6, '#5aa357');       // distant trees
    R(c, wx + 12, wy + 6, 7, 2, '#ffffff'); R(c, wx + 42, wy + 9, 9, 2, '#ffffff');        // clouds
    R(c, wx + 20, wy + 2, 2, wh - 4, '#dcdcd4'); R(c, wx + 40, wy + 2, 2, wh - 4, '#dcdcd4');
    R(c, wx + 2, wy + 2, ww - 4, 1, '#ffffff');
    box(c, wx - 6, wy + wh - 1, inX + inW - wx + 6, 4, '#f6f6f2');                                        // sill
    // wood planks: horizontal boards, staggered seams, grain
    for (let y = floorY; y < floorY + floorH; y += 6) {
      const row = (y - floorY) / 6;
      R(c, inX, y, inW, 6, row % 2 ? '#f1eee8' : '#f6f3ee');
      R(c, inX, y, inW, 1, '#fdfcf9'); R(c, inX, y + 5, inW, 1, '#d6d0c4');
      for (let x = inX + ((row * 29) % 40); x < inX + inW; x += 40) { R(c, x, y, 1, 6, '#d6d0c4'); R(c, x + 1, y + 1, 1, 4, '#fdfcf9'); }
      for (let x = inX + ((row * 13) % 23) + 5; x < inX + inW; x += 23) R(c, x, y + 3, 5, 1, '#e6e1d7');
    }
    R(c, 0, floorY, inX, floorH, '#0f0c14'); R(c, inX + inW, floorY, T, floorH, '#0f0c14');
    // sunlight from the window
    c.fillStyle = 'rgba(255,246,210,.16)';
    c.beginPath(); c.moveTo(wx + 4, floorY); c.lineTo(wx + ww - 4, floorY); c.lineTo(wx + ww - 30, floorY + 50); c.lineTo(wx - 26, floorY + 50); c.closePath(); c.fill();
    // ambient shadows under the back wall and along the sides
    c.fillStyle = 'rgba(30,20,40,.18)'; c.fillRect(inX, floorY, inW, 3); c.fillRect(inX, floorY, 3, floorH); c.fillRect(inX + inW - 3, floorY, 3, floorH);
    // door mat
    MAP.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch !== 'm') return; const X = x * T, Y = y * T;
      R(c, X, Y, T, T, '#0f0c14'); box(c, X, Y, T, T, '#c62828'); R(c, X + 1, Y + 1, 14, 1, '#ef5350'); for (let k = 0; k < 3; k++) R(c, X + 3, Y + 4 + k * 4, 10, 1, '#8e1c1c');   // full tile: you stand on it, never past it
    }));
    // frame edges
    R(c, inX - 1, 0, 1, bg.height - T, '#2c2534'); R(c, inX + inW, 0, 1, bg.height - T, '#2c2534'); R(c, inX, floorY + floorH, inW, 1, '#2c2534');
  })();


  // ---------- Actors ----------
  const mk = (name, x, y, dir) => ({ name, x, y, px: x, py: y, fx: x, fy: y, t: 1, dur: STEP, dir, step: 0 });
  const hero = mk('hero', 5, 4, 'down');
  if (/[?&]test\b/.test(location.search)) window.__hero = hero;   // for automated checks
  const komi = mk('komi', 8, 3, 'up');   // on the grid like you; the desk art reaches down to meet her row   // she hangs out at the PC, back to the room
  const DV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  function startMove(a, nx, ny) { a.run = running; a.dur = (nx !== a.x && ny !== a.y ? STEP * 1.35 : STEP) * (running ? (scene === 'out' ? 0.72 : 0.5) : 1); if (running) setTimeout(() => puff(a), 0); a.fx = a.x; a.fy = a.y; a.x = nx; a.y = ny; a.t = 0; a.step = a.step === 1 ? 2 : 1; }
  const moving = a => a.t < 1;
  const dirTo = (a, x, y) => x > a.x ? 'right' : x < a.x ? 'left' : y > a.y ? 'down' : 'up';

  let held = null, turnT = 0, lastDir = null;
  // Input is a vector: dx, dy in -1..1, diagonals allowed.
  const faceOf = (dx, dy) => dx ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  function tryStep(v) {
    if (moving(hero)) return;
    const key = v.dx + ',' + v.dy, face = faceOf(v.dx, v.dy);
    if (hero.dir !== face && lastDir !== key && !(v.dx && v.dy)) { hero.dir = face; turnT = 0.09; lastDir = key; return; }
    if (turnT > 0) return;
    hero.dir = face; lastDir = key;
    let dx = v.dx, dy = v.dy;
    if (dx && dy && !(walkable(hero.x + dx, hero.y + dy) && (walkable(hero.x + dx, hero.y) || walkable(hero.x, hero.y + dy)))) {
      if (walkable(hero.x + dx, hero.y)) dy = 0; else if (walkable(hero.x, hero.y + dy)) dx = 0;
    }
    const nx = hero.x + dx, ny = hero.y + dy;
    if (MAP[hero.y][hero.x] === 'm' && dy > 0 && !dx && scene === 'room') { warp('out'); return; }   // step off the mat: leave
    if (scene === 'out' && MAP_OUT[hero.y][hero.x] === 'm' && dy < 0 && !dx) { warp('room'); return; }                       // back through the door
    if (!walkable(nx, ny)) { bump(); return; }
    if (dx && !dy) hero.dir = faceOf(dx, 0); else if (dy && !dx) hero.dir = faceOf(0, dy);
        if (!dlg.hidden) dlg.hidden = true;
    startMove(hero, nx, ny);
  }
  let bumpT = 0; function bump() { if (bumpT <= 0) { SFX('bump'); buzz(25); } bumpT = 0.25; }
  // Leaving the room: a white flash like an old handheld RPG door, then a new area. The new area is a placeholder for now.
  let scene = 'room', warpT = 0, warpTo = null;
  const MAP_OUT = ['WWWWWWWWWWW', 'W...mm.WW.W', 'W.........W', 'W.........W', 'W....W....W', 'W.........W', 'W......O..W', 'W.........W', 'WWWWWWWWWWW'];   // the dancer at (5,4), the boombox against the house at (7-8,1), the ore cube at (7,6)
  // The diamond ore cube: hold A to mine it. It cracks, pops into crumbs and leaves a random find floating in the air;
  // press A to grab it, and a few seconds later the cube grows back so you can go again (no limits, just for fun).
  const LOOT = [['coal', 'Coal', 30, 'Common'], ['copper', 'Copper Ore', 22, 'Common'], ['iron', 'Iron Ingot', 18, 'Uncommon'], ['gold', 'Gold Ingot', 12, 'Uncommon'],
    ['emerald', 'Emerald', 8, 'Rare'], ['amethyst', 'Amethyst', 6, 'Rare'], ['diamond', 'Diamond', 3, 'Super rare'], ['star', 'Rainbow Star', 1, 'Legendary']];
  const MINE_TIME = 1.4, ORE_BACK = 3;   // seconds of holding A to break it; seconds until it grows back after you grab the find
  const ore = { present: true, crack: 0, mining: false, pop: 0, item: null, backT: 0, hitT: 0 };
  let aHeld = false;
  if (/[?&]test\b/.test(location.search)) window.__ore = ore;
  const facingOre = () => { const [dx, dy] = DV[hero.dir]; return MAP_OUT[hero.y + dy] && MAP_OUT[hero.y + dy][hero.x + dx] === 'O'; };
  function rollLoot() { let r = Math.random() * LOOT.reduce((a, l) => a + l[2], 0); for (const l of LOOT) { r -= l[2]; if (r < 0) return l; } return LOOT[0]; }
  function updateOre(dt) {
    if (ore.backT > 0) { ore.backT -= dt; if (ore.backT <= 0) { ore.present = true; ore.crack = 0; } }
    if (!ore.mining) { ore.crack = Math.max(0, ore.crack - dt * 0.8); return; }
    if (!aHeld || scene !== 'out' || !facingOre() || moving(hero) || !ore.present) { ore.mining = false; return; }
    ore.crack += dt / MINE_TIME; ore.hitT -= dt;
    if (ore.hitT <= 0) { ore.hitT = 1 / 3.5; SFX('chip'); buzz(12); }
    if (ore.crack >= 1) {
      const l = rollLoot(); ore.mining = false; ore.present = false; ore.crack = 0; ore.pop++; ore.item = l[0]; ore.find = l;
      SFX('crumble'); buzz(40);
      setTimeout(() => { if (ore.item !== l[0]) return; SFX(l[2] <= 3 ? 'secret' : l[2] <= 8 ? 'rare' : 'cart'); caption((l[2] <= 3 ? '✨ ' : '') + l[1] + '! (' + l[3] + ')', 'ore'); }, 420);
    }
  }
  if (/[?&]test\b/.test(location.search)) Object.defineProperty(window, '__scene', { get: () => scene });
  function warp(to) { if (warpT > 0) return; warpTo = to; warpT = 0.9; SFX('warp'); if (to === 'out') load3d(); }
  function arrive() {
    scene = warpTo; warpTo = null; hero.t = 1;
    if (scene === 'out') { hero.y = 1; hero.dir = 'down'; Object.assign(ore, { present: true, crack: 0, mining: false, item: null, backT: 0 }); } else { hero.y = ROWS - 1; hero.dir = 'up'; }
    hero.px = hero.x; hero.py = hero.y; if (!dlg.hidden) dlg.hidden = true; bubbleWho = null; dlg.classList.remove('bubble'); dlg.style.left = dlg.style.top = '';
    rickroll(scene === 'out');
  }
  // Surprise: the next room plays a 30-second preview of the song (Apple's official iTunes preview, same as the walkman)
  // while a pixel dancer does the two-step on a light-up floor.
  function rickroll(on) {
    if (on) { if (song.playing) song.stop(); if (music.playing && music.stop) music.stop(); roll.play(); load3d(); }
    else roll.stop();
  }
  // In 3D: the backyard is drawn by room3d.js (three.js, loaded only when you first walk out) on a canvas laid over the room.
  // The grid, collisions and controls stay the same; if WebGL isn't available, the 2D version above is what you see.
  const r3dEl = document.createElement('canvas'); r3dEl.className = 'r3d'; r3dEl.hidden = true; r3dEl.setAttribute('aria-hidden', 'true'); stage.appendChild(r3dEl);
  let r3d = null, r3dLoading = false, r3dFailed = false, r3dPos = '';
  const whiteout = document.createElement('div'); whiteout.className = 'whiteout'; whiteout.hidden = true; stage.appendChild(whiteout);
  function load3d() {
    if (r3d || r3dLoading) return; if (/[?&]flat\b/.test(location.search)) { r3dFailed = true; return; } r3dLoading = true;
    import('./room3d.js?v=' + (document.querySelector('script[src*="game.js"]').src.split('v=')[1] || '1')).then(m => { r3d = m.create(r3dEl); r3dPos = ''; })
      .catch(e => { r3dFailed = true; console.warn('3D room unavailable', e); });
  }
  function frame3d(t, dt) {
    const show = !!r3d && scene === 'out', s = cv.offsetWidth / VW;
    const key = show ? [cv.offsetLeft, cv.offsetTop, cv.offsetWidth, cv.offsetHeight].join(',') : 'off';
    if (key !== r3dPos) { r3dPos = key; r3dEl.hidden = !show;
      if (show) { Object.assign(r3dEl.style, { left: cv.offsetLeft + 'px', top: cv.offsetTop + 'px', width: cv.offsetWidth + 'px', height: cv.offsetHeight + 'px' }); r3d.resize(cv.offsetWidth, cv.offsetHeight); } }
    if (show) { r3d.render({ t, dt, x: hero.px, y: hero.py, dir: hero.dir, walking: hero.t < 1, run: !!hero.run, mining: ore.mining, ore }); if (bubbleWho && !dlg.hidden) placeBubble(); }
    // the door flash fades out over the 3D yard; if the 3D yard is still loading, stay white instead of showing the 2D one
    const loading = scene === 'out' && !r3d && !r3dFailed, fading = scene === 'out' && warpT > 0;
    whiteout.hidden = !(loading || fading);
    if (!whiteout.hidden) { const e = 0.9 - warpT; whiteout.style.opacity = loading ? 1 : Math.max(0, Math.min(1, 1 - (e - 0.45) / 0.45)); }
  }
  function placeBubble() {
    if (!r3d || !bubbleWho) return; const p = r3d.anchor(bubbleWho);
    const w = dlg.offsetWidth, sw = stage.clientWidth, x = cv.offsetLeft + p.x, cx = Math.max(w / 2 + 6, Math.min(sw - w / 2 - 6, x));
    dlg.style.left = cx + 'px'; dlg.style.top = Math.max(dlg.offsetHeight + 6, cv.offsetTop + p.y) + 'px';
    dlg.style.setProperty('--tail', (x - cx) + 'px');   // keep the tail pointing at the speaker even when the bubble is nudged inside the screen
  }
  // A generic dancer: wavy brown hair, beige trench coat, the side-to-side two-step with bent arms (about 113 beats a minute)
  function drawDancer(c, t) {
    const beat = t * 113 / 60, f = Math.floor(beat) % 4, side = f === 1 ? -1 : f === 3 ? 1 : 0, bob = f % 2 ? 1 : 0;
    const X = 4 * T + 8 + side * 2, Y = 4 * T + 15;   // feet line, centered on the dance floor
    shadow(c, X - 6, Y, 13, 2);
    // legs: step out to the side on the off-beats
    R(c, X - 4 + side, Y - 7, 3, 7, '#2a2733'); R(c, X + 1 + side, Y - 7, 3, 7, '#2a2733');
    R(c, X - 5 + side * 2, Y - 1, 4, 1, '#1a1420'); R(c, X + 1 + side * 2, Y - 1, 4, 1, '#1a1420');
    // trench coat with lapels, belt and a white shirt
    const cy = Y - 18 + bob;
    R(c, X - 6, cy, 12, 12, '#c8a878'); R(c, X - 6, cy, 1, 12, '#a88a5c'); R(c, X + 5, cy, 1, 12, '#a88a5c');
    R(c, X - 1, cy, 2, 5, '#f4f4f0'); R(c, X - 3, cy, 2, 4, '#b89868'); R(c, X + 1, cy, 2, 4, '#b89868'); R(c, X - 6, cy + 7, 12, 1, '#8a6c44');
    R(c, X - 6, cy + 12, 4, 2, '#c8a878'); R(c, X + 2, cy + 12, 4, 2, '#c8a878');
    // arms: elbows bent, fists swinging opposite to the step
    const a = side || (f === 0 ? -1 : 1);
    R(c, X - 9, cy + 2, 3, 6, '#c8a878'); R(c, X + 6, cy + 2, 3, 6, '#c8a878');
    R(c, X - 9 + (a < 0 ? 0 : 2), cy + (a < 0 ? 0 : 7), 3, 3, '#f0c8a8'); R(c, X + 6 - (a > 0 ? 0 : 2), cy + (a > 0 ? 0 : 7), 3, 3, '#f0c8a8');
    // head: face, eyes, smile, tall wavy hair
    const hy = cy - 10;
    R(c, X - 4, hy + 2, 8, 8, '#f0c8a8'); R(c, X - 2, hy + 5, 1, 2, '#2a2733'); R(c, X + 2, hy + 5, 1, 2, '#2a2733'); R(c, X - 1, hy + 8, 3, 1, '#b0604a');
    R(c, X - 5, hy - 2, 10, 4, '#7a4a2a'); R(c, X - 5, hy + 1, 2, 5, '#7a4a2a'); R(c, X + 3, hy + 1, 2, 3, '#7a4a2a'); R(c, X - 3, hy - 3, 7, 1, '#8c5a34'); R(c, X - 1, hy - 2, 3, 1, '#a06a40');
    R(c, X - 1, cy - 1, 2, 1, '#f0c8a8');
    // music notes floating off
    for (let i = 0; i < 2; i++) { const p = (t * 0.7 + i / 2) % 1, nx = X + 8 + i * 4 + p * 6, ny = cy - 4 - p * 14; c.globalAlpha = 1 - p; R(c, nx, ny, 1, 4, '#ffd54f'); R(c, nx - 2, ny + 3, 2, 2, '#ffd54f'); R(c, nx + 1, ny, 2, 1, '#ffd54f'); c.globalAlpha = 1; }
  }
  const bgOut = document.createElement('canvas'); bgOut.width = COLS * T; bgOut.height = ROWS * T;
  (function paintOut() {   // a bright party room: sunny walls, warm checker floor, bunting, and the red mat back to the room
    const c = bgOut.getContext('2d');
    R(c, 0, 0, bgOut.width, bgOut.height, '#0f0c14');
    R(c, T, 0, (COLS - 2) * T, T, '#8fd3ff'); R(c, T, T - 3, (COLS - 2) * T, 3, '#ffffff');                     // sky-blue back wall + white trim
    for (let i = 0; i < 4; i++) { const x = T + 10 + i * 38; box(c, x, 2, 14, 10, '#ffffff'); R(c, x + 2, 4, 10, 6, i % 2 ? '#ffe082' : '#b3e5fc'); }   // little windows
    for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) R(c, x * T, y * T, T, T, (x + y) % 2 ? '#ffe9b0' : '#fff6d8');
    const flags = ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff', '#e040fb'];
    for (let x = T; x < (COLS - 1) * T; x += 8) { const sag = Math.round(Math.sin((x - T) / ((COLS - 2) * T) * Math.PI) * 3); R(c, x, T + sag, 8, 1, '#5d4037'); for (let k = 0; k < 4; k++) R(c, x + 1 + k / 2, T + 1 + sag + k, 6 - k, 1, flags[(x / 8) % 5]); }
    MAP_OUT[1].split('').forEach((ch, x) => { if (ch === 'm') { box(c, x * T, T, T, T, '#c62828'); [4, 8, 12].forEach(yy => R(c, x * T + 3, T + yy, 10, 1, '#8e1c1c')); } });
  })();
  // light-up dance floor under the dancer (cols 3-6, rows 3-5) and a bouncing boombox
  function drawParty(c, t) {
    const beat = Math.floor(t * 113 / 60), cols = ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff', '#e040fb', '#ff9100'];
    for (let y = 3; y <= 5; y++) for (let x = 3; x <= 6; x++) { box(c, x * T, y * T, T, T, cols[(x * 3 + y * 5 + beat) % 6]); R(c, x * T + 2, y * T + 2, 4, 1, 'rgba(255,255,255,.6)'); }
    const bx = 7 * T + 2, by = 1 * T + 2, b = beat % 2;
    shadow(c, bx, by + 13, 28, 2);
    box(c, bx, by + 2, 28, 12, '#37474f'); R(c, bx + 6, by - 1, 16, 2, '#263238'); R(c, bx + 9, by + 3, 10, 3, '#80deea');
    for (const sx of [bx + 2, bx + 19]) { box(c, sx - b, by + 6 - b, 7 + b * 2, 7 + b * 2, '#212121'); R(c, sx + 2, by + 8, 3, 3, '#ffd740'); }
    for (let i = 0; i < 3; i++) { const p = (t * 0.9 + i / 3) % 1; c.globalAlpha = 1 - p; R(c, bx + 6 + i * 7, by - 4 - p * 10, 2, 2, cols[(i + beat) % 6]); c.globalAlpha = 1; }
  }

  // ---------- Quick captions (never block, never need a click) ----------
  const dlg = document.getElementById('dialog'), dlgText = document.getElementById('dialogText');
  let captionTimer = null;
  let bubbleWho = null;   // in the 3D backyard, lines show as a speech bubble over whoever is talking
  function caption(text, who) {
    bubbleWho = scene === 'out' && r3d ? (who || 'hero') : null;
    dlg.classList.toggle('bubble', !!bubbleWho); if (!bubbleWho) { dlg.style.left = dlg.style.top = ''; }
    dlgText.textContent = text; dlg.hidden = false; dlg.classList.remove('done'); if (!bubbleWho) fitDialog(); else placeBubble();
    clearTimeout(captionTimer);   // stays up until A closes it (or you walk away)
  }
  // The text box keeps one size (the size Komi's line uses); longer lines shrink their text to fit inside it.
  function fitDialog() {
    dlgText.style.fontSize = ''; const room = dlg.clientHeight - parseFloat(getComputedStyle(dlg).paddingTop) * 2;
    let f = parseFloat(getComputedStyle(dlgText).fontSize);
    while (dlgText.scrollHeight > room + 1 && f > 6) { f -= 0.5; dlgText.style.fontSize = f + 'px'; }
  }
  const talking = () => false;

  // Komi doesn't talk. Very rarely (1 in 100) she manages an "ah".
  const komiLine = () => Math.random() < 0.01 ? 'Komi: ah' : 'Komi: .....';
  let heartT = 0;
  // Rare nap: In Woo lies down, Z's float up, and a dream bubble shows a little guy jamming out.
  let sleepT = 0, wakeHold = false;
  function startSleep() {
    if (sleepT > 0) return;
    sleepT = 6; hero.t = 1;
    caption('Zzz... In Woo is dreaming.'); SFX('dream');
  }
  function endSleep() { if (sleepT <= 0) return; sleepT = 0; wakeHold = true; if (!dlg.hidden) dlg.hidden = true; }
  if (/[?&]test\b/.test(location.search)) window.__sleep = startSleep;
  // Check the thing in front of you: pop-ups open right away.
  function checkObject(o) {
    if (o.id === 'bed' && Math.random() < 0.1) { startSleep(); return; }   // rare: take a nap
    SFX(o.id === 'table' ? 'tcg' : o.id.replace(/\d+$/, ''));
    if (!o.say.length) return;   // decoration only
    const pop = o.say.find(l => l.startsWith('@'));
    if (pop) open(pop.slice(1)); else caption(o.say[0]);
  }
  function interact() {
    if (modalOpen) return;
    if (sleepT > 0) { endSleep(); return; }
    // A again closes an open caption instead of starting it over.
    if (!dlg.hidden) { clearTimeout(captionTimer); dlg.hidden = true; SFX('tick'); return; }
    const [dx, dy] = DV[hero.dir], fx = hero.x + dx, fy = hero.y + dy;
    if (scene === 'out') {   // the backyard: the dancer talks in little high-pitched babble
      if (MAP_OUT[fy] && MAP_OUT[fy][fx] === 'O') {
        if (ore.item) { const l = ore.find; ore.item = null; ore.backT = ORE_BACK; SFX('fanfare'); caption('Got the ' + l[1] + '!'); }
        else if (ore.present) { ore.mining = true; ore.hitT = 0.05; }
        return;
      }
      if (fy === 4 && fx === 5) { const l = ['Dancer: You found the secret backyard!', 'Dancer: Come on, step to the beat!', 'Dancer: I could do this all day.'][Math.floor(Math.random() * 3)]; caption(l.slice(8), 'dancer'); babble(l.slice(8), 1.25); }
      else if (fy === 1 && (fx === 7 || fx === 8)) { roll.next(); setTimeout(() => { caption('♪ ' + roll.label(), 'boombox'); }, 60); SFX('tick'); }
      return;
    }
    if (scene !== 'room') return;
    if (komi.x === fx && komi.y === fy) {
      komi.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[hero.dir];   // face you
      { heartT = 1.2; const l = komiLine(); SFX(l.endsWith('ah') ? 'ah' : 'komi'); caption(l); } return;
    }
    const o = objAt(fx, fy);
    if (o) checkObject(o);
  }
  // A quick click or tap right on a piece of furniture opens it, wherever you're standing.
  // Komi turns toward you; when the textbox closes she goes back to her screen.
  const komiFace = () => Math.abs(hero.x - komi.x) > Math.abs(hero.y - komi.y) ? (hero.x > komi.x ? 'right' : 'left') : (hero.y > komi.y ? 'down' : 'up');
  function komiAtScreen(cx, cy) {
    const r = cv.getBoundingClientRect(), x = (cx - r.left) * VW / r.width, y = (cy - r.top) * VH / r.height;
    return Math.floor(x / T) === komi.x && y >= (komi.y - 1) * T && y < (komi.y + 1) * T;
  }
  function objectAtScreen(cx, cy) {
    const r = cv.getBoundingClientRect(), x = (cx - r.left) * VW / r.width, y = (cy - r.top) * VH / r.height;
    const tx = Math.floor(x / T), ty = Math.floor(y / T);
    for (const o of objects) if (o.hit) { const [hx, hy, hw, hh] = o.hit; if (x >= hx && x < hx + hw && y >= hy && y < hy + hh) return o; }
    for (const o of objects) {
      if (o.hit) continue;
      const top = o.wall ? o.y : o.y - 1;   // furniture art reaches about one tile above its footprint
      if (tx >= o.x && tx < o.x + o.w && ty >= top && ty < o.y + o.h) return o;
    }
    return null;
  }

  // ---------- Input: keyboard ----------
  const keyDir = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' };
  const keysDown = [];
  addEventListener('keydown', e => {
    if (document.body.classList.contains('classic-on')) return;
    if (printShop.open) { const k = e.key.toLowerCase(); if (e.repeat) return; e.preventDefault();
      if (keyDir[k]) { const [dx, dy] = DV[keyDir[k]]; printShop.move(dx, dy); }
      else if (['e', 'z', 'enter', ' '].includes(k)) printShop.a(); else if (['escape', 'x', 'backspace'].includes(k)) printShop.b(); return; }
    if (shelf.open) { const k = e.key.toLowerCase(); if (e.repeat) return; if (keyDir[k]) { e.preventDefault(); const [dx, dy] = DV[keyDir[k]]; shelf.move(dx, dy); } else if (['escape', 'x', 'backspace', 'e', 'z', 'enter', ' '].includes(k)) { e.preventDefault(); shelf.close(); } return; }
    if (pack.open) {
      const k = e.key.toLowerCase(); if (e.repeat) return;
      if (['e', 'z', 'enter', ' ', 'arrowleft', 'arrowright', 'a', 'd'].includes(k)) { e.preventDefault(); pack.next(k === 'arrowright' || k === 'd' ? 1 : -1); }
      else if (['escape', 'x', 'backspace'].includes(k)) pack.close();
      return;
    }
    if (modalOpen) {
      const k = e.key.toLowerCase();
      if (keyDir[k]) { e.preventDefault(); if (!mKeys.includes(keyDir[k])) mKeys.push(keyDir[k]); if (!e.repeat) { const [dx, dy] = DV[keyDir[k]]; navMove(dx, dy); } }
      else if (['e', 'z', 'enter', ' '].includes(k)) { if (navItems().length) { e.preventDefault(); if (!e.repeat) navActivate(); } }
      else if (['escape', 'x', 'backspace'].includes(k)) { e.preventDefault(); closeModal(); }
      return;
    }
    const k = e.key.toLowerCase();
    if (keyDir[k]) { e.preventDefault(); if (!keysDown.includes(keyDir[k])) keysDown.push(keyDir[k]); }
    else if (['e', 'z', 'enter', ' '].includes(k)) { e.preventDefault(); if (!e.repeat) { aHeld = true; interact(); } }
    else if (k === 'x' || k === 'shift') running = true;
  });
  let holdY = null;
  const mKeys = [];   // arrows held while a pop-up is open (hold to keep scrolling)
  addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (['e', 'z', 'enter', ' '].includes(k)) aHeld = false; { const d = keyDir[k]; if (d && mKeys.includes(d)) mKeys.splice(mKeys.indexOf(d), 1); } if (k === 'x' || k === 'shift') running = false; const d = keyDir[k]; if (d && keysDown.includes(d)) keysDown.splice(keysDown.indexOf(d), 1); });

  // ---------- Input: click furniture (mouse) ----------
  cv.addEventListener('click', e => {
    if (modalOpen || scene !== 'room') return;
    if (komiAtScreen(e.clientX, e.clientY)) { komi.dir = komiFace(); heartT = 1.2; const l = komiLine(); SFX(l.endsWith('ah') ? 'ah' : 'komi'); caption(l); return; }
    const o = objectAtScreen(e.clientX, e.clientY);
    if (o) { hero.dir = faceOf(Math.sign(o.x - hero.x), Math.sign(o.y - hero.y)); checkObject(o); }
  });

  // ---------- Input: on-screen handheld controls (touch) ----------
  const padEl = document.getElementById('pad'), dpad = document.getElementById('dpad');
  let running = false;
  // Haptic tick: Android vibrates; iPhone (iOS 18+) has no vibrate API, but toggling a hidden "switch" checkbox
  // through its label plays the system's light haptic. Only used with the touch controls.
  const hapLabel = (() => { const l = document.createElement('label'), i = document.createElement('input');
    i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; l.setAttribute('aria-hidden', 'true');
    l.style.cssText = 'position:fixed;left:-100px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
    l.appendChild(i); l.addEventListener('click', e => e.stopPropagation()); i.addEventListener('click', e => e.stopPropagation());
    document.body.appendChild(l); return l; })();
  const buzz = (ms = 8) => { if (document.body.classList.contains('pad-on') && navigator.vibrate) navigator.vibrate(ms); };
  // iPhone only lets that switch tick inside a real "tap finished" event (touchend), not on touch-down, a key or a timer,
  // so on iPhone the buttons tick as your finger lifts, and wall bumps can't tick at all.
  function dpadAt(e) {
    const r = dpad.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < r.width * 0.12) return null;
    return Math.abs(dx) > Math.abs(dy) ? { dx: Math.sign(dx), dy: 0 } : { dx: 0, dy: Math.sign(dy) };
  }
  function setPad(v) {
    const prev = held ? held.dx + ',' + held.dy : '', next = v ? v.dx + ',' + v.dy : '';
    if (prev !== next && v) buzz();
    if (prev !== next && v && printShop.open) printShop.move(v.dx && !v.dy ? v.dx : 0, v.dy);
    if (prev !== next && v && shelf.open) shelf.move(v.dx && !v.dy ? v.dx : 0, v.dy);
    held = v;
    dpad.dataset.dir = v ? [v.dy < 0 ? 'up' : v.dy > 0 ? 'down' : '', v.dx < 0 ? 'left' : v.dx > 0 ? 'right' : ''].filter(Boolean).join(' ') : '';
    if (prev !== next && v && modalOpen && !modal.hidden) navMove(v.dx && !v.dy ? v.dx : 0, v.dy);
  }
  let dpadId = null;
  dpad.addEventListener('pointerdown', e => { e.preventDefault(); dpadId = e.pointerId; dpad.setPointerCapture(e.pointerId); resumeAudio(); setPad(dpadAt(e)); });
  dpad.addEventListener('pointermove', e => { if (e.pointerId === dpadId) setPad(dpadAt(e)); });
  const dpadUp = e => { if (e.pointerId === dpadId) { dpadId = null; setPad(null); } };
  dpad.addEventListener('pointerup', dpadUp); dpad.addEventListener('pointercancel', dpadUp);
  const press = (id, down, up) => {
    const el = document.getElementById(id);
    el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('on'); buzz(); down(); });
    const end = () => { el.classList.remove('on'); if (up) up(); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('contextmenu', e => e.preventDefault());
  };
  press('btnA', () => { if (printShop.open) printShop.a(); else if (shelf.open) shelf.close(); else if (modalOpen && !modal.hidden) { const el = navItems()[navIdx]; if (el && el.matches('a[href]')) pendingLink = el; else navActivate(); } else if (pack.open) pack.next(); else if (!modalOpen) { aHeld = true; interact(); } }, () => { aHeld = false; });
  press('btnB', () => { if (printShop.open) printShop.b(); else if (shelf.open) shelf.close(); else if (pack.open) pack.close(); else if (modalOpen) closeModal(); else running = true; }, () => { running = false; });
  press('btnStart', () => { printShop.open ? printShop.close() : shelf.open ? shelf.close() : pack.open ? pack.close() : modalOpen ? closeModal() : open('menu'); });
  press('btnSelect', () => musicToggle());   // the now-playing pill up top shows the state
  // Stop the browser's follow-up "click" from landing on whatever opens under the finger.
  padEl.addEventListener('touchstart', e => { if (e.target.closest('button,.dpad')) e.preventDefault(); }, { passive: false });
  padEl.addEventListener('touchend', e => { if (!navigator.vibrate && e.target.closest('button,.dpad')) hapLabel.click(); });
  // Links picked with the A button open when your finger lifts: phones only let a page open a new tab during a finished tap
  // (touch-down doesn't count), so opening on press was silently blocked.
  let pendingLink = null;
  const openPending = () => { const el = pendingLink; pendingLink = null; if (!el) return; SFX('menu');
    const href = el.getAttribute('href'); if (/^mailto:/i.test(href) || el.target !== '_blank') { location.href = href; return; }
    const w = window.open(href, '_blank', 'noopener'); if (!w) location.href = href; };
  padEl.addEventListener('pointerup', openPending); padEl.addEventListener('touchend', openPending); padEl.addEventListener('pointercancel', () => { pendingLink = null; });
  if (touch) { padEl.hidden = false; document.body.classList.add('has-pad'); }

  // ---------- 3D printer: things I've printed, with a print animation ----------
  // Every print is white for now. Each item is drawn on a 32x32 grid and then outlined.
  const printShop = (() => {
    const WHITE3 = ['#f6f6f1', '#dcdcd4', '#b9b9b0']; let P = WHITE3;   // each print's filament colors: main, shade, accent
    const disc = (c, cx, cy, r, col) => { for (let y = -r; y <= r; y++) { const h = Math.floor(Math.sqrt(r * r - y * y)); R(c, cx - h, cy + y, h * 2 + 1, 1, col); } };
    const items = [
      { n: 'Harry Potter wand', pal: ['#5a3622', '#6e4630', '#3a2214'], f: 'Swish and flick.', d(c) {
          for (let i = 0; i < 22; i++) { const t = i < 8 ? 3 : i < 16 ? 2 : 1; R(c, 5 + i, 26 - i, t, t, i % 4 === 0 && i < 8 ? P[1] : P[0]); }
          [[6, 25], [9, 22], [12, 19]].forEach(([x, y]) => R(c, x, y, 4, 1, P[2])); } },
      { n: 'Valorant karambit', pal: ['#d5d9e0', '#eef0f4', '#9aa0aa', '#d4a72c'], f: 'Curved blade, finger ring, spins on the finger.', d(c) {
          disc(c, 8, 24, 5, P[3]); c.clearRect(6, 22, 5, 5);
          for (let i = 0; i < 7; i++) R(c, 11 + i, 20 - i, 4, 4, i % 3 ? P[3] : '#b88a1a');
          for (let a = 200; a <= 300; a += 4) { const r = a * Math.PI / 180, th = Math.max(1, Math.round((300 - a) / 30) + 1);
            R(c, 25 + Math.cos(r) * 9, 22 + Math.sin(r) * 9, th, th, P[0]); R(c, 25 + Math.cos(r) * 8, 22 + Math.sin(r) * 8, 1, 1, P[1]); } } },
      { n: 'CS:GO balisong', pal: ['#2e2e36', '#44444e', '#1c1c22'], f: 'Butterfly knife: two split handles that flip around the blade.', d(c) {
          R(c, 3, 13, 16, 3, P[0]); R(c, 3, 18, 16, 3, P[0]); for (let x = 5; x < 18; x += 4) { R(c, x, 14, 2, 1, P[2]); R(c, x, 19, 2, 1, P[2]); }
          R(c, 2, 15, 2, 4, P[1]); R(c, 18, 15, 3, 4, P[1]);
          for (let x = 0; x < 10; x++) { const h = x < 6 ? 4 : 4 - (x - 5); R(c, 21 + x, 15 + (4 - h), 1, h, P[0]); }
          R(c, 21, 18, 8, 1, P[1]); } },
      { n: 'Challenge coin', pal: ['#1f3a6e', '#d4a72c', '#e8c25a'], f: 'The kind you get handed on the way out at a PCS.', d(c) {
          disc(c, 16, 16, 12, P[1]); disc(c, 16, 16, 10, P[0]); disc(c, 16, 16, 8, '#2a4a86');
          const star = [[16, 9], [17, 12], [21, 12], [18, 15], [19, 19], [16, 17], [13, 19], [14, 15], [11, 12], [15, 12]];
          for (let y = 9; y <= 19; y++) for (let x = 10; x <= 22; x++) { let inside = false;
            for (let i = 0, j = star.length - 1; i < star.length; j = i++) { const [xi, yi] = star[i], [xj, yj] = star[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside; }
            if (inside) R(c, x, y, 1, 1, P[2]); } } },
      { n: 'Toy Story toolbox', pal: ['#6b7a34', '#86964a', '#c8a27a'], f: 'The cantilever box that keeps opening, tray after tray.', toolbox: true, d(c, open = 1) {
          const o = Math.round(open * 6);
          R(c, 6, 21, 20, 8, P[0]); R(c, 6, 21, 20, 1, P[1]); R(c, 14, 24, 4, 2, P[2]);
          R(c, 6 - o, 15, 14, 5, P[0]); R(c, 6 - o, 15, 14, 1, P[1]);
          R(c, 12 + o, 9, 14, 5, P[0]); R(c, 12 + o, 9, 14, 1, P[1]);
          R(c, 9 - o, 5, 12, 4, P[0]); R(c, 9 - o, 5, 12, 1, P[1]); R(c, 13 - o, 3, 4, 2, P[0]);
          for (let i = 0; i < 3; i++) { R(c, 8 + (i % 2 ? o : -o) / 2 + i * 4, 9 + i * 4, 1, 8, P[2]); } } },
      { n: 'Phone stand', f: 'Holds the phone at a good angle for calls.', d(c) {
          R(c, 5, 26, 22, 3, P[0]); R(c, 5, 26, 22, 1, P[1]);
          for (let i = 0; i < 18; i++) R(c, 14 + Math.round(i * 0.5), 25 - i, 4, 1, P[0]);
          R(c, 5, 22, 3, 4, P[0]); R(c, 8, 24, 5, 2, P[1]); } },
      { n: 'Headphone desk mount', f: 'Clamps on the desk edge so the headphones hang.', d(c) {
          R(c, 3, 8, 4, 18, P[0]); R(c, 3, 8, 12, 3, P[0]); R(c, 3, 23, 12, 3, P[0]); R(c, 9, 18, 3, 5, P[1]); R(c, 7, 17, 7, 1, P[2]);
          R(c, 15, 8, 10, 3, P[0]); R(c, 25, 4, 3, 7, P[0]); R(c, 22, 4, 4, 2, P[0]); R(c, 15, 10, 10, 1, P[1]); } },
      { n: 'Gridfinity bins', pal: ['#8fd0f2', '#b5e2f8', '#5aa9d6', '#1d1d22', '#3a3a44'], f: 'Modular bins that snap onto a base grid.', d(c) {
          R(c, 2, 25, 28, 4, P[3]); for (let x = 2; x < 30; x += 7) R(c, x, 25, 1, 4, P[4]);
          [[3, 7, 12, 17], [17, 13, 12, 11], [3, 19, 12, 5]].forEach(([x, y, w, h]) => { R(c, x, y, w, h, P[0]); R(c, x + 1, y + 1, w - 2, 2, P[1]); R(c, x + 1, y + 1, 4, 1, P[2]); }); } }
    ];
    const art = it => it._a || (it._a = outlined(32, 32, g => { P = it.pal || WHITE3; it.d(g); P = WHITE3; }));
    items.forEach(it => it.art = () => art(it));
    // Shown inside the game screen like a card pack, so the controls stay put.
    // Grid of every print at once: D-pad picks, A prints, B goes back / closes. Tapping works too.
    const el = document.getElementById('printv');
    let raf = 0, sel = 0, mode = 'grid';
    const api = { open: false, items,
      start() {
        api.open = true; modalOpen = true; held = null; keysDown.length = 0; SFX('menu'); api.grid();
        el.hidden = false;
      },
      grid() {
        cancelAnimationFrame(raf); mode = 'grid';
        el.innerHTML = `<div class="pgrid">${items.map((it, i) => `<button type="button" class="kcard pcard${i === sel ? ' sel' : ''}" data-i="${i}" aria-label="Print ${esc(it.n)}"><canvas width="34" height="34"></canvas><span>${esc(it.n)}</span></button>`).join('')}</div>
          <p class="pk-hint">Pick one to print it again</p><button type="button" class="pk-x" aria-label="Close">✕</button>`;
        el.querySelectorAll('.pcard canvas').forEach((cv, i) => cv.getContext('2d').drawImage(art(items[i]), 0, 0));
        el.querySelectorAll('.pcard').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); sel = +b.dataset.i; api.run(sel); }));
        el.querySelector('.pk-x').addEventListener('click', e => { e.stopPropagation(); api.close(); });
      },
      move(dx, dy) {
        if (mode !== 'grid') return;
        const cols = 4; let c = sel % cols + dx, r = Math.floor(sel / cols) + dy;
        c = (c + cols) % cols; r = (r + 2) % 2; sel = r * cols + c; SFX('tick');
        el.querySelectorAll('.pcard').forEach((b, i) => b.classList.toggle('sel', i === sel));
      },
      a() { if (mode === 'grid') api.run(sel); else api.grid(); },
      b() { if (mode === 'grid') api.close(); else api.grid(); },
      close() { if (!api.open) return; cancelAnimationFrame(raf); SFX('close'); api.open = false; modalOpen = false; el.hidden = true; el.innerHTML = ''; },
      run(i) {
        mode = 'print';
        el.innerHTML = `<div class="pstage"><canvas width="64" height="64"></canvas><p class="pstat"></p></div><p class="pk-hint">A or B to go back</p><button type="button" class="pk-x" aria-label="Back">✕</button>`;
        el.querySelector('.pk-x').addEventListener('click', e => { e.stopPropagation(); api.grid(); });
        const it = items[i], cv = el.querySelector('canvas'), g = cv.getContext('2d'), stat = el.querySelector('.pstat'), a = art(it);
        g.imageSmoothingEnabled = false;
        SFX('printer');
        const T1 = 1.6, T2 = 1.8, t0 = performance.now() / 1000, IX = 15, IY = 15;   // item sits inside the build chamber
        let done = false;
        const frame = () => {
          const t = performance.now() / 1000 - t0;
          g.clearRect(0, 0, 64, 64);
          // printer: dark frame, glass chamber, bed, gantry
          box(g, 4, 4, 56, 56, '#f6f6f2'); R(g, 7, 9, 50, 44, '#ffffff'); R(g, 7, 9, 50, 3, '#ececE6'); R(g, 5, 5, 54, 2, '#ffffff'); R(g, 5, 57, 54, 2, '#cfcfc7');
          [['#e53935', 9], ['#ffd54f', 13], ['#1e88e5', 17], ['#43a047', 21]].forEach(([col, x]) => R(g, x, 13, 3, 3, col));
          R(g, 9, 48, 46, 2, '#3a3d48'); R(g, 9, 50, 46, 2, '#22242b');
          let headY = null;
          if (t < T1) {   // pass 1: top-down reveal of the shape, a faint preview behind the nozzle
            const y = Math.floor((t / T1) * 34);
            g.globalAlpha = 0.45; g.drawImage(a, 0, 0, 34, y, IX, IY, 34, y); g.globalAlpha = 1; headY = IY + y;
          } else if (t < T1 + T2) {   // pass 2: wipe upward, laying it down solid
            g.globalAlpha = 0.45; g.drawImage(a, IX, IY); g.globalAlpha = 1;
            const y = Math.floor(((t - T1) / T2) * 34), top = 34 - y;
            g.drawImage(a, 0, top, 34, y, IX, IY + top, 34, y); headY = IY + top;
          } else {
            if (it.toolbox) { const k = (Math.sin((t - T1 - T2) * 2.2) + 1) / 2; g.drawImage(outlined(32, 32, q => { P = it.pal || WHITE3; it.d(q, k); P = WHITE3; }), IX, IY); }
            else g.drawImage(a, IX, IY);
            if (!done) { done = true; SFX('printed'); stat.textContent = it.n + ': finished!'; }
            if (Math.floor(t * 3) % 2) { R(g, 12, 20, 2, 2, '#ffffff'); R(g, 50, 30, 2, 2, '#ffffff'); R(g, 44, 16, 1, 1, '#ffffff'); }
            R(g, 40, 56, 14, 2, '#7CFC9A');
          }
          if (headY !== null) {   // gantry + toolhead sweeping across the current layer
            const hx = 12 + Math.round((Math.sin(t * 14) + 1) * 18);
            R(g, 7, headY - 4, 50, 1, '#3a3d48'); box(g, hx, headY - 6, 6, 5, '#e8eaee'); R(g, hx + 2, headY - 1, 2, 1, '#ff7043');
            const pct = Math.min(99, Math.floor(t / (T1 + T2) * 100)); stat.textContent = 'Printing ' + it.n + '... ' + pct + '%';
            R(g, 10, 56, Math.round(pct * 0.44), 2, '#7CFC9A');
          }
          raf = requestAnimationFrame(frame);
        };
        cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
      },
      stop: () => cancelAnimationFrame(raf)
    };
    return api;
  })();

  // ---------- Knickknack shelf: a gallery of pixel art, nothing else ----------
  const shelf = (() => {
    const rows = (c, x0, y0, spec) => spec.forEach(([y, x, w, col]) => R(c, x0 + x, y0 + y, w, 1, col));
    const items = [
      { n: 'Lava lamp', f: 'Orange blobs, rising forever.', d(c) {
          R(c, 13, 2, 6, 4, '#3a3a48'); R(c, 14, 2, 4, 1, '#5a5e6c');
          for (let y = 6; y < 22; y++) { const w = 6 + Math.round((y - 6) * 0.55); R(c, 16 - w / 2, y, w, 1, y % 5 ? '#ff7043' : '#ff8a65'); }
          [[14, 9, 3, 3], [17, 13, 3, 4], [13, 17, 4, 3], [16, 19, 3, 2]].forEach(([x, y, w, h]) => R(c, x, y, w, h, '#ffd54f'));
          R(c, 12, 22, 8, 1, '#5a5e6c');
          for (let y = 23; y < 30; y++) { const w = 8 + (y - 23) * 1.2; R(c, 16 - w / 2, y, w, 1, '#3a3a48'); } R(c, 9, 29, 14, 1, '#24242c'); } },
      { n: 'Ronaldinho Brazil cup', f: 'Happy Meal cup in Brazil colors.', d(c) {
          R(c, 18, 0, 2, 6, '#e53935'); R(c, 8, 5, 16, 3, '#e53935'); R(c, 9, 5, 14, 1, '#ff6f61');
          for (let y = 8; y < 30; y++) { const w = 15 - Math.round((y - 8) * 0.2); R(c, 16 - w / 2, y, w, 1, '#ffd54f'); }
          R(c, 9, 14, 14, 7, '#2e9e4f'); for (let y = 0; y < 5; y++) R(c, 16 - (5 - Math.abs(2 - y) * 2) / 2 - 1, 15 + y, 5 - Math.abs(2 - y) * 2 + 2, 1, '#ffd54f');
          R(c, 14, 16, 4, 3, '#1e5bb8'); R(c, 10, 9, 1, 18, '#fff3a0'); R(c, 11, 25, 10, 2, '#e53935'); } },
      { n: 'BTS McDonald\'s figures', f: 'From the BTS Meal.', d(c) {
          [[3, '#9b59d0'], [12, '#ffffff'], [21, '#1d1a26']].forEach(([x, top], i) => {
            R(c, x, 6 + (i % 2) * 2, 8, 3, '#1d1a26'); R(c, x, 9 + (i % 2) * 2, 8, 6, '#f6c9a0'); R(c, x + 2, 11 + (i % 2) * 2, 1, 2, OUT); R(c, x + 5, 11 + (i % 2) * 2, 1, 2, OUT);
            R(c, x + 1, 15 + (i % 2) * 2, 6, 7, top); R(c, x + 1, 15 + (i % 2) * 2, 6, 1, '#d0b0e8'); R(c, x + 1, 22 + (i % 2) * 2, 2, 4, '#2a2733'); R(c, x + 5, 22 + (i % 2) * 2, 2, 4, '#2a2733'); });
          R(c, 2, 28, 28, 2, '#9b59d0'); R(c, 15, 1, 2, 2, '#e05fa8'); R(c, 14, 2, 4, 1, '#e05fa8'); } },
      { n: 'Notebook & crayon', f: 'Green notebook, giant crayon.', d(c) {   // green notebook, red spiral across the top, red chair on the cover
          R(c, 3, 8, 18, 21, '#3fbf5f'); R(c, 3, 27, 18, 2, '#2a8a43'); R(c, 19, 8, 2, 21, '#2a8a43');
          for (let x = 5; x < 19; x += 3) { R(c, x, 5, 2, 5, '#e53935'); R(c, x, 5, 2, 1, '#ff8a80'); }
          R(c, 8, 11, 8, 7, '#d32f2f'); R(c, 9, 12, 6, 1, '#ef5350'); R(c, 6, 14, 2, 7, '#c62828'); R(c, 16, 14, 2, 7, '#c62828'); R(c, 8, 17, 8, 3, '#ef5350'); R(c, 6, 21, 2, 3, '#8e1b1b'); R(c, 16, 21, 2, 3, '#8e1b1b');   // armchair
          for (let i = 0; i < 16; i++) R(c, 18 + Math.round(i * 0.5), 28 - i * 1.5, 5, 2, i < 3 || i > 11 ? '#1e6fd9' : '#2e9e4f');
          R(c, 27, 3, 2, 3, '#0d47a1'); } },
      { n: 'Akali chibi', f: 'League of Legends figure.', d(c) {   // chibi ninja: high ponytail, face mask, teal outfit, curved blade
          R(c, 9, 4, 14, 5, '#1d1a26'); R(c, 20, 1, 4, 5, '#1d1a26'); R(c, 23, 4, 3, 7, '#1d1a26');
          R(c, 8, 7, 16, 10, '#f6c9a0'); R(c, 8, 7, 16, 2, '#1d1a26'); R(c, 8, 7, 2, 6, '#1d1a26');
          R(c, 12, 10, 2, 2, OUT); R(c, 18, 10, 2, 2, OUT); R(c, 12, 10, 1, 1, '#4dd0c4'); R(c, 18, 10, 1, 1, '#4dd0c4');
          R(c, 10, 13, 12, 4, '#2a2733'); R(c, 11, 13, 10, 1, '#3d3a48');
          R(c, 11, 17, 10, 7, '#1f8a80'); R(c, 11, 19, 10, 1, '#e53935'); R(c, 9, 18, 2, 5, '#f6c9a0'); R(c, 21, 18, 2, 5, '#f6c9a0');
          for (let i = 0; i < 6; i++) R(c, 4 + i, 14 + Math.round(Math.abs(i - 3) * 0.8), 2, 1, '#cfd8dc'); R(c, 8, 17, 2, 4, '#6a3d2a');
          R(c, 12, 24, 3, 3, '#2a2733'); R(c, 17, 24, 3, 3, '#2a2733'); R(c, 6, 27, 20, 3, '#3a3a48'); R(c, 6, 27, 20, 1, '#5a5e6c'); } },
      { n: 'Pink cassette player', f: 'A pink Walkman.', d(c) {
          R(c, 4, 6, 24, 20, '#f48fb1'); R(c, 4, 6, 24, 2, '#f8bbd0'); R(c, 4, 24, 24, 2, '#c2185b');
          R(c, 7, 10, 18, 9, '#3a3a48'); R(c, 8, 11, 16, 7, '#5a4a5c'); [[10, 13], [19, 13]].forEach(([x, y]) => { R(c, x, y, 3, 3, '#f8bbd0'); R(c, x + 1, y + 1, 1, 1, OUT); }); R(c, 13, 14, 6, 1, '#8d6e63');
          [8, 13, 18, 23].forEach(x => R(c, x, 21, 3, 2, '#c2185b')); R(c, 6, 3, 20, 2, OUT); R(c, 4, 1, 3, 6, OUT); R(c, 25, 1, 3, 6, OUT); } }
    ];
    const art = it => it._a || (it._a = outlined(32, 32, g => it.d(g)));
    items.forEach(it => it.art = () => art(it));
    // Shown inside the game screen like a card pack, so the controls stay put. Same cards as the printer menu.
    const el = document.getElementById('shelfv');
    let sel = 0;
    const api = { open: false, items,
      start() {
        api.open = true; modalOpen = true; held = null; keysDown.length = 0; SFX('menu'); sel = 0;
        el.innerHTML = `<div class="pgrid">${items.map((it, i) => `<div class="kcard pcard${i === sel ? ' sel' : ''}" data-i="${i}" title="${esc(it.f)}"><canvas width="34" height="34"></canvas><span>${esc(it.n)}</span></div>`).join('')}</div>
          <p class="pk-hint">B to close</p><button type="button" class="pk-x" aria-label="Close">✕</button>`;
        el.querySelectorAll('.pcard canvas').forEach((cv, i) => cv.getContext('2d').drawImage(art(items[i]), 0, 0));
        el.querySelectorAll('.pcard').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); sel = +b.dataset.i; api.paint(); }));
        el.querySelector('.pk-x').addEventListener('click', e => { e.stopPropagation(); api.close(); });
        el.hidden = false;
      },
      paint() { el.querySelectorAll('.pcard').forEach((b, i) => b.classList.toggle('sel', i === sel)); },
      move(dx, dy) {
        const cols = 4, n = items.length; let c = sel % cols + dx, r = Math.floor(sel / cols) + dy;
        const rows = Math.ceil(n / cols); r = (r + rows) % rows; c = (c + cols) % cols; let k = r * cols + c; if (k >= n) k = dx ? (dx > 0 ? r * cols : n - 1) : c % (n - cols);
        sel = k; SFX('tick'); api.paint();
      },
      close() { if (!api.open) return; SFX('close'); api.open = false; modalOpen = false; el.hidden = true; el.innerHTML = ''; }
    };
    el.addEventListener('click', e => { if (!e.target.closest('.pcard')) api.close(); });
    return api;
  })();

  // ---------- Loop ----------
  let modalOpen = false, last = performance.now(), cam = { x: 0, y: 0 }, bubbleT = 4;
  function update(dt) {
    turnT = Math.max(0, turnT - dt); bumpT = Math.max(0, bumpT - dt);
    if (dlg.hidden && komi.dir !== 'up') komi.dir = 'up';   // back to the computer
    for (const a of [hero, komi]) if (a.t < 1) {
      a.t = Math.min(1, a.t + dt / a.dur);
      a.px = a.fx + (a.x - a.fx) * a.t; a.py = a.fy + (a.y - a.fy) * a.t;
      if (a.t >= 1) { a.px = a.x; a.py = a.y; }
    }
    if (modalOpen && !modal.hidden && !navItems().length) {   // timeline etc: hold up/down to keep scrolling
      const dy = mKeys.length ? DV[mKeys[mKeys.length - 1]][1] : held ? held.dy : 0;
      if (dy) { if (holdY == null || Math.abs(holdY - sheet.scrollTop) > 2) holdY = sheet.scrollTop; holdY = Math.min(sheetMax(), Math.max(0, holdY + dy * 410 * dt)); sheet.scrollTop = holdY; } else holdY = null;   // keep the fraction between frames so it glides instead of stuttering
    }
    updateOre(dt);
    if (warpT > 0) { const was = warpT; warpT = Math.max(0, warpT - dt); if (was > 0.45 && warpT <= 0.45 && warpTo) arrive(); }
    let want = null;
    if (!talking() && !modalOpen && warpT <= 0) {
      if (keysDown.length) {
        const [kx, ky] = DV[keysDown[keysDown.length - 1]];
        want = { dx: kx, dy: ky };
      } else want = held;
    }
    if (sleepT > 0) { sleepT -= dt; if (sleepT <= 0 || want) endSleep(); }
    else if (wakeHold) { if (!want) wakeHold = false; }   // the press that woke you doesn't also walk
    else if (want) tryStep(want); else if (!moving(hero)) lastDir = null;
    bubbleT -= dt; heartT = Math.max(0, heartT - dt); if (bubbleT < -1.6) bubbleT = 5 + Math.random() * 5;
  }
  // Walking alternates a step pose with standing; sprinting stays in stride the whole way.
  function frameOf(a) { if (a.t >= 1) return 0; if (a.run) return a.t < 0.5 ? a.step : 3 - a.step; return a.t < 0.5 ? a.step : 0; }
  const dust = [];
  function puff(a) {
    const [dx, dy] = DV[a.dir];
    dust.push({ x: a.fx * T + 8 - dx * 4 + (Math.random() * 4 - 2), y: a.fy * T + 15 - dy * 2, life: 0.35 });
  }
  // ---------- The monitor: a tiny livestream (generic streamer + "SWARM IT!" caption, chat scrolling up) ----------
  // Drawn at 4x the room's pixel density on its own canvas, laid exactly over the monitor glass, so the caption can be read.
  const SK = 4, SW = 34 * SK, SH = 10 * SK;
  const streamCv = document.createElement('canvas'); streamCv.width = SW; streamCv.height = SH;
  const sg = streamCv.getContext('2d'); sg.imageSmoothingEnabled = false;
  const streamEl = document.createElement('canvas'); streamEl.width = SW; streamEl.height = SH; streamEl.className = 'stream';
  streamEl.setAttribute('aria-hidden', 'true'); stage.appendChild(streamEl);
  const seg = streamEl.getContext('2d'); seg.imageSmoothingEnabled = false;
  const GLYPH = { S: ['111', '100', '111', '001', '111'], W: ['10001', '10001', '10101', '10101', '01010'], A: ['010', '101', '111', '101', '101'],
    R: ['110', '101', '110', '101', '101'], M: ['10001', '11011', '10101', '10001', '10001'], I: ['111', '010', '010', '010', '111'], T: ['111', '010', '010', '010', '010'], '!': ['1', '1', '1', '0', '1'], ' ': ['00'] };
  function pixText(g, str, x, y, k, col, edge) {
    const put = (ox, oy, colr) => { let cx = x + ox; for (const ch of str) { const gl = GLYPH[ch]; gl.forEach((row, ry) => [...row].forEach((b, rx) => { if (b === '1') R(g, cx + rx * k, y + oy + ry * k, k, k, colr); })); cx += (gl[0].length + 1) * k; } };
    if (edge) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) put(dx, dy, edge);
    put(0, 0, col);
  }
  let streamDrawn = -1;
  function paintStream(t) {
    const fr = Math.floor(t * 12); if (fr === streamDrawn) return; streamDrawn = fr;
    const g = sg, VWd = 100;
    // the streamer's room: pale wall, a door, a framed binder page of trading cards, a dresser
    R(g, 0, 0, VWd, SH, '#c9d2d8'); R(g, 62, 0, 22, 26, '#e4e8ea'); R(g, 62, 0, 1, 26, '#b4bcc2'); R(g, 72, 0, 1, 26, '#c3cacf');
    R(g, 84, 0, 16, SH, '#2c2f36'); R(g, 86, 22, 12, 8, '#4a4e57'); R(g, 0, 32, VWd, 8, '#d9d4c8');
    R(g, 6, 7, 20, 22, '#1b1b20'); R(g, 7, 8, 18, 20, '#f4f1e6');
    const cc = ['#e57373', '#64b5f6', '#81c784', '#ffd54f', '#ba68c8', '#4db6ac'];
    for (let yy = 0; yy < 6; yy++) for (let xx = 0; xx < 5; xx++) R(g, 8 + xx * 3.4, 9 + yy * 3, 3, 2, cc[(xx * 7 + yy * 3) % 6]);
    R(g, 3, 24, 22, 16, '#22242b');   // gaming chair back
    // a generic streamer: shaggy two-tone blond hair, dark headset with a red cup, white tee, leaning toward the mic
    const bob = Math.round(Math.sin(t * 2.2) * 1);
    const hx = 38, hy = 9 + bob;
    R(g, hx - 6, hy + 16, 36, 16, '#f3f3f0'); R(g, hx - 6, hy + 16, 36, 2, '#dcdcd6');                     // shoulders
    R(g, hx + 4, hy + 4, 18, 16, '#f0c8a8'); R(g, hx + 4, hy + 17, 18, 3, '#e2b090');                       // face
    R(g, hx + 8, hy + 10, 4, 1, '#3a2a22'); R(g, hx + 15, hy + 10, 4, 1, '#3a2a22'); R(g, hx + 11, hy + 15, 5, 1, '#9a5a4a');
    R(g, hx, hy - 2, 26, 9, '#d8c27a'); R(g, hx - 2, hy + 2, 6, 14, '#d8c27a'); R(g, hx + 22, hy + 3, 6, 10, '#cdb46a');   // hair
    R(g, hx + 2, hy - 2, 10, 3, '#7a6448'); R(g, hx + 14, hy - 1, 8, 2, '#8a744f'); R(g, hx + 4, hy + 4, 3, 5, '#e8d696'); R(g, hx + 17, hy + 4, 4, 4, '#e8d696');
    R(g, hx + 3, hy - 5, 22, 3, '#2a2a30'); R(g, hx, hy - 3, 4, 3, '#2a2a30'); R(g, hx - 3, hy + 3, 5, 8, '#c62828'); R(g, hx - 2, hy + 4, 3, 6, '#2a2a30');   // headset
    R(g, hx + 21, hy + 18, 2, 10, '#1b1b20'); R(g, hx + 18, hy + 14, 6, 5, '#30333b');                    // mic on an arm
    // caption
    R(g, 0, 0, 13, 5, 'rgba(0,0,0,.45)'); R(g, 1, 1, 3, 3, (fr >> 3) % 2 ? '#ff3b3b' : '#a01818'); R(g, 5, 2, 7, 1, '#ffffff');   // LIVE badge
    pixText(g, 'SWARM IT!', 24, 28, 2, '#ffe14d', '#1a1420');
    // chat, scrolling up: colored names, gray messages, the odd emote
    R(g, VWd, 0, SW - VWd, SH, '#18181b'); R(g, VWd, 0, 1, SH, '#2f2f35');
    const names = ['#ff4f9a', '#4fc3ff', '#9cff57', '#ffb74d', '#b388ff', '#ff6e6e', '#64ffda'];
    const lh = 5, off = (t * 9) % lh, first = Math.floor(t * 9 / lh), base = SH - 6 - lh;   // newest message enters at the bottom and pushes the rest up
    for (let i = 0; i < 10; i++) {
      const n = first - i, y = Math.round(base - i * lh + (lh - off)); if (y > SH - 6 || y < -lh) continue;
      const nw = 5 + (n * 7) % 6, mw = 4 + (n * 13) % 16;
      R(g, VWd + 3, y, nw, 2, names[n % names.length]);
      if (n % 5 === 2) { R(g, VWd + 4 + nw, y - 1, 4, 4, '#ffd54f'); R(g, VWd + 5 + nw, y, 1, 1, '#3a2a22'); R(g, VWd + 7 + nw, y, 1, 1, '#3a2a22'); }
      else R(g, VWd + 4 + nw, y, Math.min(mw, SW - VWd - nw - 6), 2, '#c8c8d0');
    }
    R(g, VWd + 1, SH - 5, SW - VWd - 2, 5, '#26262c'); R(g, VWd + 3, SH - 3, 12, 1, '#55555e');           // the chat box
    seg.clearRect(0, 0, SW, SH); seg.drawImage(streamCv, 0, 0);
  }
  let streamPos = '';
  function placeStream() {
    const show = scene === 'room' && warpT <= 0 && !gameEl.hidden;
    const comp = objects.find(o => o.id === 'computer'), s = cv.offsetWidth / VW;
    const key = show ? [cv.offsetLeft, cv.offsetTop, s].join(',') : 'off'; if (key === streamPos) return; streamPos = key;
    streamEl.hidden = !show; if (!show) return;
    const X = (comp.ox ?? comp.x) * T, Y = comp.y * T + 5;
    Object.assign(streamEl.style, { left: cv.offsetLeft + (X - 9) * s + 'px', top: cv.offsetTop + (Y - 20) * s + 'px', width: 34 * s + 'px', height: 10 * s + 'px' });
  }
  function draw(t) {
    const hx = hero.px * T + 8, hy = hero.py * T + 8;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    R(ctx, 0, 0, VW, VH, '#0f0c14');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(scene === 'out' ? bgOut : bg, 0, 0);
    const list = [];
    if (scene === 'room') for (const o of objects) list.push({ z: (o.y + o.h) * T - (o.wall || o.behind ? 100 : 0), f: () => o.draw(ctx, t) });
    if (scene === 'out') { list.push({ z: -1, f: () => drawParty(ctx, t) }); list.push({ z: 5 * T, f: () => drawDancer(ctx, t) }); }
    if (sleepT > 0) {
      const bed = objects.find(o => o.id === 'bed'), bx = bed.x * T - 4, by = bed.y * T - 8;
      list.push({ z: (bed.y + bed.h) * T + 0.2, f: () => {
        const spr = sprites['hero-down-0'];
        ctx.save(); ctx.translate(bx + 9, by + 4 + spr.width); ctx.rotate(-Math.PI / 2); ctx.drawImage(spr, 0, 0, spr.width, 12); ctx.restore();   // head on the pillow
        R(ctx, bx + 20, by + 1, bed.w * T - 22, 30, '#3d6ec4'); R(ctx, bx + 20, by + 1, 2, 30, '#7fa6ec');                                    // blanket pulled up
        const k = performance.now() / 1000;
        for (let i = 0; i < 3; i++) { const p = (k * 0.6 + i / 3) % 1, zx = bx + 14 + p * 10 + i * 2, zy = by - 2 - p * 16; ctx.globalAlpha = 1 - p;
          R(ctx, zx, zy, 4, 1, OUT); R(ctx, zx + 2, zy + 1, 1, 1, OUT); R(ctx, zx + 1, zy + 2, 1, 1, OUT); R(ctx, zx, zy + 3, 4, 1, OUT); ctx.globalAlpha = 1; }
        // dream bubble: a blonde guy losing it over a bobbing chicken: "CHEETO!"
        const dx = bx + 24, dy = 4, f = Math.floor(k * 5) % 2;
        box(ctx, bx + 17, by + 2, 3, 3, '#ffffff'); box(ctx, bx + 20, dy + 32, 5, 4, '#ffffff');
        box(ctx, dx, dy, 50, 33, '#ffffff'); R(ctx, dx + 2, dy + 2, 46, 29, f ? '#fff3c4' : '#ffe9a8');
        { const px = dx + 4, py = dy + 4;                                                   // generic blonde guy, mouth open, hands up
          R(ctx, px + 1, py, 8, 3, '#ffd54f'); R(ctx, px, py + 1, 2, 4, '#ffd54f'); R(ctx, px + 8, py + 1, 2, 4, '#ffd54f');
          R(ctx, px + 2, py + 3, 6, 6, '#f4c08e'); R(ctx, px + 3, py + 4, 1, 1, OUT); R(ctx, px + 6, py + 4, 1, 1, OUT);
          R(ctx, px + 4, py + 6, 2, 2 + f, '#7a1f1f');
          R(ctx, px + 2, py + 9, 6, 6, '#3a3d4c');
          R(ctx, px, py + 4 - f, 2, 6, '#f4c08e'); R(ctx, px + 8, py + 4 - f, 2, 6, '#f4c08e'); }
        const cx = dx + 24, cy = dy + 6 + f;
        R(ctx, cx + 5, cy, 3, 2, '#e53935');                                                // comb
        box(ctx, cx + 3, cy + 1, 7, 7, '#ffffff'); R(ctx, cx + 7, cy + 3, 1, 1, OUT);        // head + eye
        R(ctx, cx + 10, cy + 4, 3, 2, '#ff9800'); R(ctx, cx + 8, cy + 7, 2, 2, '#e53935');    // beak + wattle
        box(ctx, cx, cy + 7, 11, 8, '#ffffff');                                             // body
        if (f) R(ctx, cx - 3, cy + 5, 4, 3, '#ffffff'); else R(ctx, cx + 2, cy + 9, 5, 3, '#eeeeee');   // wing flap
        R(ctx, cx + 3, cy + 15, 1, 3 - f, '#ff9800'); R(ctx, cx + 7, cy + 15, 1, 2 + f, '#ff9800');
        ctx.font = '6px "Press Start 2P", monospace'; ctx.textBaseline = 'top'; ctx.fillStyle = f ? '#e53935' : '#ff6f00';
        ctx.fillText('CHEETO!', dx + 4, dy + 25);
      } });
    }
    for (const a of scene === 'room' ? [komi, hero] : [hero]) if (!(a === hero && sleepT > 0)) list.push({ z: a.py * T + T + (a === hero ? 0.5 : 0), f: () => {
      const spr = sprites[`${a.name}-${a.dir}-${frameOf(a)}`], oy = a.oy || 0, x = Math.round(a.px * T), y = Math.round(a.py * T) + T + 1 - spr.height + oy;
      ctx.fillStyle = 'rgba(26,20,32,.28)'; ctx.fillRect(Math.round(a.px * T) + 3, Math.round(a.py * T) + 14 + oy, 10, 2); ctx.fillRect(Math.round(a.px * T) + 4, Math.round(a.py * T) + 13 + oy, 8, 4);
      const lean = a.run && moving(a) ? DV[a.dir][0] : 0, hop = a.run && moving(a) && a.t > 0.25 && a.t < 0.75 ? -1 : 0;
      ctx.drawImage(spr, x + lean, y + hop);
      if (a === komi && heartT > 0) {
        const hx2 = x + 11, hy2 = y - 4 - Math.round((1.2 - heartT) * 4);
        R(ctx, hx2, hy2, 2, 1, OUT); R(ctx, hx2 + 3, hy2, 2, 1, OUT); R(ctx, hx2 - 1, hy2 + 1, 7, 2, OUT); R(ctx, hx2, hy2 + 3, 5, 1, OUT); R(ctx, hx2 + 1, hy2 + 4, 3, 1, OUT); R(ctx, hx2 + 2, hy2 + 5, 1, 1, OUT);
        R(ctx, hx2, hy2 + 1, 2, 2, '#ff5a7a'); R(ctx, hx2 + 3, hy2 + 1, 2, 2, '#ff5a7a'); R(ctx, hx2 + 1, hy2 + 3, 3, 1, '#ff5a7a'); R(ctx, hx2 + 2, hy2 + 2, 1, 2, '#ff5a7a');
      } else if (a === komi && bubbleT < 0) {
        const bx = x + 10, by = y - 5; box(ctx, bx, by, 13, 9, '#ffffff'); R(ctx, bx + 3, by + 4, 1, 1, OUT); R(ctx, bx + 6, by + 4, 1, 1, OUT); R(ctx, bx + 9, by + 4, 1, 1, OUT); R(ctx, bx + 2, by + 8, 2, 2, '#ffffff');
      }
    } });
    for (let i = dust.length - 1; i >= 0; i--) {
      const d = dust[i]; d.life -= 1 / 60; if (d.life <= 0) { dust.splice(i, 1); continue; }
      const r = d.life > 0.2 ? 2 : 1; ctx.fillStyle = `rgba(240,232,220,${Math.min(1, d.life * 3)})`;
      ctx.fillRect(Math.round(d.x - r), Math.round(d.y - r - (0.35 - d.life) * 8), r * 2, r * 2);
    }
    list.sort((a, b) => a.z - b.z).forEach(i => i.f());
    if (warpT > 0) {   // flash, flash, then fade to white and back in on the other side
      const e = 0.9 - warpT, a = e < 0.08 ? e / 0.08 : e < 0.16 ? 1 - (e - 0.08) / 0.08 : e < 0.45 ? (e - 0.16) / 0.29 : 1 - (e - 0.45) / 0.45;
      ctx.fillStyle = `rgba(255,255,255,${Math.max(0, Math.min(1, a))})`; ctx.fillRect(0, 0, VW, VH);
    }
  }
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt); draw(now / 1000); placeStream(); frame3d(now / 1000, dt);
    requestAnimationFrame(loop);
  }

  function fit() {
    const padOn = !padEl.hidden, land = padOn && innerWidth > innerHeight;
    document.body.classList.toggle('pad-land', land);
    document.body.classList.toggle('pad-port', padOn && !land);
    const g = gameEl.getBoundingClientRect();
    let s;
    if (padOn && !land) {
      const st = stage.getBoundingClientRect();
      s = Math.min(st.width / (VW - 2 * T + 6), (st.height - 8) / VH);   // fill the width; the dark side walls crop off
    } else if (land) {
      s = Math.min((g.width - 2 * 190) / VW, (g.height - 56) / VH);
    } else {
      s = Math.min((g.width - 24) / VW, (g.height - 64) / VH);
      if (s >= 2) s = Math.floor(s);
    }
    s = Math.max(1, s);
    cv.style.width = Math.round(VW * s) + 'px'; cv.style.height = Math.round(VH * s) + 'px';
    stage.style.setProperty('--s', s);
    placeModal();
  }
  // With the on-screen controls showing, every pop-up lives inside the game screen (like the card packs),
  // so the D-pad, A, B and Start never get covered.
  function placeModal() {
    const m = document.getElementById('modal'), padOn = !padEl.hidden;
    document.body.classList.toggle('pad-on', padOn);
    if (!padOn) { m.style.cssText = ''; return; }
    const r = stage.getBoundingClientRect();
    m.style.cssText = `inset:auto;top:${r.top}px;left:${r.left}px;width:${r.width}px;height:${r.height}px`;
  }
  addEventListener('resize', fit);

  // ---------- Pop-ups ----------
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const views = {
    menu: () => ({
      kicker: 'START', title: 'Menu',
      body: '<div class="menu">' + [['computer', 'Projects'], ['resume', 'Link Tree'], ['cart', 'Achievements'], ['tcg', 'Open a card pack'], ['camera', 'Videos'], ['closet', 'Designs'], ['music', 'Music on / off']]
        .map(([id, label]) => `<button type="button" data-go="${id}">${label}</button>`).join('') + '</div>'
    }),
    computer: () => ({
      kicker: 'COMPUTER', title: "Things I've built",
      body: '<div class="list">' + S.projects.map(p =>
        `<a class="item" href="${esc(p.url)}" target="_blank" rel="noopener"><span class="meta">GITHUB</span><h3>${esc(p.name)}</h3><p>${esc(p.text)}</p></a>`).join('') + '</div>'
    }),
    camera: () => {   // a pixel-art take on the INWOAH channel page; videos come from the playlist in content.js
      const ch = S.channel || { name: 'INWOAH', handle: '@inwoah' }, vids = S.videos || [];
      const watch = v => `https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}${ch.playlist ? '&list=' + encodeURIComponent(ch.playlist) : ''}`;
      return { kicker: 'CAMERA', title: 'Channel',
        body: `<div class="yt"><canvas class="yt-banner" width="120" height="20"></canvas>
          <div class="yt-head"><img class="yt-av" alt="" src="${artOf('hero', sprArt('hero'))}"><div class="yt-id"><b>${esc(ch.name)}</b><span>${esc(ch.handle)} · ${vids.length} videos</span></div>
          <a class="yt-sub" href="${esc(S.links.youtube || 'https://www.youtube.com/@inwoah')}?sub_confirmation=1" target="_blank" rel="noopener">Subscribe</a></div>
          <div class="yt-tabs"><span>Home</span><span class="on">Videos</span><span>Playlists</span></div>
          <div class="yt-grid">${vids.map((v, i) => `<a class="yt-vid"${i === 0 ? ' data-first' : ''} href="${esc(watch(v))}" target="_blank" rel="noopener"><canvas class="yt-th" width="48" height="27" data-id="${esc(v.id)}"></canvas><span>${esc(v.title)}</span></a>`).join('')}</div></div>` };
    },

    closet: () => ({
      kicker: 'CLOSET', title: "What I've designed",
      body: S.designs.length
        ? S.designs.map(d => `<div class="dz"><h3>${esc(d.name)}</h3>${d.text ? `<p>${esc(d.text)}</p>` : ''}<div class="dz-grid">${(d.images || []).map((src, i) =>
            `<a class="dz-ph"${i ? '' : ' data-first'} href="${esc(src)}" target="_blank" rel="noopener"><img src="${esc(src)}" alt="${esc(d.name)} photo ${i + 1}" loading="lazy"></a>`).join('')}</div></div>`).join('')
        : '<p class="empty">Brand designs coming soon.</p>'
    }),
    resume: () => ({   // a pixel link tree pinned to the wall
      kicker: 'LINK TREE', title: S.name,
      body: `<div class="ltree"><img class="lt-av" alt="" src="${artOf('hero', sprArt('hero'))}"><p class="lt-role">${esc(S.title)}</p>
        <div class="lt-links">${[['doc', 'Resume', S.links.resume, 1], ['pen', 'Blog', S.links.blog || '/blog/'], ['mail', 'Email', 'mailto:' + S.email], ['in', 'LinkedIn', S.links.linkedin, 1], ['gh', 'GitHub', S.links.github, 1], ['yt', 'YouTube', S.links.youtube, 1]]
          .map(([ic, label, href, ext], i) => `<a class="lt-btn"${i ? '' : ' data-first'} href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ''}><img alt="" src="${ltIcon(ic)}"><span>${label}</span></a>`).join('')}</div></div>`
    }),
    cart: () => ({
      kicker: 'ACHIEVEMENTS', title: 'Timeline',
      body: '<p class="legend"><span><i style="background:#2f5fd0"></i>Education</span><span><i style="background:#2a2733"></i>Work</span><span><i style="background:#d62d20"></i>Certification</span></p><ol class="timeline">' +
        S.achievements.map((a, i) => `<li class="tl ${i % 2 ? 'right' : 'left'} ${esc(a.kind)}"><span class="tl-dot" aria-hidden="true"></span><div class="tl-card"><span class="tl-year">${esc(a.year)}</span><h3>${esc(a.name)}</h3><p>${esc(a.text)}</p></div></li>`).join('') + '</ol>'
    })
  };

  const modal = document.getElementById('modal');
  const sheet = modal.querySelector('.sheet');
  // Timeline entries slide in from their side as they scroll into view.
  function revealTimeline(root, scroller) {
    const items = root.querySelectorAll('.tl');
    if (!items.length) return;
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) { items.forEach(el => el.classList.add('in')); return; }
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { root: scroller, threshold: 0.15 });
    items.forEach(el => io.observe(el));
  }
  let lastFocus = null;
  function open(id) {
    if (id === 'tcg') { pack.start(); return; }
    if (id === 'shelf') { shelf.start(); return; }
    if (id === 'walkman') {
      if (song.info) { song.toggle(); caption(song.playing ? 'Now playing: ' + song.label() + '.' : 'Music off.'); return; }
      if (dock.url) { dock.toggle(); caption(dock.open ? 'Headphones on. Press play.' : 'Music off.'); return; }
      music.toggle();
      caption(music.playing ? 'Now playing: ' + music.current() : 'Music off.');
      return;
    }
    if (id === 'printer') { printShop.start(); return; }
    const v = views[id] && views[id]();
    if (!v) return;
    if (id === 'menu') SFX('menu');
    document.getElementById('modalKicker').textContent = v.kicker;
    document.getElementById('modalTitle').textContent = v.title;
    document.getElementById('modalBody').innerHTML = v.body;
    revealTimeline(document.getElementById('modalBody'), sheet);
    if (id === 'camera') paintChannel(document.getElementById('modalBody'));
    document.getElementById('modalBody').querySelectorAll('a, button').forEach(e => e.setAttribute('data-nav', ''));
    lastFocus = document.activeElement;
    placeModal();
    modal.hidden = false; modalOpen = true; held = null; keysDown.length = 0;
    document.getElementById('modalClose').focus({ preventScroll: true });
    sheet.scrollTo(0, 0); unshift();   // always start at the top-left, never scrolled sideways
    navInit();
  }
  // ---------- D-pad navigation inside pop-ups: highlight a button or video, A opens it, B closes ----------
  let navIdx = -1;
  const navItems = () => modal.hidden ? [] : [...document.getElementById('modalBody').querySelectorAll('[data-nav]')];
  function navPaint(scroll = true) {
    const items = navItems(); items.forEach((e, i) => e.classList.toggle('navsel', i === navIdx));
    const e = items[navIdx]; if (e && scroll) scrollToEl(e);
  }
  // Scroll only the pop-up itself, never past its top or bottom. (scrollIntoView could also shift the page behind it
  // on iPhone, which left a big blank gap above or below the list.)
  const sheetMax = () => Math.max(0, sheet.scrollHeight - sheet.clientHeight);
  function sheetTo(top, smooth = true) { sheet.scrollTo({ top: Math.min(sheetMax(), Math.max(0, top)), behavior: smooth ? 'smooth' : 'auto' }); unshift(); }
  function unshift() { for (let n = sheet.parentElement; n; n = n.parentElement) { if (n.scrollTop) n.scrollTop = 0; if (n.scrollLeft) n.scrollLeft = 0; } if (scrollY || scrollX) scrollTo(0, 0); }
  function scrollToEl(e) {
    const s = sheet.getBoundingClientRect(), r = e.getBoundingClientRect(), pad = 14;
    if (r.top < s.top + pad) sheetTo(sheet.scrollTop + r.top - s.top - pad);
    else if (r.bottom > s.bottom - pad) sheetTo(sheet.scrollTop + r.bottom - s.bottom + pad);
  }
  function navInit() { const items = navItems(), f = items.findIndex(e => e.hasAttribute('data-first')); navIdx = items.length ? Math.max(0, f) : -1; navPaint(false); }
  function navMove(dx, dy) {
    const items = navItems(); if (!items.length || navIdx < 0) return false;
    const c = items[navIdx].getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2;
    let best = -1, bestScore = Infinity;
    items.forEach((e, i) => { if (i === navIdx) return; const r = e.getBoundingClientRect(), vx = r.left + r.width / 2 - cx, vy = r.top + r.height / 2 - cy;
      const along = dx ? vx * dx : vy * dy, perp = dx ? Math.abs(vy) : Math.abs(vx); if (along <= 4) return;
      const score = along + perp * 2.5; if (score < bestScore) { bestScore = score; best = i; } });
    if (best < 0) { if (dy) sheetTo(dy < 0 ? 0 : sheetMax()); return true; }   // at the first or last item: just settle at that end
    navIdx = best; SFX('tick'); navPaint(); return true;
  }
  function navActivate() { const e = navItems()[navIdx]; if (!e) return false; e.click(); return true; }
  function paintChannel(root) {
    const bn = root.querySelector('.yt-banner'); if (bn) { const g = bn.getContext('2d');
      for (let y = 0; y < 20; y++) R(g, 0, y, 120, 1, `hsl(${215 - y * 2},70%,${28 + y * 1.6}%)`);
      for (let i = 0; i < 40; i++) R(g, (i * 37) % 120, (i * 13) % 12, 1, 1, '#ffffff');
      [[6, 14, 10], [18, 11, 13], [33, 15, 9], [44, 9, 16], [62, 13, 11], [75, 10, 14], [91, 14, 10], [103, 12, 17]].forEach(([x, h, w]) => R(g, x, 20 - h, w, h, '#16182a'));
      g.font = '8px "Press Start 2P", monospace'; g.fillStyle = '#ffffff'; g.textBaseline = 'top'; g.fillText((S.channel && S.channel.name) || 'INWOAH', 32, 4); }
    root.querySelectorAll('.yt-th').forEach(cv => {
      const g = cv.getContext('2d'); R(g, 0, 0, 48, 27, '#22222b'); R(g, 20, 9, 8, 9, '#e53935'); R(g, 23, 11, 1, 5, '#ffffff'); R(g, 24, 12, 1, 3, '#ffffff'); R(g, 25, 13, 1, 1, '#ffffff');
      const img = new Image(); img.onload = () => { g.imageSmoothingEnabled = true; g.drawImage(img, 0, 0, 48, 27); };   // shrink to 48x27, then show it big and blocky
      img.src = `https://i.ytimg.com/vi/${cv.dataset.id}/mqdefault.jpg`;
    });
  }
  function closeModal() {
    SFX('close');
    modal.hidden = true; modalOpen = false; mKeys.length = 0; navIdx = -1;
    document.getElementById('modalBody').innerHTML = '';
    if (lastFocus) lastFocus.focus();
  }
  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modalBody').addEventListener('click', e => {
    const b = e.target.closest('[data-go]'); if (!b) return;
    const id = b.dataset.go; closeModal();
    if (id === 'music') musicToggle();
    else if (id === 'classic') setClassic(true);
    else open(id);
  });

  // Swipe the card down to dismiss it, like an iPhone sheet.
  let sw = null;
  const swStart = (y, target) => { if (sheet.scrollTop <= 0 && !target.closest('iframe')) sw = { y0: y, dy: 0, t: performance.now() }; };
  const swMove = (y, e) => {
    if (!sw) return;
    sw.dy = Math.max(0, y - sw.y0);
    if (sw.dy > 0 && sheet.scrollTop <= 0) {
      if (e.cancelable) e.preventDefault();
      sheet.style.transition = 'none';
      sheet.style.transform = `translateY(${sw.dy}px)`;
      modal.style.background = `rgba(17,17,17,${0.55 * Math.max(0, 1 - sw.dy / 400)})`;
    }
  };
  const swEnd = () => {
    if (!sw) return;
    const fast = sw.dy / Math.max(1, performance.now() - sw.t) > 0.6;
    const go = sw.dy > 110 || (fast && sw.dy > 40);
    sheet.style.transition = 'transform .22s ease-out';
    if (go) {
      sheet.style.transform = 'translateY(110vh)';
      setTimeout(() => { closeModal(); sheet.style.transition = ''; sheet.style.transform = ''; modal.style.background = ''; }, 200);
    } else { sheet.style.transform = ''; modal.style.background = ''; }
    sw = null;
  };
  sheet.addEventListener('touchstart', e => swStart(e.touches[0].clientY, e.target), { passive: true });
  sheet.addEventListener('touchmove', e => swMove(e.touches[0].clientY, e), { passive: false });
  sheet.addEventListener('touchend', swEnd);
  sheet.addEventListener('touchcancel', swEnd);
  // Mouse drag on the handle does the same on desktop.
  const grab = sheet.querySelector('.grab');
  grab.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; grab.setPointerCapture(e.pointerId); swStart(e.clientY, e.target); });
  grab.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') swMove(e.clientY, e); });
  grab.addEventListener('pointerup', e => { if (e.pointerType === 'mouse') swEnd(); });
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

  // ---------- Music ----------
  let actx = null;
  function resumeAudio() { if (actx && actx.state === 'suspended') actx.resume(); }
  const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
  // Talking babble: one quick chirpy blip per syllable, pitch wobbling with the letters (synthesized, not sampled).
  function babble(text, pitch = 1) {
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); resumeAudio(); } catch (e) { return; }
    const a = actx, out = a.createGain(); out.gain.value = 0.16; out.connect(a.destination);
    const syl = text.replace(/[^a-z]/gi, '').match(/.{1,2}/g) || [], t0 = a.currentTime + 0.02;
    syl.slice(0, 26).forEach((sy, i) => {
      const v = /[aeiou]/i.test(sy), base = (v ? 620 : 520) * pitch * (1 + ((sy.charCodeAt(0) * 7) % 9 - 4) * 0.045), t = t0 + i * 0.072;
      for (const [mul, type, vol] of [[1, 'triangle', 0.9], [2.6, 'sine', 0.25]]) {
        const o = a.createOscillator(), g = a.createGain(); o.type = type;
        o.frequency.setValueAtTime(base * mul * 1.15, t); o.frequency.exponentialRampToValueAtTime(base * mul * 0.85, t + 0.06);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
        o.connect(g).connect(out); o.start(t); o.stop(t + 0.07);
      }
    });
  }

  // ---------- Sound effects (synthesized, so every thing in the room gets its own) ----------
  const SFX = (() => {
    let out = null, noiseBuf = null;
    const ctx = () => {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)(); resumeAudio();
      if (!out) { out = actx.createGain(); out.gain.value = 0.22; out.connect(actx.destination); }
      return actx;
    };
    const tone = (f, at, dur, type = 'square', vol = 0.5, f2) => {
      const a = ctx(), t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
    };
    const noise = (at, dur, vol = 0.4, freq = 2000, q = 1, f2) => {
      const a = ctx();
      if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const t = a.currentTime + at, src = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain();
      src.buffer = noiseBuf; bp.type = 'bandpass'; bp.frequency.setValueAtTime(freq, t); if (f2) bp.frequency.exponentialRampToValueAtTime(f2, t + dur); bp.Q.value = q;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(bp).connect(g).connect(out); src.start(t); src.stop(t + dur + 0.02);
    };
    const N = NOTE;
    const lib = {
      computer: () => { tone(N(72), 0, 0.09); tone(N(79), 0.08, 0.09); tone(N(84), 0.16, 0.22, 'square', 0.4); noise(0, 0.35, 0.08, 300, 0.7); },   // boot chime + fan hum
      camera: () => { noise(0, 0.03, 0.7, 4000, 2); tone(1800, 0, 0.02, 'square', 0.3); noise(0.07, 0.05, 0.6, 2500, 2); tone(N(96), 0.14, 0.08, 'sine', 0.25); },   // shutter + beep
      closet: () => { tone(110, 0, 0.35, 'sawtooth', 0.18, 150); noise(0, 0.3, 0.15, 600, 3, 900); tone(N(60), 0.32, 0.12, 'triangle', 0.4); },   // door creak + thunk
      resume: () => { noise(0, 0.12, 0.35, 5000, 0.8, 2500); noise(0.1, 0.1, 0.25, 4000, 0.8, 6000); },   // paper rustle
      cart: () => { [84, 88, 91].forEach((n, i) => tone(N(n), i * 0.06, 0.5, 'triangle', 0.45)); },   // badge ding
      walkman: () => { noise(0, 0.04, 0.6, 900, 2); tone(90, 0, 0.06, 'square', 0.4); tone(N(64), 0.08, 0.1, 'square', 0.25, N(76)); },   // cassette clunk
      tcg: () => { for (let i = 0; i < 6; i++) noise(i * 0.045, 0.04, 0.35, 2500 + i * 300, 3); tone(N(76), 0.28, 0.1, 'square', 0.3); tone(N(83), 0.36, 0.14, 'square', 0.3); },   // shuffle + "ready"
      warp: () => { [76, 72, 67, 60].forEach((n, i) => tone(N(n), i * 0.06, 0.12, 'square', 0.25)); noise(0.2, 0.3, 0.15, 1200, 2); },   // out the door
      printed: () => { [79, 84, 88, 91, 96].forEach((n, i) => tone(N(n), i * 0.07, 0.22, 'square', 0.25)); },   // print finished fanfare
      printer: () => { for (let i = 0; i < 5; i++) tone(N(76 + (i % 2 ? 5 : 0)), i * 0.06, 0.05, 'sawtooth', 0.15); noise(0, 0.32, 0.08, 1800, 4); tone(N(88), 0.34, 0.08, 'sine', 0.3); },   // stepper whine + done beep
      ps5: () => { tone(N(81), 0, 0.12, 'sine', 0.5); tone(N(88), 0.1, 0.25, 'sine', 0.4); },
      bed: () => { tone(N(67), 0, 0.25, 'sine', 0.35, N(55)); noise(0, 0.25, 0.12, 400, 1); },   // soft flop
      shelf: () => { noise(0, 0.06, 0.4, 1200, 2); tone(220, 0, 0.08, 'triangle', 0.3); },
      plant: () => { noise(0, 0.15, 0.25, 3000, 2, 1500); tone(N(79), 0.05, 0.1, 'sine', 0.25); },
      komi: () => { tone(N(74), 0, 0.07, 'sine', 0.35); tone(N(74), 0.12, 0.07, 'sine', 0.3); tone(N(71), 0.24, 0.1, 'sine', 0.25); },   // "..."
      ah: () => { tone(N(81), 0, 0.18, 'triangle', 0.5, N(86)); },
      menu: () => { tone(N(76), 0, 0.06); tone(N(83), 0.06, 0.1); },
      close: () => { tone(N(83), 0, 0.06); tone(N(76), 0.06, 0.09); },
      tick: () => tone(N(88), 0, 0.04, 'square', 0.25),
      ui: () => tone(N(84), 0, 0.05, 'square', 0.22),
      bump: () => tone(70, 0, 0.08, 'square', 0.35, 50),
      chip: () => { noise(0, 0.05, 0.55, 2600, 2.5, 1400); tone(180, 0, 0.05, 'square', 0.25, 120); },   // pickaxe on stone
      crumble: () => { noise(0, 0.4, 0.6, 900, 0.8, 250); tone(110, 0, 0.25, 'square', 0.3, 55); [84, 91].forEach((n, i) => tone(N(n), 0.12 + i * 0.07, 0.12, 'triangle', 0.25)); },   // pop and crumble
      tear: () => { noise(0, 0.35, 0.6, 1500, 1.5, 6000); tone(N(72), 0.3, 0.08, 'square', 0.3); },
      flip: () => { noise(0, 0.08, 0.45, 3000, 1.2, 1200); },
      rare: () => { [79, 83, 86, 91].forEach((n, i) => tone(N(n), i * 0.07, 0.3, 'triangle', 0.4)); noise(0, 0.5, 0.08, 8000, 1); },
      secret: () => { [72, 76, 79, 84, 88, 91, 96].forEach((n, i) => tone(N(n), i * 0.06, 0.45, 'square', 0.25)); },
      dream: () => { [[72, 0], [79, 0.15], [76, 0.3], [84, 0.45], [79, 0.6], [76, 0.75], [72, 0.9]].forEach(([n, t]) => tone(N(n), t, 0.12, 'square', 0.25)); [0, 0.3, 0.6, 0.9].forEach(t => tone(N(48), t, 0.14, 'triangle', 0.5)); },
      fanfare: () => { [[72, 0], [76, 0.1], [79, 0.2], [84, 0.32]].forEach(([n, t]) => tone(N(n), t, n === 84 ? 0.4 : 0.12, 'square', 0.3)); }
    };
    return name => { try { (lib[name] || lib.tick)(); } catch (e) { if (window.__hero) console.error('sfx', name, e); } };
  })();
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
    if (text) { document.getElementById('npText').textContent = text; np.hidden = false; musicBtn.textContent = 'Music: on'; }
    else { np.hidden = true; musicBtn.textContent = 'Music: off'; }
  }
  const musicToggle = () => song.info ? song.toggle() : dock.url ? dock.toggle() : music.toggle();
  musicBtn.addEventListener('click', musicToggle);

  // Streaming playlist docked at the bottom, so it keeps playing while you walk around.
  function embedUrl(u) {
    if (!u) return '';
    try {
      const url = new URL(u);
      if (url.hostname === 'music.apple.com') { url.hostname = 'embed.music.apple.com'; return url.href; }
      if (url.hostname === 'embed.music.apple.com') return url.href;
      if (url.hostname === 'open.spotify.com') { if (!url.pathname.startsWith('/embed/')) url.pathname = '/embed' + url.pathname.replace(/^\/intl-[a-z]+/, ''); return url.href; }
    } catch (e) {}
    return '';
  }
  // One song's Apple Music preview, played with a plain <audio> so it works without signing in.
  const song = {
    info: S.song || null, src: (S.song && S.song.preview) || '', audio: null, playing: false,
    label() { return this.info.title + ' by ' + this.info.artist; },
    lookup() {   // iTunes Search via JSONP (no CORS needed); done at load so a tap can start playback right away
      if (!this.info || this.src) return Promise.resolve(this.src);
      if (this._p) return this._p;
      return this._p = new Promise(res => {
        const cb = '__songCb' + Date.now(), sc = document.createElement('script');
        const done = v => { delete window[cb]; sc.remove(); res(v); };
        window[cb] = data => {
          const norm = x => (x || '').toLowerCase().replace(/[^a-z0-9 ]/g, ''), want = norm(this.info.artist), t = norm(this.info.title);
          const hits = (data && data.results || []).filter(r => r.previewUrl && norm(r.artistName).includes(want));
          const best = hits.find(r => norm(r.trackName).includes(t)) || hits[0];
          this.src = best ? best.previewUrl : ''; done(this.src);
        };
        sc.onerror = () => done('');
        sc.src = 'https://itunes.apple.com/search?entity=song&limit=10&callback=' + cb + '&term=' + encodeURIComponent(this.info.title + ' ' + this.info.artist);
        document.head.appendChild(sc); setTimeout(() => done(this.src), 8000);
      });
    },
    toggle() { this.playing ? this.stop() : this.start(); },
    start() {
      this.playing = true; music.playing = true; setNP(this.info.title + ' · ' + this.info.artist); document.getElementById('npSkip').hidden = true;
      if (!this.audio) { this.audio = new Audio(); this.audio.loop = true; }
      const go = () => { if (!this.playing) return; if (!this.src) { this.stop(); caption("Couldn't load the song preview."); return; } if (this.audio.src !== this.src) this.audio.src = this.src; this.audio.play().catch(() => {}); };
      if (this.src) go(); else { this.audio.play().catch(() => {}); this.lookup().then(go); }   // play() inside the tap unlocks audio on iPhone
    },
    stop() { this.playing = false; music.playing = false; if (this.audio) this.audio.pause(); setNP(null); document.getElementById('npSkip').hidden = false; }
  };
  song.lookup();
  // The secret room's song: found the same way as the walkman's (iTunes preview), looped, started the moment you arrive.
  // iPhone only lets audio start from a tap, so the first tap or key press anywhere quietly unlocks this player.
  const roll = {   // the backyard boombox: a random song from content.js "backyard" each time you walk out, a new random one on each press
    tracks: (S.backyard && S.backyard.length ? S.backyard : [{ title: 'Never Gonna Give You Up', artist: 'Rick Astley' }]).map(t => ({ info: t, src: t.preview || '', lookup: song.lookup })),
    audio: new Audio(), unlocked: false, order: [], i: 0,
    get src() { return (this.tracks[this.order[0]] || this.tracks[0]).src; },
    shuffle() { const r = this.tracks.map((_, k) => k), last = this.order[this.i]; for (let k = r.length - 1; k > 0; k--) { const m = Math.floor(Math.random() * (k + 1)); [r[k], r[m]] = [r[m], r[k]]; }
      if (r.length > 1 && r[0] === last) r.push(r.shift()); this.order = r; },
    now() { return this.tracks[this.order[this.i]] || this.tracks[0]; },
    unlock() { if (this.unlocked || !this.src) return; const a = this.audio; a.muted = true; if (!a.src) a.src = this.src;
      const p = a.play(); if (p && p.then) p.then(() => { if (scene !== 'out') a.pause(); a.muted = false; this.unlocked = true; }).catch(() => { a.muted = false; }); else { a.muted = false; this.unlocked = true; } },
    playTrack() { const tr = this.now(); const go = () => { if (scene !== 'out') return; if (!tr.src) { this.next(); return; } const a = this.audio; a.muted = false; if (a.src !== tr.src) a.src = tr.src; a.currentTime = 0; a.play().catch(() => {}); };
      if (tr.src) go(); else tr.lookup().then(go); const nx = this.tracks[this.order[this.i + 1]]; if (nx && !nx.src) nx.lookup(); },
    play() { this.shuffle(); this.i = 0; this.playTrack(); },   // fresh random pick on every visit
    next() { this.i++; if (this.i >= this.order.length) { this.shuffle(); this.i = 0; } this.playTrack(); },
    label() { const t = this.now().info; return t.title + ' by ' + t.artist; },
    stop() { this.audio.pause(); }
  };
  roll.audio.addEventListener('ended', () => { if (scene === 'out') roll.next(); });
  roll.shuffle(); roll.tracks[roll.order[0]].lookup().then(src => { if (src && !roll.audio.src) roll.audio.src = src; });
  ['pointerdown', 'touchend', 'keydown'].forEach(ev => addEventListener(ev, () => roll.unlock(), { capture: true, passive: true }));
  const dockEl = document.getElementById('dock');
  const dock = {
    url: embedUrl(S.playlist && S.playlist.url), open: false,
    toggle() { this.open ? this.close() : this.show(); },
    show() {
      const f = document.createElement('iframe');
      f.src = this.url; f.title = (S.playlist.title || 'Playlist') + ' player';
      f.allow = 'autoplay *; encrypted-media *; fullscreen *; clipboard-write';
      f.loading = 'lazy';
      document.getElementById('dockFrame').replaceChildren(f);
      document.getElementById('dockTitle').textContent = S.playlist.title || 'Playlist';
      dockEl.hidden = false; this.open = true; music.playing = true; musicBtn.textContent = 'Music: on';
    },
    close() {
      document.getElementById('dockFrame').replaceChildren();
      dockEl.hidden = true; this.open = false; music.playing = false; musicBtn.textContent = 'Music: off';
    }
  };
  document.getElementById('dockClose').addEventListener('click', () => dock.close());
  document.getElementById('npSkip').addEventListener('click', () => { if (song.playing) { song.audio.currentTime = 0; song.audio.play().catch(() => {}); } else music.next(); });
  document.getElementById('npStop').addEventListener('click', () => song.playing ? song.stop() : music.stop());

  // ---------- Card packs (original "Room TCG") ----------
  // The table's roller opens a 5-card pack. A (or a tap / swipe) tears it open and flips through the cards.
  const RAR = [
    { id: 'c', name: 'Common', mark: '◆' },
    { id: 'u', name: 'Uncommon', mark: '◆◆' },
    { id: 'r', name: 'Rare', mark: '★' },
    { id: 'ur', name: 'Ultra Rare', mark: '★★' },
    { id: 'sr', name: 'Secret Rare', mark: '✦' }
  ];
  // Tiny 12x12 pixel icons for the link tree buttons
  function ltIcon(kind) {
    const key = 'lt-' + kind; if (artCache[key]) return artCache[key];
    const c = document.createElement('canvas'); c.width = 12; c.height = 12; const g = c.getContext('2d');
    if (kind === 'doc') { R(g, 2, 0, 7, 12, '#2a2733'); R(g, 3, 1, 5, 10, '#fffdf4'); R(g, 8, 2, 2, 10, '#2a2733'); R(g, 4, 3, 3, 1, '#d62d20'); for (let y = 5; y < 10; y += 2) R(g, 4, y, 3, 1, '#8a8478'); }
    else if (kind === 'mail') { R(g, 0, 2, 12, 9, '#2a2733'); R(g, 1, 3, 10, 7, '#fffdf4'); for (let k = 0; k < 5; k++) { R(g, 1 + k, 3 + k, 1, 1, '#d62d20'); R(g, 10 - k, 3 + k, 1, 1, '#d62d20'); } }
    else if (kind === 'in') { R(g, 0, 0, 12, 12, '#0a66c2'); R(g, 2, 2, 2, 2, '#fff'); R(g, 2, 5, 2, 5, '#fff'); R(g, 5, 5, 2, 5, '#fff'); R(g, 7, 5, 2, 1, '#fff'); R(g, 8, 6, 2, 4, '#fff'); }
    else if (kind === 'pen') { for (let k = 0; k < 7; k++) { R(g, 2 + k, 8 - k, 3, 3, '#2a2733'); R(g, 3 + k, 8 - k, 1, 1, '#ffb300'); } R(g, 9, 0, 3, 3, '#d62d20'); R(g, 1, 9, 2, 2, '#2a2733'); R(g, 0, 11, 1, 1, '#2a2733'); R(g, 0, 11, 12, 1, '#8a8478'); }
    else if (kind === 'yt') { R(g, 0, 2, 12, 8, '#ff0000'); R(g, 1, 1, 10, 10, '#ff0000'); R(g, 0, 1, 1, 1, 'transparent'); R(g, 4, 3, 1, 6, '#fff'); R(g, 5, 4, 1, 4, '#fff'); R(g, 6, 4, 1, 4, '#fff'); R(g, 7, 5, 1, 2, '#fff'); R(g, 1, 1, 10, 1, '#ff0000'); }
    else { R(g, 1, 1, 10, 10, '#24292f'); R(g, 0, 3, 12, 6, '#24292f'); R(g, 3, 0, 6, 12, '#24292f'); R(g, 3, 3, 6, 4, '#fff'); R(g, 2, 2, 1, 2, '#fff'); R(g, 9, 2, 1, 2, '#fff'); R(g, 4, 4, 1, 1, '#24292f'); R(g, 7, 4, 1, 1, '#24292f'); R(g, 5, 7, 2, 3, '#fff'); }
    return artCache[key] = c.toDataURL();
  }
  const artCache = {};
  function artOf(key, paint) {
    if (artCache[key]) return artCache[key];
    const c = document.createElement('canvas'); c.width = 48; c.height = 40;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; paint(g);
    return artCache[key] = c.toDataURL();
  }
  const objArt = (id, ox, oy, sc = 1) => g => {
    const o = objects.find(o => o.id === id); if (!o) return;
    g.save(); g.scale(sc, sc); g.translate(-o.x * T + ox, -o.y * T + oy); o.draw(g, 0.3); g.restore();
  };
  const sprArt = (name, sc = 2) => g => { const s = sprites[name + '-down-0']; g.save(); g.scale(sc, sc); g.drawImage(s, (48 / sc - s.width) / 2, (40 / sc - s.height) / 2 + 1); g.restore(); };
  const iconArt = (kind) => g => {
    if (kind === 'cert') { box(g, 16, 6, 16, 20, '#ffd54f'); R(g, 19, 10, 10, 2, '#b8860b'); R(g, 19, 14, 10, 1, '#b8860b'); box(g, 17, 26, 5, 9, '#e53935'); box(g, 26, 26, 5, 9, '#1e88e5'); }
    else if (kind === 'edu') { box(g, 10, 14, 28, 6, '#2a2733'); R(g, 16, 10, 16, 4, '#2a2733'); R(g, 34, 18, 1, 10, '#ffd54f'); box(g, 32, 27, 4, 4, '#ffd54f'); box(g, 14, 22, 20, 12, '#fffdf4'); }
    else if (kind === 'job') { box(g, 10, 14, 28, 18, '#6d4c41'); box(g, 19, 9, 10, 6, '#6d4c41'); R(g, 20, 10, 8, 4, 'transparent'); R(g, 11, 21, 26, 2, '#4e342e'); box(g, 22, 19, 4, 5, '#ffd54f'); }
    else { box(g, 8, 6, 32, 22, '#3a3d4c'); R(g, 10, 8, 28, 18, '#1e6f9f'); for (let i = 0; i < 4; i++) R(g, 12, 10 + i * 4, 6 + (i * 7) % 16, 1, '#c9f1ff'); box(g, 20, 28, 8, 3, '#24262f'); box(g, 14, 31, 20, 3, '#6f9be8'); }
  };
  const toyArt = g => { [['#e53935', '#ffd54f'], ['#1e88e5', '#ffffff'], ['#43a047', '#ffcc80']].forEach(([b, h], i) => { const x = 8 + i * 12, y = 12 + (i % 2) * 4; box(g, x, y, 9, 8, h); box(g, x, y + 7, 9, 9, b); R(g, x + 2, y + 3, 1, 2, OUT); R(g, x + 6, y + 3, 1, 2, OUT); }); };
  const boardArt = g => { box(g, 4, 16, 40, 9, '#1d1d23'); R(g, 5, 17, 38, 1, '#3a3a44'); box(g, 15, 18, 18, 5, '#3d404c'); R(g, 29, 21, 3, 1, '#4fd0ff'); [[6, 11], [6, 24], [36, 11], [36, 24]].forEach(([x, y]) => box(g, x, y, 6, 5, '#26262e')); };
  function cardPool() {
    const P = [
      { n: 'Komi', t: 'Partner', r: 4, a: artOf('komi', sprArt('komi')), f: '"ah"', p: 999 },
      { n: 'Komi at the PC', t: 'Partner', r: 3, a: artOf('komipc', g => { objArt('computer', 0, 20)(g); const s = sprites['komi-up-0']; g.drawImage(s, 8, 22); }), f: 'She is not looking at you. Probably.', p: 180 },
      { n: 'In Woo', t: 'Trainer', r: 3, a: artOf('hero', sprArt('hero')), f: 'Sr. IT Specialist. Collects certs like badges.', p: 200 },
      { n: 'Sony FX30', t: 'Gear', r: 2, a: artOf('fx30', objArt('camera', 4, 6, 1.6)), f: 'Rolling in 4K. The red light never lies.', p: 120 },
      { n: 'Snapmaker U1', t: 'Gear', r: 2, a: artOf('u1', objArt('printer', 16, 12, 1.2)), f: 'Four toolheads. Prints in color while you sleep.', p: 140 },
      { n: 'Blue Battlestation', t: 'Gear', r: 1, a: artOf('pc', objArt('computer', 8, 20)), f: 'Blue desk pad, blue keyboard, zero dust.', p: 100 },
      { n: 'White Wardrobe', t: 'Item', r: 0, a: artOf('closet', objArt('closet', 12, 14, 0.8)), f: 'Fits, and brand designs.', p: 50 },
      { n: 'Queen Bed', t: 'Item', r: 0, a: artOf('bed', objArt('bed', 3, 16, 0.68)), f: 'Not sleepy yet.', p: 35 }
    ];
    (S.projects || []).forEach((p, i) => P.push({ n: p.name, t: 'Project', r: i % 2 ? 1 : 2, a: artOf('proj', iconArt('proj')), f: p.text, p: 110 + i * 15 }));
    (S.achievements || []).forEach(a => {
      const big = /SecurityX|CySA|M\.S\./.test(a.name);
      P.push({ n: a.name, t: a.kind === 'cert' ? 'Cert' : a.kind === 'edu' ? 'Degree' : 'Job', r: a.kind === 'edu' || big ? 3 : a.kind === 'cert' ? 2 : 1, a: artOf(a.kind, iconArt(a.kind)), f: (a.year && !/\[/.test(a.year) ? a.year + ' · ' : '') + a.text, p: a.kind === 'cert' ? 150 : 120 });
    });
    // everything on the shelf and everything printed can show up in a pack too
    const fit = it => g => g.drawImage(it.art(), 7, 3);
    const rare = { 'Akali chibi': 2, 'BTS McDonald\'s figures': 2, 'Challenge coin': 2, 'Valorant karambit': 2, 'CS:GO balisong': 2, 'Toy Story toolbox': 1, 'Harry Potter wand': 1, 'Ronaldinho Brazil cup': 1 };
    shelf.items.forEach(it => P.push({ n: it.n, t: 'Item', r: rare[it.n] ?? 0, a: artOf('k-' + it.n, fit(it)), f: it.f, p: 40 + (rare[it.n] ?? 0) * 30 }));
    printShop.items.forEach(it => P.push({ n: it.n, t: '3D Print', r: rare[it.n] ?? 0, a: artOf('p-' + it.n, fit(it)), f: it.f, p: 50 + (rare[it.n] ?? 0) * 30 }));
    return P;
  }
  function rollRarity(slot) {
    const x = Math.random();
    if (slot < 3) return x < 0.72 ? 0 : 1;
    if (slot === 3) return x < 0.6 ? 1 : 2;
    return x < 0.03 ? 4 : x < 0.2 ? 3 : 2;   // last card: rare or better
  }
  const packEl = document.getElementById('pack');
  const pack = {
    open: false, cards: [], i: 0, stage: 'sealed', busy: false,
    owned() { try { return JSON.parse(localStorage.getItem('roomtcg') || '{}'); } catch (e) { return {}; } },
    start() {
      const pool = cardPool(), owned = this.owned();
      this.cards = [0, 1, 2, 3, 4].map(slot => {
        const r = rollRarity(slot);
        let opts = pool.filter(c => c.r === r); for (let k = r; !opts.length && k >= 0; k--) opts = pool.filter(c => c.r === k);
        const c = opts[Math.floor(Math.random() * opts.length)];
        return { ...c, isNew: !owned[c.n] };
      });
      this.cards.forEach(c => { owned[c.n] = (owned[c.n] || 0) + 1; });
      try { localStorage.setItem('roomtcg', JSON.stringify(owned)); } catch (e) {}
      this.i = 0; this.stage = 'sealed'; this.open = true; modalOpen = true; held = null; keysDown.length = 0;
      packEl.innerHTML = `<div class="pk-pack" id="pkPack"><div class="pk-strip"></div><div class="pk-face"><span class="pk-logo">ROOM<br>TCG</span><img alt="" src="${artOf('komi', sprArt('komi'))}"><span class="pk-sub">5 cards · Series 1</span></div></div>
        <div class="pk-stack" id="pkStack">${this.cards.map((c, k) => this.cardHTML(c, k)).reverse().join('')}</div>
        <p class="pk-hint" id="pkHint">Press A or tap to open</p><button type="button" class="pk-x" id="pkX" aria-label="Close">✕</button>`;
      packEl.hidden = false;
      document.getElementById('pkX').addEventListener('click', e => { e.stopPropagation(); this.close(); });
    },
    cardHTML(c, k) {
      const R0 = RAR[c.r];
      return `<div class="tcard r-${R0.id}" data-k="${k}" style="z-index:${10 - k}"><div class="tc-in">
        <div class="tc-top"><b>${esc(c.n)}</b><span>${c.p}</span></div>
        <div class="tc-art"><img alt="" src="${c.a}"></div>
        <div class="tc-type">${esc(c.t)}${c.isNew ? ' <em>NEW</em>' : ''}</div>
        <p class="tc-f">${esc(c.f)}</p>
        <div class="tc-foot"><span>${R0.mark}</span><span>${R0.name}</span></div></div></div>`;
    },
    hint(t) { const h = document.getElementById('pkHint'); if (h) h.textContent = t; },
    next(dir = -1) {
      if (!this.open || this.busy) return;
      if (this.stage === 'sealed') {
        this.stage = 'cards'; this.busy = true;
        packEl.classList.add('torn'); buzz(); SFX('tear');
        setTimeout(() => { packEl.classList.add('dealt'); this.busy = false; this.flagTop(); this.hint('A or swipe for the next card'); }, 650);
        return;
      }
      if (this.stage === 'cards') {
        const el = packEl.querySelector(`.tcard[data-k="${this.i}"]`);
        if (el) { el.style.transition = ''; el.style.transform = ''; el.classList.add(dir > 0 ? 'gone-r' : 'gone'); }
        this.i++; buzz();
        if (this.i >= this.cards.length) { this.stage = 'done'; SFX('flip'); setTimeout(() => { SFX('fanfare'); this.summary(); }, 300); }
        else { this.flagTop(); this.hint(this.i === this.cards.length - 1 ? 'Last card!' : 'A or swipe for the next card'); }
        return;
      }
      if (this.stage === 'done') { packEl.className = 'packv'; this.start(); }   // A on the results: back to a fresh sealed pack (A again rips it). B closes
    },
    flagTop() {
      const el = packEl.querySelector(`.tcard[data-k="${this.i}"]`); if (el) el.classList.add('top');
      const r = this.cards[this.i] ? this.cards[this.i].r : 0;
      SFX(r >= 4 ? 'secret' : r >= 2 ? 'rare' : 'flip');
    },
    summary() {
      const st = document.getElementById('pkStack'); if (!st) return;
      st.className = 'pk-sum'; st.innerHTML = this.cards.map((c, k) => this.cardHTML(c, k)).join('');
      const best = this.cards.reduce((m, c) => c.r > m.r ? c : m, this.cards[0]);
      this.hint(`Best pull: ${best.n} (${RAR[best.r].name}). A for another pack, B to close`);
    },
    close() { SFX('close'); this.open = false; modalOpen = false; packEl.hidden = true; packEl.className = 'packv'; packEl.innerHTML = ''; }
  };
  // Tap to advance, or drag the top card sideways and let go to fling it.
  let pkDrag = null;
  packEl.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; e.preventDefault(); pkDrag = { x: e.clientX, y: e.clientY, el: pack.stage === 'cards' ? packEl.querySelector(`.tcard[data-k="${pack.i}"]`) : null }; });
  packEl.addEventListener('pointermove', e => { if (!pkDrag || !pkDrag.el) return; const dx = e.clientX - pkDrag.x; pkDrag.el.style.transition = 'none'; pkDrag.el.style.transform = `translateX(${dx}px) rotate(${dx / 14}deg)`; });
  const pkUp = e => {
    if (!pkDrag) return; const dx = e.clientX - pkDrag.x, el = pkDrag.el; pkDrag = null;
    if (Math.abs(dx) > 50 || Math.abs(dx) < 8) pack.next(dx > 0 ? 1 : -1);
    else if (el) { el.style.transition = ''; el.style.transform = ''; }
  };
  packEl.addEventListener('pointerup', pkUp); packEl.addEventListener('pointercancel', pkUp);
  packEl.addEventListener('touchstart', e => { if (!e.target.closest('button')) e.preventDefault(); }, { passive: false });

  document.addEventListener('click', e => { if (e.target.closest('button:not(.pad button), a, [data-go]') && !e.target.closest('#modalClose,#pkX')) SFX('ui'); }, true);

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
    if (on) { renderClassic(); revealTimeline(classic, null); scrollTo(0, 0); } else fit();
    history.replaceState(null, '', on ? '#classic' : location.pathname);
  }
  classicBtn.addEventListener('click', () => setClassic(!document.body.classList.contains('classic-on')));
  document.getElementById('brand').addEventListener('click', e => { e.preventDefault(); setClassic(false); });
  if (location.hash === '#classic') history.replaceState(null, '', location.pathname);   // the old page-style view is retired: everyone lands in the room
  // Always run the newest site: GitHub Pages lets browsers keep index.html for ~10 minutes, which could pair an old page with new files.
  // version.json is fetched fresh every visit; if it names a newer build than this page, reload once on a URL no cache has seen.
  (() => { const mine = (document.querySelector('script[src*="game.js"]').src.split('v=')[1] || '');
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => {
      if (!j || !j.v || j.v === mine || new URLSearchParams(location.search).get('r') === j.v) return;
      const q = new URLSearchParams(location.search); q.set('r', j.v); location.replace(location.pathname + '?' + q + location.hash);
    }).catch(() => {}); })();

  document.getElementById('hint').textContent = touch
    ? 'D-pad to walk. A to check things, hold B to run. START for the menu, SELECT for music.'
    : 'Arrow keys or WASD to walk, hold Shift to run. Click anything in the room, or press E next to it, to open it.';

  fit();
  requestAnimationFrame(loop);
  setTimeout(() => (window.requestIdleCallback || setTimeout)(() => load3d()), 2500);   // fetch the 3D backyard in the background so the door is instant
})();
