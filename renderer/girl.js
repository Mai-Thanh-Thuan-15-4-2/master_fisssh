/* Mây: cô gái được cứu. Tóc bob đen cài hoa san hô, váy vàng, tất xanh, giày trắng.
   Đơn vị vẽ: 1 = chiều cao người cứu. Hình dựng ở tư thế đứng, mặt quay về +x, gốc ở ngang hông;
   khi rơi hoặc được bế thì xoay nằm ngửa, nên +x trở thành phía trên. */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const INK = '#2a2140', SKIN = '#ffd9bd', BLUSH = '#ff9d94', HAIR = '#2f2a4a', SHINE = '#5d5688', DRESS = '#ffc83d', FOLD = '#eda521', COLLAR = '#fffaf0', SOCK = '#2fb5a5', SHOE = '#ffffff', CORAL = '#ff6f61';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;

  // đầu, cổ, hông, gối 1, chân 1, gối 2, chân 2, khuỷu 1, tay 1, khuỷu 2, tay 2 (1 = phía gần người xem)
  const POSES = {
    fall: [0.0, -0.3, -0.02, -0.13, -0.06, 0.06, 0.07, 0.13, 0.17, 0.2, 0.02, 0.17, 0.11, 0.27, 0.1, -0.13, 0.21, -0.19, 0.08, -0.05, 0.2, -0.04],
    held: [0.05, -0.28, 0.0, -0.12, -0.04, 0.05, 0.07, 0.15, -0.05, 0.21, 0.05, 0.17, -0.06, 0.25, 0.09, -0.08, 0.18, -0.04, 0.05, -0.02, 0.06, 0.07],
    stand: [0.01, -0.29, 0, -0.12, 0, 0.07, 0.04, 0.175, 0.035, 0.275, -0.035, 0.175, -0.04, 0.275, 0.13, -0.07, 0.225, -0.2, -0.075, -0.02, -0.02, 0.05]
  };
  POSES.cling = [0.01, -0.29, 0, -0.12, -0.02, 0.07, 0.04, 0.16, -0.05, 0.25, 0, 0.17, -0.1, 0.23, 0.1, -0.1, 0.2, -0.15, 0.1, -0.05, 0.2, -0.08];      // ôm cổ người cứu
  const KIND = { cling: 'cling', fall: 'fall', tethered: 'fall', carried: 'held', safe: 'stand' };

  // dáng mượt theo thời gian, nhớ ngay trên đối tượng được cứu
  function pose(who, t) {
    const kind = KIND[who.state] || 'stand', goal = POSES[kind].slice(), m = who.mei || (who.mei = { j: goal.slice(), t, fear: 1, wind: 1 });
    const dt = clamp(t - m.t, 0, 0.1); m.t = t;
    if (kind === 'fall') {      // vùng vẫy: hai tay với lên, hai chân đạp lệch nhịp
      const q = who.state === 'tethered' ? 0.35 : 1, w = (i, v, f, p) => { goal[i] += Math.sin(t * f + p) * v * q; };
      w(14, 0.02, 11, 0); w(15, 0.02, 11, 1); w(16, 0.03, 11, 0.5); w(17, 0.05, 11, 1.2); w(18, 0.02, 10, 2); w(20, 0.03, 10, 2.6); w(21, 0.05, 10, 3.3);
      w(7, 0.02, 9, 0); w(8, 0.04, 9, 0.6); w(11, 0.02, 9, 3); w(12, 0.04, 9, 3.7); w(1, 0.008, 9, 1);
    } else if (kind === 'held' || kind === 'cling') { goal[8] += Math.sin(t * 5) * 0.012; goal[12] += Math.sin(t * 5 + 1) * 0.014; }
    else { goal[16] += Math.sin(t * 13) * 0.035; goal[1] += Math.sin(t * 6) * 0.004; }
    const k = 1 - Math.exp(-dt * (kind === 'fall' ? 22 : 11)); for (let i = 0; i < goal.length; i++) m.j[i] = mix(m.j[i], goal[i], k);
    m.fear = mix(m.fear, kind === 'fall' ? 1 : 0, 1 - Math.exp(-dt * 7)); m.wind = mix(m.wind, kind === 'fall' ? 1 : kind === 'held' || kind === 'cling' ? 0.35 : 0, 1 - Math.exp(-dt * 6));
    return m;
  }

  function paint(g, o) {
    const t = o.t || 0, m = o.who ? pose(o.who, t) : { j: POSES[o.pose || 'stand'], fear: o.pose === 'fall' ? 1 : 0, wind: o.pose === 'fall' ? 1 : 0 };
    const j = m.j, P = (i) => [j[i * 2], j[i * 2 + 1]], [hd, nk, hp, k1, f1, k2, f2, e1, h1, e2, h2] = Array.from({ length: 11 }, (_, i) => P(i));
    const wind = m.wind, sway = Math.sin(t * 12) * 0.018 * wind, parts = [];
    const fill = (d, c, line) => parts.push({ p: d, c, line: line !== false }), limb = (pts, w, c) => { const p = new Path2D(); p.moveTo(...pts[0]); if (pts.length > 2) p.quadraticCurveTo(...pts[1], ...pts[2]); else p.lineTo(...pts[1]); parts.push({ p, c, w }); };
    const oval = (x, y, rx, ry, rot) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot || 0, 0, TAU); return p; };
    const bend = (a, k, b) => [a, [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], b];      // cong đi qua đúng khớp
    const [hx, hy] = hd, R = 0.15;

    // tóc sau: ôm gáy, bị gió hất về phía trên khi rơi
    const back = new Path2D(), lx = wind * 0.13 + sway;
    back.moveTo(hx + 0.1, hy - 0.1); back.bezierCurveTo(hx + 0.02, hy - 0.2, hx - 0.18, hy - 0.17, hx - 0.175, hy);
    back.quadraticCurveTo(hx - 0.18 - wind * 0.02, hy + 0.1, hx - 0.15 + lx * 0.3, hy + 0.15); back.quadraticCurveTo(hx - 0.1, hy + 0.13, hx - 0.08 + lx * 0.6, hy + 0.165);
    back.quadraticCurveTo(hx - 0.02, hy + 0.13, hx + 0.05 + lx * 0.5, hy + 0.14); back.closePath(); fill(back, HAIR);

    const arm = (e, h) => { const s = [nk[0] + 0.005, nk[1] + 0.045]; limb(bend(s, e, h), 0.042, SKIN); limb([s, [mix(s[0], e[0], 0.62), mix(s[1], e[1], 0.62)]], 0.062, COLLAR); fill(oval(h[0], h[1], 0.027, 0.027), SKIN); };
    const leg = (k, f, dx) => {
      const a = [hp[0] + dx, hp[1] + 0.02], q = Math.atan2(f[1] - k[1], f[0] - k[0]), c = Math.cos(q), n = Math.sin(q); limb(bend(a, k, f), 0.05, SKIN); limb([[mix(k[0], f[0], 0.45), mix(k[1], f[1], 0.45)], f], 0.052, SOCK);
      const L = (u, v) => [f[0] + c * u + n * v, f[1] + n * u - c * v], s = new Path2D(); s.moveTo(...L(-0.018, -0.03)); s.lineTo(...L(-0.018, 0.026)); s.quadraticCurveTo(...L(0.004, 0.075), ...L(0.034, 0.07)); s.lineTo(...L(0.034, -0.034)); s.closePath(); fill(s, SHOE);
    };
    arm(e2, h2); leg(k2, f2, -0.02); leg(k1, f1, 0.018);

    // váy: thân ôm, chân váy xoè theo hướng đùi, gấu bay khi có gió
    const km = [(k1[0] + k2[0]) / 2, (k1[1] + k2[1]) / 2], ux = km[0] - hp[0], uy = km[1] - hp[1], ul = Math.hypot(ux, uy) || 1, dx = ux / ul, dy = uy / ul, wx = (nk[0] + hp[0]) / 2, wy = mix(nk[1], hp[1], 0.6);
    const hem = (u, v) => [hp[0] + dx * u + dy * v + wind * 0.02, hp[1] + dy * u - dx * v], A = hem(0.075 + sway, 0.115), B = hem(0.1, 0.05), C = hem(0.105, -0.03), D = hem(0.07 - sway, -0.105), dress = new Path2D();
    dress.moveTo(nk[0] - 0.05, nk[1] + 0.02); dress.quadraticCurveTo(nk[0], nk[1] - 0.012, nk[0] + 0.052, nk[1] + 0.022); dress.quadraticCurveTo(wx + 0.062, wy - 0.02, wx + 0.05, wy);
    dress.quadraticCurveTo(mix(wx + 0.05, A[0], 0.45) + dy * 0.012, mix(wy, A[1], 0.45) - dx * 0.012, ...A); dress.quadraticCurveTo(...hem(0.125, 0.085), ...B); dress.quadraticCurveTo(...hem(0.13, 0.01), ...C); dress.quadraticCurveTo(...hem(0.125, -0.075), ...D);
    dress.quadraticCurveTo(mix(wx - 0.05, D[0], 0.45) - dy * 0.02, mix(wy, D[1], 0.45) + dx * 0.02, wx - 0.05, wy); dress.quadraticCurveTo(wx - 0.062, wy - 0.03, nk[0] - 0.05, nk[1] + 0.02); dress.closePath(); fill(dress, DRESS);
    parts.push({ p: (() => { const p = new Path2D(); p.moveTo(wx - 0.046, wy); p.quadraticCurveTo(wx, wy + 0.014, wx + 0.046, wy); p.moveTo(...hem(0.04, 0.03)); p.lineTo(...hem(0.085, 0.045)); p.moveTo(...hem(0.04, -0.03)); p.lineTo(...hem(0.08, -0.05)); return p; })(), c: FOLD, thin: 0.014 });
    fill(oval(nk[0] + 0.006, nk[1] + 0.022, 0.046, 0.02), COLLAR);

    // đầu: mặt nhìn chếch về +x
    fill(oval(hx - 0.135, hy + 0.045, 0.028, 0.034), SKIN); fill(oval(hx + 0.012, hy + 0.012, R * 0.97, R * 0.93), SKIN);
    const X = hx + 0.045, Y = hy + 0.035, eye = (x, w) => {
      if (o.blink || (m.fear < 0.5 && Math.sin(t * 1.9) > 0.97)) { const p = new Path2D(); p.moveTo(x - w, Y); p.quadraticCurveTo(x, Y + 0.022, x + w, Y); parts.push({ p, c: INK, thin: 0.014 }); return; }
      const h = mix(0.036, 0.044, m.fear); if (m.fear > 0.5) fill(oval(x, Y, w * 1.25, h), '#ffffff', false);
      fill(oval(x, Y, w * mix(1, 0.62, m.fear), h * mix(1, 0.62, m.fear)), INK, false); fill(oval(x + 0.007, Y - 0.013, 0.0085, 0.0095), '#ffffff', false);
    };
    eye(X - 0.058, 0.021); eye(X + 0.052, 0.019);
    fill(oval(X - 0.088, Y + 0.045, 0.02, 0.012), BLUSH, false); fill(oval(X + 0.072, Y + 0.045, 0.014, 0.011), BLUSH, false);
    const mouth = new Path2D(); if (m.fear > 0.5) { mouth.ellipse(X, Y + 0.066, 0.019, 0.026, 0, 0, TAU); fill(mouth, '#a8324a', false); } else { mouth.moveTo(X - 0.026, Y + 0.048); mouth.quadraticCurveTo(X, Y + 0.088, X + 0.024, Y + 0.048); mouth.closePath(); fill(mouth, '#c8425a', false); }
    const brow = new Path2D(), up = m.fear * 0.016; brow.moveTo(X - 0.082, Y - 0.052 + up * 0.4); brow.lineTo(X - 0.042, Y - 0.056 - up); brow.moveTo(X + 0.036, Y - 0.056 - up); brow.lineTo(X + 0.072, Y - 0.05 + up * 0.4);

    // mái và tóc hai bên
    const f = new Path2D(), l2 = wind * 0.035 + sway * 0.6;
    f.moveTo(hx - 0.15, hy + 0.1); f.quadraticCurveTo(hx - 0.2, hy - 0.06, hx - 0.12, hy - 0.125); f.quadraticCurveTo(hx - 0.02, hy - 0.2, hx + 0.09, hy - 0.135); f.quadraticCurveTo(hx + 0.17, hy - 0.08, hx + 0.158 + l2, hy + 0.035);
    f.quadraticCurveTo(hx + 0.145, hy - 0.03, hx + 0.115, hy - 0.05); f.quadraticCurveTo(hx + 0.1 + l2 * 0.4, hy - 0.03, hx + 0.07, hy - 0.026); f.quadraticCurveTo(hx + 0.07, hy - 0.05, hx + 0.055, hy - 0.066);
    f.quadraticCurveTo(hx + 0.01, hy - 0.02, hx - 0.06, hy - 0.022); f.quadraticCurveTo(hx - 0.1, hy + 0.0, hx - 0.1 + l2 * 0.3, hy + 0.075); f.quadraticCurveTo(hx - 0.12, hy + 0.115, hx - 0.15, hy + 0.1); f.closePath(); fill(f, HAIR);
    parts.push({ p: (() => { const p = new Path2D(); p.moveTo(hx - 0.095, hy - 0.092); p.quadraticCurveTo(hx - 0.02, hy - 0.145, hx + 0.06, hy - 0.112); return p; })(), c: SHINE, thin: 0.02 }); parts.push({ p: brow, c: INK, thin: 0.012 });
    const cx = hx - 0.115, cy = hy - 0.055, petals = new Path2D(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - 0.4, x = cx + Math.cos(a) * 0.026, y = cy + Math.sin(a) * 0.026; petals.moveTo(x + 0.021, y); petals.arc(x, y, 0.021, 0, TAU); }
    fill(petals, CORAL); fill(oval(cx, cy, 0.014, 0.014), DRESS, false);
    arm(e1, h1);

    g.save(); g.translate(o.x, o.y); g.rotate((o.rot || 0) - Math.PI / 2); const turn = o.turn == null ? 1 : o.turn; g.scale(o.s * (Math.abs(turn) < 0.15 ? 0.15 * (turn < 0 ? -1 : 1) : turn), o.s);
    if (o.alpha != null) g.globalAlpha *= o.alpha; g.lineCap = 'round'; g.lineJoin = 'round';
    const edge = 0.012;
    g.strokeStyle = 'rgba(255,255,255,0.92)'; for (const q of parts) if (q.w || q.line) { g.lineWidth = (q.w || 0) + edge * 2 + 0.022; g.stroke(q.p); }      // viền sáng để thấy trên nền tối
    for (const q of parts) {
      if (q.w) { g.strokeStyle = INK; g.lineWidth = q.w + edge * 2; g.stroke(q.p); g.strokeStyle = q.c; g.lineWidth = q.w; g.stroke(q.p); }
      else if (q.thin) { g.strokeStyle = q.c; g.lineWidth = q.thin; g.stroke(q.p); }
      else { if (q.line) { g.strokeStyle = INK; g.lineWidth = edge * 2; g.stroke(q.p); } g.fillStyle = q.c; g.fill(q.p); }
    }
    g.restore();
  }

  window.Girl = { paint, POSES };
})();
