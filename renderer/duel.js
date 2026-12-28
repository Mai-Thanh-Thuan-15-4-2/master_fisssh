/* Trận đấu ninja và Người Nhện: hai nhân vật đánh trực tiếp trên desktop trong suốt, hai kết cục luân phiên.
   Kịch bản viết bằng generator: `yield 0.3` = chờ 0,3 giây trong phim; `run(...)` = cho một việc chạy song song.
   Toạ độ tính bằng "thân" (u = cỡ nhân vật): x = 0 giữa vùng đánh, y = 0 mép dưới màn hình, y âm là lên cao. Kịch bản luôn viết với
   ninja bên trái; muốn đổi bên thì lật hướng đánh (mir = -1). */
(function () {
  'use strict';

  const TAU = Math.PI * 2, G = 22;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const mix = (a, b, t) => a + (b - a) * t;
  const SPIDER_BLUE = '72,173,255', RED = '232,46,66', PALE = '232,240,250';
  const EASE = { lin: (q) => q, in: (q) => q * q, out: (q) => 1 - (1 - q) * (1 - q) * (1 - q), io: (q) => q * q * (3 - 2 * q) };

  // thế của ninja khi đấu tay đôi, cùng thứ tự số với Ninja.POSES
  const NP = Object.assign({}, Ninja.POSES, {
    stand: [0, 0, -16, -6, -20, 18, 24, 20, -10, -8, 10, 4, 0, 1],
    guard: [14, -8, -58, -40, -100, 84, 112, 168, -52, -44, 66, 0, 1, 1.6],
    up: [2, -6, -64, -44, -104, 122, 142, 152, -52, -40, 62, 0, 1, 2.6],
    side: [20, 0, -74, -64, -112, 94, 92, 94, -58, -52, 74, 0, 1, 3.2],
    thrust: [32, -12, -84, -92, -96, 90, 90, 90, -70, -72, 84, 0, 1, 4],
    cross: [-8, 0, 62, 128, 152, 84, 132, 208, -40, -48, 48, -4, 1, 1.2],
    tug: [-22, 6, -50, -20, -80, 88, 92, 150, -28, -34, 58, 18, 1, 1.4],
    kick: [-28, 14, -40, 10, -60, -70, -40, -100, -6, -12, 98, 94, 1, 1],
    hit: [-30, -18, 70, 40, 60, 58, 20, 10, 8, -40, 40, -12, 1, 1],
    limp: [-4, -6, 20, 36, 30, -28, -46, -60, 14, 4, -8, -20, 1, 1],
    bound: [0, 0, -5, 0, 0, 5, 0, 0, -3, -2, 4, 2, 0, 1],
    iai: [34, -14, 14, 66, 0, 34, 84, 0, -58, -66, 82, -4, 0, 1],
    kneel: [18, 24, -16, 14, 20, 26, 14, 20, 8, -86, 88, 2, 0, 1],
    bow: [46, 20, 24, 8, 0, 30, 12, 0, -5, -5, 4, 0, 0, 1],
  });
  const SP = SpiderCombat.POSES;

  function create(cv) {
    const g = cv.getContext('2d');
    let on = false, dirty = false, env = null, u = 80, W = 0, H = 0, clock = 0, time = 0;
    let winner = null, N = null, B = null, clones = [], ropes = [], fx = [], props = [], tasks = [], web = null, shots = [], cocoon = null;
    let cx = 0, mir = 1, swap = false, won = 0, wait = 0, act = '', cap = null, title = null, slowT = 0, freeze = 0, shake = 0, sx = 0, sy = 0, lines = 0, slit = null, inkOn = false;
    const V = { bar: [0, 0, 5], dim: [0, 0, 4], moon: [0, 0, 3], z: [1, 1, 5], fx: [0, 0, 6], speed: [1, 1, 14] };      // giá trị trượt dần: [đang là, muốn tới, độ nhanh]
    const want = (k, v, rate) => { if (['bar', 'dim', 'moon', 'z', 'fx'].includes(k)) return; V[k][1] = v; if (rate) V[k][2] = rate; };
    const cam = (x, z, rate = 5) => { want('fx', x, rate); want('z', z, rate); };      // phóng quanh một điểm trên mép dưới màn hình, nên chân nhân vật không bao giờ tụt khỏi màn hình
    const top = () => -(H - V.bar[0]) / u, edge = () => { const l = -cx / u, r = (W - cx) / u; return mir > 0 ? [l, r] : [-r, -l]; };

    // ───────── diễn viên ─────────
    function actor(kind, x, y, face) {
      const P = kind === 'n' ? NP : SP, a = { kind, P, x, y, face, rot: 0, tilt: 0, lie: 0, spin: 0, ph: rand(0, 6), cur: P.stand.slice(), goal: 'stand', k: 18, mv: null, look: true, run: 0, tails: null, ghosts: [], tips: [], ghost: false, cut: 0, alpha: 1, show: true, wind: [-1, 0.2], vx: 0, vy: 0, blink: rand(1, 3), blade: 0, bladeTo: 0, bladeA: 90, wrap: 0, wrapTo: 0, wrapV: 1, legs: 0 };
      place(a, 0.001); return a;
    }
    const pose = (a, p, k = 20) => { a.goal = p; a.k = k; a.run = 0; };
    // đưa diễn viên tới chỗ mới; trả về thời gian đi để viết `yield go(...)`
    function go(a, x, y, dur, o = {}) { a.mv = { x0: a.x, y0: a.y, x1: x === null ? a.x : x, y1: y === null ? a.y : y, t: 0, dur, arc: o.arc || 0, ease: EASE[o.ease || (o.arc ? 'lin' : 'out')], spin: o.spin || 0, land: o.land }; return dur; }
    function dash(a, x, dur, o) { a.ghost = true; a.run = o && o.pose ? 0 : 1; if (o && o.pose) pose(a, o.pose, 34); const v = go(a, x, 0, dur, Object.assign({ ease: 'io' }, o)); after(dur, () => { a.ghost = false; if (a.run) { a.run = 0; if (a.goal === 'stand') pose(a, 'guard'); } }); return v; }
    const hand = (a, back) => { const f = a.fig; if (a.kind === 'n') { const h = f[back ? 'arm1' : 'arm2'][2]; return [h[0] / u, h[1] / u]; } return local(a, f.j[back ? 12 : 8], f.j[back ? 13 : 9]); };
    const mid = (a) => [a.x, a.hy - 0.12];
    function local(a, x, y) { const c = Math.cos(a.rot), s = Math.sin(a.rot); return [a.x + x * a.face * c - y * s, a.hy + x * a.face * s + y * c]; }
    function place(a, dt) {
      const foe = a.kind === 'n' ? B : N, x0 = a.x, y0 = a.y; let spin = 0;
      if (a.mv) {
        const m = a.mv; m.t += dt; const q = clamp(m.t / m.dur, 0, 1), e = m.ease(q); a.x = mix(m.x0, m.x1, e); a.y = mix(m.y0, m.y1, e) - m.arc * 4 * q * (1 - q); spin = m.spin * TAU * EASE.io(clamp((q - 0.08) / 0.84, 0, 1)) * a.face;
        if (q >= 1) { a.mv = null; if ((m.arc || m.y0 < -0.2) && a.y > -0.05 && m.land !== false) dust(a.x, 5); }
      }
      if (a.look && foe && foe.show && Math.abs(foe.x - a.x) > 0.12) a.face = foe.x > a.x ? 1 : -1;
      if (a.run) a.ph += dt * 23 * a.run;
      const R = a.kind === 'n' ? Ninja : SpiderCombat, goal = a.run ? R.runPose(a.ph) : a.P[a.goal], w = 1 - Math.exp(-(a.run ? 34 : a.k) * dt);
      for (let i = 0; i < goal.length; i++) a.cur[i] = a.kind === 'n' && i === 12 ? goal[i] : mix(a.cur[i], goal[i], w);
      a.lie += ((a.goal === 'limp' && a.down ? 1 : 0) - a.lie) * Math.min(1, dt * 13);
      a.rot = spin - a.face * a.lie * Math.PI / 2 + a.tilt;
      const breathe = !a.mv && !a.run ? Math.sin(time * 3.2 + a.ph) * 0.006 : 0;
      a.hy = a.y - mix(R.footOf(a.cur), 0.12, a.lie) - breathe;
      if (a.kind === 'n') {
        a.wrap += clamp(a.wrapTo - a.wrap, -dt * 4, dt * a.wrapV); a.legs += ((a.goal === 'kneel' ? 0 : 1) - a.legs) * Math.min(1, dt * 10); a.fig = Ninja.solve(a.cur, a.x * u, a.hy * u, a.rot, a.face, u); a.fig.bare = a.bare; Ninja.flutter(a, a.fig, u, dt, time);
        for (const q of a.tips) q.t += dt; a.tips = a.tips.filter((q) => q.t < 0.13); a.cut -= dt; if (a.cut > 0 && a.fig.sw2) a.tips.push({ a: a.fig.sw2[2], b: a.fig.sw2[3], t: 0 });
      } else {
        a.fig = { j: SpiderCombat.solve(a.cur) }; a.vx = mix(a.vx, (a.x - x0) / dt, 0.4); a.vy = mix(a.vy, (a.y - y0) / dt, 0.4);
        const wx = -a.vx - a.face * 2.2, wy = -a.vy * 0.8 + 1, c = Math.cos(a.rot), s = Math.sin(a.rot), lx = (wx * c + wy * s) * a.face, ly = -wx * s + wy * c, d = Math.hypot(lx, ly) || 1, k = Math.min(1, dt * 12); a.wind[0] += (lx / d - a.wind[0]) * k; a.wind[1] += (ly / d - a.wind[1]) * k;
        a.webFiring = Math.max(0, (a.webFiring || 0) - dt); a.blade += (a.bladeTo - a.blade) * Math.min(1, dt * 7); a.blink -= dt; if (a.blink < -0.12) a.blink = rand(1.6, 4);
      }
      for (const q of a.ghosts) q.t += dt; a.ghosts = a.ghosts.filter((q) => q.t < 0.24);
      if (a.ghost && (!a.ghosts.length || a.ghosts[a.ghosts.length - 1].t > (a.clone ? 0.13 : 0.045))) a.ghosts.push({ f: a.fig, x: a.x, y: a.hy, rot: a.rot, face: a.face, wind: a.wind.slice(), t: 0 });
    }

    // ───────── tơ: dây mềm có hai đầu ghim, chém vào đâu đứt ở đó ─────────
    // đầu ghim là điểm [x, y] hoặc hàm trả về điểm; đầu null thì thả tự do
    function rope(a, b, o = {}) {
      const p = typeof a === 'function' ? a() : a, q = typeof b === 'function' ? b() : b, n = o.n || 14, d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const r = { a, b, seg: d * (o.slack || 0.985) / (n - 1), pts: [], w: o.w || 1, out: -1, life: o.life || 2.6, grow: o.grow ? 0 : 1, rate: o.grow ? 1 / o.grow : 0, hum: 0, tight: !!o.tight };
      for (let i = 0; i < n; i++) { const k = i / (n - 1), x = mix(p[0], q[0], k), y = mix(p[1], q[1], k); r.pts.push([x, y, x, y]); }
      ropes.push(r); return r;
    }
    // k: 0 ở đầu a, 1 ở đầu b; mỗi nửa được chia lại đốt nên đứt đúng chỗ lưỡi kiếm dù dây rất dài
    function cutRope(r, k, power = 1) {
      if (r.dead) return; const m = r.pts.length - 1, at = (f) => { const w = clamp(f, 0, 1) * m, i = Math.min(m - 1, w | 0); return [mix(r.pts[i][0], r.pts[i + 1][0], w - i), mix(r.pts[i][1], r.pts[i + 1][1], w - i)]; }, [x, y] = at(k), dir = r.pts[0][0] < x ? -1 : 1; r.dead = true;
      for (const [f0, f1, a, b] of [[0, k, r.a, null], [k, 1, null, r.b]]) {
        const n = clamp(Math.round((f1 - f0) * 16), 5, 16), pts = []; let len = 0; for (let i = 0; i < n; i++) { const p = at(mix(f0, f1, i / (n - 1))), end = Math.pow(a ? i / (n - 1) : 1 - i / (n - 1), 3) * power, side = a ? 1 : -1; if (i) len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); pts.push([p[0], p[1], p[0] - side * dir * rand(0.02, 0.08) * end, p[1] + rand(0.02, 0.09) * end]); }
        ropes.push(Object.assign({}, r, { pts, a, b, seg: len / (n - 1), dead: false, out: 0, grow: 1, tight: false }));
      }
      for (let q = 0; q < 6; q++) fx.push({ k: 'lint', x, y, vx: rand(-2, 2), vy: rand(-2.6, 0.6), t: 0, max: rand(0.7, 1.4), r: rand(0.05, 0.12), a: rand(0, 6) });
      fx.push({ k: 'glint', x, y, t: 0, max: 0.2, r: 0.42, c: PALE });
      return [x, y];
    }
    const freeRope = (r) => { if (!r.dead) { r.a = r.b = r.suck = null; r.tight = false; if (r.out < 0) r.out = 0; } };
    function ropeStep(r, dt) {
      if (r.grow < 1) r.grow = Math.min(1, r.grow + r.rate * dt); if (r.out >= 0) r.out += dt; if (r.hum > 0) r.hum -= dt * 2.6;
      const n = r.pts.length, pin = (e) => (typeof e === 'function' ? e() : e), a = pin(r.a), b = pin(r.b), f = Math.exp(-dt * (r.out >= 0 ? 1.4 : 5)); if (dt <= 0) return;
      if (r.tight && a && b) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d; r.seg = d / (n - 1); r.pts.forEach((p, i) => { const k = i / (n - 1), h = Math.sin(k * Math.PI) * Math.sin(time * 70) * 0.05 * Math.max(0, r.hum); p[2] = p[0]; p[3] = p[1]; p[0] = mix(a[0], b[0], k) + nx * h; p[1] = mix(a[1], b[1], k) + ny * h; }); return; }
      for (const p of r.pts) {
        const vx = (p[0] - p[2]) * f, vy = (p[1] - p[3]) * f; p[2] = p[0]; p[3] = p[1]; p[0] += vx; p[1] += vy + G * (r.out >= 0 ? 0.55 : 0.3) * dt * dt;
        if (r.suck) { const s = r.suck(), k = Math.min(1, dt * (2 + r.sk * 9)); p[0] += (s[0] - p[0]) * k; p[1] += (s[1] - p[1]) * k; }
      }
      if (r.suck) { r.sk = (r.sk || 0) + dt; if (r.sk > 0.9) r.dead = true; }
      for (let it = 0; it < 8; it++) {
        if (a) { r.pts[0][0] = a[0]; r.pts[0][1] = a[1]; } if (b) { r.pts[n - 1][0] = b[0]; r.pts[n - 1][1] = b[1]; }
        for (let i = 1; i < n; i++) { const p = r.pts[i - 1], q = r.pts[i], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1e-4; if (d <= r.seg) continue; const m = (d - r.seg) / d / 2, l = a && i === 1 ? 0 : b && i === n - 1 ? 2 : 1, h = 2 - l; p[0] += dx * m * l; p[1] += dy * m * l; q[0] -= dx * m * h; q[1] -= dy * m * h; }
      }
      if (r.out >= 0) for (const p of r.pts) if (p[1] > -0.02 && p[3] <= 0.01) { p[1] = -0.02; p[2] = mix(p[2], p[0], 0.5); }
    }

    // ───────── hiệu ứng ─────────
    const boom = (v) => { shake = Math.max(shake, v); };
    const stop = (v) => { freeze = Math.max(freeze, v); };
    const slow = (v, dur) => { want('speed', v); slowT = dur; };
    function dust(x, n, k = 1) { for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; fx.push({ k: 'smoke', x: x + s * 0.1, y: -0.03, vx: s * rand(0.6, 2.4) * k, vy: rand(-0.7, -0.1) * k, r: rand(0.05, 0.11) * k, t: 0, max: rand(0.3, 0.6), c: '206,211,220' }); } }
    function smoke(x, y, k = 1) { for (let i = 0; i < 15; i++) { const a = rand(0, TAU), v = rand(0.3, 1.5) * k; fx.push({ k: 'smoke', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.3, r: rand(0.09, 0.19) * k, t: 0, max: rand(0.45, 0.95), c: i % 4 ? '222,226,234' : '120,126,140' }); } }
    function sparks(x, y, n = 12, c = '255,214,120') { for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(2, 8); fx.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, t: 0, max: rand(0.16, 0.4), c }); } fx.push({ k: 'glint', x, y, t: 0, max: 0.14, r: 0.5, c: '255,240,205' }); }
    function star(x, y, r = 0.55, c = PALE) { fx.push({ k: 'star', x, y, r, c, a: rand(0, 6), t: 0, max: 0.15 }); fx.push({ k: 'ring', x, y, r: r * 1.7, t: 0, max: 0.3, c }); }
    // vệt chém hình lưỡi liềm: từ góc a0 quét tới a1
    function arc(x, y, r, a0, a1, c = PALE, max = 0.22) { fx.push({ k: 'arc', x, y, r, a0, a1, c, t: 0, max }); }
    function streak(x0, y0, x1, y1, c = PALE, max = 0.28, w = 0.05) { fx.push({ k: 'streak', x: x0, y: y0, x1, y1, c, t: 0, max, w }); }
    const swing = (a, up, r = 0.82) => { a.cut = 0.12; const f = a.face, s = f > 0 ? 0 : Math.PI, q = up ? [1.1, -1.35] : [-1.6, 0.95]; arc(a.x + f * 0.12, a.hy - 0.15, r, s + q[0] * f, s + q[1] * f, a.kind === 'n' ? PALE : SPIDER_BLUE); };

    // ───────── đạo diễn ─────────
    function run(gen) { const t = { gen, wait: 0, done: false }; tasks.push(t); tick(t, 0); return t; }
    function tick(t, dt) {
      if (t.until) { if (!t.until.done) return; t.until = null; t.wait = 0; } else t.wait -= dt;
      for (let i = 0; t.wait <= 0 && !t.done && i < 50; i++) { const r = t.gen.next(); if (r.done) t.done = true; else if (typeof r.value === 'number') t.wait += r.value; else { t.until = r.value; if (!t.until.done) return; t.until = null; } }
    }
    const after = (s, fn) => run((function* () { yield s; fn(); })());
    function hurt(a, dist, o = {}) {      // trúng đòn: bật lùi, khựng hình, rung máy
      const [x, y] = mid(a); star(x, y, o.big ? 0.8 : 0.55, a.kind === 'n' ? SPIDER_BLUE : RED); pose(a, 'hit', 40); stop(o.big ? 0.1 : 0.055); boom(o.big ? 0.14 : 0.07);
      if (dist) go(a, clampX(a.x + dist), 0, o.dur || 0.34, { arc: o.arc || 0, land: true });
    }
    const clampX = (x) => { const [l, r] = edge(); return clamp(x, Math.max(-6, l + 0.6), Math.min(6, r - 0.6)); };
    function* fall(a) { pose(a, 'limp', 16); a.down = true; yield 0.06; }
    const rise = (a, p = 'guard') => { a.down = false; pose(a, p, 12); };
    function* square(n, b) {      // về lại hai đầu sân
      N.down = B.down = false; N.look = B.look = true; N.tilt = B.tilt = 0; N.show = B.show = true; N.bare = false; let t = 0;
      if (Math.abs(N.x - n) > 0.3 || N.y < -0.1) { pose(N, 'leap', 24); t = go(N, n, 0, 0.44, { arc: 1.1, spin: Math.abs(N.x - n) > 1.5 ? -1 : 0 }); } if (Math.abs(B.x - b) > 0.3 || B.y < -0.1) { pose(B, 'fly', 24); t = go(B, b, 0, 0.44, { arc: 1.1, spin: Math.abs(B.x - b) > 1.5 ? -1 : 0 }); }
      yield t; pose(N, 'guard'); pose(B, 'guard'); yield 0.12;
    }
    function* chapter(no, name) { act = no; cap = { no, name, t: 0 }; want('bar', 1); want('dim', 0.16); after(2.1, () => { want('bar', 0); want('dim', 0); }); }

    // tơ quấn từng vòng quanh người từ vai xuống chân; giãy là cựa quậy tại chỗ cho tới khi được cởi
    function bind(a, secs) { a.wrapTo = 1; a.wrapV = 1 / secs; a.look = false; pose(a, 'bound', 16); }
    function* struggle(a, secs, k = 1) { for (let t = 0; t < secs; t += 1 / 60) { a.tilt = Math.sin(t * 27) * 0.13 * k * Math.min(1, t * 6); yield 1 / 60; } a.tilt = 0; }
    function squeeze(a) { fx.push({ k: 'ring', x: a.x, y: a.hy - 0.05, r: 0.95, t: 0, max: 0.32, c: SPIDER_BLUE }); for (let i = 0; i < 7; i++) fx.push({ k: 'lint', x: a.x, y: a.hy + rand(-0.3, 0.2), vx: rand(-2, 2), vy: rand(-1.5, 0.3), t: 0, max: rand(0.6, 1.1), r: rand(0.05, 0.1), a: rand(0, 6) }); }
    // Mở màn: Người Nhện thả tơ từ trần xuống, ninja hiện ra trong khói
    function* prologue() {
      act = 'Mở màn'; want('bar', 1); want('dim', 0.3); cam(3, 1.35, 3); N.show = false; B.show = true; B.x = 3; B.y = top() - 1.2; B.face = -1; B.look = false; pose(B, 'hang'); B.wind = [0.1, -1]; place(B, 0.001);
      const r = rope([3, top() - 0.3], () => hand(B), { tight: true, w: 1.3 }); yield 0.5;
      yield go(B, 3, -1.1, 1.5, { ease: 'io' }); r.hum = 1; yield 0.35;
      pose(B, 'tuck', 26); cutRope(r, clamp(1 + 0.7 / top(), 0.5, 0.97), 0.5); yield go(B, 3, 0, 0.42, { arc: 0.5, spin: 1, ease: 'in' }); boom(0.05); pose(B, 'kneel', 30); yield 0.3; pose(B, 'guard', 9);
      cam(-3, 1.7, 5); yield 0.45; smoke(-3, -0.4, 1.2); N.x = -3; N.y = 0; N.show = true; N.tails = null; pose(N, 'seal', 60); place(N, 0.001); yield 0.55; pose(N, 'lunge', 15); swing(N, true, 0.7); sparks(...hand(N), 5); yield 0.6;
      cam(0, 1, 4); title = { t: 0, max: 2.5 }; yield 2.1; want('bar', 0); want('dim', 0); yield 0.3;
    }
    // Hồi 1: đánh giáp lá cà, tơ căng giữa hai tay đỡ kiếm
    // Webbing starts at the wrist and remains attached until it is cut or released.
    function webShot(target, options = {}) {
      const source = B, endpoint = target && target.kind
        ? () => options.aim === 'feet' ? [target.x, target.hy + .30] : options.aim === 'hand' ? hand(target) : mid(target)
        : target;
      const r = rope(() => hand(source, !!options.back), endpoint, { tight: true, grow: options.flight || .14, w: options.w || 2.3, life: .9 });
      r.purpose = options.anchor ? 'swing' : 'shot'; source.webFiring = .4;
      after(options.hold || .8, () => freeRope(r));
      return r;
    }
    function webGuard() { B.taut = 1; B.webFiring = .35; }

    function* closeFight() {
      yield* square(-3, 3); yield* chapter('Hồi 1', 'Đòn tơ'); yield .2;
      pose(B, 'cast', 48); const opening = webShot(N, { aim: 'hand', hold: 1.4 }); yield .18;
      pose(B, 'pull', 36); pose(N, 'tug', 40); yield go(N, -1.65, 0, .36);
      pose(N, 'cut', 56); swing(N, false, .85); cutRope(opening, .7, 1.3); yield .16;
      pose(B, 'cast', 50); webShot(N, { back: true, hold: .6 }); pose(N, 'leap', 36); yield go(N, -.9, 0, .3, { arc: .75 });
      cam(0, 1.3, 4); dash(N, -0.48, 0.36); yield dash(B, 0.48, 0.36); boom(0.06);
      const strike = function* (from, to, pow = 0.16) {      // ninja chém, Người Nhện căng tơ đỡ
        pose(N, from, 46); yield 0.1; pose(N, to, 60); pose(B, 'block', 50); webGuard(); yield 0.045; swing(N, to === 'up'); const [x, y] = [(N.x + B.x) / 2 + 0.1, B.hy - (to === 'cut' ? 0.42 : to === 'up' ? 0.2 : 0.3)]; sparks(x, y, 11); boom(0.05); stop(0.035); go(B, clampX(B.x + pow), 0, 0.1); go(N, clampX(N.x + pow), 0, 0.1); yield 0.13;
      };
      yield* strike('wind', 'cut'); yield* strike('side', 'up'); yield* strike('up', 'side'); yield 0.05;
      B.taut = 0; pose(B, 'wind', 40); yield .1; pose(B, 'cast', 60); webShot(N, { hold: .65, w: 2.6 }); yield .14; pose(B, 'pull', 48); pose(N, 'cross', 60); sparks(...mid(N), 10, SPIDER_BLUE); yield go(N, clampX(N.x - .8), 0, .24); dust(N.x, 6);
      // ninja lộn qua đầu, chém ngược; Người Nhện hụp xuống rồi đá
      yield .12; N.ghost = true; pose(N, 'tuck', 34); const over = B.x + .7; go(N, over, 0, .42, { arc: 1.5, spin: 1 }); yield .14;
      pose(B, 'hang', 48); B.webSwing = true; webShot([B.x + 1.1, top() - .3], { back: true, anchor: true, hold: .85 }); go(B, clampX(B.x + .6), -.85, .35, { arc: .3 });
      yield .1; pose(N, 'cut', 50); swing(N, false, .95); yield .18; N.ghost = false;
      pose(B, 'cast', 50); webShot(N, { aim: 'feet', hold: .6 }); yield .14; pose(B, 'pull', 50); hurt(N, (N.x - B.x > 0 ? 1 : -1) * 1.5, { arc: .4 });
      yield go(B, B.x, 0, .36, { ease: 'in' }); B.webSwing = false; pose(N, 'crouch', 30); dust(N.x, 6); yield .18; pose(B, 'guard');
      // ba nhát dồn dập, nhát cuối đẩy bật cả hai
      N.ghost = true; pose(N, 'thrust', 40); yield go(N, B.x + (N.x > B.x ? 0.62 : -0.62), 0, 0.14); N.ghost = false; pose(B, 'block', 60); webGuard(); const s = Math.sign(B.x - N.x);
      for (const p of ['cut', 'up', 'side', 'cut', 'up']) { pose(N, p, 70); swing(N, p === 'up', 0.75); sparks(mix(N.x, B.x, 0.55), B.hy - rand(0.15, 0.45), 7); go(B, clampX(B.x + s * 0.09), 0, 0.07); go(N, clampX(N.x + s * 0.09), 0, 0.07); boom(0.035); yield 0.105; }
      slow(0.22, 0.75); cam((N.x + B.x) / 2, 1.9, 9); pose(N, 'cut', 60); sparks(mix(N.x, B.x, 0.55), B.hy - 0.35, 20); yield 0.16;
      lines = 0.35; boom(0.13); B.taut = 0; cam(0, 1.05, 5); fx.push({ k: 'ring', x: (N.x + B.x) / 2, y: -0.55, r: 1.6, t: 0, max: 0.4, c: PALE }); pose(N, 'leap', 40); pose(B, 'fly', 40); go(N, clampX(N.x - s * 2), 0, 0.4, { arc: 0.8, spin: -1 }); yield go(B, clampX(B.x + s * 2), 0, 0.4, { arc: 0.8, spin: -1 }); pose(N, 'crouch'); pose(B, 'kneel'); yield 0.5;
      yield* airChase();
    }
    // Hồi 2: Người Nhện giăng rừng tơ, ninja vừa chạy vừa chém đứt từng sợi rồi phi tiêu cắt dây đu
    // Travel uses screen distances, so a tiny sprite can still cross the desktop.
    function* airChase() {
      yield* chapter('Rượt đuổi', 'Đu tơ trên không');
      const [l, r] = edge(), padding = Math.max(1.1, 24 / u);
      const limit = W * (env.quiet && env.inside ? .35 : .48) / u;
      const left = Math.max(l + padding, -limit), right = Math.min(r - padding, limit), width = right - left;
      const at = (q) => mix(left, right, q);
      N.down = B.down = false; N.look = B.look = true; B.webSwing = true;
      pose(B, 'hang', 32); webShot([at(.18), top() - .2], { anchor: true, back: true, hold: 1.3 });
      go(B, at(.14), -H * .48 / u, .85, { ease: 'io' });
      pose(N, 'leap', 32); yield go(N, at(.29), 0, .9, { arc: H * .40 / u });
      for (let i = 0; i < 4; i++) {
        const rightward = i % 2 === 0, target = at(rightward ? .86 : .14), direction = rightward ? 1 : -1;
        const duration = clamp(Math.abs(target - N.x) * u / 400, .8, 1.6);
        pose(B, 'cast', 52); webShot(N, { hold: .65, flight: .13, w: 2.5 }); yield .15;
        const lead = Math.min(width * .12, 45 / u), bx = target - direction * lead;
        pose(B, 'hang', 36); webShot([target, top() - .2], { anchor: true, back: true, hold: duration + .3 });
        go(B, bx, -H * (i % 2 ? .38 : .64) / u, duration, { arc: H * .07 / u, ease: 'io' });
        pose(N, i % 2 ? 'tuck' : 'leap', 36);
        go(N, target, 0, duration, { arc: H * (i % 2 ? .42 : .56) / u, spin: i % 2 ? -1 : 1 });
        yield duration * .48;
        pose(B, 'cast', 48); webShot(N, { back: i % 2 > 0, hold: .6, flight: .12 }); yield duration * .52;
        pose(N, 'crouch', 28); yield .12;
      }
      pose(B, 'fly', 28); yield go(B, B.x, 0, .55, { ease: 'in' });
      B.webSwing = false; pose(B, 'guard'); pose(N, 'guard'); yield .15;
    }

    function* forest() {
      yield* square(-4, 3); yield* chapter('Hồi 2', 'Rừng tơ'); cam(0, 1, 4); yield 0.35;
      pose(B, 'raise', 30); yield 0.12; const Y = Math.max(top() + 1.4, -3.6); let hang = null; go(B, 3.3, Y, 0.5, { ease: 'out' }); yield 0.2; hang = rope([3.7, top() - 0.3], () => hand(B, true), { tight: true, w: 1.4, grow: 0.08 }); yield 0.3; pose(B, 'hang');
      const wood = [], xs = [-3.7, -2.9, -2.1, -1.3, -0.5, 0.3, 1.1, 1.9];
      for (const [i, x] of xs.entries()) {
        pose(B, i % 2 ? 'cast' : 'palm', 40); const T = [x + 2.1 + i * 0.12, top() - 0.3], E = [x - 0.35, 0]; wood.push({ x, r: rope(T, E, { grow: 0.07, w: 1.15, tight: true }) }); after(0.08, () => { dust(E[0], 4); boom(0.03); });
        if (i < 4) { pose(N, 'tuck', 40); go(N, clampX(-4.4 + (i % 2) * 0.75), 0, 0.17, { arc: 0.55, spin: i % 2 ? 1 : -1, land: false }); } yield 0.17;
      }
      for (const w of wood) w.r.hum = 1; pose(N, 'crouch', 30); pose(B, 'hang'); yield 0.35;
      // lao xuyên rừng tơ
      cam(-1, 1.25, 3); pose(N, 'wind', 30); yield 0.22; N.look = false; N.face = 1; N.ghost = true; want('fx', 1.2, 2.2); let n = 0;
      for (const w of wood) { const p = n % 2 ? 'up' : n % 3 ? 'side' : 'cut'; pose(N, p, 55); yield go(N, w.x - 0.25, n % 3 === 2 ? -0.55 : 0, 0.115, { ease: 'lin' }); swing(N, p === 'up', 0.9); cutRope(w.r, clamp(1 + (0.5 + (n % 3) * 0.25) / top(), 0.4, 0.99), 1.4); n++; stop(0.012); }
      N.ghost = false; go(N, 2.1, 0, 0.12); yield 0.12; pose(N, 'squat', 26); dust(2.1, 8); slow(0.35, 0.5); yield 0.2; N.look = true;
      // phi tiêu: hai cái bị gạt, cái thứ ba cắt đứt dây đu
      cam(1.4, 1.1, 4); pose(N, 'leap', 30); go(N, -0.4, -2.2, 0.36, { ease: 'out' }); yield 0.3; pose(N, 'wind', 50); yield 0.09;
      for (let i = 0; i < 3; i++) { pose(N, 'throw', 60); const h = hand(N), last = i === 2, to = last ? [3.62, B.hy - 1.25] : mid(B); if (!last) pose(B, i ? 'palm' : 'block', 50); shots.push({ x: h[0], y: h[1], x1: to[0], y1: to[1], x0: h[0], y0: h[1], t: 0, dur: 0.17, rot: 0, hit: () => { if (last) { const y0 = hang.pts[0][1], y1 = hang.pts[hang.pts.length - 1][1]; cutRope(hang, clamp((to[1] - y0) / (y1 - y0), 0.05, 0.95), 1); } else { sparks(to[0] - 0.3, to[1], 9, SPIDER_BLUE); props.push({ k: 'star', x: to[0] - 0.3, y: to[1], vx: rand(-4, -2), vy: rand(-5, -3), r: 0, vr: 20, t: 0, life: 1.6 }); } } }); yield 0.12; pose(N, 'wind', 60); yield 0.05; }
      go(N, -1, 0, 0.34, { ease: 'in' }); pose(N, 'leap', 24); yield 0.12; pose(B, 'hit', 30); slow(0.4, 0.45); yield go(B, 3.2, 0, 0.46, { ease: 'in', spin: -1 }); boom(0.12); dust(3.2, 14, 1.4); pose(B, 'kneel', 40); pose(N, 'guard'); yield 0.55;
    }
    // Hồi 3: tơ trói tay ninja, quật hai lần rồi cuốn thành kén; trong kén chỉ còn khúc gỗ
    function* cocoonAct() {
      yield* square(-2.8, 2.6); yield* chapter('Hồi 3', 'Kén tơ'); yield 0.55; cam(-0.2, 1.2, 3);
      pose(B, 'wind', 36); yield 0.16; pose(B, 'cast', 60); const r1 = rope(() => hand(B), () => hand(N), { grow: 0.1, tight: true, w: 1.6 }); yield 0.11; boom(0.05); r1.hum = 1; pose(N, 'tug', 40); yield 0.12; pose(B, 'pull', 30);
      for (let i = 0; i < 3; i++) { go(N, N.x + 0.22, 0, 0.12); r1.hum = 1; dust(N.x + 0.2, 3); yield 0.16; go(N, N.x - 0.16, 0, 0.1); go(B, B.x - 0.05, 0, 0.1); yield 0.13; }
      pose(B, 'cast', 60); const r2 = rope(() => hand(B, true), () => hand(N, true), { grow: 0.08, tight: true, w: 1.6 }); yield 0.13; r2.hum = 1; pose(B, 'pull', 40); boom(0.06); yield 0.16;
      N.look = false; N.ghost = true; cam(1.4, 1.02, 4);      // quật vòng qua đầu, hai lần
      for (const [x, face] of [[5, 1], [0, -1]]) { pose(B, 'raise', 26); pose(N, 'hit', 20); N.face = face; go(N, clampX(x), 0, 0.42, { arc: 2.6, spin: 1, land: false }); yield 0.3; pose(B, face > 0 ? 'slash' : 'pull', 40); yield 0.12; boom(0.17); stop(0.07); dust(N.x, 16, 1.6); star(N.x, -0.15, 0.8, SPIDER_BLUE); fx.push({ k: 'crack', x: N.x, y: 0, t: 0, max: 1.6, s: rand(0, 9) }); pose(N, 'limp', 40); N.down = true; yield 0.24; N.down = false; }
      N.ghost = false; ropes.filter((r) => r === r1 || r === r2).forEach(freeRope);
      // trói: hai tay thay nhau quăng tơ quấn vòng quanh người, ninja giãy, giật siết hai lần
      cam(N.x + 0.4, 1.7, 5); const spool = [0, 1].map((i) => rope(() => hand(B, i), () => { const f = N.fig, k = clamp(N.wrap, 0.05, 1), y0 = f.neck[1] / u, y1 = N.y - 0.12; return [N.x + Math.sin(time * 24 + i * Math.PI) * 0.17, mix(y0, y1, k)]; }, { tight: true, w: 1.3, grow: 0.07 })); bind(N, 1.05);
      run(struggle(N, 2.1)); for (let i = 0; i < 6; i++) { pose(B, i % 2 ? 'cast' : 'palm', 40); boom(0.02); yield 0.18; }
      for (let i = 0; i < 2; i++) { pose(B, 'cast', 40); yield 0.14; pose(B, 'pull', 60); squeeze(N); spool.forEach((r) => { r.hum = 1; }); boom(0.07); stop(0.05); go(N, N.x - 0.14, 0, 0.12); dust(N.x, 4); yield 0.34; }
      go(N, N.x, 0, 0.26, { arc: 0.28 }); yield 0.4; spool.forEach(freeRope);
      // cuốn kén
      cam(N.x + 0.8, 1.35, 4); pose(B, 'cast', 30); cocoon = { p: 0, x: N.x, y: 0, a: 0 }; const feed = [0, 1].map((i) => rope(() => hand(B, i), () => [cocoon ? cocoon.x + Math.sin(time * 26 + i * 3) * 0.2 : N.x, N.y - 0.12 - (cocoon ? cocoon.p : 1) * 0.72], { tight: true, w: 1.2, grow: 0.07 }));
      for (let t = 0; t < 0.85; t += 1 / 60) { cocoon.p = Math.min(1, t / 0.8); cocoon.a = Math.sin(t * 40) * 0.05 * (1 - cocoon.p); yield 1 / 60; } cocoon.p = 1; feed.forEach(freeRope);
      pose(B, 'raise', 30); const up = rope([N.x, top() - 0.3], () => (cocoon ? [cocoon.x, cocoon.y - 0.9] : null), { tight: true, w: 1.6, grow: 0.09 }); yield 0.18; const x0 = N.x; cam(1, 1.1, 3); N.show = false; N.wrap = N.wrapTo = 0; smoke(x0, -0.1, 0.35);
      for (let t = 0; t < 0.7; t += 1 / 60) { cocoon.y = -2.1 * EASE.io(t / 0.7); cocoon.a = Math.sin(t * 9) * 0.08; yield 1 / 60; }
      // ngọn thương tơ kết liễu
      yield 0.15; cam(B.x, 1.75, 6); pose(B, 'wind', 18); B.bladeTo = 1; B.bladeA = 90; yield 0.7; cam(1, 1.1, 8); B.bladeTo = B.blade = 0; pose(B, 'cast', 60); const h = hand(B), at = [cocoon.x, cocoon.y - 0.45]; yield 0.03; streak(...h, ...at, SPIDER_BLUE, 0.3, 0.09); lines = 0.25; yield 0.05; stop(0.12); boom(0.16); star(...at, 0.95, PALE); slow(0.3, 0.5);
      cutRope(up, clamp(1 + 0.5 / top(), 0.5, 0.97), 1); smoke(at[0], at[1], 1.4); for (let i = 0; i < 5; i++) { const a = rand(0, TAU); const r = rope([at[0], at[1]], [at[0] + Math.cos(a) * 0.7, at[1] + Math.sin(a) * 0.5], { n: 8, slack: 1.3 }); freeRope(r); } props.push({ k: 'log', x: at[0], y: at[1], vx: -0.6, vy: -2.4, r: 0.3, vr: 4, t: 0, life: 2.6 }); cocoon = null;
      yield 0.55; pose(B, 'stand', 14); B.look = false; yield 0.35;      // thế thân: ninja đã ở sau lưng
      const bx = clampX(B.x + 0.85); B.face = -1; smoke(bx, -0.45, 1); N.x = bx; N.y = 0; N.face = -1; N.look = false; N.tails = null; N.show = true; pose(N, 'wind', 90); place(N, 0.001); cam(B.x, 1.6, 9); yield 0.3; pose(N, 'cut', 70); swing(N, false, 0.95); yield 0.05; streak(B.x + 0.5, B.hy - 0.6, B.x - 0.5, B.hy + 0.15, RED, 0.3); hurt(B, -2.1, { big: true, arc: 0.5, dur: 0.42 }); fx.push({ k: 'web-fragment', x: B.x + 0.2, y: B.hy - 0.25, vx: 0.7, vy: -1.4, t: 0, max: 2.6, a: 0 }); cam(0, 1.1, 4); yield 0.42; B.look = true; pose(B, 'kneel', 24); dust(B.x, 9); pose(N, 'lunge', 16); yield 0.6;
    }
    // Hồi 4: Người Nhện dựng mạng tơ khổng lồ; ninja phân thân, cả nhóm chém đứt từng sợi rồi hội chém trên không
    function* clonesAct() {
      N.look = true; yield* square(-3.2, 2.4); yield* chapter('Hồi 4', 'Phân thân trảm tơ'); yield 0.3;
      const C = [0.3, Math.max(-2.75, top() * 0.52)]; pose(B, 'fly', 26); go(B, C[0], C[1] + 0.45, 0.5, { ease: 'out', spin: 1 }); cam(C[0], 1, 4); yield 0.4; pose(B, 'star', 30); yield 0.1;
      const [l, r] = edge(), n = 12, sp = []; for (let i = 0; i < n; i++) {
        const a = (i + 0.5) / n * TAU, c = Math.cos(a), s = Math.sin(a), k = Math.min(c > 0 ? (r - C[0]) / c : (l - C[0]) / c, s > 0 ? -C[1] / s : (top() - C[1]) / s), E = [C[0] + c * k, C[1] + s * k];
        sp.push({ a, c, s, len: k, r: rope(() => [B.x + c * 0.2, B.hy - 0.1 + s * 0.25], E, { tight: true, grow: 0.16, w: 1.35, life: 3.4 }), ok: true }); if (i % 2) yield 0.03;
      }
      web = { C, sp, t: 0, R: Math.min(-C[1] - 0.15, C[1] - top() - 0.1, 2.5) }; boom(0.05); yield 0.55;
      // kết ấn, phân thân
      cam(N.x, 1.9, 6); pose(N, 'seal', 30); yield 0.6; for (let i = 0; i < 3; i++) fx.push({ k: 'ring', x: N.x, y: -0.45, r: 0.8 + i * 0.5, t: -i * 0.06, max: 0.4, c: RED }); boom(0.06); smoke(N.x, -0.4, 1.7); cam(0, 1, 5);
      const homes = [-4.7, -1.9, -1, 1.9, 3.1, 4.4].map(clampX); for (const x of homes) { const c = actor('n', N.x, 0, 1); c.clone = true; c.home = x; pose(c, 'tuck', 30); c.ghost = true; go(c, x, 0, rand(0.4, 0.55), { arc: rand(0.9, 1.9), spin: 1 }); clones.push(c); } yield 0.6; for (const c of clones) { c.ghost = false; pose(c, ['lunge', 'squat', 'crouch', 'guard'][(Math.random() * 4) | 0], 24); } pose(N, 'lunge'); yield 0.4;
      // hai phân thân nóng vội bị hạ
      const gone = (c, k = 1) => { smoke(c.x, c.hy, k); c.dead = true; };
      for (const c of [clones[1], clones[4]]) {
        pose(c, 'wind', 40); c.ghost = true; const d = Math.sign(c.x - B.x); go(c, B.x + d * 1.25, B.y + 0.1, 0.26, { ease: 'out' }); yield 0.2; B.look = false; B.face = d; pose(B, 'cast', 60); const t = [0, 1].map((i) => rope(() => hand(B, i), () => [c.x + Math.sin(time * 26 + i * Math.PI) * 0.16, c.hy + mix(-0.2, 0.2, c.wrap)], { tight: true, grow: 0.05, w: 1.3 }));
        c.ghost = false; bind(c, 0.3); run(struggle(c, 0.5, 1.4)); yield 0.44; pose(B, 'pull', 60); squeeze(c); star(c.x, c.hy - 0.1, 0.55, SPIDER_BLUE); stop(0.05); boom(0.06); t.forEach(freeRope); gone(c); yield 0.14; pose(B, 'star', 30);
      }
      yield 0.15;
      // chém đứt từng sợi: mỗi sợi một nhát, thay nhau từ mọi phía
      const team = () => [N, ...clones.filter((c) => !c.dead)], order = sp.map((_, i) => i).sort((a, b) => ((a * 5) % n) - ((b * 5) % n)); let turn = 0; pose(B, 'star', 20); const jobs = [];
      for (const i of order) {
        const s = sp[i], T = team(), a = T[turn++ % T.length], f = clamp(rand(1.3, 1.9) / s.len, 0.12, 0.85), P = [mix(B.x, s.r.b[0], f), mix(B.hy, s.r.b[1], f)];
        jobs.push(run((function* () { a.ghost = true; a.look = false; a.face = P[0] > a.x ? 1 : -1; pose(a, 'wind', 50); yield go(a, P[0] - a.face * 0.35, Math.min(0, P[1] + 0.5), 0.19, { ease: 'out' }); pose(a, turn % 2 ? 'cut' : 'side', 70); swing(a, turn % 3 === 0, 0.95); s.ok = false; cutRope(s.r, f, 1.6); boom(0.035); const x = clampX(P[0] + a.face * rand(0.5, 1.3)); yield 0.04; pose(a, 'tuck', 26); yield go(a, x, 0, 0.3, { ease: 'in', spin: 1 }); a.ghost = false; pose(a, 'crouch', 34); a.look = true; })())); yield i === order[n - 1] ? 0.3 : 0.17;
      }
      web.off = 0; B.look = false; pose(B, 'hit', 16); slow(0.25, 0.9); cam(B.x, 1.5, 6); yield go(B, B.x, B.y - 0.25, 0.22); for (const j of jobs) yield j; cam(B.x, 1.15, 6);
      // hội chém: từ mọi hướng lướt qua Người Nhện
      const Q = [B.x, B.hy - 0.1], T = team(); want('dim', 0.34); T.forEach((a, i) => { const t = -Math.PI * (0.12 + 0.76 * i / (T.length - 1)), ox = Math.cos(t) * 2.5, oy = Math.sin(t) * 1.9; a.look = false; a.ghost = true; a.face = ox > 0 ? 1 : -1; pose(a, 'leap', 40); go(a, Q[0] + ox, clamp(Q[1] + 0.35 + oy, top() + 1, -0.6), 0.22, { ease: 'out' }); });
      go(B, B.x, B.y + 0.12, 0.9, { ease: 'lin' }); yield 0.3; lines = 0.8;
      for (const a of T) { a.face *= -1; const x0 = a.x, y0 = a.hy, x1 = Q[0] * 2 - a.x, y1 = Math.min(-0.5, Q[1] * 2 - a.hy); pose(a, 'thrust', 80); a.cut = 0.12; go(a, clampX(x1), y1 + 0.4, 0.13, { ease: 'lin' }); yield 0.06; streak(x0, y0, x1, y1, a === N ? RED : PALE, 0.5, 0.06); star(...mid(B), 0.4, PALE); boom(0.06); stop(0.03); yield 0.05; }
      yield 0.12; const last = N; for (const c of clones) { if (!c.dead) after(rand(0, 0.25), () => gone(c, 0.8)); } last.face = 1; pose(last, 'wind', 60); go(last, B.x - 0.35, B.y - 0.75, 0.12); yield 0.16; pose(last, 'cut', 80); swing(last, false, 1.1); streak(B.x - 0.3, B.hy - 0.9, B.x + 0.2, 0, RED, 0.4, 0.08); stop(0.11); boom(0.1); pose(B, 'limp', 40); B.down = true; yield go(B, B.x + 0.4, 0, 0.15, { ease: 'in' }); boom(0.2); dust(B.x, 20, 1.8); fx.push({ k: 'crack', x: B.x, y: 0, t: 0, max: 2.4, s: rand(0, 9) }); want('dim', 0);
      pose(last, 'leap', 24); yield go(last, clampX(B.x - 2.6), 0, 0.42, { arc: 0.6, spin: -1 }); last.ghost = false; last.look = false; last.face = -1; pose(last, 'lunge', 18); cam(0, 1.05, 3); web = null; yield 0.8; last.look = true;
    }
    // Hồi cuối: gom tơ rơi thành kiếm, hai bên lướt qua nhau đúng một nhát dưới trăng
    function* finale(ninjaWins) {
      yield* square(-3.4, B.down ? B.x : 3.4); act = 'Hồi cuối'; cap = { no: 'Hồi cuối', name: 'Một nhát', t: 0 }; want('bar', 1); want('dim', 0.42, 2); want('moon', 1, 1.6); cam(0, 1, 3); B.look = N.look = true;
      pose(B, 'kneel', 10); yield 0.5; if (Math.abs(B.x - 3.4) > 0.4) { pose(B, 'fly'); yield go(B, 3.4, 0, 0.45, { arc: 0.9, spin: -1 }); } pose(B, 'raise', 12);
      if (ropes.length < 10) for (let i = 0; i < 12; i++) { const x = rand(-3, 5), r = rope([x, -0.03], [x + rand(0.5, 1.1), -0.03], { n: 8, slack: 1.3, life: 5 }); freeRope(r); } for (const r of ropes) { r.a = r.b = null; r.tight = false; r.out = Math.min(Math.max(r.out, 0), 0.4); r.life = 5; r.suck = () => hand(B); r.sk = -rand(0, 0.5); } B.bladeA = 180; B.bladeTo = 1; cam(3, 1.45, 3); yield 1.3; sparks(...hand(B), 14, SPIDER_BLUE); pose(B, 'blade', 12); B.bladeA = -100;
      cam(-3.1, 1.6, 4); yield 0.35; pose(N, 'stand', 12); yield 0.45; pose(N, 'iai', 9); yield 0.75;
      cam(0, 1, 3); for (let i = 0; i < 16; i++) fx.push({ k: 'lint', x: rand(-5, 5), y: rand(-4, -0.5), vx: rand(-0.6, -0.2), vy: rand(0, 0.3), t: 0, max: 3, r: rand(0.04, 0.09), a: rand(0, 6), slow: true }); yield 1.15;
      inkOn = false; N.look = B.look = false; N.face = 1; B.face = -1; N.ghost = B.ghost = true; pose(N, 'thrust', 80); pose(B, 'slash', 80); B.bladeA = 90; go(N, 3, 0, 0.2, { ease: 'io' }); go(B, -3, 0, 0.2, { ease: 'io' }); yield 0.1; slit = { t: 0, max: 0.75 }; stop(0.16); boom(0.12); lines = 0.3; streak(-4.6, -0.5, 4.6, -0.42, RED, 0.6, 0.05); streak(4.6, -0.62, -4.6, -0.36, SPIDER_BLUE, 0.6, 0.05); yield 0.1; N.ghost = B.ghost = false; pose(N, 'side', 30); dust(3, 8); dust(-3, 8); yield 1.35; inkOn = false;
      if (ninjaWins) {      // lưỡi kiếm tơ vỡ vụn, Người Nhện khuỵu xuống
        const h = hand(B), t = [h[0] - 1, h[1]]; for (let i = 0; i < 7; i++) { const k = i / 7, r = rope([mix(h[0], t[0], k), h[1]], [mix(h[0], t[0], k + 0.16), h[1] + 0.05], { n: 6, slack: 1.4, life: 2.6 }); freeRope(r); } B.blade = B.bladeTo = 0; sparks(t[0] / 2 + h[0] / 2, h[1], 14, SPIDER_BLUE); star(...mid(B), 0.5, RED); boom(0.06); pose(B, 'hit', 20); yield 0.25; pose(B, 'kneel', 10); dust(B.x, 6); yield 0.5; pose(N, 'stand', 8);
      } else {      // sợi tơ vô hình siết lại, song kiếm văng khỏi tay
        B.bladeTo = 0; N.bare = true; for (const s of [-1, 1]) props.push({ k: 'sword', x: N.x + s * 0.2, y: N.hy - 0.3, vx: s * 0.9 - 0.3, vy: -5.4, r: 0.5, vr: 11 * s, t: 0, life: 6 }); star(...mid(N), 0.5, SPIDER_BLUE); boom(0.07); pose(N, 'hit', 24); yield 0.16; cam(N.x - 0.6, 1.5, 4); bind(N, 0.45); yield* struggle(N, 0.95); squeeze(N); boom(0.05); stop(0.05); pose(N, 'kneel', 12); dust(N.x, 6); yield 0.35; pose(B, 'stand', 8);
      }
      winner = ninjaWins ? 'n' : 's'; title = null; cam(0, 1.05, 2); yield 1.9;
    }
    // Kết: người thắng đỡ người thua dậy, hai bên cúi chào rồi rời màn hình
    function* bows(ninjaWins) {
      act = 'Kết'; const w = ninjaWins ? N : B, l = ninjaWins ? B : N, s = Math.sign(l.x - w.x); want('dim', 0.12, 2); want('moon', 0, 1.4); want('bar', 0, 3); w.look = l.look = true; yield 0.2; w.run = 0.62; yield go(w, l.x - s * 0.85, 0, 1.5, { ease: 'io' }); w.run = 0; pose(w, ninjaWins ? 'stand' : 'offer', 12); cam(l.x - s * 0.4, 1.45, 3); yield 0.5; if (N.wrap > 0.5) squeeze(N); N.wrapTo = 0; pose(l, 'stand', 6); yield 0.8;
      pose(w, 'stand', 10); go(w, w.x - s * 0.5, 0, 0.3); yield 0.45; pose(N, 'bow', 7); pose(B, 'bow', 7); yield 1.1; pose(N, 'stand', 8); pose(B, 'stand', 8); yield 0.5; cam(0, 1, 3); want('dim', 0);
      props.forEach((p) => { p.life = Math.min(p.life, p.t + 0.5); }); pose(B, 'raise', 24); yield 0.15; const r = rope([B.x, top() - 0.3], () => hand(B), { tight: true, grow: 0.08, w: 1.4 }); yield 0.2; pose(B, 'hang', 20); go(B, B.x, top() - 1.6, 0.8, { ease: 'in' }); yield 0.35; pose(N, 'seal', 24); yield 0.5; r.a = r.b = null; r.tight = false; r.out = 1.6; B.show = false; smoke(N.x, -0.4, 1.3); N.show = false; yield 0.8;
    }
    function* match(from, ninjaWins) {
      const acts = [prologue, closeFight, forest, cocoonAct, clonesAct]; for (let i = from; i < acts.length; i++) yield* acts[i](); yield* finale(ninjaWins); yield* bows(ninjaWins); won++; wait = env.quiet ? rand(20, 35) : rand(7, 12); N = B = null; act = '';
    }
    // from: 0 = từ đầu, 4 = vào thẳng hồi phân thân, 5 = nhát cuối
    function start(from = 0) {
      for (const a of [N, B, ...clones]) if (a && a.show) smoke(a.x, a.hy, 1); tasks = []; clones = []; props = []; shots = []; web = cocoon = cap = title = slit = null; inkOn = false; lines = 0; freeze = slowT = 0; for (const r of ropes) freeRope(r);
      winner = null; want('bar', 0, 5); want('dim', 0, 4); want('moon', 0, 3); want('speed', 1); cam(0, 1); swap = !swap; mir = Math.random() < 0.5 ? -1 : 1;
      // đang không làm phiền thì đánh ở nửa màn hình xa con trỏ
      const half = Math.min(W / 2, 6.4 * u); cx = W / 2; if (env.quiet && env.inside && W > half * 2 + 60) cx = env.cx > W / 2 ? half : W - half;
      N = B = null; N = actor('n', -3, 0, 1); B = actor('b', 3, 0, -1); if (from) { smoke(-3, -0.4, 1); smoke(3, -0.4, 1); } wait = 0; run(match(from, swap));
    }

    function update(dt, nextEnv) {
      env = nextEnv; if (!on && !dirty) return;
      if (W !== env.W || H !== env.H || cv.width !== Math.round(env.W * env.dpr) || cv.height !== Math.round(env.H * env.dpr)) { const k = W ? env.W / W : 0; W = env.W; H = env.H; cx = k ? cx * k : W / 2; cv.width = Math.round(W * env.dpr); cv.height = Math.round(H * env.dpr); }
      const nu = Math.min(env.size * 1.2, W / 13, H / 6.2); if (Math.abs(nu - u) > .01) { u = nu; for (const a of [N, B, ...clones]) if (a) { a.tails = null; a.ghosts = []; a.tips = []; } if (on && N) start(0); }
      clock += dt; if (on && !N) { wait -= dt; if (wait <= 0) start(0); }
      for (const k in V) { const v = V[k]; v[0] += (v[1] - v[0]) * (1 - Math.exp(-v[2] * dt)); }
      if (slowT > 0) { slowT -= dt; if (slowT <= 0) want('speed', 1); }
      shake = Math.max(0, shake - dt * (0.12 + shake * 5)); sx = Math.sin(clock * 83) * shake; sy = Math.cos(clock * 97) * shake * 0.8; if (lines > 0) lines -= dt;
      for (const q of [cap, title, slit]) if (q) q.t += dt; if (cap && cap.t > 2.6) cap = null; if (title && title.t > title.max) title = null; if (slit && slit.t > slit.max) slit = null;
      if (freeze > 0) { freeze -= dt; return; }
      const w = dt * V.speed[0]; time += w;
      for (const t of tasks.slice()) tick(t, w); tasks = tasks.filter((t) => !t.done); if (web) web.t += w; if (web && web.off !== undefined) web.off += w;
      for (const a of [N, B, ...clones]) if (a) {
        place(a, w); const p = toScreen(a.x, a.hy), far = env.quiet && env.inside ? clamp((Math.hypot(p[0] - env.cx, p[1] - env.cy) - 50) / 130, 0.2, 1) : 1; a.alpha += (far - a.alpha) * Math.min(1, dt * 12);
      }
      clones = clones.filter((c) => !c.dead);
      for (const r of ropes.slice()) ropeStep(r, w); ropes = ropes.filter((r) => !r.dead && r.out < r.life); if (ropes.length > 90) ropes.splice(0, ropes.length - 90);
      for (const q of shots) { q.t += w; q.rot += w * 28; const k = Math.min(1, q.t / q.dur); q.x = mix(q.x0, q.x1, k); q.y = mix(q.y0, q.y1, k); if (k >= 1) { q.done = true; q.hit(); } } shots = shots.filter((q) => !q.done);
      for (const p of props) { p.t += w; if (p.rest) continue; p.vy += G * w; p.x += p.vx * w; p.y += p.vy * w; p.r += p.vr * w; const low = p.k === 'sword' ? -0.3 : p.k === 'log' ? -0.13 : -0.05; if (p.y > low && p.vy > 0) { p.y = low; if (p.k === 'sword') { p.rest = true; p.r = Math.PI + (p.vx > 0 ? -0.18 : 0.18); dust(p.x, 4); sparks(p.x, -0.05, 5); } else { p.vy *= -0.38; p.vx *= 0.6; p.vr *= 0.4; if (p.k === 'log') p.r += (Math.PI / 2 * Math.round(p.r / (Math.PI / 2)) - p.r) * 0.6; if (Math.abs(p.vy) < 1) { p.rest = true; if (p.k === 'log') p.r = Math.round(p.r / Math.PI) * Math.PI; } } } } props = props.filter((p) => p.t < p.life);
      for (const p of fx) { p.t += w; if (p.vx !== undefined) { const drag = p.k === 'lint' || p.k === 'web-fragment' ? (p.slow ? 0 : 1.6) : p.k === 'spark' ? 2 : 3; p.x += p.vx * w; p.y += p.vy * w; p.vx *= 1 - Math.min(1, drag * w); p.vy *= 1 - Math.min(1, drag * w); if (p.k === 'spark') p.vy += 12 * w; if (p.k === 'lint' && !p.slow) { p.vy += 0.9 * w; p.x += Math.sin(p.t * 5 + p.a) * 0.3 * w; } if (p.k === 'web-fragment') { p.vy += 1.5 * w; p.a += w * 3; } } } fx = fx.filter((p) => p.t < p.max); if (fx.length > 320) fx.splice(0, fx.length - 320);
    }

    // ───────── vẽ ─────────
    const ground = () => H - Math.max(8, u * .14);
    function toScreen(x, y) { const z = V.z[0], f = V.fx[0]; return [cx + mir * u * (f + (x - f) * z), ground() + u * y * z]; }
    function world() { const z = V.z[0], d = env.dpr, o = toScreen(0, 0); g.setTransform(d * mir * u * z, 0, 0, d * u * z, d * o[0], d * o[1]); }
    // sợi tơ: mép sẫm rồi lõi trắng để thấy trên cả nền sáng lẫn nền tối. Mỗi sợi một nét riêng: gộp hết vào một nét
    // hay chia thành nhiều đoạn ngắn đều đã đo là chậm hơn
    function silk(pts, w, al) {
      if (al <= 0) return; const p = new Path2D(), n = pts.length; const core = clamp(w * u * .006, .12, .8), rim = clamp(core * .35, .05, .18); p.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < n - 1; i++) p.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); p.lineTo(pts[n - 1][0], pts[n - 1][1]);
      g.lineCap = g.lineJoin = 'round'; g.lineWidth = (core + rim) / u; g.strokeStyle = `rgba(48,54,92,${0.28 * al})`; g.stroke(p); g.lineWidth = core / u; g.strokeStyle = `rgba(255,255,255,${al})`; g.stroke(p);
    }
    const silkLines = (list, w, al) => { for (const q of list) silk(q, w, al); };
    function drawRopes() {
      for (const r of ropes) { const n = r.pts.length, al = r.out < 0 ? 1 : clamp((r.life - r.out) / 0.9, 0, 1), m = r.grow < 1 ? Math.max(2, Math.ceil(r.grow * n)) : n; if (r.tight && r.hum <= 0) silkLines([[r.pts[0], r.pts[m - 1]]], r.w, al); else silk(r.pts.slice(0, m), r.w, al); }
    }
    function drawWeb() {      // vòng tơ nối ngang, chỉ còn giữa hai sợi dọc chưa đứt
      const { sp, R, C } = web, al = web.off === undefined ? 1 : clamp(1 - web.off / 0.4, 0, 1), n = sp.length, list = []; if (al <= 0) return;
      for (let k = 0; k < 6; k++) { const q = R * (0.22 + k * 0.156) * EASE.out(clamp((web.t - k * 0.045) / 0.22, 0, 1)); if (q <= 0.05) continue; for (let i = 0; i < n; i++) { const a = sp[i], b = sp[(i + 1) % n]; if (!a.ok || !b.ok) continue; const m = (a.c + b.c) / 2 * 0.93, o = (a.s + b.s) / 2 * 0.93; list.push([[C[0] + a.c * q, C[1] + a.s * q], [C[0] + mix(a.c, m, 0.6) * q, C[1] + mix(a.s, o, 0.6) * q], [C[0] + mix(b.c, m, 0.6) * q, C[1] + mix(b.s, o, 0.6) * q], [C[0] + b.c * q, C[1] + b.s * q]]); } }
      silkLines(list, 0.85, al * 0.9);
    }
    function drawCocoon() {
      const { p, x, y, a } = cocoon; g.save(); g.translate(x, y - 0.42); g.rotate(a); const e = new Path2D(); e.ellipse(0, 0, 0.25, 0.5, 0, 0, TAU); g.save(); g.beginPath(); g.rect(-0.5, 0.55 - 1.1 * p, 1, 1.2); g.clip(); g.lineWidth = 0.05; g.strokeStyle = 'rgba(48,54,92,0.8)'; g.stroke(e); g.fillStyle = '#eef1f6'; g.fill(e); g.clip(e);
      const sh = g.createLinearGradient(-0.25, 0, 0.25, 0); sh.addColorStop(0, 'rgba(120,132,164,0.5)'); sh.addColorStop(0.45, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(120,132,164,0.4)'); g.fillStyle = sh; g.fillRect(-0.3, -0.55, 0.6, 1.1);
      g.lineWidth = 0.012; g.strokeStyle = 'rgba(92,102,140,0.6)'; for (let i = 0; i < 15; i++) { const h = -0.52 + i * 0.075, t = i % 2 ? 0.1 : -0.07; g.beginPath(); g.moveTo(-0.27, h - t); g.quadraticCurveTo(0, h + 0.07, 0.27, h + t); g.stroke(); } g.restore(); g.restore();
    }
    function drawWebGuard(a) {
      const h1 = hand(a), h2 = hand(a, true), center = [(h1[0] + h2[0]) / 2 + a.face * .12, (h1[1] + h2[1]) / 2 + .10];
      const at = (angle, k = 1) => [center[0] + Math.cos(angle) * .24 * k, center[1] + Math.sin(angle) * .39 * k];
      const curves = [];
      for (let i = 0; i < 8; i++) curves.push([center, at(i * TAU / 8)]);
      for (const k of [.48, 1]) { const ring = []; for (let i = 0; i <= 16; i++) ring.push(at(i * TAU / 16, k)); curves.push(ring); }
      curves.push([h1, at(0)], [h2, at(Math.PI)]);
      silkLines(curves, 2.3, 1);
    }

    function drawBlade(a) {      // kiếm tơ trong tay Người Nhện
      if (a.blade < 0.03) return; const h = hand(a), t = (a.bladeA) * Math.PI / 180, dx = Math.sin(t) * a.face, dy = Math.cos(t), L = 1.05 * a.blade, w = 0.045, p = new Path2D(); p.moveTo(h[0] - dx * 0.16 - dy * w * 0.5, h[1] - dy * 0.16 + dx * w * 0.5); p.lineTo(h[0] - dy * w, h[1] + dx * w); p.quadraticCurveTo(h[0] + dx * L * 0.6 - dy * w * 1.1, h[1] + dy * L * 0.6 + dx * w * 1.1, h[0] + dx * L, h[1] + dy * L); p.quadraticCurveTo(h[0] + dx * L * 0.6 + dy * w * 0.7, h[1] + dy * L * 0.6 - dx * w * 0.7, h[0] + dy * w, h[1] - dx * w); p.closePath();
      if (inkOn) { g.fillStyle = '#0b0c10'; g.fill(p); return; } g.lineJoin = 'round'; g.strokeStyle = `rgba(${SPIDER_BLUE},0.4)`; g.lineWidth = 0.11; g.stroke(p); g.strokeStyle = '#151b2b'; g.lineWidth = 0.03; g.stroke(p); g.fillStyle = '#f4fffb'; g.fill(p); g.strokeStyle = `rgba(${SPIDER_BLUE},0.9)`; g.lineWidth = 0.014; g.beginPath(); g.moveTo(...h); g.lineTo(h[0] + dx * L * 0.9, h[1] + dy * L * 0.9); g.stroke();
    }
    function drawActor(a) {
      if (!a.show || !a.fig) return; const dead = a.alpha * (a.clone ? 0.88 : 1);
      if (a.kind === 'n') {
        g.save(); g.scale(1 / u, 1 / u); for (const q of a.ghosts) { g.globalAlpha = (1 - q.t / 0.24) * 0.3 * dead; Ninja.paint(g, q.f, null, true); }
        for (let i = 1; i < a.tips.length; i++) { const p = a.tips[i - 1], q = a.tips[i]; g.globalAlpha = (1 - q.t / 0.13) * 0.6 * dead; g.fillStyle = '#c9d8ec'; g.beginPath(); g.moveTo(...p.a); g.lineTo(...p.b); g.lineTo(...q.b); g.lineTo(...q.a); g.fill(); }
        g.globalAlpha = dead; if (inkOn) Ninja.paint(g, Object.assign({}, a.fig, { shade: null }), null, true); else Ninja.paint(g, a.fig, a.tails, false); g.restore();
        if (a.wrap > 0.02 && !inkOn) {      // các vòng tơ bắt chéo quanh người
          const f = a.fig, n = [f.neck[0] / u, f.neck[1] / u], h = [f.hip[0] / u, f.hip[1] / u], m = [(f.leg1[2][0] + f.leg2[2][0]) / 2 / u, (f.leg1[2][1] + f.leg2[2][1]) / 2 / u], e = [mix(h[0], m[0], a.legs * 0.85), mix(h[1], m[1], a.legs * 0.85)], d = Math.hypot(e[0] - n[0], e[1] - n[1]) || 1, ux = (e[0] - n[0]) / d, uy = (e[1] - n[1]) / d, p = [], c = clamp(Math.round(d * 26), 4, 11);
          for (let i = 0; i < c; i++) { const v = clamp(a.wrap * c - i, 0, 1); if (v <= 0) break; const k = 0.03 + i / c * d, w = mix(0.17, 0.12, i / c), o = i % 2 ? 0.045 : -0.03, at = (s0, l) => [n[0] + ux * (k + l) - uy * s0, n[1] + uy * (k + l) + ux * s0], q = at(-w, -o), z = at(mix(-w, w, v), o), y = at(mix(-w, w, v / 2), 0.05); p.push([q, y, z]); }
          g.globalAlpha = dead; silkLines(p, 2, 1);
        }
      } else {
        for (const q of a.ghosts) { g.globalAlpha = (1 - q.t / 0.24) * 0.22 * dead; SpiderCombat.paint(g, { x: q.x, y: q.y, s: 1, rot: q.rot, face: q.face, j: q.f.j, wind: q.wind, t: time, ink: true }); }
        g.globalAlpha = dead; drawBlade(a); if (a.taut) drawWebGuard(a); SpiderCombat.paint(g, { x: a.x, y: a.hy, s: 1, rot: a.rot, face: a.face, j: a.fig.j, pose: a.goal, shooting: a.webFiring > 0 || a.taut > 0, t: time, wind: a.wind, wink: a.blink < 0 || a.goal === 'hit' || a.goal === 'limp', ink: inkOn });
      }
      g.globalAlpha = 1;
    }
    function drawProp(p) {
      g.save(); g.globalAlpha = clamp((p.life - p.t) * 2.5, 0, 1); g.translate(p.x, p.y); g.rotate(p.r);
      if (p.k === 'star') { shuriken(); } else if (p.k === 'log') {
        g.lineJoin = 'round'; g.beginPath(); g.roundRect(-0.36, -0.13, 0.72, 0.26, 0.05); g.lineWidth = 0.07; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.stroke(); g.lineWidth = 0.03; g.strokeStyle = '#3a2412'; g.stroke(); g.fillStyle = '#8a5a30'; g.fill(); g.strokeStyle = 'rgba(58,36,18,0.55)'; g.lineWidth = 0.014; for (const y of [-0.06, 0.01, 0.07]) { g.beginPath(); g.moveTo(-0.32, y); g.quadraticCurveTo(-0.05, y + 0.03, 0.22, y - 0.01); g.stroke(); }
        g.fillStyle = '#d9ab74'; g.beginPath(); g.ellipse(0.34, 0, 0.065, 0.13, 0, 0, TAU); g.fill(); g.strokeStyle = '#3a2412'; g.lineWidth = 0.018; g.stroke(); g.beginPath(); g.ellipse(0.34, 0, 0.03, 0.065, 0, 0, TAU); g.stroke(); g.fillStyle = '#d3263a'; g.fillRect(-0.12, -0.13, 0.07, 0.26);
      } else {      // kiếm của ninja: chuôi ở trên khi cắm xuống đất
        g.scale(1 / u, 1 / u); const b = [[0, 0.3], [0, 0.17], [0.03, -0.08], [0, -0.35]].map((q) => [q[0] * u, q[1] * u]), [q, h, c] = Ninja.swordPath(b, u); g.lineWidth = u * 0.05; g.strokeStyle = 'rgba(240,243,248,0.92)'; for (const k of [q, h, c]) g.stroke(k); g.lineWidth = u * 0.018; g.strokeStyle = '#0b0c10'; g.stroke(q); g.fillStyle = '#e3e9f1'; g.fill(q); g.fillStyle = '#d3263a'; g.fill(h); g.fillStyle = '#0b0c10'; g.fill(c);
      }
      g.restore();
    }
    function shuriken() { g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 0.035 : 0.11, a = i * Math.PI / 4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.lineWidth = 0.03; g.strokeStyle = 'rgba(240,243,248,0.92)'; g.stroke(); g.fillStyle = '#0b0c10'; g.fill(); }
    function drawFx(p) {
      const q = p.t / p.max, o = 1 - q; if (q < 0) return; g.lineCap = 'round';
      if (p.k === 'smoke') { g.globalAlpha = o * 0.78; g.fillStyle = `rgb(${p.c})`; g.beginPath(); g.arc(p.x, p.y, p.r * (0.6 + q * 1.5), 0, TAU); g.fill(); }
      else if (p.k === 'spark') { g.globalAlpha = o; for (const [w, c] of [[0.05, 'rgba(60,30,10,0.35)'], [0.026, `rgb(${p.c})`]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.032, p.y - p.vy * 0.032); g.stroke(); } }
      else if (p.k === 'glint') { g.globalAlpha = o; const r = p.r * (0.5 + q), h = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); h.addColorStop(0, `rgba(${p.c},0.95)`); h.addColorStop(1, `rgba(${p.c},0)`); g.fillStyle = h; g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.fill(); }
      else if (p.k === 'ring') { g.globalAlpha = o; const r = p.r * EASE.out(q); g.lineWidth = 0.09 * o + 0.03; g.strokeStyle = 'rgba(30,36,60,0.25)'; g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.stroke(); g.lineWidth = 0.07 * o + 0.008; g.strokeStyle = `rgb(${p.c})`; g.stroke(); }
      else if (p.k === 'star') { g.globalAlpha = 1; const r = p.r * (0.55 + 0.6 * EASE.out(q)); for (const [k, c] of [[1.16, '#141824'], [1, `rgb(${p.c})`], [0.56, '#fff']]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 18; i++) { const m = i % 2 ? 0.36 : 0.75 + 0.25 * Math.sin(i * 7.3 + p.a), a = p.a + i / 18 * TAU; g.lineTo(p.x + Math.cos(a) * r * m * k * (1 - q * q * 0.6), p.y + Math.sin(a) * r * m * k * (1 - q * q * 0.6)); } g.closePath(); g.fill(); } }
      else if (p.k === 'arc') {      // lưỡi liềm: mép ngoài tròn, mép trong lệch tâm
        const h = EASE.out(clamp(q * 2.2, 0, 1)), t = EASE.in(clamp((q - 0.3) / 0.7, 0, 1)), a = mix(p.a0, p.a1, t), b = mix(p.a0, p.a1, h), n = 16; g.globalAlpha = 1 - q * q; for (const [k, c] of [[0.3, `rgba(${p.c},0.45)`], [0.17, 'rgba(255,255,255,0.95)']]) { g.beginPath(); for (let i = 0; i <= n; i++) { const w = mix(a, b, i / n); g.lineTo(p.x + Math.cos(w) * p.r, p.y + Math.sin(w) * p.r); } for (let i = n; i >= 0; i--) { const w = mix(a, b, i / n), r = p.r * (1 - k * Math.sin(Math.PI * Math.pow(i / n, 1.6))); g.lineTo(p.x + Math.cos(w) * r, p.y + Math.sin(w) * r); } g.closePath(); if (k > 0.2) { g.lineWidth = 0.025; g.strokeStyle = 'rgba(30,36,60,0.4)'; g.stroke(); } g.fillStyle = c; g.fill(); }
      } else if (p.k === 'streak') { const h = EASE.out(clamp(q * 3, 0, 1)), t = EASE.in(clamp((q - 0.35) / 0.65, 0, 1)), ax = mix(p.x, p.x1, t), ay = mix(p.y, p.y1, t), bx = mix(p.x, p.x1, h), by = mix(p.y, p.y1, h), d = Math.hypot(p.x1 - p.x, p.y1 - p.y) || 1, nx = -(p.y1 - p.y) / d, ny = (p.x1 - p.x) / d; g.globalAlpha = 1; for (const [k, c] of [[2.1, `rgba(${p.c},0.55)`], [0.8, '#fff']]) { const w = p.w * k * (1 - q * 0.6); g.fillStyle = c; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo((ax + bx) / 2 + nx * w, (ay + by) / 2 + ny * w, bx, by); g.quadraticCurveTo((ax + bx) / 2 - nx * w, (ay + by) / 2 - ny * w, ax, ay); g.fill(); } }
      else if (p.k === 'web-fragment') { g.save(); g.globalAlpha = Math.min(1, o * 2); g.translate(p.x, Math.min(p.y, -0.04)); g.rotate(Math.sin(p.a) * 0.7); for (const offset of [-0.025, 0, 0.025]) { const q = new Path2D(); q.moveTo(-0.19, offset); q.quadraticCurveTo(0, offset + Math.sin(p.a * 2) * 0.08, 0.19, offset + 0.035); g.lineCap = 'round'; g.lineWidth = 0.026; g.strokeStyle = '#151b2b'; g.stroke(q); g.lineWidth = 0.011; g.strokeStyle = '#e7f5ff'; g.stroke(q); } g.restore(); }
      else if (p.k === 'crack') { g.globalAlpha = Math.min(1, o * 2) * 0.85; for (const [w, c] of [[0.05, 'rgba(255,255,255,0.7)'], [0.024, '#1c2030']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); for (let i = 0; i < 7; i++) { const s = i / 6 * 2 - 1, L = (0.5 + 0.35 * Math.sin(p.s + i * 5)) * Math.min(1, q * 12); g.moveTo(p.x, -0.02); g.lineTo(p.x + s * L * 0.5, -0.02 - Math.abs(Math.sin(i * 3 + p.s)) * 0.05); g.lineTo(p.x + s * L, -0.02); } g.stroke(); } }
      g.globalAlpha = 1;
    }
    function drawLint() { for (const p of fx) if (p.k === 'lint') { const c = Math.cos(p.a + p.t * 1.6) * p.r, s = Math.sin(p.a + p.t * 1.6) * p.r; silkLines([[[p.x - c, p.y - s], [p.x + s * 0.28, p.y - c * 0.28], [p.x + c, p.y + s]]], 0.8, Math.min(1, (1 - p.t / p.max) * 2, p.t * 6)); } }
    function draw() {
      if (!on && !dirty) return; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.globalAlpha = 1;
      dirty = on || fx.length > 0 || ropes.length > 0;
      world(); if (web) drawWeb(); drawRopes(); for (const p of props) drawProp(p);
      for (const c of clones) drawActor(c); if (N && B) { const nf = N.goal === 'hit' || N.goal === 'limp'; for (const a of nf ? [N, B] : [B, N]) drawActor(a); } if (cocoon) drawCocoon();
      for (const q of shots) { g.save(); g.translate(q.x, q.y); g.rotate(q.rot); shuriken(); g.restore(); } drawLint(); for (const p of fx) if (p.k !== 'crack' && p.k !== 'lint') drawFx(p);
    }
    function toggle(v) {
      v = !!v; if (v === on) return; on = v; cv.style.display = 'block'; dirty = true; if (on) { wait = 0; return; }
      for (const a of [N, B, ...clones]) if (a && a.show) smoke(a.x, a.hy, 1); N = B = null; clones = []; tasks = []; props = []; shots = []; web = cocoon = cap = title = slit = null; inkOn = false; lines = freeze = slowT = 0; for (const r of ropes) { freeRope(r); r.life = Math.min(r.life, r.out + 0.9); } for (const k of ['bar', 'dim', 'moon']) want(k, 0, 6); want('speed', 1); cam(0, 1);
    }
    return { set: toggle, update, draw, start: (from) => { if (on && env && W) start(from || 0); }, get on() { return on; }, get act() { return act; }, get won() { return won; }, get winner() { return winner; }, get clones() { return clones; }, get ropes() { return ropes; }, get actors() { return [N, B]; }, get view() { return { u, cx, mir, time, z: V.z[0], tasks: tasks.length }; } };
  }

  window.Duel = { create, NINJA_POSES: NP };
})();
