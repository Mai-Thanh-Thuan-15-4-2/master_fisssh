/* Ninja bóng đen: bám và nhảy qua lại giữa bốn cạnh màn hình, phân thân, ném phi tiêu, biến khói.
   Bộ xương tính bằng đơn vị "thân" (1 = cỡ ninja), gốc ở hông. Góc tính bằng độ: 0 = chỉ xuống chân,
   90 = ra trước mặt, 180 = lên đầu, số âm = ra sau lưng. */
(function () {
  'use strict';

  const D = Math.PI / 180, TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const mix = (a, b, t) => a + (b - a) * t;
  const INK = '#0b0c10', RIM = 'rgba(240,243,248,0.92)';

  const RED = '#d3263a', STEEL = '#e3e9f1';
  // nghiêng thân, nghiêng đầu | tay sau: bắp, cẳng, kiếm | tay trước: bắp, cẳng, kiếm | chân sau: đùi, ống | chân trước: đùi, ống | kiếm rút ra (1) hay đeo lưng (0) | tay trước vươn dài thêm
  const POSES = {
    lunge: [16, -10, -62, -48, -104, 98, 128, 198, -70, -50, 84, 2, 1, 2.1],      // khuỵu một gối, duỗi chân sau, giơ kiếm
    squat: [6, 6, -58, -20, -70, 134, 206, 272, -82, -6, 82, 6, 1, 4],               // ngồi xổm, vung kiếm ngang trên đầu
    crouch: [26, -14, -66, -40, -112, 62, 84, 112, -50, -70, 86, -2, 1, 1.1],
    leap: [8, 0, -118, -140, -236, 78, 60, 20, -70, 6, 86, -30, 1, 1.3],
    tuck: [48, 16, 40, 100, 200, 70, 120, 220, 100, -20, 128, 6, 1, 1],
    wind: [-8, 0, -100, -140, -230, 134, 200, 236, -60, -20, 74, -26, 1, 3.6],
    cut: [26, 6, -76, -50, -120, 86, 76, 60, -64, -44, 80, -10, 1, 1.4],
    seal: [2, 0, 56, 118, 180, 62, 116, 180, -26, -12, 30, 4, 0, 1.1],
    throw: [20, 4, -76, -96, -130, 96, 92, 90, -44, -48, 64, 0, 0, 1.5],
  };
  const SITS = ['lunge', 'squat', 'lunge', 'crouch'];
  const N = POSES.crouch.length, OUT = 12;
  const runPose = (ph) => { const s = Math.sin(ph) * 58, c = Math.cos(ph) * 34; return [38, -22, -84, -92, -98, -72, -84, -94, -s + 10, -s - 30 - Math.max(0, c), s + 10, s - 30 - Math.max(0, -c), 1, 1.3]; };

  // ───────── dựng xương ra toạ độ màn hình ─────────
  function solve(p, x, y, rot, face, s) {
    const cr = Math.cos(rot), sr = Math.sin(rot);
    const W = (lx, ly) => [x + (lx * face * cr - ly * sr) * s, y + (lx * face * sr + ly * cr) * s];
    const go = (o, deg, len) => [o[0] + Math.sin(deg * D) * len, o[1] + Math.cos(deg * D) * len];
    const up = 180 - p[0], B = 0.115, A = B * (1 + (p[13] - 1) * 0.3);        // thân hướng lên, nghiêng về trước khi p[0] dương
    const hip = [0, 0], neck = go(hip, up, 0.2), head = go(neck, up + p[1] * 0.5, 0.145);
    const sh1 = go(neck, up + 105, 0.062), sh2 = go(neck, up - 105, 0.062);
    const el1 = go(sh1, p[2], B), ha1 = go(el1, p[3], B), el2 = go(sh2, p[5], A), ha2 = go(el2, p[6], A);
    const h1 = [-0.028, 0.02], h2 = [0.028, 0.02];
    const kn1 = go(h1, p[8], 0.165), an1 = go(kn1, p[9], 0.15), kn2 = go(h2, p[10], 0.165), an2 = go(kn2, p[11], 0.15);
    const to1 = go(an1, p[8] < -30 ? -84 : 84, 0.055), to2 = go(an2, 84, 0.055);
    const blade = (h, deg) => [W(...go(h, deg, -0.085)), W(...go(h, deg, 0.05)), W(...go(go(h, deg, 0.28), deg + 90, -0.03)), W(...go(go(h, deg, 0.52), deg + 90, 0.035))];
    const back = (k) => blade(go(neck, up + k * 66, 0.2), up + 180 + k * 42);      // hai kiếm bắt chéo sau lưng, chuôi nhô lên vai
    const knot = go(head, up + 84, 0.155), belt = go(hip, up + 84, 0.065);
    const f = { s, face, rot, worn: p[OUT] < 0.5, foot: Math.max(an1[1], an2[1], to1[1], to2[1]) + 0.028, tilt: (p[0] + p[1]) * D, lean: p[0] * D };
    f.neck = W(...neck); f.hip = W(...hip); f.head = W(...head); f.knot = W(...knot); f.belt = W(...belt);
    f.arm1 = [sh1, el1, ha1].map((q) => W(...q)); f.arm2 = [sh2, el2, ha2].map((q) => W(...q));
    f.leg1 = [h1, kn1, an1, to1].map((q) => W(...q)); f.leg2 = [h2, kn2, an2, to2].map((q) => W(...q));
    f.sw1 = p[OUT] > 0.5 ? blade(ha1, p[4]) : back(-1); f.sw2 = p[OUT] > 0.5 ? blade(ha2, p[7]) : back(1);
    return f;
  }
  const footOf = (p) => solve(p, 0, 0, 0, 1, 1).foot;

  // ───────── vẽ ─────────
  function limb(path, a, b, ra, rb) {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 0.001, an = Math.atan2(dy, dx), k = Math.acos(clamp((ra - rb) / d, -1, 1));
    path.moveTo(a[0] + Math.cos(an + k) * ra, a[1] + Math.sin(an + k) * ra);
    path.arc(a[0], a[1], ra, an + k, an - k + TAU); path.arc(b[0], b[1], rb, an - k, an + k); path.closePath();
  }
  function swordPath(b, s) {
    const [h0, g, m, t] = b, q = new Path2D(), nx = -(g[1] - h0[1]), ny = g[0] - h0[0], L = Math.hypot(nx, ny) || 1, ux = nx / L * s, uy = ny / L * s;
    q.moveTo(g[0] + ux * 0.02, g[1] + uy * 0.02); q.quadraticCurveTo(m[0] + ux * 0.022, m[1] + uy * 0.022, t[0], t[1]);
    q.quadraticCurveTo(m[0] - ux * 0.014, m[1] - uy * 0.014, g[0] - ux * 0.02, g[1] - uy * 0.02); q.closePath();
    const h = new Path2D(); limb(h, h0, g, s * 0.021, s * 0.019);
    const c = new Path2D(); limb(c, [g[0] + ux * 0.055, g[1] + uy * 0.055], [g[0] - ux * 0.055, g[1] - uy * 0.055], s * 0.012, s * 0.012);
    return [q, h, c];
  }
  function ribbon(pts, w0, w1) {
    const q = new Path2D(), n = pts.length, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, w = mix(w0, w1, i / (n - 1));
      L.push([pts[i][0] - dy / d * w, pts[i][1] + dx / d * w]); R.push([pts[i][0] + dy / d * w, pts[i][1] - dx / d * w]);
    }
    q.moveTo(...L[0]); for (const p of L) q.lineTo(...p); for (const p of R.reverse()) q.lineTo(...p); q.closePath();
    return q;
  }
  function paint(g, f, tails, ghost) {
    if (ghost && f.shade) { g.fillStyle = INK; g.fill(f.shade); return; }      // tàn ảnh: dựng hình một lần rồi dùng lại
    const s = f.s, rim = Math.max(.55, s * 0.045), items = [], halo = new Path2D(), edge = new Path2D(), put = (q, c) => items.push([q, c || INK]);
    const add = (a, b, ra, rb, c) => { const q = new Path2D(); limb(q, a, b, ra * s, rb * s); put(q, c); if (!ghost) limb(halo, a, b, ra * s + rim / 2, rb * s + rim / 2); };
    const sword = (b) => { if (f.bare) return; const [q, h, c] = swordPath(b, s); put(q, STEEL); put(h, RED); put(c); if (!ghost) for (const k of [q, h, c]) edge.addPath(k); };
    const arm = (a) => { add(a[0], a[1], 0.044, 0.035); add(a[1], a[2], 0.035, 0.032); };
    if (!ghost) for (const [k, t] of (tails || []).entries()) { const q = ribbon(t, s * (k < 2 ? 0.018 : 0.02), s * (k < 2 ? 0.042 : 0.036)); put(q, RED); edge.addPath(q); }
    sword(f.sw1); if (f.worn) sword(f.sw2);
    arm(f.arm1);
    for (const l of [f.leg1, f.leg2]) { add(l[0], l[1], 0.062, 0.05); add(l[1], l[2], 0.048, 0.032); add(l[2], l[3], 0.031, 0.022); }
    add(f.neck, f.hip, 0.078, 0.06);                       // vai rộng, eo thon
    if (!f.worn) sword(f.sw2);
    arm(f.arm2);
    const hr = s * 0.17, head = new Path2D(); head.arc(f.head[0], f.head[1], hr, 0, TAU);
    if (ghost) { const all = new Path2D(); for (const q of items) all.addPath(q[0]); all.addPath(head); f.shade = all; g.fillStyle = INK; g.fill(all); return; }

    // tay chân và đầu tô hình nở ra làm viền, nhẹ hơn kẻ nét nhiều lần; chỉ kiếm và dải lụa mới kẻ nét
    g.lineJoin = 'bevel'; g.strokeStyle = RIM; g.lineWidth = rim;   // viền sáng để vẫn thấy ninja trên nền tối
    g.stroke(edge); g.fillStyle = RIM; g.fill(halo);
    for (const [q, c] of items) { if (c === STEEL) { g.strokeStyle = INK; g.lineWidth = Math.max(.3, s * 0.018); g.stroke(q); } g.fillStyle = c; g.fill(q); }
    // đai lưng đỏ
    g.save(); g.translate(f.hip[0], f.hip[1]); g.rotate(f.rot + f.lean * f.face); g.strokeStyle = RED; g.lineWidth = s * 0.042; g.beginPath(); g.moveTo(-0.064 * s, -0.024 * s); g.lineTo(0.064 * s, -0.024 * s); g.stroke(); g.restore();
    // đầu: vòng sáng tách khỏi thân, băng trán đỏ, khe mắt trắng, mắt tròn cau có
    g.fillStyle = RIM; g.beginPath(); g.arc(f.head[0], f.head[1], hr + rim / 2, 0, TAU); g.fill(); g.fillStyle = INK; g.fill(head);
    g.save(); g.translate(f.head[0], f.head[1]); g.rotate(f.rot + f.tilt * 0.35 * f.face); g.scale(hr * f.face, hr);
    g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.clip();
    g.strokeStyle = RED; g.lineWidth = 0.2; g.beginPath(); g.moveTo(-1.05, -0.3); g.quadraticCurveTo(0.1, -0.52, 1.05, -0.34); g.stroke();
    g.fillStyle = '#f8fafc'; g.beginPath(); g.moveTo(-0.6, -0.12); g.quadraticCurveTo(-0.1, 0.02, 0.2, 0.16); g.quadraticCurveTo(0.5, 0.02, 0.98, -0.12); g.quadraticCurveTo(1.02, 0.42, 0.62, 0.54); g.quadraticCurveTo(0.18, 0.66, -0.3, 0.54); g.quadraticCurveTo(-0.68, 0.38, -0.6, -0.12); g.fill();
    g.save(); g.clip();
    for (const x of [-0.16, 0.56]) { g.fillStyle = INK; g.beginPath(); g.ellipse(x, 0.24, 0.15, 0.2, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 0.05, 0.17, 0.055, 0, TAU); g.fill(); }
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 0.09; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 0.8, -2.5, -1.9); g.stroke();
    g.restore();
  }

  // dải băng đầu (2) và đai lưng (2): dây mềm kéo theo sau; a cần rot, face, ph, tails
  function flutter(a, fig, s, dt, time) {
    const ends = [fig.knot, fig.knot, fig.belt, fig.belt], seg = [0.12, 0.1, 0.07, 0.085], back = [-Math.cos(a.rot) * a.face, -Math.sin(a.rot) * a.face];
    if (!a.tails) a.tails = ends.map((p, i) => Array.from({ length: 4 }, (_, j) => [p[0] + back[0] * j * seg[i] * s, p[1] + back[1] * j * seg[i] * s]));
    a.tails.forEach((t, i) => {
      t[0] = ends[i].slice(); const wave = Math.sin(time * 7 + i * 1.9 + a.ph) * 0.35 + (i % 2 ? 0.42 : -0.18), bx = back[0] - back[1] * wave * a.face, by = back[1] + back[0] * wave * a.face;
      for (let j = 1; j < 4; j++) {
        t[j][0] += bx * s * dt * 2.4; t[j][1] += by * s * dt * 2.4 + 26 * dt;
        const dx = t[j][0] - t[j - 1][0], dy = t[j][1] - t[j - 1][1], d = Math.hypot(dx, dy) || 1, L = seg[i] * s; t[j][0] = t[j - 1][0] + dx / d * L; t[j][1] = t[j - 1][1] + dy / d * L;
      }
    });
  }

  // ───────── vị trí bám cạnh: e = 0 dưới, 1 trái, 2 trên, 3 phải; u = toạ độ dọc theo cạnh ─────────
  const ROT = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  function create(cv) {
    const g = cv.getContext('2d');
    let on = false, W = 0, H = 0, env = null, time = 0, nextJutsu = 4, nextHop = 5, hops = 0, wide = -1, seat = '', ox = 0, oy = 0, dirty = false;
    let actors = [], puffs = [], stars = [];
    const spot = (e, u, d) => (e === 0 ? [u, H - d] : e === 1 ? [d, u] : e === 2 ? [u, d] : [W - d, u]);
    const lenOf = (e) => (e % 2 ? H : W);
    const size = () => env.size * 1.2;

    function puff(x, y, k) {
      k *= Math.min(1, size() / 40);
      for (let i = 0; i < 11; i++) { const a = rand(0, TAU), v = rand(14, 62) * k; puffs.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 18, r: rand(3.5, 7.5) * k, t: 0, max: rand(0.45, 0.85), c: Math.random() < 0.3 ? '112,118,130' : '214,219,227' }); }
    }
    function makeActor(e, u, clone) {
      const a = { e, u, clone, life: clone ? rand(4.5, 7.5) : 1e9, state: 'idle', sit: 'lunge', t: 0, dur: rand(0.4, 1), cur: POSES.crouch.slice(), goal: POSES.crouch, face: Math.random() < 0.5 ? 1 : -1, rot: ROT[e], x: 0, y: 0, tails: null, ghosts: [], tips: [], alpha: 1, ph: 0 };
      [a.x, a.y] = spot(e, u, footOf(a.cur) * size());
      return a;
    }
    // chọn chỗ đáp ở cạnh khác; đang không làm phiền thì cả chỗ đáp lẫn đường bay đều né con trỏ
    function pickSpot(a) {
      let best = null, bs = -1e9;
      for (let i = 0; i < 12; i++) {
        const e = (a.e + 1 + ((Math.random() * 3) | 0)) % 4, m = size() * 0.9, u = rand(m, lenOf(e) - m), [x, y] = spot(e, u, 30);
        let q = rand(0, 260);
        if (env.quiet && env.inside) for (const k of [0.35, 0.7, 1]) q += Math.min(320, Math.hypot(mix(a.x, x, k) - env.cx, mix(a.y, y, k) - env.cy)) * 2;
        for (const o of actors) if (o !== a && o.e === e && Math.abs(o.u - u) < size()) q -= 300;
        if (q > bs) { bs = q; best = [e, u]; }
      }
      return best;
    }
    function set(a, state, dur) { a.state = state; a.t = 0; a.dur = dur; }
    function leap(a, to) {
      const [e, u] = to || pickSpot(a), s = size(), [x1, y1] = spot(e, u, footOf(POSES.crouch) * s), d = Math.hypot(x1 - a.x, y1 - a.y);
      let dr = ROT[e] - a.rot; while (dr > Math.PI) dr -= TAU; while (dr < -Math.PI) dr += TAU;
      const trick = Math.random();
      a.fly = { x0: a.x, y0: a.y, x1, y1, qx: mix((a.x + x1) / 2, W / 2, 0.22), qy: mix((a.y + y1) / 2, H / 2, 0.22) - 30, r0: a.rot, dr, spin: trick < 0.42 ? TAU * (Math.random() < 0.5 ? 1 : -1) : 0, cut: trick > 0.62, e, u };
      const mid = a.rot + dr / 2; a.face = (x1 - a.x) * Math.cos(mid) + (y1 - a.y) * Math.sin(mid) >= 0 ? 1 : -1;
      a.sit = SITS[(Math.random() * SITS.length) | 0];
      set(a, 'crouch', 0.06); a.fly.dur = clamp(d / (env.quiet ? 1600 : 2000), 0.26, 0.7);
    }
    // nhảy sang màn hình bên: dời gốc toạ độ sang màn đó rồi bay tới một cạnh bên ấy, đường bay phải đi qua mép chung
    function hop(a) {
      const s = size(), foot = footOf(POSES.crouch) * s, m = s * 0.9; let best = null, bs = 1300;
      for (const h of env.hops || []) for (let i = 0; i < 40; i++) {
        const e = (Math.random() * 4) | 0, L = e % 2 ? h.H : h.W, u = rand(m, L - m), x1 = e === 1 ? foot : e === 3 ? h.W - foot : u, y1 = e === 0 ? h.H - foot : e === 2 ? foot : u, x0 = a.x + h.dx, y0 = a.y + h.dy, d = Math.hypot(x1 - x0, y1 - y0);
        if (d < 260 || d + rand(0, 200) > bs) continue;
        const qx = (x0 + x1) / 2, qy = (y0 + y1) / 2 - 40; let ok = true;
        for (let k = 1; k < 24 && ok; k++) { const q = k / 24, v = 1 - q; ok = h.ok(v * v * x0 + 2 * v * q * qx + q * q * x1, v * v * y0 + 2 * v * q * qy + q * q * y1); }
        if (ok) { bs = d; best = { h, e, u, qx, qy, d }; }
      }
      if (!best) return false;
      const { dx, dy } = best.h; a.x += dx; a.y += dy; a.ghosts = []; a.tips = []; if (a.tails) for (const t of a.tails) for (const p of t) { p[0] += dx; p[1] += dy; }
      for (const p of puffs.concat(stars)) { p.x += dx; p.y += dy; }
      env = best.h.enter(); W = env.W; H = env.H; hops++; nextHop = env.quiet ? rand(14, 26) : rand(7, 16); a.chain = 0;
      leap(a, [best.e, best.u]); a.fly.qx = best.qx; a.fly.qy = best.qy; a.fly.dur = clamp(best.d / (env.quiet ? 1500 : 1800), 0.32, 0.8); a.off = [a.x, a.y]; wide = time + a.fly.dur + 1;
      return true;
    }
    function vanish(a) {      // biến khói rồi hiện ra ở cạnh khác
      puff(a.x, a.y, 1); const [e, u] = pickSpot(a); a.e = e; a.u = u; a.rot = ROT[e]; [a.x, a.y] = spot(e, u, footOf(a.cur) * size()); a.tails = null; puff(a.x, a.y, 0.8); set(a, 'idle', rand(0.5, 1));
    }
    function throwStar(a) {
      const [e, u] = pickSpot(a), [x1, y1] = spot(e, u, 5), d = Math.hypot(x1 - a.x, y1 - a.y) || 1, h = a.fig ? a.fig.arm2[2] : [a.x, a.y];
      stars.push({ x: h[0], y: h[1], vx: (x1 - h[0]) / d * 1100, vy: (y1 - h[1]) / d * 1100, left: d / 1100, rot: 0, stuck: 0 });
    }
    function jutsu() { const a = actors.find((q) => !q.clone); if (!a || a.state === 'seal') return; if (a.state === 'fly' || a.state === 'crouch') { a.want = true; return; } set(a, 'seal', 0.62); }
    function split(a) {
      nextJutsu = env.quiet ? rand(35, 60) : rand(16, 28); puff(a.x, a.y, 1.15);
      const n = 4 + ((Math.random() * 3) | 0);
      for (let i = 0; i < n && actors.length < 9; i++) { const c = makeActor(a.e, a.u, true); c.x = a.x; c.y = a.y; c.rot = a.rot; actors.push(c); leap(c); c.t = -i * 0.07; }
    }
    // chạy men theo mép màn hình, tới góc thì leo luôn sang cạnh kế: sàn, tường, trần
    const ALONG = [1, 1, -1, -1];
    function startRun(a) { a.face = Math.random() < 0.5 ? 1 : -1; a.left = rand(0.5, 1.6) * Math.min(W, 1100) * (a.clone ? 0.6 : 1); set(a, 'run', 9); }
    function runStep(a, dt) {
      const m = footOf(POSES.crouch) * size(), v = (env.quiet ? 430 : 520) * (a.t < 0.12 ? 0.6 : 1); a.left -= v * dt; a.u += a.face * ALONG[a.e] * v * dt;
      const L = lenOf(a.e), over = a.u < m || a.u > L - m;
      if (over) { const hiEnd = a.u > L / 2; a.e = a.e % 2 ? (hiEnd ? 0 : 2) : hiEnd ? 3 : 1; const low = a.e % 2 ? a.y < H / 2 : a.x < W / 2; a.u = low ? m : lenOf(a.e) - m; }
      let dr = ROT[a.e] - a.rot; while (dr > Math.PI) dr -= TAU; while (dr < -Math.PI) dr += TAU; a.rot += dr * Math.min(1, dt * 20);
    }
    function decide(a) {
      if (a.want) { a.want = false; set(a, 'seal', 0.62); return; }
      const r = Math.random();
      if (!a.clone && nextHop <= 0 && actors.length === 1 && hop(a)) return;
      if (!a.clone && nextJutsu <= 0 && !actors.some((q) => q.clone)) { set(a, 'seal', 0.62); return; }
      if (r < (a.clone ? 0.45 : 0.58)) startRun(a);
      else if (r < 0.88 || a.clone) { a.chain = Math.random() < 0.5 ? 1 + ((Math.random() * 3) | 0) : 0; leap(a); }
      else if (r < 0.95) { set(a, 'throw', 0.5); a.thrown = false; }
      else vanish(a);
    }

    function step(a, dt) {
      a.t += dt; a.life -= dt;
      const s = size(); let k = 16, pelvis = null;
      if (a.state === 'idle') {
        a.goal = POSES[a.sit];
        const near = env.inside && Math.hypot(env.cx - a.x, env.cy - a.y);
        if (near !== false && near < (env.quiet ? 210 : 70)) { if (Math.random() < 0.3 && !a.clone) vanish(a); else leap(a); }      // con trỏ tới sát thì né
        else if (a.t > a.dur) decide(a);
      } else if (a.state === 'run') {
runStep(a, dt); a.ph += dt * 24; a.goal = runPose(a.ph); k = 34;
        if (env.inside && Math.hypot(env.cx - a.x, env.cy - a.y) < (env.quiet ? 200 : 60)) leap(a);
        else if (a.left <= 0) { if (Math.random() < 0.4) leap(a); else set(a, 'idle', rand(0.2, 0.8)); }
      } else if (a.state === 'throw') {
        a.goal = POSES[a.t < 0.2 ? 'wind' : 'throw']; k = 24; if (a.t > 0.26 && !a.thrown) { a.thrown = true; throwStar(a); } if (a.t > a.dur) set(a, 'idle', rand(0.4, 0.9));
      } else if (a.state === 'seal') {
        a.goal = POSES.seal; k = 20; if (a.t > a.dur) { split(a); set(a, 'idle', rand(0.8, 1.4)); }
      } else if (a.state === 'crouch') {
        a.goal = POSES.crouch; k = 30; if (a.t > a.dur) set(a, 'fly', a.fly.dur);
      } else if (a.state === 'fly') {
        const f = a.fly, q = Math.min(1, a.t / a.dur), v = 1 - q;
        a.x = v * v * f.x0 + 2 * v * q * f.qx + q * q * f.x1; a.y = v * v * f.y0 + 2 * v * q * f.qy + q * q * f.y1; pelvis = true;
        const e = q * q * (3 - 2 * q); a.rot = f.r0 + f.dr * e + f.spin * clamp((q - 0.12) / 0.72, 0, 1);
        a.goal = q > 0.84 ? POSES[a.sit] : f.spin && q > 0.12 && q < 0.8 ? POSES.tuck : f.cut && q > 0.3 ? POSES[q < 0.5 ? 'wind' : 'cut'] : POSES.leap; k = f.cut && q >= 0.5 ? 44 : 27;
        if (q >= 1) { a.e = f.e; a.u = f.u; a.rot = ROT[f.e]; if (a.chain > 0) { a.chain--; leap(a); } else set(a, 'idle', a.clone ? rand(0.1, 0.4) : env.quiet ? rand(0.8, 2.2) : rand(0.4, 1.3));  }
      }
      const w = 1 - Math.exp(-k * dt); for (let i = 0; i < N; i++) a.cur[i] = i === OUT ? a.goal[i] : mix(a.cur[i], a.goal[i], w);
      if (pelvis) a.off = null;
      if (a.off) [a.x, a.y] = a.off;      // còn chưa rời chân thì vẫn ở chỗ cũ bên màn kia
      else if (!pelvis || a.state !== 'fly') { const breathe = a.state === 'idle' ? Math.sin(time * 3 + a.ph) * 0.006 : 0; [a.x, a.y] = spot(a.e, a.u, (footOf(a.cur) + breathe) * s); }
      const fig = solve(a.cur, a.x, a.y, a.rot, a.face, s);

      flutter(a, fig, s, dt, time);

      // tàn ảnh khi bay và vệt kiếm khi chém
      for (const q of a.ghosts) q.t += dt; while (a.ghosts.length && a.ghosts[0].t > 0.2) a.ghosts.shift();
      if ((a.state === 'fly' || a.state === 'run') && (!a.ghosts.length || a.ghosts[a.ghosts.length - 1].t > (a.clone ? 0.09 : 0.045))) a.ghosts.push({ f: fig, t: 0 });
      for (const q of a.tips) q.t += dt; while (a.tips.length && a.tips[0].t > 0.16) a.tips.shift();
      if (a.state === 'fly' && a.fly.cut && a.t / a.dur > 0.42) a.tips.push({ a: fig.sw2[2], b: fig.sw2[3], t: 0 });
      a.fig = fig;
      const near = env.inside && env.quiet ? clamp((Math.hypot(a.x - env.cx, a.y - env.cy) - 50) / 150, 0.18, 1) : 1; a.alpha += (near - a.alpha) * Math.min(1, dt * 12);
    }

    // khung vẽ ôm đúng màn đang đứng cho nhẹ; lúc nhảy sang màn kia mới mở ra cả cửa sổ
    function fit() {
      const all = env.cw && time < wide, w = all ? env.cw : W, h = all ? env.ch : H, l = all ? 0 : env.ox || 0, t = all ? 0 : env.oy || 0, key = [w, h, l, t, env.dpr].join();
      ox = all ? env.ox : 0; oy = all ? env.oy : 0; if (key === seat) return; seat = key;
      cv.width = Math.round(w * env.dpr); cv.height = Math.round(h * env.dpr); Object.assign(cv.style, { left: l + 'px', top: t + 'px', right: 'auto', bottom: 'auto', width: w + 'px', height: h + 'px' });
    }
    function update(dt, nextEnv) {
      env = nextEnv; if (!on && !dirty) return;
      if (W !== env.W || H !== env.H) {
        W = env.W; H = env.H;
        for (const a of actors) { a.off = null; a.u = clamp(a.u, 40, lenOf(a.e) - 40); if (a.state === 'fly' || a.state === 'crouch') set(a, 'idle', 0.4); }
      }
      if (on && !actors.length) { const a = makeActor(0, rand(W * 0.3, W * 0.7), false); actors.push(a); puff(a.x, a.y, 1); }
      time += dt; nextHop -= dt; if (!actors.some((a) => a.clone)) nextJutsu -= dt;
      for (const a of actors.slice()) step(a, dt);
      for (const a of actors) if (a.clone && a.life <= 0) { puff(a.x, a.y, 0.85); a.dead = true; }
      if (actors.some((a) => a.dead)) actors = actors.filter((a) => !a.dead);
      for (const p of puffs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt; } puffs = puffs.filter((p) => p.t < p.max);
      for (const q of stars) { if (q.left > 0) { q.left -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += dt * 26; } else q.stuck += dt; } stars = stars.filter((q) => q.stuck < 1.8);
    }
    function draw() {
      if (!on && !dirty) return;
      fit(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(env.dpr, 0, 0, env.dpr, ox * env.dpr, oy * env.dpr);
      dirty = on || puffs.length > 0 || stars.length > 0;
      for (const q of stars) {
        g.save(); g.globalAlpha = clamp((1.8 - q.stuck) * 2, 0, 1); g.translate(q.x, q.y); g.rotate(q.rot); g.beginPath();
        for (let i = 0; i < 8; i++) { const r = i % 2 ? 2 : 6.2, a = i * Math.PI / 4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath();
        g.lineWidth = 1.4; g.strokeStyle = RIM; g.stroke(); g.fillStyle = INK; g.fill(); g.restore();
      }
      for (const a of actors) {
        if (!a.fig) continue;
        for (const q of a.ghosts) { g.globalAlpha = (1 - q.t / 0.2) * 0.24 * a.alpha; paint(g, q.f, null, true); }
        if (a.tips.length > 1) for (let i = 1; i < a.tips.length; i++) { const p = a.tips[i - 1], q = a.tips[i]; g.globalAlpha = (1 - q.t / 0.16) * 0.5 * a.alpha; g.fillStyle = '#9fb4cf'; g.beginPath(); g.moveTo(...p.a); g.lineTo(...p.b); g.lineTo(...q.b); g.lineTo(...q.a); g.fill(); }
        g.globalAlpha = a.alpha * (a.clone ? 0.86 : 1); paint(g, a.fig, a.tails, false);
      }
      for (const p of puffs) { const q = p.t / p.max; g.globalAlpha = (1 - q) * 0.72; g.fillStyle = `rgb(${p.c})`; g.beginPath(); g.arc(p.x, p.y, p.r * (0.6 + q * 1.5), 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    }
    function toggle(v) {
      v = !!v; if (v === on) return; on = v; dirty = true; cv.style.display = 'block';
      if (!on) { for (const a of actors) puff(a.x, a.y, 1); actors = []; } else nextJutsu = 4;
    }
    return { set: toggle, update, draw, jutsu, get on() { return on; }, get actors() { return actors; }, get stars() { return stars; }, get hops() { return hops; } };
  }

  window.Ninja = { create, POSES, runPose, solve, paint, footOf, flutter, swordPath };
})();
