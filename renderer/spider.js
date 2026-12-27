/* Bạch Tơ: võ sĩ đu tơ, áo mũ trắng, kính ngọc, khăn dài. Mỗi nhịp đu bám nhiều sợi tơ cùng lúc,
   thỉnh thoảng giăng cả mạng tơ rồi bắn mình đi, lâu lâu ngồi xích đu tơ thả xuống trêu con trỏ.
   Đơn vị vẽ: 1 = chiều cao nhân vật, gốc ở chỗ tay nắm tơ, mặt quay về +x. */
(function () {
  'use strict';

  const TAU = Math.PI * 2, G = 2100;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const mix = (a, b, t) => a + (b - a) * t;
  const LINE = '#151b2b', SUIT = '#35415f', SUIT2 = '#262f47', COAT = '#f7f4ec', SHADE = '#cfd3df', JADE = '#2fe0b5', GOLD = '#f2b640', RIM = 'rgba(255,255,255,0.88)';

  // đầu, cổ, hông | tay nắm tơ: khuỷu, bàn | tay kia: khuỷu, bàn | chân trước: gối, bàn | chân sau: gối, bàn
  const POSES = {
    swing: [-0.07, 0.25, -0.04, 0.38, -0.11, 0.6, 0.05, 0.2, 0, 0, -0.19, 0.4, -0.3, 0.27, 0.08, 0.65, -0.03, 0.83, -0.22, 0.75, -0.42, 0.8],
    reach: [-0.05, 0.26, -0.02, 0.39, 0, 0.61, 0.07, 0.21, 0, 0, 0.14, 0.42, 0.28, 0.3, 0.19, 0.6, 0.27, 0.79, 0.12, 0.72, 0.04, 0.91],
    fly: [0.11, 0.3, 0.03, 0.4, -0.13, 0.55, 0.2, 0.36, 0.36, 0.25, -0.11, 0.29, -0.26, 0.2, 0.07, 0.58, -0.03, 0.74, -0.29, 0.62, -0.47, 0.56],
    tuck: [0.07, 0.35, 0, 0.43, -0.11, 0.56, 0.13, 0.5, 0.13, 0.61, 0.03, 0.56, 0.1, 0.65, 0.1, 0.49, 0.04, 0.67, 0.05, 0.56, -0.04, 0.71],
    star: [0, 0.27, 0, 0.4, 0, 0.6, 0.16, 0.33, 0.31, 0.2, -0.16, 0.33, -0.31, 0.2, 0.14, 0.71, 0.27, 0.88, -0.14, 0.71, -0.27, 0.88],
    sit: [0, 0.27, 0, 0.4, 0, 0.64, -0.17, 0.46, -0.21, 0.28, 0.16, 0.48, 0.27, 0.33, 0.17, 0.63, 0.19, 0.83, 0.12, 0.67, 0.08, 0.87],
  };
  const PART = { hand: 8, hand2: 12, foot: 16, foot2: 20 };

  // o: x, y, s, rot, face, spin (nhào lộn quanh bụng), pose hoặc j (22 số), t, wind [x, y] = hướng khăn bay, wink, look
  function paint(g, o) {
    const j = o.j || POSES[o.pose || 'swing'], P = (i) => [j[i], j[i + 1]], t = o.t || 0;
    const H = P(0), N = P(2), B = P(4), w = o.wind || [-1, 0.25];
    g.save(); g.translate(o.x, o.y); g.rotate(o.rot || 0); g.scale(o.s * (o.face || 1), o.s);
    if (o.spin) { g.translate(0, 0.45); g.rotate(o.spin); g.translate(0, -0.45); }
    g.lineCap = 'round'; g.lineJoin = 'round';
    const shapes = [], add = (q, c, wd) => shapes.push([q, c, wd || 0]);
    const line = (c, wd, ...p) => { const q = new Path2D(); q.moveTo(...p[0]); for (const v of p.slice(1)) q.lineTo(...v); add(q, c, wd); };
    const along = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
    // hai dải khăn ngọc dài, lượn sóng theo gió
    for (const k of [0, 1]) {
      const L = [], R = [], len = k ? 0.4 : 0.52, nx = -w[1], ny = w[0];
      for (let i = 0; i <= 9; i++) { const u = i / 9, wave = Math.sin(t * 9 - u * 5 + k * 1.7) * 0.055 * u + (k ? 0.1 : -0.035) * u, wd = 0.022 + 0.026 * u, x = N[0] - 0.02 + w[0] * len * u + nx * wave, y = N[1] - 0.005 + w[1] * len * u + ny * wave; L.push([x + nx * wd, y + ny * wd]); R.push([x - nx * wd * (i === 9 ? 0.2 : 1), y - ny * wd]); }
      const q = new Path2D(); q.moveTo(...L[0]); for (const p of L) q.lineTo(...p); q.lineTo(...along(L[8], R[8], 0.5)); for (const p of R.reverse()) q.lineTo(...p); q.closePath(); add(q, k ? '#1fb794' : JADE);
    }
    const arm = (i, c) => { line(c, 0.052, N[1] > 0 ? along(N, B, 0.1) : N, P(i), P(i + 2)); line(COAT, 0.058, along(P(i), P(i + 2), 0.35), along(P(i), P(i + 2), 0.72)); line(JADE, 0.05, along(P(i), P(i + 2), 0.96), P(i + 2)); };
    const leg = (i, c) => { const k = P(i), f = P(i + 2), d = Math.hypot(f[0] - k[0], f[1] - k[1]) || 1, toe = [f[0] + (f[1] - k[1]) / d * 0.055 + 0.012, f[1] - (f[0] - k[0]) / d * 0.055 + 0.012]; line(c, 0.066, B, k); line(c, 0.052, k, f); line(COAT, 0.06, along(k, f, 0.55), f, toe); };
    arm(10, SUIT2); leg(18, SUIT2);
    // vạt áo sau, thân thon chữ V
    const dx = B[0] - N[0], dy = B[1] - N[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, S = (a, b) => [N[0] + ux * a - uy * b, N[1] + uy * a + ux * b];
    const tail = new Path2D(), fl = Math.sin(t * 8) * 0.02; tail.moveTo(...S(d * 0.82, 0.05)); tail.quadraticCurveTo(...S(d + 0.08, 0.1 + fl), ...S(d + 0.2, 0.13 + fl)); tail.quadraticCurveTo(...S(d + 0.1, 0.02), ...S(d * 0.95, -0.045)); tail.closePath(); add(tail, SHADE);
    leg(14, SUIT);
    const body = new Path2D(); body.moveTo(...S(-0.01, 0.075)); body.quadraticCurveTo(...S(d * 0.5, 0.07), ...S(d * 0.92, 0.046)); body.lineTo(...S(d * 1.02, -0.046)); body.quadraticCurveTo(...S(d * 0.5, -0.062), ...S(-0.01, -0.075)); body.closePath(); add(body, COAT);
    arm(6, SUIT);
    // mũ trùm nhọn về sau
    const hood = new Path2D(), q = (a, b) => [H[0] + a, H[1] + b]; hood.moveTo(...q(0.1, 0.075)); hood.bezierCurveTo(...q(0.145, 0), ...q(0.11, -0.13), ...q(-0.01, -0.13)); hood.bezierCurveTo(...q(-0.09, -0.132), ...q(-0.14, -0.1), ...q(-0.215, -0.085)); hood.bezierCurveTo(...q(-0.15, -0.03), ...q(-0.125, 0.06), ...q(-0.07, 0.115)); hood.quadraticCurveTo(...q(0.02, 0.15), ...q(0.1, 0.075)); hood.closePath(); add(hood, COAT);

    for (const [col, wd] of [[RIM, 0.075], [LINE, 0.034]]) for (const [p, , k] of shapes) { g.strokeStyle = col; g.lineWidth = k + wd; g.stroke(p); }
    for (const [p, c, k] of shapes) { g.strokeStyle = LINE; g.lineWidth = k + 0.02; if (!k) g.stroke(p); if (k) { g.strokeStyle = c; g.lineWidth = k; g.stroke(p); } else { g.fillStyle = c; g.fill(p); } }
    // nẹp áo, đai vàng
    g.strokeStyle = SHADE; g.lineWidth = 0.022; g.beginPath(); g.moveTo(...S(0.03, 0.03)); g.lineTo(...S(d * 0.72, -0.005)); g.stroke();
    g.strokeStyle = GOLD; g.lineWidth = 0.034; g.beginPath(); g.moveTo(...S(d * 0.8, 0.046)); g.lineTo(...S(d * 0.86, -0.046)); g.stroke();
    g.fillStyle = SHADE; g.beginPath(); g.moveTo(...q(-0.2, -0.083)); g.quadraticCurveTo(...q(-0.12, -0.03), ...q(-0.065, 0.105)); g.quadraticCurveTo(...q(-0.085, -0.02), ...q(-0.2, -0.083)); g.fill();
    // mặt chìm trong bóng mũ, kính ngọc phát sáng
    g.fillStyle = LINE; g.beginPath(); g.moveTo(...q(0.105, 0.06)); g.bezierCurveTo(...q(0.135, -0.01), ...q(0.1, -0.08), ...q(0.03, -0.075)); g.bezierCurveTo(...q(-0.045, -0.06), ...q(-0.04, 0.075), ...q(0.02, 0.1)); g.quadraticCurveTo(...q(0.07, 0.105), ...q(0.105, 0.06)); g.fill();
    const L = o.look || [0, 0], ey = L[1] * 0.012, th = o.wink ? 0.008 : 0.03;
    g.save(); g.translate(H[0] + 0.052 + L[0] * 0.01, H[1] + 0.004 + ey); g.rotate(0.12);
    for (const [grow, c] of [[0.022, 'rgba(47,224,181,0.35)'], [0, JADE], [-0.014, '#e2fff6']]) { const a = 0.056 + grow, b = Math.max(0.004, th + grow); g.fillStyle = c; g.beginPath(); g.moveTo(-a, -b * 0.75); g.quadraticCurveTo(0, -b * 0.2, a, -b); g.quadraticCurveTo(a * 0.7, b * 0.9, 0, b * 0.75); g.quadraticCurveTo(-a * 0.8, b * 0.7, -a, -b * 0.75); g.fill(); }
    g.restore(); g.restore();
  }

  // ───────── tơ ─────────
  function thread(g, pts, al, dark = 0.5) {      // sợi mảnh: lõi trắng, mép sẫm để thấy trên cả nền sáng lẫn nền tối
    g.lineCap = 'round'; g.lineJoin = 'round'; const p = new Path2D(); pts.forEach((q, i) => (q.length > 2 ? p.quadraticCurveTo(...q) : i ? p.lineTo(...q) : p.moveTo(...q)));
    g.lineWidth = 1.5; g.strokeStyle = `rgba(62,66,104,${dark * al})`; g.stroke(p); g.lineWidth = 0.8; g.strokeStyle = `rgba(255,255,255,${al})`; g.stroke(p);
  }
  // gốc tơ bám vào mép màn hình: cục tơ dày, mảng tơ xoè, chân dây thuôn nhỏ dần
  function root(g, q, hx, hy, al, W, H) {
    const inward = q.ay <= 0 ? Math.PI / 2 : q.ay >= H ? -Math.PI / 2 : q.ax <= 0 ? 0 : Math.PI, open = 1 - Math.pow(1 - clamp(q.age / 0.16, 0, 1), 3), R = q.r * open; if (R < 1) return;
    const at = (i, k) => { const a = inward + (i / 6 - 0.5) * 2.9; return [q.ax + Math.cos(a) * R * k * q.jag[i], q.ay + Math.sin(a) * R * k * q.jag[i]]; };
    for (let i = 0; i < 7; i++) thread(g, [[q.ax, q.ay], at(i, 1)], al * 0.95, 0.7);
    for (const k of [0.45, 0.8]) { const pts = [at(0, k)]; for (let i = 1; i < 7; i++) { const m = at(i, k * 0.8), n = at(i - 1, k * 0.8); pts.push([(m[0] + n[0]) / 2, (m[1] + n[1]) / 2, ...at(i, k)]); } thread(g, pts, al * 0.95, 0.7); }
    const d = Math.hypot(hx - q.ax, hy - q.ay) || 1, ux = (hx - q.ax) / d, uy = (hy - q.ay) / d, len = Math.min(d, R * 2.1), b = R * 0.24, p = new Path2D();
    p.moveTo(q.ax - uy * b, q.ay + ux * b); p.quadraticCurveTo(q.ax + ux * len * 0.25, q.ay + uy * len * 0.25, q.ax + ux * len, q.ay + uy * len); p.quadraticCurveTo(q.ax + ux * len * 0.25, q.ay + uy * len * 0.25, q.ax + uy * b, q.ay - ux * b); p.closePath();
    p.moveTo(q.ax + R * 0.3, q.ay); p.arc(q.ax, q.ay, R * 0.3, 0, TAU);
    g.lineWidth = 2; g.strokeStyle = `rgba(62,66,104,${0.75 * al})`; g.stroke(p); g.fillStyle = `rgba(255,255,255,${al})`; g.fill(p);
  }

  function create(cv) {
    const g = cv.getContext('2d');
    let on = false, dirty = false, env = null, W = 0, H = 0, a = null, lines = [], loose = [], nets = [], webs = [], time = 0, nextTease = 9, nextNet = 3, nextSling = 5;
    const size = () => 38 + env.size * 0.6;
    // vùng được đu: đang không làm phiền thì ở bên rộng hơn của con trỏ
    function zone() {
      const m = size() * 0.8; if (!(env.quiet && env.inside)) return [m, W - m];
      const l = env.cx - 190, r = W - env.cx - 190; return Math.max(l, r) < 260 ? [m, W - m] : l > r ? [m, l] : [W - r, W - m];
    }
    const cap = () => { const [lo, hi] = zone(); return clamp((hi - lo) * 1.7, 420, 900); };
    function set(state) { a.state = state; a.t = 0; }
    function shoot(ax, ay, from, delay, dur) { lines.push({ ax: clamp(ax, 0, W), ay, from, t: -delay, dur, age: 0, r: rand(22, 32), jag: Array.from({ length: 7 }, () => rand(0.7, 1.15)), wob: rand(-1, 1) }); }
    function drop() { for (const q of lines) if (q.t > q.dur * 0.5) { const h = tip(q); loose.push(Object.assign(q, { hx: h[0], hy: h[1], out: 0, drift: a.vx * 0.05 })); } lines = []; }
    const local = (x, y) => { const c = Math.cos(a.rot), n = Math.sin(a.rot), s = size(); return [a.x + (x * a.face * c - y * n) * s, a.y + (x * a.face * n + y * c) * s]; };
    function tip(q) { const h = local(a.j[PART[q.from]], a.j[PART[q.from] + 1]), k = clamp(q.t / q.dur, 0, 1); return q.t >= q.dur ? h : [mix(h[0], q.ax, k), mix(h[1], q.ay, k)]; }
    function hook() {      // bắn chùm tơ lên mép trên, phía trước
      const [lo, hi] = zone(); if (a.x < lo + 30) a.dir = 1; else if (a.x > hi - 30) a.dir = -1;
      a.face = a.dir; a.spin = 0; const reach = clamp(a.y * rand(0.6, 0.9), 80, 330), x = clamp(a.x + a.dir * reach, 12, W - 12); a.ax = x;
      shoot(x, 0, 'hand', 0, 0.08); shoot(x - a.dir * rand(70, 130), 0, 'hand', 0.03, 0.1); shoot(x + a.dir * rand(60, 150), 0, 'hand2', 0.05, 0.12); shoot(x + a.dir * rand(170, 280), 0, 'hand2', 0.12, 0.13);
      const wall = a.dir > 0 ? W : 0; if (Math.abs(wall - a.x) < 420) shoot(wall, clamp(a.y - rand(20, 160), 20, H - 20), 'hand2', 0.16, 0.12);
      set('hook');
    }
    function attach() { a.L = Math.max(40, Math.hypot(a.x - a.ax, a.y)); a.th = Math.atan2(a.x - a.ax, a.y); const vt = a.vx * Math.cos(a.th) - a.vy * Math.sin(a.th); a.om = (a.dir * Math.max(a.dir * vt, 380)) / a.L; a.goalL = clamp(H * rand(0.28, 0.52), 100, 480); set('swing'); }
    function launch(v, up) { const c = cap(); a.vx = a.dir * clamp(v, 260, c); a.vy = up; a.air = rand(0.12, 0.3); a.flip = Math.random() < 0.45 ? (Math.random() < 0.75 ? 1 : 2) : 0; if (a.flip) a.air = 0.34 + a.flip * 0.1; drop(); set('fly'); }
    function sling() {     // giăng mạng (chỉ khi ở giữa màn hình, cho mạng tròn): tơ toả ra mọi phía, kéo người ra sau rồi bắn đi
      nextSling = rand(9, 16); a.bx = a.x + clamp(a.vx * 0.12, -80, 80); a.by = clamp(a.y, H * 0.2, H * 0.6); a.vx0 = a.x; a.vy0 = a.y; a.spin = 0; a.dir = a.x < (zone()[0] + zone()[1]) / 2 ? 1 : -1; a.face = a.dir;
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

    function step(dt) {
      a.t += dt; nextTease -= dt; nextNet -= dt; nextSling -= dt; const s = size(); let goal = POSES.fly, k = 15;
      if (a.state === 'fly') {
        a.vy += G * dt; a.x += a.vx * dt; a.y += a.vy * dt; const q = a.t / a.air;
        if (a.flip) { a.spin = a.flip * TAU * clamp((q - 0.05) / 0.85, 0, 1); if (q > 0.12 && q < 0.75) goal = POSES.tuck; }
        if (a.want && a.t > 0.08) { a.vy = -1050; a.spin = 0; set('leave'); } else if (q > 1 || a.y > H * 0.74) { if (nextSling <= 0 && !a.want && a.y > H * 0.12 && a.x > W * 0.24 && a.x < W * 0.76) sling(); else hook(); }
      } else if (a.state === 'hook') {
        a.vy += G * 0.4 * dt; a.x += a.vx * dt; a.y = Math.min(a.y + a.vy * dt, H - s); if (a.t >= 0.08) attach();
      } else if (a.state === 'swing') {
        a.om += (-G / a.L * Math.sin(a.th)) * dt; a.L += (a.goalL - a.L) * Math.min(1, dt * 2.2); a.th += a.om * dt;
        a.x = a.ax + Math.sin(a.th) * a.L; a.y = Math.cos(a.th) * a.L; const v = a.om * a.L; a.vx = v * Math.cos(a.th); a.vy = -v * Math.sin(a.th);
        const ahead = a.dir * a.th; goal = ahead < -0.05 ? POSES.swing : POSES.reach; k = 10;
        if (nextNet <= 0 && ahead > 0) throwNet();
        if ((a.want || nextTease <= 0) && ahead > 0.3) { a.want = true; drop(); a.vy = -1050; set('leave'); }
        else if (ahead > 0.7 || (a.dir * a.om <= 0 && a.t > 0.2) || a.t > 2) launch(Math.abs(a.vx) * 1.08, Math.min(a.vy, -210) * 1.12);
      } else if (a.state === 'sling') {
        goal = POSES.star; k = 18; const set1 = clamp(a.t / 0.2, 0, 1), pull = clamp((a.t - 0.34) / 0.38, 0, 1), e = 1 - Math.pow(1 - set1, 3), b = pull * pull * (3 - 2 * pull);
        a.x = mix(a.vx0, a.bx, e) - a.dir * 78 * b; a.y = mix(a.vy0, a.by, e) + 34 * b + Math.sin(a.t * 38) * 2 * (1 - set1); a.vx = -a.dir * 60; a.vy = 0;
        if (a.t > 0.8) { webs.forEach((w) => { if (!w.end) w.end = w.t; }); launch(cap(), -640); a.vx = a.dir * cap() * 1.1; }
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
      if (a.state !== 'swing' && a.state !== 'sit') a.x = clamp(a.x, s * 0.3, W - s * 0.3);
      const m = 1 - Math.exp(-k * dt); for (let i = 0; i < 22; i++) a.j[i] = mix(a.j[i], goal[i], m); if (a.state === 'swing') { a.j[8] *= 0.6; a.j[9] *= 0.6; }
      const want = a.state === 'swing' ? -a.th * 0.85 : a.state === 'sit' ? -a.sway : a.state === 'sling' ? 0 : clamp(a.vx / 1500, -0.5, 0.5); a.rot += (want - a.rot) * Math.min(1, dt * 14);
      // khăn bay ngược chiều chuyển động, tính trong hệ toạ độ của người
      const wx = -a.vx - a.face * 90, wy = -a.vy * 0.8 + 70, c = Math.cos(a.rot + (a.spin || 0) * a.face), n = Math.sin(a.rot + (a.spin || 0) * a.face), lx = (wx * c + wy * n) * a.face, ly = -wx * n + wy * c, d = Math.hypot(lx, ly) || 1, wk = Math.min(1, dt * 12);
      a.wind[0] += (lx / d - a.wind[0]) * wk; a.wind[1] += (ly / d - a.wind[1]) * wk;
      const near = env.inside && env.quiet ? clamp((Math.hypot(a.x - env.cx, a.y + s * 0.5 - env.cy) - 55) / 150, 0.18, 1) : 1; a.alpha += (near - a.alpha) * Math.min(1, dt * 12);
      a.nextBlink -= dt; if (a.nextBlink < -0.12) a.nextBlink = rand(1.6, 4.5);
      a.trail.push([...local(-0.08, 0.5), time]); while (a.trail.length && a.trail[0][2] < time - 0.3) a.trail.shift();
    }
    function update(dt, nextEnv) {
      env = nextEnv; if (!on && !dirty) return;
      if (W !== env.W || H !== env.H || cv.width !== Math.round(env.W * env.dpr)) { W = env.W; H = env.H; cv.width = Math.round(W * env.dpr); cv.height = Math.round(H * env.dpr); lines = []; loose = []; webs = []; if (a) { a.x = clamp(a.x, 40, W - 40); a.vx = a.vx || 0; a.vy = 0; a.air = 0.1; a.flip = 0; set('fly'); } }
      if (on && !a) { const dir = Math.random() < 0.5 ? 1 : -1; a = { x: rand(W * 0.3, W * 0.7), y: -size(), vx: dir * 380, vy: 300, dir, face: dir, rot: 0, spin: 0, flip: 0, j: POSES.fly.slice(), wind: [-1, 0], trail: [], alpha: 1, air: 0.3, nextBlink: 2, sway: 0, state: 'fly', t: 0 }; }
      time += dt; for (const q of lines) { q.t += dt; if (q.t >= q.dur) q.age += dt; } if (a) step(dt);
      for (const q of loose) { q.out += dt; q.age += dt; } loose = loose.filter((q) => q.out < 1.3); for (const q of nets) q.t += dt; nets = nets.filter((q) => q.t < 4);
      for (const w of webs) w.t += dt; webs = webs.filter((w) => !w.end || w.t < w.end + 0.9);
    }
    function net(n) {
      if (n.t < 0) { const q = 1 + n.t / 0.16; thread(g, [[n.x0, n.y0], [mix(n.x0, n.x, q), mix(n.y0, n.y, q)]], 0.9); return; }
      const open = 1 - Math.pow(1 - Math.min(1, n.t / 0.2), 3), r = n.r * open, al = clamp((4 - n.t) * 1.4, 0, 1) * 0.95, P = (i, k) => { const t = n.rot + i / 9 * TAU; return [n.x + Math.cos(t) * r * k, n.y + Math.sin(t) * r * k]; };
      for (let i = 0; i < 9; i++) thread(g, [[n.x, n.y], P(i, 1)], al);
      for (const k of [0.36, 0.64, 0.9]) { const pts = [P(0, k)]; for (let i = 0; i < 9; i++) pts.push([...P(i + 0.5, k * 0.76), ...P(i + 1, k)]); thread(g, pts, al); }
      g.fillStyle = `rgba(255,255,255,${al})`; g.strokeStyle = `rgba(62,66,104,${0.5 * al})`; g.lineWidth = 1.4; g.beginPath(); g.arc(n.x, n.y, r * 0.15, 0, TAU); g.stroke(); g.fill();
    }
    function draw() {
      if (!on && !dirty) return;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(env.dpr, 0, 0, env.dpr, 0, 0); g.globalAlpha = 1;
      dirty = on || loose.length > 0 || nets.length > 0 || webs.length > 0;
      for (const n of nets) net(n);
      // sợi vừa buông: gốc còn bám mép, thân dây chùng xuống rồi tan
      for (const q of loose) { const k = q.out / 1.3, al = Math.pow(1 - k, 0.8), f = q.out * q.out * 260, hx = mix(q.hx, q.ax, k * 0.55) + q.drift * k, hy = q.ay <= 0 ? mix(q.hy, q.ay, k * 0.35) : q.hy + f * 0.3; root(g, q, hx, hy, al, W, H); thread(g, [[q.ax, q.ay], [(q.ax + hx) / 2 + Math.sin(q.out * 9 + q.wob * 3) * 22 * k, (q.ay + hy) / 2 + f * 0.35, hx, hy]], al * 0.9); }
      if (!a) return;
      const s = size(), look = env.inside ? [env.cx - a.x, env.cy - a.y - s * 0.3] : [a.face, 0.2], d = Math.hypot(...look) || 1;
      for (const q of lines) {
        if (q.t < 0) continue; const h = local(a.j[PART[q.from]], a.j[PART[q.from] + 1]), e = tip(q);
        if (q.t < q.dur) { thread(g, [h, e], 1); continue; }
        root(g, q, h[0], h[1], 1, W, H); const L = Math.hypot(h[0] - q.ax, h[1] - q.ay) || 1, sw = Math.exp(-q.age * 5) * Math.sin(q.age * 46) * 13 * (q.wob < 0 ? -1 : 1), nx = -(h[1] - q.ay) / L, ny = (h[0] - q.ax) / L;      // dây rung khi vừa căng
        thread(g, [[q.ax, q.ay], [(q.ax + h[0]) / 2 + nx * sw, (q.ay + h[1]) / 2 + ny * sw, ...h]], 1);
      }
      // các vòng tơ nối ngang giữa những sợi đang giăng
      for (const w of webs) {
        const c = local(0, 0.45), al = w.end ? clamp(1 - (w.t - w.end) / 0.9, 0, 1) : 1; if (!w.end) w.c = c; const o = w.c, dirs = w.rays.map((q) => { const l = Math.hypot(q.ax - o[0], q.ay - o[1]) || 1; return [(q.ax - o[0]) / l, (q.ay - o[1]) / l]; });
        for (let i = 0; i < 5; i++) { const r = w.r * (0.34 + i * 0.3) * clamp((w.t - 0.1 - i * 0.05) / 0.16, 0, 1); if (r <= 0) continue; const at = (k, m) => [o[0] + dirs[k % 9][0] * r * m, o[1] + dirs[k % 9][1] * r * m], pts = [at(0, 1)]; for (let k = 0; k < 9; k++) { const u = at(k, 0.86), v = at(k + 1, 0.86); pts.push([(u[0] + v[0]) / 2, (u[1] + v[1]) / 2, ...at(k + 1, 1)]); } thread(g, pts, al * (0.95 - i * 0.1)); }
        if (w.end) for (const v of dirs) thread(g, [o, [o[0] + v[0] * w.r * 1.54, o[1] + v[1] * w.r * 1.54]], al * 0.9);
      }
      g.globalAlpha = a.alpha;
      if (a.state !== 'sit' && a.trail.length > 2) for (let i = 1; i < a.trail.length; i++) { const u = i / a.trail.length; g.strokeStyle = `rgba(47,224,181,${0.32 * u * a.alpha})`; g.lineWidth = s * 0.13 * u; g.lineCap = 'butt'; g.beginPath(); g.moveTo(a.trail[i - 1][0], a.trail[i - 1][1]); g.lineTo(a.trail[i][0], a.trail[i][1]); g.stroke(); }
      if (a.state === 'sit') { const l = local(-0.21, 0.28), r = local(0.2, 0.28), sl = local(-0.14, 0.7), sr = local(0.14, 0.7); for (const [x, p, q] of [[-9, l, sl], [9, r, sr]]) { const o = { ax: a.sx + x * 3, ay: 0, r: 24, age: a.t, jag: [1, .8, 1.1, .9, 1.05, .8, 1] }; root(g, o, p[0], p[1], 1, W, H); thread(g, [[o.ax, 0], p, q], 1); } thread(g, [sl, [(sl[0] + sr[0]) / 2, (sl[1] + sr[1]) / 2 + s * 0.05, ...sr]], 1); }
      paint(g, { x: a.x, y: a.y, s, rot: a.rot, face: a.face, spin: a.spin, j: a.j, t: time, wind: a.wind, wink: a.nextBlink < 0 || (a.state === 'sit' && Math.sin(a.t * 1.7) > 0.93), look: [look[0] / d * a.face, look[1] / d] });
      g.globalAlpha = 1;
    }
    function toggle(v) { v = !!v; if (v === on) return; on = v; dirty = true; cv.style.display = 'block'; if (!on) { if (a) drop(); a = null; nets = []; webs = []; } else { nextTease = 9; nextNet = 3; nextSling = 4; } }
    return { set: toggle, update, draw, tease, net: () => a && throwNet(), sling: () => { nextSling = 0; }, get on() { return on; }, get state() { return a; }, get nets() { return nets; }, get lines() { return lines; } };
  }

  window.Spider = { create, paint, POSES };
})();
