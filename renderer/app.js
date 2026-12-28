/* Đàn cá neon: bơi theo đàn (tách – cùng hướng – tụ lại), tò mò theo chuột, tán loạn khi chuột lao tới, ăn mồi. */
(function () {
  'use strict';

  const host = window.fishHost || null;          // có khi chạy trong Electron
  const qs = new URLSearchParams(location.search);
  const cv = document.getElementById('fish');
  const layer = document.getElementById('fx');
  const R = Neon.createRenderer(cv);
  const nin = Ninja.create(document.getElementById('nin')), spi = Spider.create(document.getElementById('spi')), duel = Duel.create(document.getElementById('duel'));
  const STRIDE = R.STRIDE, TOP = R.TOP_FIRST, BIRD = R.BIRD_FIRST;
  const isBird = (f) => f.v >= BIRD;
  const isTop = (f) => f.v >= TOP;                 // cá vây dài: nhìn từ trên, xoay đủ mọi hướng
  const mouthX = (f) => (isTop(f) ? Math.cos(f.hd) : f.faceP * Math.cos(f.pitch));
  const mouthY = (f) => (isTop(f) ? Math.sin(f.hd) : Math.sin(f.pitch));

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rand = (a, b) => a + Math.random() * (b - a);

  const cfg = { count: +qs.get('count') || 16, size: +qs.get('size') || 24, species: qs.get('species') || 'guppy', style: qs.get('style') || 'all', long: qs.get('long') || 'xanh', quiet: qs.get('quiet') === '1' };
  if (cfg.species === 'bachto') cfg.species = 'spider';
  const solo = () => ['ninja', 'spider', 'duel'].includes(cfg.species);      // chọn nhân vật thì không có cá
  const still = qs.get('still') === '1';         // xem tĩnh một con để soi hình vẽ
  if (!host) document.body.classList.add(qs.get('bg') === 'light' ? 'demo-light' : 'demo');

  let W = 0, H = 0, dpr = 1, S = cfg.size / 38, time = 0;
  let data = new Float32Array(64 * STRIDE);

  // các màn hình nằm trong cửa sổ; chạy ngoài ứng dụng thì cả trang là một màn
  const world = World.create();
  let screens = null; try { screens = JSON.parse(qs.get('screens')); } catch (_) { /* một màn */ }
  function setScreens(list) { if (list) screens = list; world.set(screens && screens.length ? screens : [{ x: 0, y: 0, w: W, h: H }]); }
  const here = (x, y) => world.region(x, y);
  function resize() {
    dpr = window.devicePixelRatio || 1;
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); setScreens();
    R.bake(cfg.size * 1.16 * dpr);
  }
  window.addEventListener('resize', resize);
  resize();

  // ───────── đàn cá ─────────
  const fish = [];
  const C = { x: -9999, y: -9999, px: -9999, py: -9999, has: false, inside: false, speed: 0, idle: 99 };
  const T = { x: world.list[0].x + world.list[0].w / 2, y: world.list[0].y + world.list[0].h / 2, timer: 0, trip: false };    // điểm cả đàn hướng tới
  const food = [], bubbles = [];
  let wary = 0;

  // ───────── cử chỉ chuột: lắc qua lại = rắc thức ăn, vẽ vòng tròn = gọi cá lại ─────────
  const trail = [];            // vết chuột ~1.6 giây gần nhất: [x, y, thời điểm]
  let summon = 0, lastGesture = '', lastShake = -99;
  function strokes(axis, since) {      // số lần đổi chiều sau một nét đủ dài
    let dir = 0, run = 0, rev = 0;
    for (let i = 1; i < trail.length; i++) {
      if (trail[i][2] < since) continue;
      const d = trail[i][axis] - trail[i - 1][axis];
      if (Math.abs(d) < 0.5) continue;
      const sg = Math.sign(d);
      if (sg === dir) run += Math.abs(d);
      else { if (dir !== 0 && run >= 26) rev++; dir = sg; run = Math.abs(d); }
    }
    return rev;
  }
  function detectGesture() {
    if (trail.length < 8) return '';
    // lần đầu phải lắc đủ 4 nhịp để khỏi nhầm; đang rắc dở thì 2 nhịp là rắc tiếp
    const need = time - lastShake < 1.5 ? 2 : 4;
    if (strokes(0, time - 1.2) >= need || strokes(1, time - 1.2) >= need) return 'lac';
    // vòng tròn: hướng đi của chuột quay đều một phía gần trọn một vòng
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, turn = 0, px = trail[0][0], py = trail[0][1], pa = null;
    for (let i = 1; i < trail.length; i++) {
      const q = trail[i], dx = q[0] - px, dy = q[1] - py;
      x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]);
      if (dx * dx + dy * dy < 49) continue;          // gom các bước nhỏ lại cho bớt nhiễu
      const a = Math.atan2(dy, dx);
      if (pa !== null) { let da = a - pa; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < 1.6) turn += da; }
      pa = a; px = q[0]; py = q[1];
    }
    return Math.abs(turn) >= 5.5 && x1 - x0 >= 36 && y1 - y0 >= 36 ? 'tron' : '';
  }

  // ───────── trò xếp hình ─────────
  const heart = () => { const a = []; for (let i = 0; i < 72; i++) { const t = i / 72 * 6.2832, s = Math.sin(t); a.push([16 * s * s * s / 17, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17]); } return a; };
  const ring = (k, r1, r2) => { const a = []; for (let i = 0; i < k; i++) { const t = i / k * 6.2832 - 1.5708, r = i & 1 ? r2 : r1; a.push([Math.cos(t) * r, Math.sin(t) * r]); } return a; };
  const SHAPES = {
    thoi: { min: 6, closed: true, pts: () => [[0, -1], [0.9, 0], [0, 1], [-0.9, 0]] },
    tim: { min: 10, closed: true, pts: heart },
    // chữ V: một con dẫn đầu ở mũi, các con còn lại chia đều hai cánh phía sau; mũi luôn chỉ theo hướng bơi ( >  <  V  ^ )
    v: { min: 5, orient: true, custom: (n) => { const a = [[0, 0]]; for (let k = 1; k < n; k++) { const m = Math.ceil(k / 2); a.push([-m * 0.75, (k & 1 ? -1 : 1) * m * 0.66]); } return a; } },
    tron: { min: 6, closed: true, pts: () => ring(48, 1, 1) },
    tamgiac: { min: 6, closed: true, pts: () => [[0, -1], [0.95, 0.72], [-0.95, 0.72]] },
    sao: { min: 25, closed: true, pts: () => ring(10, 1, 0.42) },
  };
  const Fm = { active: false, name: '', t: 0, dur: 0, cx: 0, cy: 0, vx: 0, vy: 0, face: 1, ex: 0, ey: 0, slots: [], orient: false, rot: 0, dx: 1, dy: 0 };
  let _gx = 0, _gy = 0;
  // vị trí thứ k của hình trên màn hình (có xoay theo hướng bơi nếu là chữ V)
  function slotPos(k) {
    const sl = Fm.slots[k];
    if (Fm.orient) { const c = Math.cos(Fm.rot), sn = Math.sin(Fm.rot); _gx = Fm.cx + sl[0] * c - sl[1] * sn; _gy = Fm.cy + sl[0] * sn + sl[1] * c; }
    else { _gx = Fm.cx + sl[0]; _gy = Fm.cy + sl[1]; }
  }
  let nextTrick = 12, queue = [];
  // buổi biểu diễn: left = số hình còn lại sẽ đổi liên tiếp; cont = biểu diễn mãi (bật từ menu)
  const show = { left: 0, cont: qs.get('show') === '1' };

  // n điểm cách đều nhau dọc theo đường viền của hình
  function sampleShape(shape, n) {
    if (shape.custom) return { pts: shape.custom(n), step: 1 };
    const poly = shape.pts(), P = shape.closed ? poly.concat([poly[0]]) : poly, cum = [0];
    for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const total = cum[cum.length - 1], out = [];
    for (let k = 0, i = 1; k < n; k++) {
      const d = shape.closed ? total * k / n : total * k / (n - 1);
      while (i < P.length - 1 && cum[i] < d) i++;
      const q = (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1);
      out.push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * q, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * q]);
    }
    return { pts: out, total, step: shape.closed ? total / n : total / (n - 1) };
  }

  function startTrick(name) {
    const n = fish.length;
    if (n < 5 || food.length) return false;
    if (!name || !SHAPES[name]) {
      if (!queue.length) queue = Object.keys(SHAPES).sort(() => Math.random() - 0.5);
      name = queue.find((k) => SHAPES[k].min <= n && k !== Fm.name) || 'v';
      queue = queue.filter((k) => k !== name);
    }
    const sm = sampleShape(SHAPES[name], n);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const q of sm.pts) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    // cỡ hình: đủ rộng để các con không đè nhau, nhưng không vượt quá màn hình
    let scale = ((cfg.species === 'long' ? 1.6 : cfg.species === 'bird' ? 1.45 : 1.2) * cfg.size + 6) / sm.step;
    let hx = 0, hy = 0; for (const f of fish) { hx += f.x / n; hy += f.y / n; } const zone = here(hx, hy); Fm.r = zone;
    scale = Math.min(scale, (zone.w - 60) / (x1 - x0), (zone.h - 60) / (y1 - y0));
    const ox = (x0 + x1) / 2, oy = (y0 + y1) / 2;
    Fm.slots = sm.pts.map((q) => [(q[0] - ox) * scale, (q[1] - oy) * scale]);
    Fm.ex = (x1 - x0) / 2 * scale; Fm.ey = (y1 - y0) / 2 * scale;
    let mx = 0, my = 0, right = 0;
    for (const f of fish) { mx += f.x; my += f.y; if (f.dir > 0) right++; f.slot = -1; }
    Fm.cx = mx / n; Fm.cy = my / n; Fm.face = right * 2 >= n ? 1 : -1;
    Fm.orient = !!SHAPES[name].orient;
    Fm.dx = Fm.face; Fm.dy = 0;
    if (Fm.orient) {
      Fm.ex = Fm.ey = Math.hypot(Fm.ex, Fm.ey);
      if (Math.random() < 0.4) { Fm.dx = 0; Fm.dy = Fm.cy < zone.y + zone.h / 2 ? 1 : -1; }   // đôi khi bơi dọc để thành V hoặc ^
      Fm.rot = Math.atan2(Fm.dy, Fm.dx);
    }
    // mỗi con nhận vị trí gần mình nhất
    const pairs = [];
    for (let k = 0; k < n; k++) { slotPos(k); for (let i = 0; i < n; i++) pairs.push([Math.hypot(_gx - fish[i].x, _gy - fish[i].y), i, k]); }
    pairs.sort((a, b) => a[0] - b[0]);
    const used = new Uint8Array(n);
    for (const pr of pairs) { if (fish[pr[1]].slot < 0 && !used[pr[2]]) { fish[pr[1]].slot = pr[2]; used[pr[2]] = 1; } }
    Fm.name = name; Fm.active = true; Fm.t = 0;
    Fm.dur = (show.left > 0 || show.cont ? 6.5 : 9) + n * 0.05;   // đang biểu diễn thì đổi hình nhanh hơn
    return true;
  }
  function endTrick(wait) { Fm.active = false; nextTrick = wait || rand(28, 50); }
  // Ctrl+Alt+H: biểu diễn một vòng đủ các hình, hình nọ nối hình kia; bấm tiếp trong lúc đang xếp thì đổi hình ngay
  function showNow() {
    const kinds = Object.keys(SHAPES).filter((k) => SHAPES[k].min <= fish.length).length;
    show.left = Math.max(1, kinds - 1);
    if (!startTrick()) nextTrick = 1;
  }

  function advance(a, sp, dt, face, hd) {
    [a.x, a.y] = world.clampTo(a.x + a.vx * dt, a.y + a.vy * dt, 30);
    a.sp = sp;
    if (face) a.dir = face; else if (Math.abs(a.vx) > 7 * S) a.dir = Math.sign(a.vx);
    const turn = (a.panic > 0 ? 11 : 5.5) * dt;
    a.faceP += clamp(a.dir - a.faceP, -turn, turn);
    const tpitch = clamp(Math.atan2(a.vy, Math.abs(a.vx) + 12 * S), -0.6, 0.6);
    a.pitch += (tpitch - a.pitch) * Math.min(1, dt * 6);
    if (isTop(a)) {
      const want = hd !== undefined ? hd : face ? (face > 0 ? 0 : Math.PI) : sp > 3 ? Math.atan2(a.vy, a.vx) : a.hd;
      const da = Math.atan2(Math.sin(want - a.hd), Math.cos(want - a.hd)), lim = (a.panic > 0 ? 9 : 4.5) * dt;
      const step = clamp(da * Math.min(1, dt * 6), -lim, lim);
      a.hd += step;
      a.bend += (clamp(step / dt * 0.075, -0.24, 0.24) - a.bend) * Math.min(1, dt * 5);      // thân uốn theo khi rẽ
    }
    if (isBird(a)) {          // vỗ vài nhịp rồi dang cánh lướt; rẽ gấp hay hoảng thì vỗ liên tục
      a.flap -= dt;
      if (a.flap <= 0) { a.glide = !a.glide && a.panic <= 0; a.flap = a.glide ? rand(0.5, 1.6) : rand(0.6, 1.5); }
      if (a.panic > 0) a.glide = false;
      const open = Math.cos(a.phase) > 0.96;
      if (!a.glide || !open) a.phase += dt * (a.panic > 0 ? 34 : 24);
    } else a.phase += dt * (isTop(a) ? 3.6 + sp / S * 0.13 : 5 + sp / S * 0.19);
  }
  // bơi về vị trí của mình trong hình rồi giữ đội hình
  function formStep(a, dt) {
    slotPos(a.slot);
    const ex = _gx - a.x, ey = _gy - a.y, d = Math.hypot(ex, ey);
    const gain = 2.8 * Math.min(1, 0.3 + Fm.t / 1.2);
    let ux = ex * gain, uy = ey * gain;
    const um = Math.hypot(ux, uy), cap = 170 * Math.pow(S, 0.7);
    if (um > cap) { ux *= cap / um; uy *= cap / um; }
    const k = Math.min(1, 5 * dt);
    a.vx += (Fm.vx + ux - a.vx) * k; a.vy += (Fm.vy + uy - a.vy) * k;
    advance(a, Math.hypot(a.vx, a.vy), dt, d < 10 * S + 8 ? Fm.face : 0, d < 10 * S + 8 && Fm.orient ? Fm.rot : undefined);
  }

  function makeFish(x, y) {
    return {
      x, y, vx: rand(-40, 40), vy: rand(-8, 8), dir: 1, faceP: Math.random() < 0.5 ? 1 : -1, pitch: 0,
      phase: rand(0, 6.28), sc: rand(0.78, 1.16), seed: rand(0, 100), panic: 0, sp: 0, slot: -1, v: -1, nib: null, fullUntil: 0,
      hd: rand(-3.14, 3.14), bend: 0, flap: rand(0, 1), glide: false,
    };
  }
  // chia kiểu cá: 0 = neon, 1.. = các kiểu cá bảy màu; phát đều từng kiểu để đàn đủ màu
  let bag = [];
  function pickKind() {
    const st = Guppy.STYLES.findIndex((s) => s.key === cfg.style);
    if (cfg.species === 'neon') return 0;
    if (cfg.species === 'bird') return BIRD;
    if (cfg.species === 'long') {
      const k = LongFin.STYLES.findIndex((s) => s.key === cfg.long);
      if (k >= 0) return TOP + k;
      if (!bag.length) bag = LongFin.STYLES.map((s, i) => (s.glow ? TOP + i : -1)).filter((i) => i >= 0).sort(() => Math.random() - 0.5);
      return bag.pop();
    }
    if (cfg.species === 'mix' && fish.filter((f) => f.v === 0).length * 2 < fish.filter((f) => f.v >= 0).length) return 0;
    if (st >= 0) return st + 1;
    if (!bag.length) bag = Guppy.STYLES.map((_, i) => i + 1).sort(() => Math.random() - 0.5);
    return bag.pop();
  }
  function dressAll() {
    bag = [];
    for (const f of fish) f.v = -1;
    for (const f of fish.slice().sort(() => Math.random() - 0.5)) f.v = pickKind();
  }
  function setCount(n) {
    while (fish.length > n) fish.splice((Math.random() * fish.length) | 0, 1);
    if (fish.length < n) {
      const home = world.list[0]; let cx = home.x + home.w / 2, cy = home.y + home.h / 2;
      if (fish.length) { cx = 0; cy = 0; for (const f of fish) { cx += f.x; cy += f.y; } cx /= fish.length; cy /= fish.length; }
      while (fish.length < n) fish.push(makeFish(cx + rand(-150, 150) * S, cy + rand(-80, 80) * S));
    }
    for (const f of fish) if (f.v < 0) f.v = pickKind();
    fish.sort((a, b) => a.sc - b.sc);            // con nhỏ (ở xa) vẽ trước
    if (data.length < fish.length * STRIDE) data = new Float32Array(fish.length * 2 * STRIDE);
  }

  function addBubble(x, y, r) {
    if (bubbles.length > 24 || cfg.species === 'bird') return;
    const el = document.createElement('div'); el.className = 'bubble'; layer.appendChild(el);
    bubbles.push({ el, x, y, r: r || rand(1.0, 2.2), vy: -rand(24, 42), ph: rand(0, 6.28), life: 0, max: rand(2.2, 4.2) });
  }
  // ───────── không làm phiền: cả đàn giữ khoảng cách với con trỏ ─────────
  const quietR = () => { const r = here(C.x, C.y); return Math.min(260, Math.min(r.w, r.h) * 0.32); };
  // chọn chỗ bơi tới sao cho cả đích lẫn đường đi đều xa con trỏ
  // đôi lúc rủ nhau sang màn bên; đích ở màn khác thì đi tới nơi mới đổi ý
  function pickScreen(mx, my, odds) { const l = world.list, i = world.at(mx, my), next = world.from(i); return next.length && Math.random() < odds ? l[next[(Math.random() * next.length) | 0].to] : l[i]; }
  function quietTarget(mx, my) {
    const from = here(mx, my), go = pickScreen(mx, my, 0.4); let best = -1e9;
    for (let i = 0; i < 16; i++) {
      const x = go.x + rand(0.08, 0.92) * go.w, y = go.y + rand(0.1, 0.9) * go.h;
      const dx = x - mx, dy = y - my, q = clamp(((C.x - mx) * dx + (C.y - my) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      const path = Math.hypot(mx + dx * q - C.x, my + dy * q - C.y), end = Math.hypot(x - C.x, y - C.y);
      const score = Math.min(path, quietR() * 1.2) * 2 + Math.min(end, quietR() * 1.8) + rand(0, 80);
      if (score > best) { best = score; T.x = x; T.y = y; }
    }
    T.trip = go !== from; T.timer = T.trip ? 45 : rand(7, 14);
  }
  // ───────── cục mồi dán trên màn hình: cá bu lại rỉa mòn dần ─────────
  const baits = [], crumbs = [];
  const SEG = 48, MAX_BAITS = 3, EAT_SECS = 50;      // một cục được rỉa hết sau khoảng EAT_SECS giây dù đàn đông hay ít
  const bodyLen = (f) => cfg.size * f.sc * (f.v ? 0.88 : 1);
  function addBait(x, y) {
    if (baits.length >= MAX_BAITS) removeBait(baits[0]);
    const r0 = 6.5 + cfg.size * 0.17, half = r0 * 1.3 + 6;
    const r = here(x, y); x = clamp(x, r.x + half, r.x + r.w - half); y = clamp(y, r.y + half, r.y + r.h - half);
    const el = document.createElement('canvas'); el.className = 'bait';
    el.width = el.height = Math.ceil(half * 2 * dpr);
    el.style.cssText = `width:${half * 2}px;height:${half * 2}px;left:${x - half}px;top:${y - half}px`;
    layer.appendChild(el);
    const p1 = rand(0, 6.28), p2 = rand(0, 6.28), rad = new Float32Array(SEG), specks = [];
    for (let k = 0; k < SEG; k++) { const t = k / SEG * 6.2832; rad[k] = r0 * (1 + 0.07 * Math.sin(2 * t + p1) + 0.05 * Math.sin(3 * t + p2)); }
    for (let i = 0; i < 26; i++) { const t = rand(0, 6.28), d = Math.sqrt(Math.random()) * r0 * 1.1; specks.push([Math.cos(t) * d, Math.sin(t) * d, r0 * rand(0.06, 0.12), i % 4]); }
    const b = { el, x, y, r0, half, rad, specks, bites: 0, dirty: true };
    baits.push(b);
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId);
      drag = { b, dx: b.x - e.clientX, dy: b.y - e.clientY }; el.classList.add('held');
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag || drag.b !== b) return;
      if (!(e.buttons & 1)) return endDrag();       // lỡ mất tín hiệu nhả chuột
      moveBait(b, e.clientX + drag.dx, e.clientY + drag.dy);
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, endDrag);
    el.addEventListener('click', (e) => e.stopPropagation());
    return b;
  }
  // ── kéo cục mồi: cửa sổ vốn cho chuột bấm xuyên qua, chỉ nhận chuột khi con trỏ nằm ngay trên cục mồi
  let drag = null, grabbing = false;
  function moveBait(b, x, y) {
    const r = here(x, y); b.x = clamp(x, r.x + b.half, r.x + r.w - b.half); b.y = clamp(y, r.y + b.half, r.y + r.h - b.half);
    b.el.style.left = (b.x - b.half) + 'px'; b.el.style.top = (b.y - b.half) + 'px';
  }
  function endDrag() { if (drag) drag.b.el.classList.remove('held'); drag = null; }
  function updateGrab() {
    const on = !!drag || (C.inside && baits.some((b) => Math.hypot(b.x - C.x, b.y - C.y) < Math.min(b.half - 1, meanRad(b) + 6)));
    if (on !== grabbing) { grabbing = on; if (host) host.grab(on); }
  }
  function removeBait(b) { if (drag && drag.b === b) endDrag(); const i = baits.indexOf(b); if (i >= 0) baits.splice(i, 1); b.el.remove(); }
  function radAt(b, ang) { const k = ((ang / 6.2832 * SEG) % SEG + SEG) % SEG, i = k | 0; return b.rad[i] + (b.rad[(i + 1) % SEG] - b.rad[i]) * (k - i); }
  function meanRad(b) { let s = 0; for (const r of b.rad) s += r; return s / SEG; }
  function drawBait(b) {
    b.dirty = false;
    const g = b.el.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, b.half * 2, b.half * 2); g.translate(b.half, b.half);
    const path = () => {
      const pt = (k) => { const t = (k % SEG) / SEG * 6.2832, r = b.rad[k % SEG]; return [Math.cos(t) * r, Math.sin(t) * r]; };
      g.beginPath();
      for (let k = 0; k <= SEG; k++) { const p = pt(k), q = pt(k + 1), mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (k) g.quadraticCurveTo(p[0], p[1], mx, my); else g.moveTo(mx, my); }
      g.closePath();
    };
    g.save(); g.shadowColor = 'rgba(0,10,24,0.45)'; g.shadowBlur = 3 * dpr; g.shadowOffsetY = 1.5 * dpr; path(); g.fillStyle = '#a8662c'; g.fill(); g.restore();
    const gr = g.createRadialGradient(-b.r0 * 0.3, -b.r0 * 0.4, b.r0 * 0.1, 0, 0, b.r0 * 1.2);
    gr.addColorStop(0, '#edc083'); gr.addColorStop(0.55, '#cd8f4c'); gr.addColorStop(1, '#96561f');
    path(); g.fillStyle = gr; g.fill();
    g.save(); path(); g.clip();
    const cols = ['#7a3d12', '#5f8f35', '#d8442a', '#f6dba4'];
    for (const s of b.specks) { g.fillStyle = cols[s[3]]; g.beginPath(); g.arc(s[0], s[1], s[2], 0, 6.2832); g.fill(); }
    path(); g.strokeStyle = 'rgba(255,232,190,0.55)'; g.lineWidth = b.r0 * 0.14; g.stroke();
    g.restore();
    path(); g.strokeStyle = 'rgba(74,36,8,0.85)'; g.lineWidth = 1; g.stroke();
  }
  function crumb(x, y, dir) {
    if (crumbs.length > 40) return;
    const el = document.createElement('div'); el.className = 'pellet'; layer.appendChild(el);
    crumbs.push({ el, x, y, vx: dir * rand(4, 22), vy: rand(-14, 4), r: rand(0.7, 1.5), life: 0, max: rand(1.0, 2.0) });
  }
  // số con rỉa cùng lúc và khoảng cách giữa chúng tuỳ cỡ cá so với cục mồi
  const biteGap = (b) => Math.max(0.2, 0.40 * cfg.size / (meanRad(b) + cfg.size * 0.35));
  const biteCap = (b) => Math.max(1, Math.min(Math.ceil(fish.length * 0.6), 2 * Math.floor(2.3 / biteGap(b) + 1)));
  function pickSpot(b, side, me) {      // chọn chỗ nhô ra nhất còn trống ở phía bên cá đang đứng
    const gap = biteGap(b);
    let best = null, bs = -1;
    for (let i = 0; i < 9; i++) {
      const phi = rand(-1.2, 1.2);
      if (fish.some((f) => f !== me && f.nib && f.nib.b === b && f.nib.side === side && Math.abs(f.nib.phi - phi) < gap)) continue;
      const r = radAt(b, side > 0 ? phi : Math.PI - phi) + rand(0, b.r0 * 0.1);
      if (r > bs) { bs = r; best = phi; }
    }
    return best;
  }
  function bite(b, a) {
    const ang = a.nib.side > 0 ? a.nib.phi : Math.PI - a.nib.phi, k0 = ang / 6.2832 * SEG;
    const amt = b.r0 * 0.78 * SEG / (3.9 * biteCap(b) * EAT_SECS / 1.05) * rand(0.6, 1.4);
    for (let k = 0; k < SEG; k++) { let d = Math.abs(((k - k0) % SEG + SEG) % SEG); d = Math.min(d, SEG - d); if (d < 7) b.rad[k] = Math.max(1, b.rad[k] - amt * Math.exp(-d * d / 4.84)); }
    b.bites++; b.dirty = true;
    const r = radAt(b, ang);
    if (Math.random() < 0.45) crumb(b.x + Math.cos(ang) * r, b.y + Math.sin(ang) * r, a.nib.side);
    if (Math.random() < 0.04) addBubble(a.x, a.y, 1);
    if (meanRad(b) < b.r0 * 0.24) {     // chỉ còn mẩu vụn: vỡ ra là hết
      for (let i = 0; i < 9; i++) crumb(b.x + rand(-4, 4), b.y + rand(-4, 4), rand(-1, 1));
      removeBait(b);
    }
  }
  function recruit(b, dt) {
    let busy = 0;
    for (const f of fish) if (f.nib && f.nib.b === b) busy++;
    if (busy >= biteCap(b) || Math.random() > dt * 9) return;
    let best = null, bd = 1e9;
    for (const f of fish) {
      if (f.nib || f.panic > 0 || f.fullUntil > time || here(f.x, f.y) !== here(b.x, b.y)) continue;
      const d = Math.hypot(f.x - b.x, f.y - b.y);
      if (d < bd) { bd = d; best = f; }
    }
    if (!best || bd > b.r0 + 150 + cfg.size * 3) return;
    const side = best.x > b.x ? 1 : -1, phi = pickSpot(b, side, best);
    if (phi !== null) best.nib = { b, side, phi, back: 0, away: 0, left: 3 + (Math.random() * 6 | 0) };
  }
  // áp miệng vào mồi, rỉa một miếng, lùi ra một chút rồi vào rỉa tiếp
  function nibStep(a, dt) {
    const q = a.nib, b = q.b, L = bodyLen(a), dir = -q.side, pt = clamp(-q.phi * 0.8, -0.85, 0.85);
    const ang = q.side > 0 ? q.phi : Math.PI - q.phi, r = radAt(b, ang);
    if (q.back > 0) q.back -= dt;
    const off = L * 0.5 + (q.back > 0 ? q.away : -1.5);
    const gx = b.x + Math.cos(ang) * r - dir * Math.cos(pt) * off, gy = b.y + Math.sin(ang) * r - Math.sin(pt) * off;
    const ex = gx - a.x, ey = gy - a.y, d = Math.hypot(ex, ey), cap = 175 * Math.pow(S, 0.7) + 25;
    let ux = ex * 6, uy = ey * 6;
    const um = Math.hypot(ux, uy); if (um > cap) { ux *= cap / um; uy *= cap / um; }
    const k = Math.min(1, 9 * dt);
    a.vx += (ux - a.vx) * k; a.vy += (uy - a.vy) * k;
    const near = d < L * 0.9 + 6;
    advance(a, Math.hypot(a.vx, a.vy), dt, near ? dir : 0, near ? Math.atan2(Math.sin(pt), dir * Math.cos(pt)) : undefined);
    if (near) a.pitch += (pt - a.pitch) * Math.min(1, dt * 14);
    if (q.back <= 0 && d < 3 + L * 0.05 && (isTop(a) ? mouthX(a) * dir * Math.cos(pt) + mouthY(a) * Math.sin(pt) > 0.9 : a.faceP * dir > 0.8)) {
      bite(b, a);
      if (--q.left <= 0) { a.nib = null; a.fullUntil = time + rand(1.5, 5); return; }
      q.back = rand(0.35, 0.95); q.away = L * rand(0.15, 0.45);
      if (Math.random() < 0.35) { const np = pickSpot(b, q.side, a); if (np !== null) q.phi = np; }
    }
  }

  function feed(x) {
    if (solo()) return;
    const near = C.inside && !cfg.quiet;          // đang không làm phiền thì thả mồi ở chỗ đàn cá, không ở con trỏ
    const cx = x !== undefined ? x : near ? C.x : cfg.quiet ? T.x : here(T.x, T.y).x + rand(0.3, 0.7) * here(T.x, T.y).w, r = here(cx, near ? C.y : T.y);
    const y0 = r.y + (x !== undefined ? 8 : near ? Math.max(8, C.y - r.y - 30) : cfg.quiet ? Math.max(8, T.y - r.y - 30) : 8);
    for (let i = 0; i < 8; i++) {
      const el = document.createElement('div'); el.className = 'pellet'; layer.appendChild(el);
      food.push({ el, x: clamp(cx + rand(-60, 60), r.x + 10, r.x + r.w - 10), floor: r.y + r.h - 8, y: y0 + rand(-12, 16), vy: rand(16, 26), ph: rand(0, 6.28), age: 0, r: rand(1.4, 2.0) });
    }
  }

  function update(dt) {
    time += dt;
    const n = fish.length;

    // chuột
    if (C.has) {
      const cs = Math.hypot(C.x - C.px, C.y - C.py) / dt;
      C.px = C.x; C.py = C.y;
      C.speed += (cs - C.speed) * Math.min(1, dt * 14);
      if (cs > 6) C.idle = 0; else C.idle += dt;
      trail.push([C.x, C.y, time]);
      while (trail.length && trail[0][2] < time - 1.6) trail.shift();
    }
    C.inside = C.has && world.inside(C.x, C.y, 0);
    if (wary > 0) wary -= dt;
    if (summon > 0) summon -= dt;
    if (solo()) return;
    if (C.inside && !cfg.quiet && !drag) {
      const gs = detectGesture();
      if (gs) {   // được gọi: hết sợ, cả đàn ùa lại chỗ con trỏ
        summon = 5; lastGesture = gs; wary = 0; trail.length = 0;
        if (gs === 'lac') { lastShake = time; if (food.length < 60) feed(); }   // lắc chuột = rắc thức ăn, lắc tiếp thì rắc tiếp
        for (const f of fish) f.panic = 0;
      }
    }

    // tâm đàn
    let mx = 0, my = 0;
    for (const f of fish) { mx += f.x; my += f.y; }
    if (n) { mx /= n; my /= n; }

    // chuột lao vụt qua → cả đám tán loạn
    if (C.inside && C.speed > 1400 && summon <= 0 && !cfg.quiet && !drag) {
      const rr = 150 * S + 70;
      let hit = 0;
      for (const f of fish) {
        const dx = f.x - C.x, dy = f.y - C.y, d = Math.hypot(dx, dy);
        if (d < rr && f.panic <= 0) {
          const k = rand(230, 330) * Math.sqrt(S) / (d || 1);
          f.vx = dx * k + rand(-40, 40); f.vy = dy * k * 0.7 + rand(-40, 40);
          f.panic = rand(0.7, 1.2); hit++;
          if (Math.random() < 0.25) addBubble(f.x, f.y);
        }
      }
      if (hit) { wary = 2.2; show.left = 0; if (Fm.active) endTrick(show.cont ? 5 : rand(18, 30)); }
    }

    // đích của cả đàn: theo chuột khi chuột vừa động đậy, còn không thì lang thang
    const avoid = cfg.quiet && C.inside, QR = quietR();
    // cục mồi gần đàn nhất; đang không làm phiền thì chờ con trỏ đi xa mới bơi tới
    let bait = null, bdist = 1e9;
    if (summon <= 0) for (const b of baits) {
      if (avoid && Math.hypot(b.x - C.x, b.y - C.y) < QR) continue;
      const d = Math.hypot(b.x - mx, b.y - my); if (d < bdist) { bdist = d; bait = b; }
    }
    const follow = C.inside && !cfg.quiet && !bait && (summon > 0 || (wary <= 0 && C.idle < 7));
    let pull = 30;
    if (bait) {     // con chưa tới lượt thì lượn vòng quanh cục mồi
      const rr = meanRad(bait) + cfg.size * 2.2 + 14;
      const r = here(bait.x, bait.y); T.x = clamp(bait.x + Math.cos(time * 0.55) * rr * 1.4, r.x + 20, r.x + r.w - 20); T.y = clamp(bait.y + Math.sin(time * 0.55) * rr * 0.8, r.y + 20, r.y + r.h - 20);
      pull = 85; T.timer = 0; T.trip = false;
      if (!Fm.active) recruit(bait, dt);
    } else if (follow) { T.x = C.x; T.y = C.y; pull = summon > 0 ? 210 : 70; T.timer = 0; T.trip = false; }
    else {
      T.timer -= dt;
      if (avoid) {
        // con trỏ tới gần đích hoặc gần đàn thì đổi hướng đi chỗ khác ngay
        const close = Math.hypot(T.x - C.x, T.y - C.y) < QR * 1.15 || (!T.trip && Math.hypot(mx - C.x, my - C.y) < QR && T.timer < 6);
        if (T.timer <= 0 || close || Math.hypot(T.x - mx, T.y - my) < 70 * S) quietTarget(mx, my);
      } else if (T.timer <= 0 || Math.hypot(T.x - mx, T.y - my) < 70 * S) {
        const from = here(mx, my), go = pickScreen(mx, my, 0.45); T.x = go.x + rand(0.12, 0.88) * go.w; T.y = go.y + rand(0.15, 0.85) * go.h; T.trip = go !== from; T.timer = T.trip ? 45 : rand(7, 14);
      }
    }
    if (avoid && Fm.active && Math.abs(C.x - Fm.cx) < Fm.ex + 70 && Math.abs(C.y - Fm.cy) < Fm.ey + 70) { show.left = 0; endTrick(); }
    if (Fm.active) {
      Fm.t += dt;
      if (food.length || Fm.slots.length !== n) endTrick(show.left > 0 || show.cont ? 1.5 : 0);
      else if (Fm.t > Fm.dur) {
        if (show.left > 0 || (show.cont && !cfg.quiet)) { if (show.left > 0) show.left--; if (!startTrick()) endTrick(2); }   // nối ngay hình kế tiếp
        else endTrick();
      } else {
        const sp = Math.pow(S, 0.7);
        if (follow) {   // có chuột: cả hình kéo tới ôm lấy con trỏ
          const dx = C.x - Fm.cx, dy = C.y - Fm.cy, d = Math.hypot(dx, dy) || 1, v = Math.min((summon > 0 ? 240 : 80) * sp, d * 1.5);
          Fm.vx = dx / d * v; Fm.vy = dy / d * v;
        } else {        // không thì cả đội hình thong thả trôi ngang
          Fm.vx = Fm.dx * 20 * sp; Fm.vy = Fm.dy * 20 * sp + (Fm.orient ? 0 : Math.sin(time * 0.6) * 5);
        }
        Fm.cx += Fm.vx * dt; Fm.cy += Fm.vy * dt;
        const { x: rx, y: ry, w: rw, h: rh } = Fm.r, bx0 = Math.min(Fm.ex + 24, rw / 2), by0 = Math.min(Fm.ey + 24, rh / 2);
        // hình to gần bằng cả màn hình: đứng giữa, đừng đảo hướng ở hai mép mỗi khung hình
        if (bx0 > rw / 2 - 8) { Fm.cx = rx + rw / 2; Fm.vx = 0; }
        else if (Fm.cx < rx + bx0) { Fm.cx = rx + bx0; if (Fm.dx < 0) Fm.dx = 1; } else if (Fm.cx > rx + rw - bx0) { Fm.cx = rx + rw - bx0; if (Fm.dx > 0) Fm.dx = -1; }
        if (by0 > rh / 2 - 8) { Fm.cy = ry + rh / 2; Fm.vy = 0; if (Fm.dy) { Fm.dy = 0; Fm.dx = Fm.dx || Fm.face; } }
        else if (Fm.cy < ry + by0) { Fm.cy = ry + by0; if (Fm.dy < 0) Fm.dy = 1; } else if (Fm.cy > ry + rh - by0) { Fm.cy = ry + rh - by0; if (Fm.dy > 0) Fm.dy = -1; }
        if (Math.abs(Fm.vx) > 6) Fm.face = Math.sign(Fm.vx);
        if (Fm.orient && Math.hypot(Fm.vx, Fm.vy) > 6) {   // mũi chữ V xoay dần theo hướng đang bơi
          let da = Math.atan2(Fm.vy, Fm.vx) - Fm.rot;
          da = Math.atan2(Math.sin(da), Math.cos(da));
          Fm.rot += clamp(da, -2.2 * dt, 2.2 * dt);
        }
      }
    } else if (!food.length && !bait && wary <= 0 && (!cfg.quiet || show.left > 0)) {   // không làm phiền: không tự xếp hình
      nextTrick -= dt;
      if (nextTrick <= 0 && !startTrick()) nextTrick = 20;
    }

    const cruise = (bait ? (bdist > 220 ? 105 : 58) : follow ? 62 : T.trip && !Fm.active ? 92 : 44 + 16 * Math.sin(time * 0.13)) * Math.pow(S, 0.7) * (cfg.species === 'bird' ? 2.1 : 1);

    const rSep = 42 * S, rNb = 130 * S, m = 46;
    for (let i = 0; i < n; i++) {
      const a = fish[i];
      if (a.nib) {
        const b = a.nib.b;
        if (Fm.active || a.panic > 0 || summon > 0 || !baits.includes(b) || (avoid && Math.hypot(a.x - C.x, a.y - C.y) < QR * 0.85)) a.nib = null;
        else { nibStep(a, dt); continue; }
      }
      if (Fm.active && a.panic <= 0 && a.slot >= 0 && a.slot < Fm.slots.length) { formStep(a, dt); continue; }
      let sx = 0, sy = 0, ax = 0, ay = 0, cx = 0, cy = 0, nb = 0;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const b = fish[j], dx = b.x - a.x, dy = b.y - a.y;
        const de = isTop(a) ? Math.hypot(dx, dy) / 1.25 : Math.hypot(dx / 1.25, dy / 0.6);       // cá dài theo chiều ngang nên giãn cách ngang rộng hơn
        if (de < rSep && de > 0.01) { const w = (1 - de / rSep) / de; sx -= dx * w; sy -= dy * w; }
        if (dx * dx + dy * dy < rNb * rNb) { ax += b.vx; ay += b.vy; cx += b.x; cy += b.y; nb++; }
      }
      let fx = sx * 300, fy = sy * 300;
      if (nb) {
        const loose = a.panic > 0 ? 0.25 : 1;
        fx += (ax / nb - a.vx) * 1.3 * loose; fy += (ay / nb - a.vy) * 1.3 * loose;
        fx += clamp((cx / nb - a.x) * 0.42, -50, 50) * loose; fy += clamp((cy / nb - a.y) * 0.42, -50, 50) * loose;
      }
      // hướng về đích chung
      let tx = T.x, ty = T.y, tp = pull;
      if (food.length) {   // có mồi: con nào cũng lao tới viên gần nhất
        let bd = 520 * 520, best = null;
        for (const p of food) { const d2 = (p.x - a.x) * (p.x - a.x) + (p.y - a.y) * (p.y - a.y); if (d2 < bd) { bd = d2; best = p; } }
        if (best) { tx = best.x - (isTop(a) ? mouthX(a) : a.faceP) * cfg.size * a.sc * 0.45; ty = best.y - (isTop(a) ? mouthY(a) * cfg.size * a.sc * 0.45 : 0); tp = 150; }
      }
      if (a.panic <= 0) {
        [tx, ty] = world.via(a.x, a.y, tx, ty);      // đích ở màn khác thì đi qua cửa
        const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy) || 1;
        const w = tp * clamp(d / (200 * S), 0.12, 1);
        fx += dx / d * w; fy += dy / d * w;
      }
      for (const b of baits) {      // không bơi đè lên cục mồi
        const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 1, ring = meanRad(b) + cfg.size * 1.1 + 6;
        if (d < ring) { const w = (1 - d / ring) * 420; fx += dx / d * w; fy += dy / d * w; }
      }
      // không đè lên con trỏ: lượn vòng quanh
      let hurry = 0;
      if (avoid) {
        const dx = a.x - C.x, dy = a.y - C.y, d = Math.hypot(dx, dy) || 1;
        if (d < QR) {
          hurry = 1 - d / QR;
          const w = 160 + 700 * hurry, side = (T.x - a.x) * -dy + (T.y - a.y) * dx > 0 ? 1 : -1;   // vừa lùi ra vừa lượn vòng về phía đích
          fx += (dx - dy * side * 0.5) / d * w; fy += (dy + dx * side * 0.5) / d * w;
        }
      } else if (C.inside && !food.length) {
        const dx = a.x - C.x, dy = a.y - C.y, d = Math.hypot(dx, dy) || 1, ring = 44 * S + 22;
        if (d < ring) { const w = (1 - d / ring) * 280; fx += dx / d * w; fy += dy / d * w; }
      }
      // mỗi con lắc lư một chút cho tự nhiên
      fx += Math.cos(a.seed + time * 0.7) * 16; fy += Math.sin(a.seed * 1.7 + time * 0.9) * 13;
      // mép màn hình
      const ri = world.at(a.x, a.y), r = world.list[ri], op = world.open(ri, a.x, a.y), l = a.x - r.x, u = a.y - r.y;      // mép có cửa thì không đẩy ngược lại
      if (l < m && !op[0]) fx += (m - l) / m * 320; else if (l > r.w - m && !op[1]) fx -= (l - (r.w - m)) / m * 320;
      if (u < m && !op[2]) fy += (m - u) / m * 320; else if (u > r.h - m && !op[3]) fy -= (u - (r.h - m)) / m * 320;

      a.vx += fx * dt; a.vy += fy * dt;
      if (!isTop(a)) a.vy *= 1 - Math.min(1, 0.9 * dt);                  // cá thích bơi ngang hơn bơi dọc
      let sp = Math.hypot(a.vx, a.vy) || 0.001;
      const want = hurry > 0 ? cruise + 240 * Math.sqrt(hurry) : a.panic > 0 ? 250 * Math.sqrt(S) : (summon > 0 && Math.hypot(a.x - C.x, a.y - C.y) > 100 * S + 40 ? 185 * Math.pow(S, 0.7) : food.length ? 110 * Math.pow(S, 0.7) : cruise) * (0.9 + 0.2 * a.sc);
      const k = 1 + (want - sp) / sp * Math.min(1, (a.panic > 0 ? 1.2 : 2.4) * dt);
      a.vx *= k; a.vy *= k; sp *= k;
      if (!isTop(a) && Math.abs(a.vy) > sp * 0.62) a.vy = Math.sign(a.vy) * sp * 0.62;
      if (a.panic > 0) a.panic -= dt;

      advance(a, sp, dt, 0);
    }

    for (const b of baits) if (b.dirty) drawBait(b);
    for (let i = crumbs.length - 1; i >= 0; i--) {
      const p = crumbs[i];
      p.life += dt; p.vy += 16 * dt; p.vx *= 1 - Math.min(1, 1.5 * dt); p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.life > p.max) { p.el.remove(); crumbs.splice(i, 1); }
    }

    // mồi
    for (let i = food.length - 1; i >= 0; i--) {
      const p = food[i];
      p.age += dt;
      if (p.y < p.floor) { p.y += p.vy * dt; p.x += Math.sin(p.age * 2 + p.ph) * 5 * dt; }
      let eaten = false;
      for (const f of fish) {
        const L = cfg.size * f.sc, hx = f.x + mouthX(f) * L * 0.5, hy = f.y + mouthY(f) * L * 0.5;
        if (Math.hypot(p.x - hx, p.y - hy) < (isBird(f) ? 15 : 6) + 3 * S) { eaten = true; break; }
      }
      if (eaten || p.age > 40) { if (eaten && Math.random() < 0.4) addBubble(p.x, p.y, 1.1); p.el.remove(); food.splice(i, 1); }
    }
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const q = bubbles[i];
      q.life += dt; q.y += q.vy * dt; q.x += Math.sin(q.life * 4 + q.ph) * 8 * dt;
      if (q.life > q.max || q.y < -10) { q.el.remove(); bubbles.splice(i, 1); }
    }
  }

  function render() {
    const n = fish.length;
    for (let i = 0; i < n; i++) {
      const f = fish[i], o = i * STRIDE;
      const top = isTop(f), face = top ? 1 : Math.abs(f.faceP) < 0.06 ? 0.06 * f.dir : f.faceP;
      const sn = clamp(f.sp / (150 * Math.sqrt(S)), 0, 1);
      data[o] = f.x * dpr; data[o + 1] = f.y * dpr; data[o + 2] = cfg.size * f.sc * dpr * (f.v ? 0.88 : 1); data[o + 3] = face;
      data[o + 4] = top ? f.hd : f.pitch; data[o + 5] = f.phase; data[o + 6] = 0.03 + 0.055 * sn;
      data[o + 7] = 0.55 + 0.35 * Math.sin(time * 1.7 + f.seed) + (f.panic > 0 ? 0.6 : 0) + (Fm.active ? 0.30 : 0);
      data[o + 8] = 0.80 + 0.20 * (f.sc - 0.78) / 0.38; data[o + 9] = cfg.quiet && C.inside ? clamp(0.2 + (Math.hypot(f.x - C.x, f.y - C.y) - 45) / 130, 0.2, 1) : 1;   // sát con trỏ thì mờ đi
      if (top) data[o + 6] *= 0.85;
      data[o + 10] = isBird(f) ? BIRD + Math.min(Swallow.POSES - 1, Math.floor((0.5 - 0.5 * Math.cos(f.phase)) * Swallow.POSES)) : f.v; data[o + 11] = f.bend;
    }
    const lift = cfg.species === 'bird' ? 2.4 : 1;          // chim bay cao hơn nên bóng rơi xa hơn
    R.draw(data, n, [2 * S * dpr * lift, 5 * S * dpr * lift]);

    for (const q of bubbles) {
      const a = clamp(Math.min(q.life * 4, (q.max - q.life) * 1.5), 0, 1), d = 2 * q.r;
      q.el.style.cssText = `width:${d.toFixed(1)}px;height:${d.toFixed(1)}px;opacity:${a.toFixed(2)};transform:translate3d(${(q.x - q.r).toFixed(1)}px,${(q.y - q.r).toFixed(1)}px,0)`;
    }
    for (const p of crumbs) p.el.style.cssText = `width:${(2 * p.r).toFixed(1)}px;height:${(2 * p.r).toFixed(1)}px;border-width:0.4px;opacity:${clamp((p.max - p.life) * 2, 0, 1).toFixed(2)};transform:translate3d(${(p.x - p.r).toFixed(1)}px,${(p.y - p.r).toFixed(1)}px,0)`;
    for (const p of food) {
      const d = 2 * p.r;
      p.el.style.cssText = `width:${d.toFixed(1)}px;height:${d.toFixed(1)}px;opacity:${clamp((40 - p.age) / 4, 0, 1).toFixed(2)};transform:translate3d(${(p.x - p.r).toFixed(1)}px,${(p.y - p.r).toFixed(1)}px,0)`;
    }
  }

  let last = performance.now();
  function stepSolo(dt) {
    ninAt = Math.min(ninAt, world.list.length - 1); nin.update(dt, ninjaEnv()); nin.draw();
    // nhân vật tơ và trận đấu ở trọn trong màn chính: khung vẽ chỉ phủ màn đó
    const r = world.list[0], box = [r.x, r.y, r.w, r.h].join(); if (box !== spiBox) { spiBox = box; for (const c of homeCvs) Object.assign(c.style, { left: r.x + 'px', top: r.y + 'px', right: 'auto', bottom: 'auto', width: r.w + 'px', height: r.h + 'px' }); }
    spi.update(dt, envOf(r)); spi.draw(); duel.update(dt, envOf(r)); duel.draw();
  }
  // toạ độ tính riêng trong từng màn
  const homeCvs = ['spi', 'duel'].map((id) => document.getElementById(id)); let ninAt = 0, spiBox = '';
  const envOf = (r) => ({ W: r.w, H: r.h, dpr, size: cfg.size, cx: C.x - r.x, cy: C.y - r.y, inside: C.inside && here(C.x, C.y) === r, quiet: cfg.quiet, speed: C.speed });
  // ninja: thêm khung vẽ cả cửa sổ và danh sách màn kề bên để nhảy sang
  function ninjaEnv() {
    const r = world.list[ninAt];
    return Object.assign(envOf(r), { ox: r.x, oy: r.y, cw: W, ch: H, hops: world.from(ninAt).map((g) => { const t = world.list[g.to]; return { dx: r.x - t.x, dy: r.y - t.y, W: t.w, H: t.h, enter: () => { ninAt = g.to; return ninjaEnv(); }, ok: (x, y) => world.inside(x + t.x, y + t.y, 6) }; }) });
  }
  // đổi giữa đàn và nhân vật: nhân vật ra thì cá, mồi, bong bóng đều dọn sạch
  function cast() {
    nin.set(cfg.species === 'ninja' && !still); spi.set(cfg.species === 'spider' && !still); duel.set(cfg.species === 'duel' && !still);
    if (solo()) { bait('clear'); for (const list of [food, crumbs, bubbles]) { for (const p of list) p.el.remove(); list.length = 0; } if (Fm.active) endTrick(20); show.left = 0; }
    setCount(still ? 1 : solo() ? 0 : cfg.count);
  }
  // có nhân vật thì ẩn hẳn khung vẽ cá: khung trong suốt phủ nhiều màn vẫn tốn công ghép hình (nhân vật tự ẩn khung của mình)
  let fishShown = true;
  function showLayers() { const on = !solo(); if (on !== fishShown) { fishShown = on; cv.style.display = on ? '' : 'none'; } }
  function frame(now) {
    window.__frames = (window.__frames || 0) + 1;
    const dt = clamp((now - last) / 1000, 0.001, 0.05);
    last = now;
    if (still) {
      const f = fish[0];
      f.x = W / 2; f.y = H / 2; f.faceP = +(qs.get('face') || 1); f.dir = f.faceP; f.pitch = 0; f.hd = 0; f.bend = 0; f.phase = 1.2; f.sp = 30; f.sc = 1; time = 1;
    } else update(dt);
    updateGrab();
    showLayers();
    if (!solo()) render();
    stepSolo(dt);
    requestAnimationFrame(frame);
  }

  // ───────── đầu vào ─────────
  function setCursor(x, y) {
    if (!C.has) { C.px = x; C.py = y; C.has = true; }
    C.x = x; C.y = y;
  }
  // mode: undefined = dán tại con trỏ, 'auto' = tự chọn chỗ trống xa con trỏ (gọi từ menu), 'clear' = gỡ hết
  function bait(mode) {
    if (mode === 'clear') { for (const b of baits.slice()) removeBait(b); return; }
    if (solo()) return;
    if (mode !== 'auto' && C.has && world.inside(C.x, C.y, 0)) { addBait(C.x, C.y); return; }
    let best = null, bs = -1;
    for (let i = 0; i < 12; i++) {
      const r = here(T.x, T.y), x = r.x + rand(0.2, 0.8) * r.w, y = r.y + rand(0.2, 0.8) * r.h;
      let s = Math.hypot(x - C.x, y - C.y); for (const b of baits) s = Math.min(s, Math.hypot(x - b.x, y - b.y));
      s = Math.min(s, 420) + rand(0, 40);
      if (s > bs) { bs = s; best = [x, y]; }
    }
    addBait(best[0], best[1]);
  }
  let baking = 0;
  function applyConfig(nc) {
    if (nc.species === 'bachto') nc = Object.assign({}, nc, { species: 'spider' });
    if (nc.size && +nc.size !== cfg.size) { cfg.size = +nc.size; S = cfg.size / 38; clearTimeout(baking); baking = setTimeout(() => R.bake(cfg.size * 1.16 * dpr), 160); }   // đang kéo thì chỉ phóng hình cũ, dừng tay mới vẽ lại cho nét
    if ((nc.species && nc.species !== cfg.species) || (nc.style && nc.style !== cfg.style) || (nc.long && nc.long !== cfg.long)) { cfg.species = nc.species || cfg.species; cfg.long = nc.long || cfg.long; cfg.style = nc.style || cfg.style; if (solo() || !fish.length) bag = []; else dressAll(); cast(); }
    if (nc.count && +nc.count !== cfg.count) { cfg.count = +nc.count; if (!solo()) setCount(cfg.count); }
    if ('quiet' in nc && !!nc.quiet !== cfg.quiet) { cfg.quiet = !!nc.quiet; summon = 0; trail.length = 0; T.timer = 0; if (!cfg.quiet) nextTrick = Math.max(nextTrick, 8); }
    if ('show' in nc && !!nc.show !== show.cont) { show.cont = !!nc.show; if (show.cont) { if (!Fm.active) nextTrick = 0.5; } else show.left = 0; }
  }

  function skill(name) {
    if (cfg.species === 'spider') {
      if (name === 'rescue') spi.rescue(); else if (name === 'net') spi.net(); else spi.tease();
    } else if (cfg.species === 'duel') duel.start(name === 'again' ? 0 : name === 'final' ? 5 : 4);
    else if (cfg.species === 'ninja' && !name) nin.jutsu();
  }
  if (host) {
    host.onCursor(setCursor);
    host.onConfig(applyConfig);
    host.onFeed((x) => feed(x));
    host.onTrick(() => { if (!solo()) showNow(); });
    host.onBait(bait);
    host.onSkill(skill);
    host.onScreens(setScreens);
    host.icon(Neon.renderIcon(1024).toDataURL('image/png'));
  } else {
    window.addEventListener('mousemove', (e) => setCursor(e.clientX, e.clientY));
    window.addEventListener('mouseleave', () => { C.x = C.y = -9999; });
    window.addEventListener('click', (e) => feed(e.clientX));
    window.addEventListener('keydown', (e) => { if (e.key === 'h') showNow(); if (e.key === 'b') bait(); if (e.key === 'n') skill(); });
  }

  window.__school = { nin, spi, duel, world, setScreens, get ninAt() { return ninAt; }, stepSolo, cfg, baits, bait, addBait, meanRad, fish, C, T, feed, applyConfig, setCursor, food, Fm, show, showNow, gesture: () => ({ summon, last: lastGesture }), trick: startTrick, icon: () => Neon.renderIcon(256), step: (n) => { for (let i = 0; i < n; i++) update(1 / 60); render(); } };

  cast();
  requestAnimationFrame(frame);
})();
