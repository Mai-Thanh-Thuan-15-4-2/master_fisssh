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

  // nghiêng thân, nghiêng đầu | tay sau: bắp, cẳng, kiếm | tay trước: bắp, cẳng, kiếm | chân sau: đùi, ống | chân trước: đùi, ống | kiếm rút ra (1) hay đeo lưng (0)
  const POSES = {
    perch: [30, -14, -58, -30, -112, 48, 88, 118, 38, -62, 82, -6, 1],
    guard: [12, -4, -120, -160, -232, 62, 84, 140, -22, -34, 46, -12, 1],
    leap: [8, 0, -132, -150, -248, 74, 52, -26, -62, 14, 84, -34, 1],
    tuck: [48, 20, 40, 100, 200, 70, 120, 220, 100, -20, 128, 6, 1],
    wind: [-6, 0, -120, -170, -250, 160, 190, 232, -50, -20, 70, -30, 1],
    cut: [26, 6, -70, -40, -120, 84, 74, 58, -58, -40, 78, -14, 1],
    seal: [4, 0, 34, 128, 180, 44, 122, 180, -18, -24, 34, -12, 0],
    throw: [22, 4, -70, -96, -130, 96, 92, 90, -34, -44, 58, -6, 0],
  };
  const N = POSES.perch.length;
  const runPose = (ph) => { const s = Math.sin(ph) * 52, c = Math.cos(ph) * 34; return [44, -26, -84, -92, -98, -72, -84, -94, -s + 14, -s - 34 - Math.max(0, c), s + 14, s - 34 - Math.max(0, -c), 1]; };

  // ───────── dựng xương ra toạ độ màn hình ─────────
  function solve(p, x, y, rot, face, s) {
    const cr = Math.cos(rot), sr = Math.sin(rot);
    const W = (lx, ly) => [x + (lx * face * cr - ly * sr) * s, y + (lx * face * sr + ly * cr) * s];
    const go = (o, deg, len) => [o[0] + Math.sin(deg * D) * len, o[1] + Math.cos(deg * D) * len];
    const up = 180 - p[0];                         // thân hướng lên, nghiêng về trước khi p[0] dương
    const hip = [0, 0], neck = go(hip, up, 0.27), head = go(neck, up + p[1] * 0.5, 0.155);
    const sh1 = go(neck, up + 100, 0.055), sh2 = go(neck, up - 100, 0.055);
    const el1 = go(sh1, p[2], 0.15), ha1 = go(el1, p[3], 0.15), el2 = go(sh2, p[5], 0.15), ha2 = go(el2, p[6], 0.15);
    const h1 = [-0.03, 0.01], h2 = [0.03, 0.01];
    const kn1 = go(h1, p[8], 0.2), an1 = go(kn1, p[9], 0.185), kn2 = go(h2, p[10], 0.2), an2 = go(kn2, p[11], 0.185);
    const to1 = go(an1, clamp(p[9] + 62, 20, 96), 0.085), to2 = go(an2, clamp(p[11] + 62, 20, 96), 0.085);
    const blade = (h, deg) => [W(...go(h, deg, -0.1)), W(...go(h, deg, 0.055)), W(...go(go(h, deg, 0.33), deg + 90, -0.035)), W(...go(go(h, deg, 0.62), deg + 90, 0.035))];
    const back = (k) => blade(go(neck, up + k * 62, 0.15), up + 180 + k * 40);      // hai kiếm bắt chéo sau lưng, chuôi nhô lên vai
    const knot = go(head, up + 88, 0.135), belt = go(hip, up + 80, 0.07);
    const f = { s, face, rot, worn: p[12] < 0.5, foot: Math.max(an1[1], an2[1], to1[1], to2[1]) + 0.035, tilt: p[0] * D + p[1] * D };
    f.neck = W(...neck); f.hip = W(...hip); f.head = W(...head); f.knot = W(...knot); f.belt = W(...belt);
    f.arm1 = [sh1, el1, ha1].map((q) => W(...q)); f.arm2 = [sh2, el2, ha2].map((q) => W(...q));
    f.leg1 = [h1, kn1, an1, to1].map((q) => W(...q)); f.leg2 = [h2, kn2, an2, to2].map((q) => W(...q));
    f.sw1 = p[12] > 0.5 ? blade(ha1, p[4]) : back(-1); f.sw2 = p[12] > 0.5 ? blade(ha2, p[7]) : back(1);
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
    q.moveTo(g[0] + ux * 0.017, g[1] + uy * 0.017); q.quadraticCurveTo(m[0] + ux * 0.018, m[1] + uy * 0.018, t[0], t[1]);
    q.quadraticCurveTo(m[0] - ux * 0.016, m[1] - uy * 0.016, g[0] - ux * 0.017, g[1] - uy * 0.017); q.closePath();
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
    const s = f.s, body = [];
    const add = (...a) => { const q = new Path2D(); limb(q, ...a); body.push(q); };
    if (!ghost) for (const [k, t] of (tails || []).entries()) body.push(ribbon(t, s * (k < 2 ? 0.014 : 0.02), s * (k < 2 ? 0.034 : 0.03)));
    body.push(...swordPath(f.sw1, s)); if (f.worn) body.push(...swordPath(f.sw2, s));
    for (const l of [f.leg1, f.leg2]) { add(l[0], l[1], s * 0.082, s * 0.06); add(l[1], l[2], s * 0.058, s * 0.036); add(l[2], l[3], s * 0.036, s * 0.016); }
    add(f.arm1[0], f.arm1[1], s * 0.052, s * 0.04); add(f.arm1[1], f.arm1[2], s * 0.04, s * 0.03);
    add(f.neck, f.hip, s * 0.098, s * 0.078);
    add(f.arm2[0], f.arm2[1], s * 0.052, s * 0.04); add(f.arm2[1], f.arm2[2], s * 0.04, s * 0.03);
    for (const h of [f.arm1[2], f.arm2[2]]) { const q = new Path2D(); q.arc(h[0], h[1], s * 0.04, 0, TAU); body.push(q); }
    if (!f.worn) body.push(...swordPath(f.sw2, s));
    const hr = s * 0.142, head = new Path2D(); head.arc(f.head[0], f.head[1], hr, 0, TAU);
    if (ghost) { g.fillStyle = INK; for (const q of body) g.fill(q); g.fill(head); return; }

    g.lineJoin = 'round'; g.strokeStyle = RIM; g.lineWidth = Math.max(1.6, s * 0.03);   // viền sáng để vẫn thấy ninja trên nền tối
    for (const q of body) g.stroke(q);
    g.fillStyle = INK; for (const q of body) g.fill(q);
    // vết quấn chân và tay
    g.lineWidth = Math.max(0.7, s * 0.011); g.beginPath();
    for (const [a, b, r] of [[f.leg1[1], f.leg1[2], 0.05], [f.leg2[1], f.leg2[2], 0.05], [f.arm2[1], f.arm2[2], 0.036]]) for (const u of [0.45, 0.62]) {
      const x = mix(a[0], b[0], u), y = mix(a[1], b[1], u), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d * r * s, ny = (b[0] - a[0]) / d * r * s;
      g.moveTo(x + nx, y + ny); g.lineTo(x - nx * 0.1 + ny * 0.2, y - ny * 0.1 - nx * 0.2);
    }
    g.stroke();
    // đầu: vòng sáng tách khỏi thân, khe mắt trắng, hai mắt xếch
    g.lineWidth = Math.max(1.6, s * 0.03); g.stroke(head); g.fill(head);
    g.save(); g.translate(f.head[0], f.head[1]); g.rotate(f.rot + f.tilt * 0.35 * f.face); g.scale(hr * f.face, hr);
    g.fillStyle = '#f6f8fb'; g.beginPath(); g.moveTo(-0.62, -0.14); g.quadraticCurveTo(0.14, 0.2, 0.9, -0.14); g.quadraticCurveTo(0.98, 0.26, 0.66, 0.42); g.quadraticCurveTo(0.14, 0.62, -0.38, 0.42); g.quadraticCurveTo(-0.68, 0.24, -0.62, -0.14); g.fill();
    g.fillStyle = INK;
    for (const k of [-1, 1]) { g.save(); g.translate(0.16 + k * 0.36, 0.2); g.scale(k, 1); g.beginPath(); g.moveTo(-0.2, 0.06); g.lineTo(0.26, -0.16); g.quadraticCurveTo(0.24, 0.16, 0.02, 0.17); g.quadraticCurveTo(-0.12, 0.17, -0.2, 0.06); g.fill(); g.restore(); }
    g.restore();
  }

  // ───────── vị trí bám cạnh: e = 0 dưới, 1 trái, 2 trên, 3 phải; u = toạ độ dọc theo cạnh ─────────
  const ROT = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  function create(cv) {
    const g = cv.getContext('2d');
    let on = false, W = 0, H = 0, env = null, time = 0, nextJutsu = 4, dirty = false;
    let actors = [], puffs = [], stars = [];
    const spot = (e, u, d) => (e === 0 ? [u, H - d] : e === 1 ? [d, u] : e === 2 ? [u, d] : [W - d, u]);
    const lenOf = (e) => (e % 2 ? H : W);
    const size = () => 62 + env.size * 0.75;

    function puff(x, y, k) {
      for (let i = 0; i < 11; i++) { const a = rand(0, TAU), v = rand(20, 95) * k; puffs.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 18, r: rand(5, 11) * k, t: 0, max: rand(0.45, 0.85), c: Math.random() < 0.3 ? '112,118,130' : '214,219,227' }); }
    }
    function makeActor(e, u, clone) {
      const a = { e, u, clone, life: clone ? rand(4.5, 7.5) : 1e9, state: 'idle', t: 0, dur: rand(0.4, 1), cur: POSES.perch.slice(), goal: POSES.perch, face: Math.random() < 0.5 ? 1 : -1, rot: ROT[e], x: 0, y: 0, tails: null, ghosts: [], tips: [], alpha: 1, ph: 0 };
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
      const [e, u] = to || pickSpot(a), s = size(), [x1, y1] = spot(e, u, footOf(POSES.perch) * s), d = Math.hypot(x1 - a.x, y1 - a.y);
      let dr = ROT[e] - a.rot; while (dr > Math.PI) dr -= TAU; while (dr < -Math.PI) dr += TAU;
      const trick = Math.random();
      a.fly = { x0: a.x, y0: a.y, x1, y1, qx: mix((a.x + x1) / 2, W / 2, 0.22), qy: mix((a.y + y1) / 2, H / 2, 0.22) - 30, r0: a.rot, dr, spin: trick < 0.42 ? TAU * (Math.random() < 0.5 ? 1 : -1) : 0, cut: trick > 0.62, e, u };
      const mid = a.rot + dr / 2; a.face = (x1 - a.x) * Math.cos(mid) + (y1 - a.y) * Math.sin(mid) >= 0 ? 1 : -1;
      set(a, 'crouch', a.clone ? 0.07 : 0.13); a.fly.dur = clamp(d / (env.quiet ? 1050 : 1350), 0.38, 0.95);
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
    function decide(a) {
      if (a.want) { a.want = false; set(a, 'seal', 0.62); return; }
      const r = Math.random();
      if (!a.clone && nextJutsu <= 0 && !actors.some((q) => q.clone)) { set(a, 'seal', 0.62); return; }
      if (r < 0.62 || a.clone) leap(a);
      else if (r < 0.8) { a.run = (Math.random() < 0.5 ? 1 : -1) * rand(120, 320); const m = size(); a.run = clamp(a.u + a.run, m, lenOf(a.e) - m) - a.u; const [dx, dy] = [Math.cos(ROT[a.e]), Math.sin(ROT[a.e])]; a.face = (a.e % 2 ? dy : dx) * a.run >= 0 ? 1 : -1; a.u0 = a.u; set(a, 'run', Math.abs(a.run) / 300); }
      else if (r < 0.92) { set(a, 'throw', 0.5); a.thrown = false; }
      else vanish(a);
    }

    function step(a, dt) {
      a.t += dt; a.life -= dt;
      const s = size(); let k = 16, pelvis = null;
      if (a.state === 'idle') {
        a.goal = POSES[a.dur > 1.3 ? 'guard' : 'perch'];
        const near = env.inside && Math.hypot(env.cx - a.x, env.cy - a.y);
        if (near !== false && near < (env.quiet ? 210 : 70)) { if (Math.random() < 0.3 && !a.clone) vanish(a); else leap(a); }      // con trỏ tới sát thì né
        else if (a.t > a.dur) decide(a);
      } else if (a.state === 'run') {
        const q = Math.min(1, a.t / a.dur); a.u = a.u0 + a.run * q; a.ph += dt * 17; a.goal = runPose(a.ph); k = 26; if (q >= 1) set(a, 'idle', rand(0.3, 0.9));
      } else if (a.state === 'throw') {
        a.goal = POSES[a.t < 0.2 ? 'guard' : 'throw']; k = 24; if (a.t > 0.26 && !a.thrown) { a.thrown = true; throwStar(a); } if (a.t > a.dur) set(a, 'idle', rand(0.4, 0.9));
      } else if (a.state === 'seal') {
        a.goal = POSES.seal; k = 20; if (a.t > a.dur) { split(a); set(a, 'idle', rand(0.8, 1.4)); }
      } else if (a.state === 'crouch') {
        a.goal = POSES.perch; k = 30; if (a.t > a.dur) set(a, 'fly', a.fly.dur);
      } else if (a.state === 'fly') {
        const f = a.fly, q = Math.min(1, a.t / a.dur), v = 1 - q;
        a.x = v * v * f.x0 + 2 * v * q * f.qx + q * q * f.x1; a.y = v * v * f.y0 + 2 * v * q * f.qy + q * q * f.y1; pelvis = true;
        const e = q * q * (3 - 2 * q); a.rot = f.r0 + f.dr * e + f.spin * clamp((q - 0.12) / 0.72, 0, 1);
        a.goal = q > 0.86 ? POSES.perch : f.spin && q > 0.12 && q < 0.8 ? POSES.tuck : f.cut && q > 0.3 ? POSES[q < 0.5 ? 'wind' : 'cut'] : POSES.leap; k = f.cut && q >= 0.5 ? 34 : 19;
        if (q >= 1) { a.e = f.e; a.u = f.u; a.rot = ROT[f.e]; set(a, 'idle', a.clone ? rand(0.15, 0.6) : env.quiet ? rand(1.6, 4) : rand(0.5, 2)); }
      }
      const w = 1 - Math.exp(-k * dt); for (let i = 0; i < N; i++) a.cur[i] = i === 12 ? a.goal[i] : mix(a.cur[i], a.goal[i], w);
      if (!pelvis || a.state !== 'fly') { const breathe = a.state === 'idle' ? Math.sin(time * 3 + a.ph) * 0.006 : 0; [a.x, a.y] = spot(a.e, a.u, (footOf(a.cur) + breathe) * s); }
      const fig = solve(a.cur, a.x, a.y, a.rot, a.face, s);

      // dải băng đầu (2) và đai lưng (2): dây mềm kéo theo sau
      const ends = [fig.knot, fig.knot, fig.belt, fig.belt], seg = [0.075, 0.066, 0.07, 0.08], back = [-Math.cos(a.rot) * a.face, -Math.sin(a.rot) * a.face];
      if (!a.tails) a.tails = ends.map((p, i) => Array.from({ length: 4 }, (_, j) => [p[0] + back[0] * j * seg[i] * s, p[1] + back[1] * j * seg[i] * s]));
      a.tails.forEach((t, i) => {
        t[0] = ends[i].slice(); const wave = Math.sin(time * 7 + i * 1.9 + a.ph) * 0.35 + (i % 2 ? 0.42 : -0.18), bx = back[0] - back[1] * wave * a.face, by = back[1] + back[0] * wave * a.face;
        for (let j = 1; j < 4; j++) {
          t[j][0] += bx * s * dt * 2.4; t[j][1] += by * s * dt * 2.4 + 26 * dt;
          const dx = t[j][0] - t[j - 1][0], dy = t[j][1] - t[j - 1][1], d = Math.hypot(dx, dy) || 1, L = seg[i] * s; t[j][0] = t[j - 1][0] + dx / d * L; t[j][1] = t[j - 1][1] + dy / d * L;
        }
      });

      // tàn ảnh khi bay và vệt kiếm khi chém
      for (const q of a.ghosts) q.t += dt; while (a.ghosts.length && a.ghosts[0].t > 0.2) a.ghosts.shift();
      if (a.state === 'fly' && (!a.ghosts.length || a.ghosts[a.ghosts.length - 1].t > 0.045)) a.ghosts.push({ f: fig, t: 0 });
      for (const q of a.tips) q.t += dt; while (a.tips.length && a.tips[0].t > 0.16) a.tips.shift();
      if (a.state === 'fly' && a.fly.cut && a.t / a.dur > 0.42) a.tips.push({ a: fig.sw2[2], b: fig.sw2[3], t: 0 });
      a.fig = fig;
      const near = env.inside && env.quiet ? clamp((Math.hypot(a.x - env.cx, a.y - env.cy) - 50) / 150, 0.18, 1) : 1; a.alpha += (near - a.alpha) * Math.min(1, dt * 12);
    }

    function update(dt, nextEnv) {
      env = nextEnv; if (!on && !dirty) return;
      if (W !== env.W || H !== env.H || cv.width !== Math.round(env.W * env.dpr)) {
        W = env.W; H = env.H; cv.width = Math.round(W * env.dpr); cv.height = Math.round(H * env.dpr);
        for (const a of actors) { a.u = clamp(a.u, 40, lenOf(a.e) - 40); if (a.state === 'fly' || a.state === 'crouch') set(a, 'idle', 0.4); }
      }
      if (on && !actors.length) { const a = makeActor(0, rand(W * 0.3, W * 0.7), false); actors.push(a); puff(a.x, a.y, 1); }
      time += dt; if (!actors.some((a) => a.clone)) nextJutsu -= dt;
      for (const a of actors.slice()) step(a, dt);
      for (const a of actors) if (a.clone && a.life <= 0) { puff(a.x, a.y, 0.85); a.dead = true; }
      if (actors.some((a) => a.dead)) actors = actors.filter((a) => !a.dead);
      for (const p of puffs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt; } puffs = puffs.filter((p) => p.t < p.max);
      for (const q of stars) { if (q.left > 0) { q.left -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += dt * 26; } else q.stuck += dt; } stars = stars.filter((q) => q.stuck < 1.8);
    }
    function draw() {
      if (!on && !dirty) return;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(env.dpr, 0, 0, env.dpr, 0, 0);
      dirty = on || puffs.length > 0 || stars.length > 0;
      for (const q of stars) {
        g.save(); g.globalAlpha = clamp((1.8 - q.stuck) * 2, 0, 1); g.translate(q.x, q.y); g.rotate(q.rot); g.beginPath();
        for (let i = 0; i < 8; i++) { const r = i % 2 ? 2.6 : 8.5, a = i * Math.PI / 4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath();
        g.lineWidth = 1.6; g.strokeStyle = RIM; g.stroke(); g.fillStyle = INK; g.fill(); g.restore();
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
    return { set: toggle, update, draw, jutsu, get on() { return on; }, get actors() { return actors; }, get stars() { return stars; } };
  }

  window.Ninja = { create, POSES, runPose, solve, paint };
})();
