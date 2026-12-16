(() => {
  'use strict';
  const S = window.SITE;
  const T = 16;                     // tile size in room pixels
  const COLS = 18, ROWS = 13;
  const W = COLS * T, H = ROWS * T; // 288 x 208
  const WALL = 3 * T;               // back wall height
  const SIDE = 8;                   // side wall thickness
  const FLOOR_BOTTOM = H - 8;

  const cv = document.getElementById('room');
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const stage = document.getElementById('stage');
  const promptEl = document.getElementById('prompt');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

  // ---------- Room objects ----------
  // box: solid footprint on the floor (room px). wall: true = mounted on the back wall, not solid.
  const objects = [
    {
      id: 'computer', label: 'Computer', box: { x: 2 * T, y: WALL, w: 4 * T, h: 20 },
      draw(t) {
        const b = this.box;
        r(b.x, b.y - 10, b.w, 10, '#b07a4a');           // desk top
        r(b.x, b.y, b.w, 4, '#8a5a32');                 // desk front edge
        r(b.x + 2, b.y + 4, 3, 16, '#6b4426'); r(b.x + b.w - 5, b.y + 4, 3, 16, '#6b4426');
        r(b.x + b.w - 22, b.y + 4, 18, 12, '#7a4e2c');  // drawer
        r(b.x + b.w - 15, b.y + 9, 4, 1, '#d9b98f');
        // monitor
        r(b.x + 14, b.y - 34, 32, 22, '#1b1b1f');
        const glow = 0.5 + 0.5 * Math.sin(t * 2);
        r(b.x + 16, b.y - 32, 28, 18, glow > 0.5 ? '#1f6f8b' : '#1c6480');
        for (let i = 0; i < 4; i++) r(b.x + 19, b.y - 29 + i * 4, 6 + ((i * 7 + Math.floor(t * 3)) % 14), 2, '#9be7ff');
        r(b.x + 27, b.y - 12, 6, 3, '#1b1b1f');
        r(b.x + 12, b.y - 8, 36, 3, '#2e2e35');        // keyboard
        r(b.x + 52, b.y - 8, 5, 3, '#2e2e35');          // mouse
      }
    },
    {
      id: 'chair', decor: true, ghost: true, box: { x: 3.4 * T, y: WALL + 30, w: 18, h: 8 },
      draw() {
        const b = this.box;
        r(b.x + 1, b.y - 14, 16, 10, '#2b3a55'); r(b.x, b.y - 4, 18, 5, '#22304a');
        r(b.x + 8, b.y + 1, 2, 5, '#111'); r(b.x + 2, b.y + 6, 14, 2, '#111');
      }
    },
    {
      id: 'resume', label: 'Resume', wall: true, box: { x: 7 * T, y: WALL, w: 2 * T, h: 4 },
      draw(t) {
        const x = 7 * T + 4, y = 10;
        r(x + 2, y + 2, 24, 30, 'rgba(0,0,0,.25)');
        r(x, y, 24, 30, '#fbfbf7');
        r(x + 10, y - 2, 4, 4, '#d62d20');               // pin
        r(x + 4, y + 5, 12, 3, '#111');
        for (let i = 0; i < 5; i++) r(x + 4, y + 11 + i * 4, 16 - (i % 2) * 5, 1, '#888');
      }
    },
    {
      id: 'closet', label: 'Closet', box: { x: 10 * T, y: WALL - 4, w: 3.5 * T, h: 22 },
      draw() {
        const b = this.box, top = 6;
        r(b.x, top, b.w, b.y + b.h - top, '#6d4a7a');     // body
        r(b.x, top, b.w, 4, '#8a6597');
        r(b.x + 3, top + 7, b.w / 2 - 4, b.y + b.h - top - 12, '#7d5889');
        r(b.x + b.w / 2 + 1, top + 7, b.w / 2 - 4, b.y + b.h - top - 12, '#7d5889');
        r(b.x + b.w / 2 - 4, top + 26, 2, 8, '#e8c66a'); r(b.x + b.w / 2 + 2, top + 26, 2, 8, '#e8c66a');
        r(b.x, b.y + b.h - 3, b.w, 3, '#4b3254');
      }
    },
    {
      id: 'bed', decor: true, box: { x: 14.5 * T, y: WALL, w: 3 * T, h: 4.2 * T },
      draw() {
        const b = this.box;
        r(b.x, b.y - 14, b.w, 14, '#5a3a22');             // headboard
        r(b.x + 2, b.y, b.w - 4, b.h - 6, '#e9e4da');      // sheet
        r(b.x + 6, b.y + 3, b.w - 12, 10, '#ffffff');      // pillow
        r(b.x + 2, b.y + 22, b.w - 4, b.h - 28, '#1d4ed8');// blanket
        r(b.x + 2, b.y + 22, b.w - 4, 3, '#3b6cf0');
        r(b.x, b.y + b.h - 6, b.w, 6, '#4a2f1b');
      }
    },
    {
      id: 'walkman', label: 'Headphones', box: { x: 15 * T, y: 8.6 * T, w: 2 * T, h: 12 },
      draw(t) {
        const b = this.box;
        r(b.x, b.y - 10, b.w, 10, '#9c6b3f'); r(b.x, b.y, b.w, 4, '#7a5030');
        r(b.x + 3, b.y + 4, 2, 8, '#5c3c24'); r(b.x + b.w - 5, b.y + 4, 2, 8, '#5c3c24');
        // walkman
        r(b.x + 4, b.y - 16, 11, 8, '#e1e3e6'); r(b.x + 6, b.y - 14, 7, 4, '#2a2a2a');
        r(b.x + 7, b.y - 13, 2, 2, '#888'); r(b.x + 10, b.y - 13, 2, 2, '#888');
        // headphones + cable
        r(b.x + 18, b.y - 18, 10, 2, '#111'); r(b.x + 17, b.y - 16, 3, 6, '#d62d20'); r(b.x + 26, b.y - 16, 3, 6, '#d62d20');
        r(b.x + 14, b.y - 11, 4, 1, '#111');
        if (music.playing && !reduceMotion) {
          const k = Math.floor(t * 4) % 2;
          r(b.x + 22 + k, b.y - 26 - k * 2, 2, 4, '#111'); r(b.x + 24 + k, b.y - 27 - k * 2, 2, 2, '#111');
        }
      }
    },
    {
      id: 'camera', label: 'Camera', box: { x: 12.2 * T, y: 9.4 * T, w: 14, h: 6 },
      draw(t) {
        const b = this.box, cx = b.x + 7;
        r(cx - 1, b.y - 18, 2, 18, '#333'); r(cx - 7, b.y + 2, 2, 4, '#333'); r(cx + 5, b.y + 2, 2, 4, '#333');
        r(cx - 6, b.y, 12, 2, '#333');
        r(cx - 8, b.y - 28, 16, 10, '#1b1b1f'); r(cx - 3, b.y - 26, 7, 7, '#3a3a44'); r(cx - 1, b.y - 24, 3, 3, '#6ab0ff');
        if (Math.floor(t * 1.5) % 2 === 0) r(cx + 5, b.y - 27, 2, 2, '#ff3b30');
      }
    },
    {
      id: 'cart', label: 'Achievement cart', box: { x: 1.2 * T, y: 8.2 * T, w: 2.6 * T, h: 14 },
      draw() {
        const b = this.box, top = b.y - 30;
        r(b.x, top, b.w, 30, '#c9ccd1'); r(b.x, top, b.w, 3, '#e4e6ea');
        const cols = ['#1d4ed8', '#1d4ed8', '#111', '#111', '#111', '#d62d20', '#d62d20', '#d62d20'];
        for (let i = 0; i < 3; i++) r(b.x + 2, top + 4 + i * 9, b.w - 4, 1, '#9aa0a8');
        cols.forEach((c, i) => {
          const row = Math.floor(i / 4), col = i % 4;
          const x = b.x + 5 + col * 9, y = top + 7 + row * 9;
          r(x + 1, y, 4, 6, c); r(x, y + 1, 6, 4, c);
        });
        r(b.x, b.y, b.w, 4, '#9aa0a8');
        r(b.x + 3, b.y + 4, 2, 6, '#777'); r(b.x + b.w - 5, b.y + 4, 2, 6, '#777');
        r(b.x + 1, b.y + 9, 6, 5, '#222'); r(b.x + b.w - 7, b.y + 9, 6, 5, '#222');
      }
    },
    {
      id: 'plant', decor: true, box: { x: 16.4 * T, y: 11.4 * T, w: 12, h: 6 },
      draw() {
        const b = this.box;
        r(b.x, b.y - 8, 12, 14, '#c4623a'); r(b.x - 1, b.y - 9, 14, 3, '#a64e2b');
        r(b.x + 2, b.y - 20, 3, 12, '#2f7a3a'); r(b.x + 6, b.y - 24, 3, 16, '#3a8f46'); r(b.x + 9, b.y - 18, 3, 10, '#2f7a3a');
        r(b.x - 2, b.y - 16, 5, 3, '#3a8f46'); r(b.x + 10, b.y - 22, 5, 3, '#3a8f46');
      }
    }
  ];
  const interactive = objects.filter(o => o.label);

  // ---------- Player ----------
  const player = { x: 9 * T, y: 10.4 * T, dir: 'down', moving: false, frame: 0, ft: 0 };
  const FEET = { w: 10, h: 4 };
  const SPEED = 72;

  function solidBoxes() { return objects.filter(o => !o.wall && !o.ghost).map(o => o.box); }
  function hits(x, y) {
    const fx = x - FEET.w / 2, fy = y - FEET.h;
    if (fx < SIDE + 1 || fx + FEET.w > W - SIDE - 1 || fy < WALL + 2 || y > FLOOR_BOTTOM - 1) return true;
    for (const b of solidBoxes()) if (fx < b.x + b.w && fx + FEET.w > b.x && fy < b.y + b.h && y > b.y) return true;
    return false;
  }
  function tryMove(dx, dy) {
    let moved = false;
    if (dx && !hits(player.x + dx, player.y)) { player.x += dx; moved = true; }
    if (dy && !hits(player.x, player.y + dy)) { player.y += dy; moved = true; }
    return moved;
  }

  function drawPlayer() {
    const x = Math.round(player.x), y = Math.round(player.y), d = player.dir;
    const step = player.moving ? player.frame : -1;
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.beginPath(); ctx.ellipse(x, y - 1, 6, 2, 0, 0, Math.PI * 2); ctx.fill();
    // legs
    const l = step === 0 ? 1 : 0, rr = step === 1 ? 1 : 0;
    r(x - 4, y - 7 - l, 3, 6, '#2b3a55'); r(x + 1, y - 7 - rr, 3, 6, '#2b3a55');
    r(x - 4, y - 2 - l, 3, 2, '#111'); r(x + 1, y - 2 - rr, 3, 2, '#111');
    // hoodie
    r(x - 5, y - 14, 10, 8, '#d62d20'); r(x - 5, y - 7, 10, 1, '#9e1f16');
    const swing = player.moving ? (player.frame ? 1 : -1) : 0;
    if (d === 'left' || d === 'right') {
      r(x - 1 + swing, y - 13, 3, 6, '#9e1f16'); r(x - 1 + swing, y - 8, 3, 2, '#e0ac7e');
    } else {
      r(x - 7, y - 13 + swing, 2, 6, '#b8261b'); r(x + 5, y - 13 - swing, 2, 6, '#b8261b');
      r(x - 7, y - 8 + swing, 2, 2, '#e0ac7e'); r(x + 5, y - 8 - swing, 2, 2, '#e0ac7e');
    }
    if (d === 'down') { r(x - 2, y - 13, 1, 3, '#fff'); r(x + 1, y - 13, 1, 3, '#fff'); }
    // head
    r(x - 5, y - 23, 10, 9, '#e0ac7e'); r(x - 5, y - 15, 10, 1, '#c68e60');
    r(x - 6, y - 25, 12, 4, '#2a1f1a');
    if (d === 'up') r(x - 6, y - 23, 12, 8, '#2a1f1a');
    else if (d === 'down') {
      r(x - 6, y - 22, 2, 5, '#2a1f1a'); r(x + 4, y - 22, 2, 5, '#2a1f1a'); r(x - 3, y - 22, 4, 2, '#2a1f1a');
      r(x - 3, y - 19, 1, 2, '#111'); r(x + 2, y - 19, 1, 2, '#111');
    } else {
      const s = d === 'right' ? 1 : -1;
      if (s > 0) { r(x - 6, y - 22, 6, 6, '#2a1f1a'); r(x + 3, y - 19, 1, 2, '#111'); }
      else { r(x, y - 22, 6, 6, '#2a1f1a'); r(x - 4, y - 19, 1, 2, '#111'); }
    }
  }

  // ---------- Room shell ----------
  function drawRoom() {
    // floor planks
    r(0, 0, W, H, '#1b1b1f');
    for (let y = WALL; y < FLOOR_BOTTOM; y += 8) {
      const row = (y - WALL) / 8;
      r(SIDE, y, W - SIDE * 2, 8, row % 2 ? '#c99a66' : '#d2a571');
      r(SIDE, y + 7, W - SIDE * 2, 1, '#b5864f');
      for (let x = SIDE + ((row * 37) % 48); x < W - SIDE; x += 48) r(x, y, 1, 7, '#b5864f');
    }
    // rug
    r(5.5 * T, 6.5 * T, 7 * T, 3.5 * T, '#d62d20');
    r(5.5 * T + 4, 6.5 * T + 4, 7 * T - 8, 3.5 * T - 8, '#f2e8dc');
    r(5.5 * T + 8, 6.5 * T + 8, 7 * T - 16, 3.5 * T - 16, '#d62d20');
    // back wall
    r(SIDE, 0, W - SIDE * 2, WALL, '#e9e4da');
    for (let x = SIDE + 12; x < W - SIDE; x += 24) r(x, 0, 1, WALL - 6, '#ddd6c9');
    r(SIDE, WALL - 6, W - SIDE * 2, 6, '#8a5a32');
    r(SIDE, WALL - 6, W - SIDE * 2, 1, '#a8744a');
    // window
    r(5 * T - 8, 8, 22, 18, '#8a5a32'); r(5 * T - 6, 10, 18, 14, '#9fd3ff'); r(5 * T + 2, 10, 1, 14, '#8a5a32'); r(5 * T - 6, 17, 18, 1, '#8a5a32');
    // side + front walls
    r(0, 0, SIDE, H, '#2e2a26'); r(W - SIDE, 0, SIDE, H, '#2e2a26');
    r(SIDE, FLOOR_BOTTOM, W - SIDE * 2, H - FLOOR_BOTTOM, '#2e2a26');
    // door gap in the front wall
    r(8 * T, FLOOR_BOTTOM, 2 * T, H - FLOOR_BOTTOM, '#6b4426');
  }

  // ---------- Interaction ----------
  function distToBox(px, py, b) {
    const dx = Math.max(b.x - px, 0, px - (b.x + b.w));
    const dy = Math.max(b.y - py, 0, (py - FEET.h) - (b.y + b.h));
    return Math.hypot(dx, dy);
  }
  function nearest() {
    let best = null, bd = 14;
    for (const o of interactive) {
      const b = o.wall ? { x: o.box.x, y: WALL - 4, w: o.box.w, h: 4 } : o.box;
      const d = distToBox(player.x, player.y, b);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  function approachPoint(o) {
    const b = o.box;
    if (o.wall) return { x: b.x + b.w / 2, y: WALL + 8 };
    const below = { x: b.x + b.w / 2, y: b.y + b.h + 8 };
    if (!hits(below.x, below.y)) return below;
    const right = { x: b.x + b.w + 8, y: b.y + b.h };
    if (!hits(right.x, right.y)) return right;
    return { x: b.x - 8, y: b.y + b.h };
  }
  function faceToward(o) {
    const b = o.box, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const dx = cx - player.x, dy = cy - player.y;
    player.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  }

  // ---------- Input ----------
  const keys = new Set();
  let target = null, pendingOpen = null, stuckT = 0, holding = false, pointerStart = null;
  let modalOpen = false;

  addEventListener('keydown', e => {
    if (modalOpen) { if (e.key === 'Escape') closeModal(); return; }
    if (document.body.classList.contains('classic-on')) return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) { keys.add(k); target = null; pendingOpen = null; e.preventDefault(); }
    if (k === 'e' || k === 'enter' || k === ' ') { const o = nearest(); if (o) { e.preventDefault(); faceToward(o); open(o.id); } }
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));

  function toRoom(e) {
    const rect = cv.getBoundingClientRect();
    return { x: (e.clientX - rect.left) * W / rect.width, y: (e.clientY - rect.top) * H / rect.height };
  }
  function objectAt(p) {
    for (const o of interactive) {
      const b = o.box;
      const top = o.wall ? 6 : (o.id === 'closet' ? 6 : b.y - 32);
      if (p.x >= b.x - 2 && p.x <= b.x + b.w + 2 && p.y >= top && p.y <= b.y + b.h + 4) return o;
    }
    return null;
  }
  const gameEl = document.getElementById('game');
  gameEl.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    holding = true; pointerStart = { t: performance.now(), x: e.clientX, y: e.clientY };
    gameEl.setPointerCapture(e.pointerId);
    target = toRoom(e); pendingOpen = null;
    resumeAudio();
  });
  gameEl.addEventListener('pointermove', e => { if (holding) target = toRoom(e); });
  const endPointer = e => {
    if (!holding) return;
    holding = false;
    const quick = performance.now() - pointerStart.t < 300 && Math.hypot(e.clientX - pointerStart.x, e.clientY - pointerStart.y) < 10;
    const p = toRoom(e);
    const o = quick ? objectAt(p) : null;
    if (o) {
      if (nearest() === o) { target = null; faceToward(o); open(o.id); }
      else { target = approachPoint(o); pendingOpen = o; }
    } else if (!quick) target = null; // drag released: stop
  };
  gameEl.addEventListener('pointerup', endPointer);
  gameEl.addEventListener('pointercancel', endPointer);

  // ---------- Loop ----------
  let last = performance.now();
  function step(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = now / 1000;
    let vx = 0, vy = 0;
    if (!modalOpen) {
      if (keys.has('arrowleft') || keys.has('a')) vx -= 1;
      if (keys.has('arrowright') || keys.has('d')) vx += 1;
      if (keys.has('arrowup') || keys.has('w')) vy -= 1;
      if (keys.has('arrowdown') || keys.has('s')) vy += 1;
      if (pendingOpen && nearest() === pendingOpen) { const o = pendingOpen; pendingOpen = null; target = null; faceToward(o); open(o.id); }
      if (!vx && !vy && target) {
        const dx = target.x - player.x, dy = target.y - player.y, d = Math.hypot(dx, dy);
        if (d < 2.5) {
          target = holding ? target : null;
          if (pendingOpen) { const o = pendingOpen; pendingOpen = null; faceToward(o); open(o.id); }
        } else { vx = dx / d; vy = dy / d; }
      }
    }
    const len = Math.hypot(vx, vy);
    player.moving = false;
    if (len) {
      vx /= len; vy /= len;
      player.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : (vy > 0 ? 'down' : 'up');
      const moved = tryMove(vx * SPEED * dt, vy * SPEED * dt);
      player.moving = moved;
      if (!moved && target && !holding) { stuckT += dt; if (stuckT > 0.35) { target = null; if (pendingOpen && nearest() === pendingOpen) { faceToward(pendingOpen); open(pendingOpen.id); } pendingOpen = null; } }
      else stuckT = 0;
      player.ft += dt; if (player.ft > 0.14) { player.ft = 0; player.frame ^= 1; }
    }

    drawRoom();
    objects.filter(o => o.wall).forEach(o => o.draw(t));
    const sorted = objects.filter(o => !o.wall).map(o => ({ y: o.box.y + o.box.h, draw: () => o.draw(t) }));
    sorted.push({ y: player.y, draw: drawPlayer });
    sorted.sort((a, b) => a.y - b.y).forEach(s => s.draw());

    // prompt
    const n = modalOpen ? null : nearest();
    if (n) {
      const rect = cv.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      const top = n.wall ? 8 : (n.id === 'closet' ? 6 : n.box.y - 34);
      promptEl.style.left = (rect.left - sr.left + (n.box.x + n.box.w / 2) * rect.width / W) + 'px';
      promptEl.style.top = (rect.top - sr.top + top * rect.height / H - 4) + 'px';
      promptEl.innerHTML = '<b>' + (matchMedia('(pointer: coarse)').matches ? 'Tap' : 'E') + '</b> ' + n.label;
      promptEl.hidden = false;
    } else promptEl.hidden = true;

    requestAnimationFrame(step);
  }

  function fit() {
    const g = document.getElementById('game').getBoundingClientRect();
    const availW = g.width - 32, availH = g.height - 80;
    let s = Math.min(availW / W, availH / H);
    if (s >= 2) s = Math.floor(s);
    s = Math.max(1, s);
    cv.style.width = Math.round(W * s) + 'px';
    cv.style.height = Math.round(H * s) + 'px';
  }
  addEventListener('resize', fit);

  // ---------- Modal content ----------
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const views = {
    computer: () => ({
      kicker: 'COMPUTER · SOFTWARE PROJECTS', title: 'Things I\'ve built.',
      body: '<div class="list">' + S.projects.map(p =>
        `<a class="item" href="${esc(p.url)}" target="_blank" rel="noopener"><span class="meta">GITHUB</span><h3>${esc(p.name)}</h3><p>${esc(p.text)}</p></a>`).join('') + '</div>'
    }),
    camera: () => ({
      kicker: 'CAMERA · YOUTUBE', title: 'On camera.',
      body: S.videos.length
        ? '<div class="list">' + S.videos.map(v => `<div class="item"><iframe class="video" src="https://www.youtube-nocookie.com/embed/${esc(v.id)}" title="${esc(v.title)}" allowfullscreen loading="lazy"></iframe><h3>${esc(v.title)}</h3></div>`).join('') + '</div>'
        : '<p class="empty">Videos coming soon.' + (S.links.youtube ? ` Meanwhile, see the <a href="${esc(S.links.youtube)}" target="_blank" rel="noopener">channel</a>.` : '') + '</p>'
    }),
    closet: () => ({
      kicker: 'CLOSET · BRAND DESIGN', title: 'What I\'ve designed.',
      body: S.designs.length
        ? '<div class="list">' + S.designs.map(d => `<${d.url ? `a href="${esc(d.url)}" target="_blank" rel="noopener"` : 'div'} class="item design">${d.image ? `<img src="${esc(d.image)}" alt="${esc(d.name)}">` : ''}<h3>${esc(d.name)}</h3><p>${esc(d.text || '')}</p></${d.url ? 'a' : 'div'}>`).join('') + '</div>'
        : '<p class="empty">Brand designs coming soon.</p>'
    }),
    resume: () => ({
      kicker: 'PAPER ON THE WALL · RESUME', title: S.name + '.',
      body: `<div class="resume"><p>${esc(S.title)}. ${esc(S.intro)}</p><div class="btns"><a class="primary" href="${esc(S.links.resume)}" target="_blank" rel="noopener">Open resume</a><a href="mailto:${esc(S.email)}">Email me</a><a href="${esc(S.links.linkedin)}" target="_blank" rel="noopener">LinkedIn</a><a href="${esc(S.links.github)}" target="_blank" rel="noopener">GitHub</a></div></div>`
    }),
    cart: () => ({
      kicker: 'STORAGE CART · ACHIEVEMENTS', title: 'Badges earned.',
      body: '<p class="legend"><span><i style="background:#1d4ed8"></i>Education</span><span><i style="background:#111"></i>Work</span><span><i style="background:#d62d20"></i>Certification</span></p><div class="badges">' +
        S.achievements.map(a => `<div class="badge ${esc(a.kind)}"><div class="gem">${esc(a.year)}</div><h3>${esc(a.name)}</h3><p>${esc(a.text)}</p></div>`).join('') + '</div>'
    }),
    walkman: () => null
  };

  const modal = document.getElementById('modal');
  let lastFocus = null;
  function open(id) {
    if (id === 'walkman') { music.toggle(); return; }
    const v = views[id] && views[id]();
    if (!v) return;
    document.getElementById('modalKicker').textContent = v.kicker;
    document.getElementById('modalTitle').textContent = v.title;
    document.getElementById('modalBody').innerHTML = v.body;
    lastFocus = document.activeElement;
    modal.hidden = false; modalOpen = true; keys.clear(); target = null;
    document.getElementById('modalClose').focus();
  }
  function closeModal() {
    modal.hidden = true; modalOpen = false;
    const bodyEl = document.getElementById('modalBody'); bodyEl.innerHTML = '';
    if (lastFocus) lastFocus.focus();
  }
  document.getElementById('modalClose').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

  // ---------- Music ----------
  let actx = null;
  function resumeAudio() { if (actx && actx.state === 'suspended') actx.resume(); }
  const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
  // Original chiptune loops: [midi note or 0 for rest, beats]
  const CHIP = [
    { title: 'Server Room Sunrise', tempo: 132, mel: [[72,1],[76,1],[79,1],[76,1],[74,1],[77,1],[81,2],[79,1],[76,1],[72,1],[74,1],[76,2],[0,2]], bass: [48,48,55,55,53,53,55,55] },
    { title: 'Ticket Queue Shuffle', tempo: 116, mel: [[67,0.5],[69,0.5],[72,1],[69,1],[67,1],[64,1],[67,2],[72,0.5],[74,0.5],[76,1],[74,1],[72,1],[69,1],[72,2]], bass: [45,45,52,52,43,43,50,50] },
    { title: 'Island Uptime', tempo: 100, mel: [[76,1.5],[74,0.5],[72,1],[67,1],[69,2],[72,1],[74,1],[76,1],[79,1],[77,2],[76,2]], bass: [48,52,53,55,48,52,50,55] }
  ];
  const music = {
    playing: false, queue: [], idx: 0, audio: null, timer: null,
    shuffle(n) { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    toggle() { this.playing ? this.stop() : this.start(); },
    start() {
      const list = S.music.length ? S.music : CHIP;
      this.queue = this.shuffle(list.length); this.idx = 0; this.playing = true; this.play();
    },
    play() {
      this.clear();
      const real = S.music.length > 0;
      const tr = (real ? S.music : CHIP)[this.queue[this.idx]];
      setNP(tr.title + (tr.artist ? ' · ' + tr.artist : ''));
      if (real) {
        this.audio = new Audio(tr.src); this.audio.play().catch(() => {});
        this.audio.onended = () => this.next();
      } else this.chip(tr);
    },
    chip(tr) {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      resumeAudio();
      const beat = 60 / tr.tempo; let t0 = actx.currentTime + 0.05;
      const master = actx.createGain(); master.gain.value = 0.08; master.connect(actx.destination);
      this.master = master;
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
    clear() {
      clearTimeout(this.timer);
      if (this.audio) { this.audio.pause(); this.audio = null; }
      if (this.master) { this.master.disconnect(); this.master = null; }
    },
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
    const sec = (id) => { const v = views[id](); return `<section><h2>${esc(v.kicker)}</h2>${v.body}</section>`; };
    classic.innerHTML = `<p class="kicker">${esc(S.title.toUpperCase())}</p><h1 class="hero">${esc(S.name)}<span>.</span></h1><p class="lead">${esc(S.intro)}</p>` +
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

  if (matchMedia('(pointer: coarse)').matches) document.getElementById('hint').textContent = 'Hold and drag to walk. Tap something to check it out.';
  else document.getElementById('hint').textContent = 'Walk with WASD or arrow keys, or hold the mouse and drag. Press E or click things to check them out.';

  fit();
  requestAnimationFrame(step);
})();
