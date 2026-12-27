/* Nhện Bông: chú nhện lông tím bốn mắt, quàng khăn vàng. Đu tơ từ mép trên màn hình, bắn lưới tơ,
   lâu lâu ngồi xích đu tơ thả xuống trêu con trỏ. Đơn vị vẽ: 1 = chiều cao nhân vật, gốc ở tay nắm tơ. */
(function () {
  'use strict';

  const TAU = Math.PI * 2, G = 1500;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const LINE = '#2b1a45', FUR = '#7c55c7', SOFT = '#a684e8', BELLY = '#efe2ff', SOCK = '#38cdb0', SCARF = '#ffc93c', RIM = 'rgba(255,255,255,0.9)';

  function silk(g, pts, alpha) {      // sợi tơ: lõi trắng, mép sẫm để thấy trên cả nền sáng lẫn nền tối
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [w, c] of [[2.6, `rgba(74,66,104,${0.6 * alpha})`], [1.3, `rgba(255,255,255,${alpha})`]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); pts.forEach((p, i) => (p.length > 2 ? g.quadraticCurveTo(...p) : i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); }
  }

  // o: x, y (tay nắm tơ), s, rot, face, pose 'swing' | 'fly' | 'sit', t, kick (chân văng theo đà), blink, tongue, look [x, y]
  function paint(g, o) {
    g.save(); g.translate(o.x, o.y); g.rotate(o.rot || 0); g.scale(o.s * (o.face || 1), o.s); g.lineCap = 'round'; g.lineJoin = 'round';
    const sit = o.pose === 'sit', fly = o.pose === 'fly', k = o.kick || 0, w = Math.sin((o.t || 0) * 9);
    const H = sit ? [0, 0.34] : [-0.05, 0.36], B = sit ? [-0.02, 0.66] : [-0.1 - k * 0.1, 0.66], ab = [B[0] - 0.19, B[1] - 0.02];
    const limbs = [];
    const limb = (c, wd, ...p) => limbs.push([c, wd, p]);
    // chân (2) có tất xanh, tay phụ (2)
    if (sit) for (const [i, x] of [[0, -0.07], [1, 0.07]]) { const q = Math.sin((o.t || 0) * 5 + i * 1.6) * 0.07; limb(FUR, 0.085, [B[0] + x, B[1] + 0.1], [B[0] + x + 0.14, B[1] + 0.12, B[0] + x + 0.13 + q, B[1] + 0.27]); limb(SOCK, 0.095, [B[0] + x + 0.133 + q * 0.7, B[1] + 0.235], [B[0] + x + 0.17 + q, B[1] + 0.285]); }
    else for (const i of [0, 1]) { const q = -k * 0.2 + (i ? 0.09 : -0.07) + (fly ? 0.06 * w * (i ? 1 : -1) : 0), y = B[1] + (i ? 0.3 : 0.25); limb(FUR, 0.085, [B[0] + (i ? 0.05 : -0.05), B[1] + 0.1], [B[0] + q + (i ? 0.13 : 0.03), B[1] + 0.17, B[0] + q, y]); limb(SOCK, 0.095, [B[0] + q + 0.004, y - 0.025], [B[0] + q + 0.05, y + 0.02]); }
    limb(FUR, 0.068, [B[0] - 0.08, B[1] - 0.03], [B[0] - 0.24, B[1] + 0.02, B[0] - 0.25 - k * 0.05, B[1] + 0.13 + 0.02 * w]);
    const draw = (list) => { for (const [col, add] of [[RIM, 0.085], [LINE, 0.045], [null, 0]]) for (const [c, wd, p] of list) { g.strokeStyle = col || c; g.lineWidth = wd + add; g.beginPath(); g.moveTo(...p[0]); for (const q of p.slice(1)) (q.length > 2 ? g.quadraticCurveTo(...q) : g.lineTo(...q)); g.stroke(); } };
    const blob = (x, y, rx, ry, c, r = 0) => { for (const [col, add] of [[RIM, 0.042], [LINE, 0.022], [c, 0]]) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx + add, ry + add, r, 0, TAU); g.fill(); } };
    // bụng nhện sau lưng, hai sọc
    blob(ab[0], ab[1], 0.15, 0.125, FUR, -0.35);
    g.strokeStyle = SOCK; g.lineWidth = 0.03; for (const d of [-0.05, 0.03]) { g.beginPath(); g.moveTo(ab[0] + d - 0.02, ab[1] - 0.09); g.quadraticCurveTo(ab[0] + d - 0.05, ab[1], ab[0] + d + 0.01, ab[1] + 0.09); g.stroke(); }
    draw(limbs.splice(0));
    blob(B[0], B[1], 0.125, 0.15, FUR); g.fillStyle = BELLY; g.beginPath(); g.ellipse(B[0] + 0.03, B[1] + 0.03, 0.075, 0.095, 0, 0, TAU); g.fill();
    // tay chính
    if (sit) { limb(FUR, 0.07, [-0.12, 0.56], [-0.27, 0.5, -0.25, 0.3]); limb(FUR, 0.07, [0.09, 0.57], [0.3, 0.55, 0.31 + 0.05 * w, 0.36 - 0.02 * w]); }
    else { limb(FUR, 0.07, [B[0] + 0.06, B[1] - 0.07], [0.27, 0.42, fly ? 0.27 : 0.0, fly ? 0.3 + 0.03 * w : 0.02]); limb(FUR, 0.07, [B[0] + 0.08, B[1] + 0.0], fly ? [0.2, 0.68, 0.24, 0.56] : [0.16, 0.74, 0.21 - k * 0.05, 0.62]); }
    draw(limbs.splice(0));
    // khăn vàng bay ngược chiều đà
    const sx = H[0] - 0.12, sy = H[1] + 0.2, fl = -0.2 - Math.abs(k) * 0.1;
    limb(SCARF, 0.065, [sx, sy], [sx + fl * 0.5, sy - 0.05 + 0.03 * w, sx + fl, sy + 0.03 - 0.04 * w]); limb(SCARF, 0.075, [H[0] - 0.14, sy - 0.015], [H[0], sy + 0.055, H[0] + 0.14, sy - 0.015]); draw(limbs.splice(0));
    // đầu to, chỏm lông
    limb(FUR, 0.04, [H[0] - 0.05, H[1] - 0.2], [H[0] - 0.09, H[1] - 0.28]); limb(FUR, 0.04, [H[0] + 0.01, H[1] - 0.2], [H[0] + 0.01, H[1] - 0.3]); limb(FUR, 0.04, [H[0] + 0.07, H[1] - 0.2], [H[0] + 0.11, H[1] - 0.27]); draw(limbs.splice(0));
    blob(H[0], H[1], 0.235, 0.205, FUR);
    g.fillStyle = SOFT; g.beginPath(); g.ellipse(H[0] - 0.06, H[1] - 0.12, 0.11, 0.05, -0.25, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,130,170,0.6)'; for (const x of [-0.12, 0.19]) { g.beginPath(); g.ellipse(H[0] + x, H[1] + 0.105, 0.035, 0.022, 0, 0, TAU); g.fill(); }
    // bốn mắt: hai to, hai nhỏ
    const L = o.look || [0.3, 0.1];
    for (const [x, y, r] of [[-0.055, 0.02, 0.078], [0.125, 0.02, 0.078], [-0.165, -0.055, 0.034], [0.2, -0.08, 0.03]]) {
      const ex = H[0] + x, ey = H[1] + y;
      if (o.blink && r > 0.05) { g.strokeStyle = LINE; g.lineWidth = 0.028; g.beginPath(); g.arc(ex, ey + 0.02, r * 0.7, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); continue; }
      g.fillStyle = LINE; g.beginPath(); g.arc(ex, ey, r + 0.014, 0, TAU); g.fill();
      if (r < 0.05) { g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + 0.009, ey - 0.011, 0.011, 0, TAU); g.fill(); continue; }
      g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, ey, r, 0, TAU); g.fill();
      const px = ex + L[0] * 0.028, py = ey + L[1] * 0.028; g.fillStyle = '#23123c'; g.beginPath(); g.arc(px, py, r * 0.66, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(px + 0.018, py - 0.02, 0.018, 0, TAU); g.fill();
    }
    // miệng cười, răng nanh nhỏ, lè lưỡi khi trêu
    g.strokeStyle = LINE; g.lineWidth = 0.022; g.beginPath(); g.arc(H[0] + 0.04, H[1] + 0.095, 0.045, 0.15, Math.PI - 0.15); g.stroke();
    if (o.tongue) { g.fillStyle = '#ff6f91'; g.beginPath(); g.ellipse(H[0] + 0.05, H[1] + 0.155, 0.025, 0.036, 0, 0, TAU); g.fill(); g.lineWidth = 0.014; g.stroke(); }
    else { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(H[0] + 0.008, H[1] + 0.13); g.lineTo(H[0] + 0.03, H[1] + 0.137); g.lineTo(H[0] + 0.02, H[1] + 0.165); g.fill(); }
    g.restore();
  }

  function create(cv) {
    const g = cv.getContext('2d');
    let on = false, dirty = false, env = null, W = 0, H = 0, a = null, loose = [], nets = [], shot = null, time = 0, nextTease = 7, nextNet = 3;
    const size = () => 36 + env.size * 0.56;
    // vùng được đu: đang không làm phiền thì ở bên rộng hơn của con trỏ
    function zone() {
      const m = size() * 0.8; if (!(env.quiet && env.inside)) return [m, W - m];
      const l = env.cx - 190, r = W - env.cx - 190; return Math.max(l, r) < 260 ? [m, W - m] : l > r ? [m, l] : [W - r, W - m];
    }
    function set(state) { a.state = state; a.t = 0; }
    function drop() { if (a.ax !== undefined) loose.push({ x0: a.ax, y0: a.ay, x1: a.x, y1: a.y, t: 0 }); a.ax = undefined; }
    function attach(ax) { a.ax = ax; a.ay = 0; a.L = Math.max(40, Math.hypot(a.x - ax, a.y)); a.th = Math.atan2(a.x - ax, a.y); const vt = a.vx * Math.cos(a.th) - a.vy * Math.sin(a.th); a.om = (a.dir * Math.max(a.dir * vt, 240)) / a.L; a.goalL = clamp(H * rand(0.3, 0.56), 110, 520); set('swing'); }
    function hook() {      // bắn tơ lên mép trên, phía trước
      const [lo, hi] = zone(); if (a.x < lo + 30) a.dir = 1; else if (a.x > hi - 30) a.dir = -1;
      a.face = a.dir; const reach = clamp(a.y * rand(0.62, 0.95), 80, 340); shot = { x1: clamp(a.x + a.dir * reach, 12, W - 12), y1: 0, t: 0, dur: 0.1 }; set('hook');
    }
    function throwNet() {
      const n = { x: rand(W * 0.06, W * 0.94), y: rand(H * 0.08, H * 0.9), x0: a.x, y0: a.y, t: -0.18, r: rand(22, 38), rot: rand(0, 1) };
      if (env.quiet && env.inside && Math.hypot(n.x - env.cx, n.y - env.cy) < 260) return; nets.push(n); nextNet = env.quiet ? rand(9, 18) : rand(3.5, 8);
    }
    // thả xích đu tơ xuống: bình thường thì ngay trên con trỏ, không làm phiền thì ở xa
    function tease() { if (!a || a.state === 'sit') return; a.want = true; }
    function startTease() {
      a.want = false; drop(); const [lo, hi] = zone(); a.sx = env.inside && !env.quiet ? clamp(env.cx, lo, hi) : rand(lo, hi); a.depth = -size() * 1.2; a.stay = rand(4.5, 7); a.x = a.sx; a.y = a.depth; a.up = false; set('sit'); nextTease = env.quiet ? rand(40, 70) : rand(15, 26);
    }

    function step(dt) {
      a.t += dt; nextTease -= dt; nextNet -= dt; const s = size(), px = a.x, py = a.y;
      if (a.state === 'fly') {
        a.vy += G * dt; a.x += a.vx * dt; a.y += a.vy * dt;
        if (a.want && a.t > 0.1) { a.vy = -900; set('leave'); } else if (a.t > a.air || a.y > H * 0.72) hook();
      } else if (a.state === 'hook') {
        a.vy += G * 0.5 * dt; a.x += a.vx * dt; a.y = Math.min(a.y + a.vy * dt, H - s); if (a.t >= shot.dur) { const x = shot.x1; shot = null; attach(x); }
      } else if (a.state === 'swing') {
        a.om += (-G / a.L * Math.sin(a.th)) * dt; a.L += (a.goalL - a.L) * Math.min(1, dt * 1.7); a.th += a.om * dt;
        a.x = a.ax + Math.sin(a.th) * a.L; a.y = a.ay + Math.cos(a.th) * a.L; const v = a.om * a.L; a.vx = v * Math.cos(a.th); a.vy = -v * Math.sin(a.th);
        const ahead = a.dir * a.th;
        if (nextNet <= 0 && ahead > 0) throwNet();
        if ((a.want || nextTease <= 0) && ahead > 0.3) { a.want = true; drop(); a.vy = -950; set('leave'); }
        else if (ahead > 0.72 || (a.dir * a.om <= 0 && a.t > 0.25) || a.t > 2.6) { a.vx = a.dir * clamp(Math.abs(a.vx), 210, 620); a.vy = Math.min(a.vy, -170) * 1.1; a.air = rand(0.16, 0.42); drop(); set('fly'); }
      } else if (a.state === 'leave') {      // tung mình lên khỏi mép trên rồi thả dây xuống
        a.vy += G * 0.35 * dt; a.x += a.vx * dt; a.y += a.vy * dt; if (a.y < -s * 1.3 || a.t > 1.6) startTease();
      } else if (a.state === 'sit') {
        const far = env.quiet || !env.inside, deep = far ? H * 0.34 : clamp(env.cy - s * 1.25, s * 0.2, H - s * 1.2);
        if (!far && !a.up) a.sx += (clamp(env.cx, s, W - s) - a.sx) * Math.min(1, dt * 1.6);      // lượn theo con trỏ mà trêu
        if (a.t > a.stay || (!a.up && a.t > 1 && env.speed > 1300) || (env.quiet && env.inside && Math.hypot(env.cx - a.x, env.cy - a.y) < 200)) a.up = true;
        a.depth += ((a.up ? -s * 1.4 : deep) - a.depth) * Math.min(1, dt * (a.up ? 5 : 2.3)); a.sway = Math.sin(a.t * 2.1) * 0.11;
        a.x = a.sx + Math.sin(a.sway) * Math.min(120, Math.max(0, a.depth)); a.y = a.depth + Math.sin(a.t * 3.4) * 3; if (env.inside) a.face = env.cx < a.x - 6 ? -1 : env.cx > a.x + 6 ? 1 : a.face;
        if (a.up && a.depth < -s * 1.1) { a.dir = Math.random() < 0.5 ? 1 : -1; a.vx = a.dir * 260; a.vy = 260; a.y = -s; a.air = 0.45; set('fly'); }
      }
      a.x = clamp(a.x, s * 0.3, W - s * 0.3); if (dt > 0 && a.state !== 'sit') { const kx = clamp((a.x - px) / dt / 520 * a.face, -1, 1); a.kick += (kx - a.kick) * Math.min(1, dt * 9); }
      const want = a.state === 'swing' ? -a.th * 0.8 : a.state === 'sit' ? -a.sway : clamp(a.vx / 1500, -0.5, 0.5); a.rot += (want - a.rot) * Math.min(1, dt * 12);
      const near = env.inside && env.quiet ? clamp((Math.hypot(a.x - env.cx, a.y + s * 0.5 - env.cy) - 55) / 150, 0.18, 1) : 1; a.alpha += (near - a.alpha) * Math.min(1, dt * 12);
      a.nextBlink -= dt; if (a.nextBlink < -0.13) a.nextBlink = rand(1.6, 4.5);
    }
    function update(dt, nextEnv) {
      env = nextEnv; if (!on && !dirty) return;
      if (W !== env.W || H !== env.H || cv.width !== Math.round(env.W * env.dpr)) { W = env.W; H = env.H; cv.width = Math.round(W * env.dpr); cv.height = Math.round(H * env.dpr); if (a && a.ax !== undefined) a.ax = clamp(a.ax, 12, W - 12); }
      if (on && !a) { const dir = Math.random() < 0.5 ? 1 : -1; a = { x: rand(W * 0.3, W * 0.7), y: -size(), vx: dir * 260, vy: 200, dir, face: dir, rot: 0, kick: 0, alpha: 1, air: 0.45, nextBlink: 2, sway: 0, state: 'fly', t: 0 }; }
      time += dt; if (shot) shot.t += dt; if (a) step(dt);
      for (const q of loose) q.t += dt; loose = loose.filter((q) => q.t < 0.55); for (const q of nets) q.t += dt; nets = nets.filter((q) => q.t < 4);
    }
    function net(n) {
      if (n.t < 0) { const q = 1 + n.t / 0.18, x = n.x0 + (n.x - n.x0) * q, y = n.y0 + (n.y - n.y0) * q; silk(g, [[n.x0, n.y0], [x, y]], 0.8); return; }
      const open = 1 - Math.pow(1 - Math.min(1, n.t / 0.22), 3), r = n.r * open, al = clamp((4 - n.t) * 1.4, 0, 1) * 0.9, P = (i, k) => { const t = n.rot + i / 8 * TAU; return [n.x + Math.cos(t) * r * k, n.y + Math.sin(t) * r * k]; };
      for (let i = 0; i < 4; i++) silk(g, [P(i, 1), P(i + 4, 1)], al);
      for (const k of [0.36, 0.66, 0.92]) { const pts = [P(0, k)]; for (let i = 0; i < 8; i++) pts.push([...P(i + 0.5, k * 0.74), ...P(i + 1, k)]); silk(g, pts, al); }
    }
    function draw() {
      if (!on && !dirty) return;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(env.dpr, 0, 0, env.dpr, 0, 0); g.globalAlpha = 1;
      dirty = on || loose.length > 0 || nets.length > 0;
      for (const n of nets) net(n);
      for (const q of loose) { const k = q.t / 0.55; silk(g, [[q.x0, q.y0], [(q.x0 + q.x1) / 2 + 26 * k, (q.y0 + q.y1) / 2 + 60 * k, q.x1 + (q.x0 - q.x1) * k * 0.5, q.y1 * (1 - k * 0.25) + 40 * k]], 1 - k); }
      if (!a) return;
      const s = size(), look = env.inside ? [env.cx - a.x, env.cy - a.y - s * 0.35] : [a.face, 0.3], d = Math.hypot(...look) || 1; g.globalAlpha = a.alpha;
      const hang = (dx, dy) => { const c = Math.cos(a.rot), n = Math.sin(a.rot); return [a.x + (dx * a.face * c - dy * n) * s, a.y + (dx * a.face * n + dy * c) * s]; };
      if (a.state === 'swing') silk(g, [[a.ax, a.ay], [a.x, a.y]], 1);
      if (shot) { const q = Math.min(1, shot.t / shot.dur), h = hang(0.27, 0.3); silk(g, [h, [h[0] + (shot.x1 - h[0]) * q, h[1] + (shot.y1 - h[1]) * q]], 1); }
      if (a.state === 'sit') { const top = [a.sx, 0]; silk(g, [top, hang(0, -0.18)], 1); silk(g, [hang(0, -0.18), hang(-0.27, 0.3), hang(-0.24, 0.84), hang(0.22, 0.84), hang(0.29, 0.3), hang(0, -0.18)], 1); }
      paint(g, { x: a.x, y: a.y, s, rot: a.rot, face: a.face, pose: a.state === 'swing' ? 'swing' : a.state === 'sit' ? 'sit' : 'fly', t: time, kick: a.kick, blink: a.nextBlink < 0, tongue: a.state === 'sit' && Math.sin(a.t * 1.7) > 0.1, look: [look[0] / d * a.face, look[1] / d] });
      g.globalAlpha = 1;
    }
    function toggle(v) { v = !!v; if (v === on) return; on = v; dirty = true; cv.style.display = 'block'; if (!on) { if (a) drop(); a = null; shot = null; nets = []; } else { nextTease = 7; nextNet = 3; } }
    return { set: toggle, update, draw, tease, net: () => a && throwNet(), get on() { return on; }, get state() { return a; }, get nets() { return nets; } };
  }

  window.Spider = { create, paint };
})();
