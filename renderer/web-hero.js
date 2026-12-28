/* Spider-Man web motion and the existing May rescue. */
(function () {
  'use strict';
  const TAU = Math.PI * 2, G = 1700, SWING_G = 1150;      // trọng lực lúc bay và lúc đu
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const mix = (a, b, t) => a + (b - a) * t;
  const LINE = '#151b2b', COAT = '#f7f4ec', JADE = '#2fe0b5', GOLD = '#f2b640';

  // đầu, cổ, hông | tay nắm tơ: khuỷu, bàn | tay kia: khuỷu, bàn | chân trước: gối, bàn | chân sau: gối, bàn
  const POSES = {
    swing: [-0.07, 0.25, -0.04, 0.38, -0.11, 0.6, 0.05, 0.2, 0, 0, -0.19, 0.4, -0.3, 0.27, 0.08, 0.65, -0.03, 0.83, -0.22, 0.75, -0.42, 0.8],
    reach: [-0.05, 0.26, -0.02, 0.39, 0, 0.61, 0.07, 0.21, 0, 0, 0.14, 0.42, 0.28, 0.3, 0.19, 0.6, 0.27, 0.79, 0.12, 0.72, 0.04, 0.91],
    fly: [0.11, 0.3, 0.03, 0.4, -0.13, 0.55, 0.2, 0.36, 0.36, 0.25, -0.11, 0.29, -0.26, 0.2, 0.07, 0.58, -0.03, 0.74, -0.29, 0.62, -0.47, 0.56],
    tuck: [0.07, 0.35, 0, 0.43, -0.11, 0.56, 0.13, 0.5, 0.13, 0.61, 0.03, 0.56, 0.1, 0.65, 0.1, 0.49, 0.04, 0.67, 0.05, 0.56, -0.04, 0.71],
    star: [0, 0.27, 0, 0.4, 0, 0.6, 0.16, 0.33, 0.31, 0.2, -0.16, 0.33, -0.31, 0.2, 0.14, 0.71, 0.27, 0.88, -0.14, 0.71, -0.27, 0.88],
    sit: [0, 0.27, 0, 0.4, 0, 0.64, -0.17, 0.46, -0.21, 0.28, 0.16, 0.48, 0.27, 0.33, 0.17, 0.63, 0.19, 0.83, 0.12, 0.67, 0.08, 0.87],
  };
  POSES.daze = [0.05, 0.32, 0, 0.42, -0.04, 0.63, 0.1, 0.55, 0.07, 0.7, -0.1, 0.55, -0.13, 0.7, 0.05, 0.78, 0, 0.94, -0.09, 0.77, -0.13, 0.93];
  // cứu người: tung lụa, ôm Mây, co chân lúc hạ xuống, vẫy chào
  POSES.toss = [-0.01, 0.27, -0.03, 0.39, -0.07, 0.61, 0.05, 0.2, 0, 0, 0.13, 0.42, 0.3, 0.47, 0.1, 0.68, 0.03, 0.87, -0.17, 0.75, -0.35, 0.83];
  POSES.hold = [-0.02, 0.26, -0.04, 0.39, -0.05, 0.62, 0.04, 0.2, 0, 0, 0.12, 0.52, 0.3, 0.52, 0.06, 0.76, -0.02, 0.93, -0.11, 0.77, -0.21, 0.9];
  POSES.perch = [-0.02, 0.26, -0.04, 0.39, -0.06, 0.6, 0.04, 0.2, 0, 0, 0.12, 0.52, 0.28, 0.54, 0.08, 0.6, 0.01, 0.76, -0.02, 0.64, -0.12, 0.76];
  POSES.wave = [0.01, 0.26, -0.02, 0.39, -0.05, 0.61, 0.05, 0.2, 0, 0, 0.13, 0.44, 0.26, 0.35, 0.09, 0.7, 0.02, 0.87, -0.06, 0.74, -0.15, 0.88];
  const PART = { hand: 8, hand2: 12, foot: 16, foot2: 20 };

  // ───────── tơ ─────────
  function lay(p, pts) { pts.forEach((q, i) => (q.length > 2 ? p.quadraticCurveTo(...q) : i ? p.lineTo(...q) : p.moveTo(...q))); }
  const lineSizes = new WeakMap();
  function ink(g, p, al) {
    const core = clamp((lineSizes.get(g) || 64) * .008, .12, .65), rim = clamp(core * .35, .05, .18);
    g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = core + rim; g.strokeStyle = `rgba(62,66,104,${.28 * al})`; g.stroke(p);
    g.lineWidth = core; g.strokeStyle = `rgba(255,255,255,${al})`; g.stroke(p);
  }
  function thread(g, pts, al) { const p = new Path2D(); lay(p, pts); ink(g, p, al); }      // sợi mảnh: lõi trắng, mép sẫm để thấy trên mọi nền
  // gốc tơ bám vào mép màn hình: chân loe mềm như rễ, các sợi con toả ra hai bên rồi chụm dần vào dây chính
  const FAN = [-1, -0.5, 0.5, 1];      // gốc nhỏ nên chỉ cần bốn sợi con, nhiều hơn là rối
  function root(g, q, hx, hy, al, W, H) {
    const side = q.ay > 0 && q.ay < H, tx = side ? 0 : 1, ty = side ? 1 : 0, open = 1 - Math.pow(1 - clamp(q.age / 0.18, 0, 1), 3), R = q.r * open; if (R < 1) return;
    const d = Math.hypot(hx - q.ax, hy - q.ay) || 1, ux = (hx - q.ax) / d, uy = (hy - q.ay) / d, len = Math.min(d * 0.55, q.r * 2.5) * open;
    const at = (o, m) => [q.ax + tx * o * R + ux * len * m, q.ay + ty * o * R + uy * len * m], p = new Path2D(), mid = [];
    FAN.forEach((o, i) => {
      const k = o * q.jag[i], A = at(k, 0), C = at(k * 0.3, 0.26), E = at(0, 0.98 - Math.abs(o) * 0.42); lay(p, [A, [...C, ...E]]);
      mid.push([0.25 * A[0] + 0.5 * C[0] + 0.25 * E[0], 0.25 * A[1] + 0.5 * C[1] + 0.25 * E[1]], [0.6 * A[0] + 0.35 * C[0] + 0.05 * E[0], 0.6 * A[1] + 0.35 * C[1] + 0.05 * E[1]]);
    });
    const m = mid.filter((_, i) => i % 2 === 1); lay(p, m.map((c, i) => (i ? [(c[0] + m[i - 1][0]) / 2 + ux * 1.2, (c[1] + m[i - 1][1]) / 2 + uy * 1.2, ...c] : c)));      // một đường tơ ngang võng nhẹ
    ink(g, p, al * 0.85);
    const f = new Path2D(); lay(f, [at(-0.3, 0), [...at(-0.07, 0.2), ...at(0, 1)], [...at(0.07, 0.2), ...at(0.3, 0)]]); f.closePath();
    g.lineWidth = clamp((lineSizes.get(g) || 64) * .006, .12, .5); g.strokeStyle = `rgba(62,66,104,${0.28 * al})`; g.stroke(f); g.fillStyle = `rgba(255,255,255,${al})`; g.fill(f);
  }

  function create(cv, artwork) {
    const paint = artwork.paint, POSES = artwork.poses || window.WebHero.POSES;
    const accent = artwork.accent || '47,224,181';
    const g = cv.getContext('2d');
    let on = false, dirty = false, env = null, W = 0, H = 0, a = null, lines = [], loose = [], nets = [], webs = [], time = 0, nextTease = 9, nextNet = 3, nextSling = 9, nextRescue = 14, rescue = null, rescued = 0, nextBump = 11, bumps = 0;
    const size = () => env.size * 1.2;
    // vùng được đu: đang không làm phiền thì ở bên rộng hơn của con trỏ
    function zone() {
      const m = size() * 0.8; if (!(env.quiet && env.inside)) return [m, W - m];
      const l = env.cx - 190, r = W - env.cx - 190; return Math.max(l, r) < 260 ? [m, W - m] : l > r ? [m, l] : [W - r, W - m];
    }
    const cap = () => { const [lo, hi] = zone(); return clamp((hi - lo) * 0.8, 380, 560); };      // tốc độ cao nhất khi đu
    function set(state) { a.state = state; a.t = 0; }
    function shoot(ax, ay, from, delay, dur) { lines.push({ ax: clamp(ax, 0, W), ay, from, t: -delay, dur, age: 0, r: rand(9, 13) * Math.min(1, size() / 40), jag: Array.from({ length: 7 }, () => rand(0.7, 1.15)), wob: rand(-1, 1) }); }
    function drop() { for (const q of lines) if (q.t > q.dur * 0.5) { const h = tip(q); loose.push(Object.assign(q, { hx: h[0], hy: h[1], out: 0, drift: a.vx * 0.05 })); } lines = []; }
    const local = (x, y) => {
      if (a.spin) { const c = Math.cos(a.spin), n = Math.sin(a.spin), dy = y - .45; const px = x * c - dy * n; y = x * n + dy * c + .45; x = px; }
      const c = Math.cos(a.rot), n = Math.sin(a.rot), s = size();
      return [a.x + (x * a.face * c - y * n) * s, a.y + (x * a.face * n + y * c) * s];
    };
    function tip(q) { const h = local(a.j[PART[q.from]], a.j[PART[q.from] + 1]), k = clamp(q.t / q.dur, 0, 1); return q.t >= q.dur ? h : [mix(h[0], q.ax, k), mix(h[1], q.ay, k)]; }
    function hook() {      // bắn chùm tơ lên mép trên, phía trước
      const [lo, hi] = zone(); if (a.x < lo + 30) a.dir = 1; else if (a.x > hi - 30) a.dir = -1;
      a.face = a.dir; a.spin = 0; const reach = clamp(a.y * rand(0.6, 0.9), 80, 330), x = clamp(a.x + a.dir * reach, 12, W - 12); a.ax = x;
      shoot(x, 0, 'hand', 0, 0.08);
      a.solo = (a.solo || 0) + 1;
      if (a.solo > 2 && Math.random() < 0.38) {      // sau vài nhịp một dây thì có nhịp vung thêm 1–3 sợi, bắn lần lượt giữa đà đu
        a.solo = 0; const more = 1 + ((Math.random() * 3) | 0); let at = rand(0.08, 0.2);
        for (let i = 0; i < more; i++) { shoot(x + a.dir * (i === 1 ? -rand(60, 130) : rand(70, 150) * (i ? 1.8 : 1)), 0, i === 1 ? 'hand' : 'hand2', at, rand(0.09, 0.14)); at += rand(0.06, 0.18); }
      }
      set('hook');
    }
    function attach() { a.L = Math.max(40, Math.hypot(a.x - a.ax, a.y)); a.th = Math.atan2(a.x - a.ax, a.y); const vt = a.vx * Math.cos(a.th) - a.vy * Math.sin(a.th); a.om = (a.dir * clamp(a.dir * vt, 300, cap())) / a.L; a.goalL = clamp(H * rand(0.28, 0.52), 100, 480); a.extra = 0; set('swing'); }
    function launch(v, up) { const c = cap(); a.vx = a.dir * clamp(v, 260, c); a.vy = up; a.air = rand(0.12, 0.3); a.flip = Math.random() < 0.45 ? (Math.random() < 0.75 ? 1 : 2) : 0; if (a.flip) a.air = 0.34 + a.flip * 0.1; drop(); set('fly');
      // bay quá đà: tường ở ngay trước mặt thì lâu lâu quên phanh
      const gap = a.dir > 0 ? W - a.x : a.x, [lo, hi] = span(), open = a.dir > 0 ? hi > W - size() : lo < size();
      if (nextBump <= 0 && !rescue && !a.want && open && gap < 430 && a.y > H * 0.08 && a.y < H * 0.62) { a.bump = true; a.flip = 0; a.vx = a.dir * 760; a.vy = -130; }
    }
    function sling() {     // giăng mạng (chỉ khi ở giữa màn hình, cho mạng tròn): tơ toả ra mọi phía, kéo người ra sau rồi bắn đi
      nextSling = rand(16, 30); a.bx = a.x + clamp(a.vx * 0.12, -80, 80); a.by = clamp(a.y, H * 0.2, H * 0.6); a.vx0 = a.x; a.vy0 = a.y; a.spin = 0; a.dir = a.x < (zone()[0] + zone()[1]) / 2 ? 1 : -1; a.face = a.dir;
      const n = 9, o = rand(0, 1); for (let i = 0; i < n; i++) {
        const t = -Math.PI / 2 + (i / n + o / n - 0.5) * TAU * 0.92, c = Math.cos(t), s = Math.sin(t), k = Math.min(c > 0 ? (W - a.bx) / c : c < 0 ? -a.bx / c : 1e9, s < 0 ? -a.by / s : s > 0 ? (H - a.by) / s : 1e9), x = a.bx + c * k, y = a.by + s * k;
        shoot(x < 1 ? 0 : x > W - 1 ? W : x, y < 1 ? 0 : y > H - 1 ? H : y, s < 0.2 ? (c * a.face > 0 ? 'hand' : 'hand2') : c * a.face > 0 ? 'foot' : 'foot2', i * 0.022, 0.14);
      }
      webs.push({ t: 0, end: 0, rays: lines.slice(-n), r: rand(74, 96) + env.size * 0.6 }); set('sling');
    }
    function throwNet() {
      for (let i = 0; i < 8; i++) { const n = { x: rand(W * 0.06, W * 0.94), y: rand(H * 0.08, H * 0.9), x0: a.x, y0: a.y, t: -0.16, r: rand(20, 36), rot: rand(0, 1) }; if (env.quiet && env.inside && Math.hypot(n.x - env.cx, n.y - env.cy) < 260) continue; nets.push(n); break; }
      nextNet = env.quiet ? rand(7, 14) : rand(3, 7);
    }
    // thả xích đu tơ xuống: bình thường thì ngay trên con trỏ, không làm phiền thì ở xa
    function tease() { if (a && a.state !== 'sit') a.want = true; }
    function startTease() {
      a.want = false; drop(); const [lo, hi] = zone(); a.sx = env.inside && !env.quiet ? clamp(env.cx, lo, hi) : rand(lo, hi); a.depth = -size() * 1.2; a.stay = rand(4.5, 7); a.x = a.sx; a.y = a.depth; a.up = false; a.spin = 0; set('sit'); nextTease = env.quiet ? rand(35, 60) : rand(16, 28);
    }

    // ── cứu Mây: cả cảnh treo trên tơ. Vị trí luôn tính bằng góc và độ dài sợi đang bám, không có đoạn bay suông ──
    const AIM = 0.82, DIVE = 1, THROW = 0.6, FLY = 0.15;      // giây: lấy đà, đu xuống, tung lụa trước lúc chạm, lụa bay tới nơi
    const span = () => (env.quiet && env.inside ? zone() : [size() * 0.8, W - size() * 0.8]);
    const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const hold = () => local(0.27, 0.5);
    function along(th, L) { a.th = th; a.L = L; a.x = a.ax + Math.sin(th) * L; a.y = Math.cos(th) * L; }
    function startRescue() {
      if (!a || rescue) return;
      if (!['fly', 'hook', 'swing'].includes(a.state) || a.bump) { nextRescue = 0; if (a.state === 'sit') a.up = true; return; }      // đang bận thì xong việc rồi cứu ngay
      const s = size(), [lo, hi] = span(), w = hi - lo, d = a.x < (lo + hi) / 2 ? 1 : -1, p = d > 0 ? a.x - lo : hi - a.x;
      drop(); webs = []; a.want = false; a.spin = 0; a.flip = 0; a.dir = a.face = d;
      const L = clamp(H * 0.4, s, 460), at = clamp(p + H * 0.3, Math.min(w * 0.34, H * 0.42), w * 0.5), T = AIM + DIVE, y0 = -s * 0.45, yc = L + s * 0.5;
      a.ax = d > 0 ? lo + at : hi - at; a.edge = d > 0 ? hi : lo; a.Lc = L; a.th0 = Math.asin(clamp(at / L, 0.2, 0.88));
      a.tha = Math.atan2(a.x - a.ax, Math.max(a.y, 12)); a.La = Math.max(40, Math.hypot(a.x - a.ax, Math.max(a.y, 12))); a.v0 = [a.vx, a.vy]; a.left = 1;
      const v = Math.min(H * 0.12, (yc - y0) * 0.3 / T);
      rescue = { state: 'fall', t: 0, clock: 0, x0: a.ax + d * s * 0.5, y0, v, g: 2 * (yc - y0 - v * T) / (T * T), x: a.ax + d * s * 0.5, y: y0, rot0: d > 0 ? Math.PI : 0, rot: d > 0 ? Math.PI : 0, turn: -d, alpha: 1 };
      shoot(a.ax, 0, 'hand', 0, 0.1); nextRescue = env.quiet ? rand(55, 90) : rand(32, 55); nextTease = Math.max(nextTease, 12); set('save-aim');
    }
    function leg(ax, thb, Lb, T, mode) { a.sw = { tha: Math.atan2(a.x - ax, a.y), La: Math.hypot(a.x - ax, a.y), thb, Lb, T, mode }; a.ax = ax; a.fired = false; }
    function release() { const q = lines.pop(); drop(); lines = [q]; q.age = 0; }      // sợi mới đã dính thì mới buông sợi cũ
    function saveStep() {
      const s = size(), d = a.dir;
      if (a.state === 'save-aim') {
        const e = ease((a.t - 0.08) / (AIM - 0.08)), f = a.t * Math.pow(Math.max(0, 1 - a.t / AIM), 3); along(mix(a.tha, -d * a.th0, e), mix(a.La, a.Lc, e)); a.x = clamp(a.x + a.v0[0] * f, s * 0.4, W - s * 0.4); a.y = Math.max(a.y + a.v0[1] * f * 0.6, 0);
        if (a.t >= AIM) { a.t -= AIM; a.state = 'save-dive'; } return e > 0.15 && e < 0.75 ? POSES.tuck : POSES.swing;
      }
      if (a.state === 'save-dive') {
        const u = clamp(a.t / DIVE, 0, 1); along(-d * a.th0 * Math.cos(u * Math.PI / 2), a.Lc);
        if (rescue.state === 'fall' && DIVE - a.t <= THROW) { rescue.state = 'tethered'; rescue.t = 0; }
        if (u >= 1) {
          rescue.state = 'cling'; rescue.t = 0; if (lines[0]) lines[0].age = 0; const room = Math.abs(a.edge - a.ax) - s * 0.5, thb = Math.asin(clamp(room / a.Lc, 0.1, 0.56));
          a.sw = { tha: 0, La: a.Lc, thb: d * thb, Lb: a.Lc, T: clamp(thb / (0.72 * a.th0) * DIVE, 0.45, 1), mode: 'sin' }; a.fired = false; set('save-swing');
        }
        return a.t > DIVE - THROW - 0.12 ? POSES.toss : POSES.swing;
      }
      if (a.state === 'save-swing') {
        const w = a.sw, u = clamp(a.t / w.T, 0, 1), k = w.mode === 'sin' ? Math.sin(u * Math.PI / 2) : (1 - Math.cos(u * Math.PI)) / 2;
        along(mix(w.tha, w.thb, k), mix(w.La, w.Lb, ease(u)) + s * (w.mode === 'sin' ? 0.2 : 0.12) * Math.sin(Math.PI * Math.min(1, u * 1.35)));      // hai người nặng hơn nên dây chùng xuống rồi nảy lên
        if (!a.fired && w.T - a.t < 0.15) {
          a.fired = true; const room = Math.max(0, (a.edge - a.x) * d - s); a.land = a.left <= 0 || room < H * 0.45; a.left--;
          a.nx = clamp(a.x + d * (a.land ? Math.min(room, H * 0.27) : Math.min(H * 0.31, room * 0.42)), 12, W - 12); shoot(a.nx, 0, 'hand', 0, 0.11);
        }
        if (u >= 1) {
          release(); const th = Math.atan2(a.x - a.nx, a.y);
          if (a.land) { leg(a.nx, 0, H - s * 0.8, 1.9, 'low'); set('save-lower'); } else { const L = clamp(H * 0.43, s, 470); leg(a.nx, -th * 0.86, L, clamp(1.08 * Math.sqrt(L / 300), 0.95, 1.35), 'cos'); set('save-swing'); }
        }
        return POSES.hold;
      }
      if (a.state === 'save-lower') {      // đung đưa tắt dần trong lúc nhả dây cho Mây chạm đất
        const w = a.sw, u = clamp(a.t / w.T, 0, 1); along(w.tha * Math.cos(a.t * 2.7) * Math.exp(-a.t * 1.9) * (1 - ease((u - 0.6) / 0.4)), mix(w.La, w.Lb, ease(u)));
        if (u >= 1) { rescue.state = 'safe'; rescue.t = 0; rescue.sx = rescue.x; set('save-bye'); } return u > 0.45 ? POSES.perch : POSES.hold;
      }
      // chào nhau, rồi cuốn dây lên cao mà đi
      const up = ease((a.t - 1.9) / 1), low = H - s * 0.8; along(Math.sin(a.t * 2.2) * 0.02, mix(low - s * 0.45 * ease(a.t / 0.5), H * 0.45, up));
      if (a.t >= 2.9) { rescue = null; rescued++; const [lo, hi] = span(); a.dir = a.face = a.x < (lo + hi) / 2 ? 1 : -1; launch(420, -380); nextTease = Math.max(nextTease, 7); return POSES.fly; }
      if (up > 0) return POSES.reach; const goal = POSES.wave.slice(); goal[12] += Math.sin(a.t * 12) * 0.04; return goal;
    }
    function updateRescue(dt) {
      const r = rescue, s = size(); r.t += dt; r.clock += dt; const fx = r.x0 + Math.sin(r.clock * 2.4) * s * 0.05, fy = r.y0 + r.v * r.clock + 0.5 * r.g * r.clock * r.clock;
      if (r.state === 'fall') { r.x = fx; r.y = fy; r.rot = r.rot0 + Math.sin(r.clock * 3.1) * 0.12; return; }
      if (r.state === 'tethered') { const e = ease((r.t - FLY) / (THROW - FLY)), h = hold(); r.x = mix(fx, h[0], e); r.y = mix(fy, h[1], e); r.rot = mix(r.rot0 + Math.sin(r.clock * 3.1) * 0.12 * (1 - e), Math.PI / 2 + a.rot, e); return; }
      if (r.state === 'cling') { const h = hold(); r.x = h[0]; r.y = h[1]; r.rot = Math.PI / 2 + a.rot; return; }
      const e = ease(r.t / 0.35); r.x = r.sx + a.face * s * 0.14 * e; r.y = mix(r.y, H - s * 0.31, e); r.rot = mix(r.rot, Math.PI / 2, e); r.alpha = clamp((2.45 - r.t) / 0.4, 0, 1);
    }
    // võng lụa: hai mép buộc về tay người cứu, đáy đỡ sau lưng Mây rồi siết dần
    function cradle() {
      const r = rescue, s = size(), h = local(a.j[12], a.j[13]), out = clamp(r.t / FLY, 0, 1), al = a.alpha * (r.state === 'cling' ? clamp(1 - r.t / 0.3, 0, 1) : 1); if (al <= 0) return;
      const tight = r.state === 'cling' ? 1 : ease((r.t - FLY) / (THROW - FLY)), f = r.rot - Math.PI / 2, hx = Math.sin(f), hy = -Math.cos(f), bx = -r.turn * Math.cos(f), by = -r.turn * Math.sin(f), open = 0.36 * out, deep = mix(0.52, 0.3, tight) * out, cx = mix(h[0], r.x, out), cy = mix(h[1], r.y, out);
      const A = [cx + hx * s * open, cy + hy * s * open], B = [cx - hx * s * open, cy - hy * s * open], C = [cx + bx * s * deep, cy + by * s * deep];
      thread(g, [h, A], al); thread(g, [h, B], al); if (out < 0.25) return;
      const p = new Path2D(); lay(p, [A, [...C, ...B]]); g.lineCap = 'round'; for (const [c, k] of [[LINE, 0.115], [COAT, 0.085], [JADE, 0.02]]) { g.globalAlpha = al; g.strokeStyle = c; g.lineWidth = s * k; g.stroke(p); } g.globalAlpha = a.alpha;
    }
    function heart(x, y, r, al) { const p = new Path2D(); p.moveTo(x, y + r); p.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.8, y - r * 1.3, x, y - r * 0.4); p.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.7, y - r * 0.2, x, y + r); g.globalAlpha = al; g.lineJoin = 'round'; g.lineWidth = 2; g.strokeStyle = LINE; g.stroke(p); g.fillStyle = '#ff7a8a'; g.fill(p); g.globalAlpha = a.alpha; }
    function drawGirl() {
      const r = rescue, s = size(); if (r.state === 'tethered' || r.state === 'cling') cradle();
      Girl.paint(g, { who: r, x: r.x, y: r.y, s, rot: r.rot, turn: r.turn, alpha: r.alpha, t: time });
      if (r.state === 'cling' && r.t < 0.28) { const q = r.t / 0.28, p = new Path2D(); for (let i = 0; i < 10; i++) { const t = i / 10 * TAU, r0 = s * (0.5 + q * 0.3), r1 = r0 + s * 0.2 * (1 - q); p.moveTo(r.x + Math.cos(t) * r0, r.y + Math.sin(t) * r0); p.lineTo(r.x + Math.cos(t) * r1, r.y + Math.sin(t) * r1); } g.lineCap = 'round'; g.lineWidth = 3.2; g.strokeStyle = LINE; g.stroke(p); g.lineWidth = 1.7; g.strokeStyle = GOLD; g.stroke(p); }
      if (r.state === 'safe') for (let i = 0; i < 3; i++) { const q = (r.t - 0.35 - i * 0.35) / 1.1; if (q > 0 && q < 1) heart(r.x + r.turn * -s * 0.1 + Math.sin(q * 6 + i * 2) * s * 0.07, r.y - s * (0.5 + q * 0.5), s * 0.05, Math.min(1, (1 - q) * 2) * r.alpha * a.alpha); }
    }

    function step(dt) {
      a.t += dt; nextTease -= dt; nextNet -= dt; nextSling -= dt; nextRescue -= dt; nextBump -= dt; const s = size(), ox = a.x, oy = a.y; let goal = POSES.fly, k = 15;
      if (a.state === 'fly' && a.bump) {
        a.vy += G * 0.25 * dt; a.x += a.vx * dt; a.y += a.vy * dt; const wall = a.dir > 0 ? W - s * 0.31 : s * 0.31;
        if ((a.x - wall) * a.dir >= 0) { a.x = wall; a.bump = false; a.y0 = a.y; a.vx = 0; a.vy = 0; bumps++; nextBump = env.quiet ? rand(40, 70) : rand(22, 42); set('stun'); }
      } else if (a.state === 'stun') {      // bẹp dí, trượt xuống, sao bay quanh đầu, lắc đầu cho tỉnh rồi đạp tường bay tiếp
        const slide = clamp((a.t - 0.28) / 1.25, 0, 1); goal = a.t < 0.28 ? POSES.star : a.t < 2 ? POSES.daze : POSES.tuck; k = a.t < 0.28 ? 40 : 9; a.vx = 0; a.vy = 0;
        a.y = Math.min(a.y0 + s * 1.5 * slide * slide * (3 - 2 * slide), H - s * 1.05); a.x = (a.dir > 0 ? W - s * 0.31 : s * 0.31) + (a.t > 1.55 && a.t < 1.95 ? Math.sin(a.t * 60) * 1.6 : 0);
        if (a.t > 2.12) { a.dir = -a.dir; a.face = a.dir; launch(520, -520); a.flip = 1; a.air = 0.46; }
      } else if (a.state === 'fly') {
        a.vy += G * dt; a.x += a.vx * dt; a.y += a.vy * dt; const q = a.t / a.air;
        if (a.flip) { a.spin = a.flip * TAU * clamp((q - 0.05) / 0.85, 0, 1); if (q > 0.12 && q < 0.75) goal = POSES.tuck; }
        if (a.want && a.t > 0.08) { a.vy = -1050; a.spin = 0; set('leave'); } else if (q > 1 || a.y > H * 0.74) { if (!rescue && !a.want && nextRescue <= 0 && span()[1] - span()[0] > 260) startRescue(); else if (nextSling <= 0 && !a.want && a.y > H * 0.12 && a.x > W * 0.24 && a.x < W * 0.76) sling(); else hook(); }
      } else if (a.state === 'hook') {
        a.vy += G * 0.4 * dt; a.x += a.vx * dt; a.y = Math.min(a.y + a.vy * dt, H - s); if (a.t >= 0.08) attach();
      } else if (a.state === 'swing') {
        a.extra = (a.extra || 0) * Math.exp(-dt * 2.6); const L0 = a.L, top = cap() + a.extra; a.om += (-SWING_G / a.L * Math.sin(a.th)) * dt; a.L += (a.goalL - a.L) * Math.min(1, dt * 2.2); a.om = clamp(a.om * L0 / a.L, -top / a.L, top / a.L); a.th += a.om * dt;      // dây dài ra thì không được tự tăng tốc
        a.x = a.ax + Math.sin(a.th) * a.L; a.y = Math.cos(a.th) * a.L; const v = a.om * a.L; a.vx = v * Math.cos(a.th); a.vy = -v * Math.sin(a.th);
        const ahead = a.dir * a.th; goal = ahead < -0.05 ? POSES.swing : POSES.reach; k = 10;
        if (nextNet <= 0 && ahead > 0) throwNet();
        const edge = a.dir > 0 ? W - s * 0.31 : s * 0.31;
        if ((a.x - edge) * a.dir > 0) { a.x = edge; a.dir = -a.dir; a.face = a.dir; launch(420, -330); }      // đu chạm mép thì đạp tường quay lại
        else if ((a.want || nextTease <= 0) && ahead > 0.3) { a.want = true; drop(); a.vy = -1050; set('leave'); }
        else if (ahead > 0.7 || (a.dir * a.om <= 0 && a.t > 0.2) || a.t > 2) launch(Math.abs(a.vx), clamp(a.vy, -400, -220));
      } else if (a.state === 'sling') {
        goal = POSES.star; k = 18; const set1 = clamp(a.t / 0.2, 0, 1), pull = clamp((a.t - 0.34) / 0.38, 0, 1), e = 1 - Math.pow(1 - set1, 3), b = pull * pull * (3 - 2 * pull);
        a.x = mix(a.vx0, a.bx, e) - a.dir * 78 * b; a.y = mix(a.vy0, a.by, e) + 34 * b + Math.sin(a.t * 38) * 2 * (1 - set1); a.vx = -a.dir * 60; a.vy = 0;
        if (a.t > 0.8) { webs.forEach((w) => { if (!w.end) w.end = w.t; }); launch(cap(), -520); a.vx = a.dir * cap() * 1.3; }
      } else if (a.state.startsWith('save-')) { goal = saveStep(); k = 16;
      } else if (a.state === 'leave') {      // tung mình lên khỏi mép trên rồi thả dây xuống
        a.vy += G * 0.3 * dt; a.x += a.vx * 0.6 * dt; a.y += a.vy * dt; if (a.y < -s * 1.3 || a.t > 1.6) startTease();
      } else if (a.state === 'sit') {
        const far = env.quiet || !env.inside, deep = far ? H * 0.34 : clamp(env.cy - s * 1.25, s * 0.2, H - s * 1.2);
        if (!far && !a.up) a.sx += (clamp(env.cx, s, W - s) - a.sx) * Math.min(1, dt * 1.8);      // lượn theo con trỏ mà trêu
        if (a.t > a.stay || (!a.up && a.t > 1 && env.speed > 1300) || (env.quiet && env.inside && Math.hypot(env.cx - a.x, env.cy - a.y) < 200)) a.up = true;
        a.depth += ((a.up ? -s * 1.4 : deep) - a.depth) * Math.min(1, dt * (a.up ? 6 : 2.8)); a.sway = Math.sin(a.t * 2.3) * 0.12;
        a.x = a.sx + Math.sin(a.sway) * Math.min(120, Math.max(0, a.depth)); a.y = a.depth + Math.sin(a.t * 3.4) * 3; if (env.inside) a.face = env.cx < a.x - 6 ? -1 : env.cx > a.x + 6 ? 1 : a.face; a.vx = 0; a.vy = 0;
        goal = POSES.sit.slice(); const w = Math.sin(a.t * 9); goal[12] += 0.05 * w; goal[13] -= 0.03 * w; goal[16] += 0.05 * Math.sin(a.t * 5); goal[20] += 0.05 * Math.sin(a.t * 5 + 1.6);
        if (a.up && a.depth < -s * 1.1) { a.dir = Math.random() < 0.5 ? 1 : -1; a.face = a.dir; a.vx = a.dir * 420; a.vy = 340; a.y = -s; a.air = 0.3; a.flip = 0; set('fly'); }
      }
      if (dt > 0 && a.state.startsWith('save-')) { a.vx = (a.x - ox) / dt; a.vy = (a.y - oy) / dt; }
      if (a.state !== 'swing' && a.state !== 'sit' && !a.state.startsWith('save-')) a.x = clamp(a.x, s * 0.3, W - s * 0.3);
      const m = 1 - Math.exp(-k * dt); for (let i = 0; i < 22; i++) a.j[i] = mix(a.j[i], goal[i], m); if (a.state === 'swing' || a.state.startsWith('save-')) { a.j[8] *= 0.6; a.j[9] *= 0.6; }
      const want = a.state === 'swing' || a.state.startsWith('save-') ? -a.th * 0.85 : a.state === 'sit' ? -a.sway : a.state === 'sling' ? 0 : a.state === 'stun' ? (a.t < 0.28 ? 0 : a.t < 1.55 ? Math.sin(a.t * 5) * 0.16 : Math.sin(a.t * 34) * 0.12) : clamp(a.vx / 1500, -0.5, 0.5); a.rot += (want - a.rot) * Math.min(1, dt * 14);
      // khăn bay ngược chiều chuyển động, tính trong hệ toạ độ của người
      const wx = -a.vx - a.face * 90, wy = -a.vy * 0.8 + 70, c = Math.cos(a.rot + (a.spin || 0) * a.face), n = Math.sin(a.rot + (a.spin || 0) * a.face), lx = (wx * c + wy * n) * a.face, ly = -wx * n + wy * c, d = Math.hypot(lx, ly) || 1, wk = Math.min(1, dt * 12);
      a.wind[0] += (lx / d - a.wind[0]) * wk; a.wind[1] += (ly / d - a.wind[1]) * wk;
      const near = env.inside && env.quiet ? clamp((Math.hypot(a.x - env.cx, a.y + s * 0.5 - env.cy) - 55) / 150, 0.18, 1) : 1; a.alpha += (near - a.alpha) * Math.min(1, dt * 12);
      a.nextBlink -= dt; if (a.nextBlink < -0.12) a.nextBlink = rand(1.6, 4.5);
      a.trail.push([...local(-0.08, 0.5), time]); while (a.trail.length && a.trail[0][2] < time - 0.3) a.trail.shift();
    }
    function update(dt, nextEnv) {
      env = nextEnv; if (!on && !dirty) return;
      if (W !== env.W || H !== env.H || cv.width !== Math.round(env.W * env.dpr)) { W = env.W; H = env.H; cv.width = Math.round(W * env.dpr); cv.height = Math.round(H * env.dpr); lines = []; loose = []; webs = []; rescue = null; if (a) { a.bump = false; a.x = clamp(a.x, 40, W - 40); a.vx = a.vx || 0; a.vy = 0; a.air = 0.1; a.flip = 0; set('fly'); } }
      if (on && !a) { const dir = Math.random() < 0.5 ? 1 : -1; a = { x: rand(W * 0.3, W * 0.7), y: -size(), vx: dir * 380, vy: 300, dir, face: dir, rot: 0, spin: 0, flip: 0, j: POSES.fly.slice(), wind: [-1, 0], trail: [], alpha: 1, air: 0.3, nextBlink: 2, sway: 0, state: 'fly', t: 0 }; }
      time += dt; for (const q of lines) { q.t += dt; if (q.t >= q.dur) q.age += dt; } if (rescue && rescue.state === 'fall') updateRescue(dt); if (a) step(dt); if (rescue && rescue.state !== 'fall') updateRescue(dt);
      for (const q of loose) { q.out += dt; q.age += dt; } loose = loose.filter((q) => q.out < 1.3); for (const q of nets) q.t += dt; nets = nets.filter((q) => q.t < 4);
      for (const w of webs) w.t += dt; webs = webs.filter((w) => !w.end || w.t < w.end + 0.9);
    }
    function net(n) {
      if (n.t < 0) { const q = 1 + n.t / 0.16; thread(g, [[n.x0, n.y0], [mix(n.x0, n.x, q), mix(n.y0, n.y, q)]], 0.9); return; }
      const open = 1 - Math.pow(1 - Math.min(1, n.t / 0.2), 3), r = n.r * open, al = clamp((4 - n.t) * 1.4, 0, 1) * 0.95, P = (i, k) => { const t = n.rot + i / 9 * TAU; return [n.x + Math.cos(t) * r * k, n.y + Math.sin(t) * r * k]; };
      const w = new Path2D(); for (let i = 0; i < 9; i++) lay(w, [[n.x, n.y], P(i, 1)]);
      for (const k of [0.36, 0.64, 0.9]) { const pts = [P(0, k)]; for (let i = 0; i < 9; i++) pts.push([...P(i + 0.5, k * 0.76), ...P(i + 1, k)]); lay(w, pts); }
      ink(g, w, al);
      g.fillStyle = `rgba(255,255,255,${al})`; g.strokeStyle = `rgba(62,66,104,${0.5 * al})`; g.lineWidth = 1.4; g.beginPath(); g.arc(n.x, n.y, r * 0.15, 0, TAU); g.stroke(); g.fill();
    }
    function draw() {
      if (!on && !dirty) return;
      lineSizes.set(g, size());
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(env.dpr, 0, 0, env.dpr, 0, 0); g.globalAlpha = 1;
      dirty = on || loose.length > 0 || nets.length > 0 || webs.length > 0;
      for (const n of nets) net(n);
      // sợi vừa buông: gốc còn bám mép, thân dây chùng xuống rồi tan
      for (const q of loose) { const k = q.out / 1.3, al = Math.pow(1 - k, 0.8), f = q.out * q.out * 260, hx = mix(q.hx, q.ax, k * 0.55) + q.drift * k, hy = q.ay <= 0 ? mix(q.hy, q.ay, k * 0.35) : q.hy + f * 0.3; root(g, q, hx, hy, al, W, H); thread(g, [[q.ax, q.ay], [(q.ax + hx) / 2 + Math.sin(q.out * 9 + q.wob * 3) * 22 * k, (q.ay + hy) / 2 + f * 0.35, hx, hy]], al * 0.9); }
      g.globalAlpha = 1; if (!a) return;
      const s = size(), look = rescue ? [rescue.x - a.x, rescue.y - a.y - s * 0.3] : env.inside ? [env.cx - a.x, env.cy - a.y - s * 0.3] : [a.face, 0.2], d = Math.hypot(...look) || 1;
      for (const q of lines) {
        if (q.t < 0) continue; const h = local(a.j[PART[q.from]], a.j[PART[q.from] + 1]), e = tip(q);
        if (q.t < q.dur) { thread(g, [h, e], 1); continue; }
        root(g, q, h[0], h[1], 1, W, H); const L = Math.hypot(h[0] - q.ax, h[1] - q.ay) || 1, sw = Math.exp(-q.age * 5) * Math.sin(q.age * 46) * 13 * (q.wob < 0 ? -1 : 1), nx = -(h[1] - q.ay) / L, ny = (h[0] - q.ax) / L;      // dây rung khi vừa căng
        thread(g, [[q.ax, q.ay], [(q.ax + h[0]) / 2 + nx * sw, (q.ay + h[1]) / 2 + ny * sw, ...h]], 1);
      }
      // các vòng tơ nối ngang giữa những sợi đang giăng
      for (const w of webs) {
        const c = local(0, 0.45), al = w.end ? clamp(1 - (w.t - w.end) / 0.9, 0, 1) : 1; if (!w.end || !w.c) w.c = c; const o = w.c, dirs = w.rays.map((q) => { const l = Math.hypot(q.ax - o[0], q.ay - o[1]) || 1; return [(q.ax - o[0]) / l, (q.ay - o[1]) / l]; });
        const ring = new Path2D(); for (let i = 0; i < 5; i++) { const r = w.r * (0.34 + i * 0.3) * clamp((w.t - 0.1 - i * 0.05) / 0.16, 0, 1); if (r <= 0) continue; const at = (k, m) => [o[0] + dirs[k % 9][0] * r * m, o[1] + dirs[k % 9][1] * r * m], pts = [at(0, 1)]; for (let k = 0; k < 9; k++) { const u = at(k, 0.86), v = at(k + 1, 0.86); pts.push([(u[0] + v[0]) / 2, (u[1] + v[1]) / 2, ...at(k + 1, 1)]); } lay(ring, pts); }
        if (w.end) for (const v of dirs) lay(ring, [o, [o[0] + v[0] * w.r * 1.54, o[1] + v[1] * w.r * 1.54]]);
        ink(g, ring, al * 0.85);
      }
      g.globalAlpha = a.alpha;
      if (a.state !== 'sit' && a.trail.length > 2) for (let i = 1; i < a.trail.length; i++) { const u = i / a.trail.length; g.strokeStyle = `rgba(${accent},${0.32 * u * a.alpha})`; g.lineWidth = s * 0.13 * u; g.lineCap = 'butt'; g.beginPath(); g.moveTo(a.trail[i - 1][0], a.trail[i - 1][1]); g.lineTo(a.trail[i][0], a.trail[i][1]); g.stroke(); }
      if (a.state === 'sit') { const l = local(-0.21, 0.28), r = local(0.2, 0.28), sl = local(-0.14, 0.7), sr = local(0.14, 0.7); for (const [x, p, q] of [[-9, l, sl], [9, r, sr]]) { const o = { ax: a.sx + x * 3, ay: 0, r: Math.min(10, size() * .25), age: a.t, jag: [1, .8, 1.1, .9, 1.05, .8, 1] }; root(g, o, p[0], p[1], 1, W, H); thread(g, [[o.ax, 0], p, q], 1); } thread(g, [sl, [(sl[0] + sr[0]) / 2, (sl[1] + sr[1]) / 2 + s * 0.05, ...sr]], 1); }
      if (rescue) drawGirl();
      paint(g, { x: a.x, y: a.y, s, rot: a.rot, face: a.face, spin: a.spin, j: a.j, pose: a.state === 'sling' ? 'star' : a.state === 'hook' ? 'reach' : a.state, t: time, wind: a.wind, squash: a.state === 'stun' ? Math.exp(-a.t * 9) * Math.cos(a.t * 24) : 0, wink: a.nextBlink < 0 || (a.state === 'stun' && a.t < 1.9) || (a.state === 'sit' && Math.sin(a.t * 1.7) > 0.93), look: [look[0] / d * a.face, look[1] / d] });
      if (a.state === 'stun') {
        const wx = a.dir > 0 ? W : 0, wy = a.y0 + s * 0.4;
        if (a.t < 0.34) { const q = a.t / 0.34, p = new Path2D(); for (let i = 0; i < 9; i++) { const t = (i / 8 - 0.5) * 2.7 + (a.dir > 0 ? Math.PI : 0), r0 = s * (0.35 + q * 0.5), r1 = r0 + s * 0.24 * (1 - q); p.moveTo(wx + Math.cos(t) * r0, wy + Math.sin(t) * r0); p.lineTo(wx + Math.cos(t) * r1, wy + Math.sin(t) * r1); } g.lineCap = 'round'; g.lineWidth = 3.4; g.strokeStyle = LINE; g.stroke(p); g.lineWidth = 1.8; g.strokeStyle = GOLD; g.stroke(p); }
        const al = clamp((a.t - 0.2) * 6, 0, 1) * clamp((2 - a.t) * 5, 0, 1), c = local(a.j[0], a.j[1] - 0.2);
        for (let i = 0; i < 4; i++) { const t = a.t * 6.5 + i * TAU / 4, back = Math.sin(t) < 0, r = s * (back ? 0.055 : 0.075), x = c[0] + Math.cos(t) * s * 0.25, y = c[1] + Math.sin(t) * s * 0.075, p = new Path2D(); for (let n = 0; n < 10; n++) { const u = n * Math.PI / 5 - Math.PI / 2 + a.t * 2, q = n % 2 ? r * 0.45 : r; p.lineTo(x + Math.cos(u) * q, y + Math.sin(u) * q); } p.closePath(); g.globalAlpha = al * a.alpha * (back ? 0.6 : 1); g.lineJoin = 'round'; g.lineWidth = 2; g.strokeStyle = LINE; g.stroke(p); g.fillStyle = GOLD; g.fill(p); }
        g.globalAlpha = a.alpha;
      }
      g.globalAlpha = 1;
    }
    function toggle(v) { v = !!v; if (v === on) return; on = v; dirty = true; cv.style.display = 'block'; if (!on) { if (a) drop(); a = null; nets = []; webs = []; rescue = null; } else { nextTease = 9; nextNet = 3; nextSling = 9; nextRescue = 14; nextBump = 11; } }
    return { set: toggle, update, draw, tease, net: () => a && throwNet(), sling: () => { nextSling = 0; }, rescue: startRescue, get passenger() { return rescue; }, get rescued() { return rescued; }, bump: () => { nextBump = 0; }, get bumps() { return bumps; }, get on() { return on; }, get state() { return a; }, get nets() { return nets; }, get lines() { return lines; } };
  }

  window.WebHero = { create, POSES };
})();
