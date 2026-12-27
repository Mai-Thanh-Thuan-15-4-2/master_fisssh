/* Cá bảy màu (guppy) mini — 12 kiểu màu và hoạ tiết, vẽ bằng Canvas 2D thành texture (neon.js đưa lên WebGL).
 * Đơn vị hình vẽ giống cá neon: chiều dài thân = 1, đầu hướng +x, bụng hướng +y; đuôi quạt lớn ở phía -x.
 */
(function () {
  'use strict';

  const PI = Math.PI;
  const lerp = (a, b, t) => a + (b - a) * t;
  // số ngẫu nhiên cố định theo từng kiểu để hoạ tiết không đổi mỗi lần mở
  function rng(seed) { let s = seed * 7919 + 13; return () => { s = (s * 16807) % 2147483647; return (s % 100000) / 100000; }; }

  // body: lưng, sườn, bụng · tail: gốc, giữa, mép · tp/tc: hoạ tiết đuôi và màu · bp/bc: hoạ tiết thân và màu · iri: ánh kim
  const STYLES = [
    { key: 'cauvong', label: 'Cầu vồng 7 màu', body: ['#5b6f3a', '#ffd34d', '#fff6dc'], tail: ['#ff3b30', '#ffcc00', '#7a3cff'], tp: 'rainbow', tc: ['#ff2d3d', '#ff8a1f', '#ffe135', '#2fd45a', '#19c8f0', '#2f5bff', '#a53cff'], bp: 'rainbow', bc: ['#a53cff', '#2f7bff', '#22c9d8', '#3ed35c', '#ffd93a', '#ff8a2a'], iri: '#7ff6ff' },
    { key: 'dorong', label: 'Đỏ rực', body: ['#7a1a10', '#f2452c', '#ffd2c0'], tail: ['#b80d18', '#ff2a22', '#ff6a3c'], tp: 'plain', tc: [], bp: 'plain', bc: [], iri: '#ffb08a' },
    { key: 'xanhrong', label: 'Xanh da rắn', body: ['#123a55', '#38a9d8', '#d8f4ff'], tail: ['#0b4fae', '#1f9cf5', '#8fe9ff'], tp: 'lace', tc: ['#06224f'], bp: 'snake', bc: ['#07294f'], iri: '#8dfcff' },
    { key: 'dabao', label: 'Vàng da báo', body: ['#7d6420', '#f0c94a', '#fff5d2'], tail: ['#f0a010', '#ffd02e', '#ffe98a'], tp: 'leopard', tc: ['#3a1c05'], bp: 'spots', bc: ['#4a2806'], iri: '#fff2a0' },
    { key: 'luc', label: 'Lục bảo da rắn', body: ['#1c4a2a', '#4cc777', '#e4ffe6'], tail: ['#0c7a45', '#1fd07a', '#c6ff8a'], tp: 'lace', tc: ['#063a22'], bp: 'snake', bc: ['#0a3c22'], iri: '#a8ffcf' },
    { key: 'koi', label: 'Koi đỏ trắng', body: ['#f3e9e4', '#fffaf6', '#ffffff'], tail: ['#ffffff', '#fff1ea', '#ffd9cc'], tp: 'patch', tc: ['#ff3418'], bp: 'patch', bc: ['#ff3a1c'], iri: '#ffffff' },
    { key: 'tuxedo', label: 'Tuxedo đen xanh', body: ['#5d6a72', '#c9d6dc', '#ffffff'], tail: ['#10131f', '#2f6bff', '#a8e6ff'], tp: 'rays', tc: ['#0a0d18'], bp: 'tuxedo', bc: ['#0b0e18'], iri: '#66d4ff' },
    { key: 'mosaic', label: 'Khảm đỏ xanh', body: ['#46525c', '#a9c3cf', '#f4fafc'], tail: ['#1b4fd0', '#ff3a34', '#ff7a5a'], tp: 'mosaic', tc: ['#1440a8', '#7fd8ff'], bp: 'tuxedo', bc: ['#1d2a55'], iri: '#7fd8ff' },
    { key: 'tim', label: 'Tím hoàng gia', body: ['#3c1d66', '#9a5be8', '#f0e2ff'], tail: ['#5a14b8', '#a63cff', '#ff8af0'], tp: 'rays', tc: ['#33086e'], bp: 'plain', bc: [], iri: '#ffb0ff' },
    { key: 'camsoc', label: 'Cam sọc hổ', body: ['#7a3208', '#ff8a24', '#ffe8cc'], tail: ['#f25a00', '#ff9620', '#ffd27a'], tp: 'bands', tc: ['#2a1004'], bp: 'tiger', bc: ['#2a1004'], iri: '#ffe0a0' },
    { key: 'hong', label: 'Hồng chấm bi', body: ['#a83a6c', '#ff9cc4', '#fff0f6'], tail: ['#ff3f8e', '#ff86bb', '#ffd8e8'], tp: 'dots', tc: ['#ffffff', '#c4125e'], bp: 'spots', bc: ['#d01f6c'], iri: '#ffe0f0' },
    { key: 'den', label: 'Đen đốm lửa', body: ['#0c0e14', '#2b303c', '#6a7280'], tail: ['#07080c', '#1b1e28', '#3a4152'], tp: 'dots', tc: ['#ff8a1c', '#ff3a14'], bp: 'spots', bc: ['#ff8a1c'], iri: '#5fb8ff' },
  ];

  // ───────────────────────── Dáng cá ─────────────────────────
  const T = [0, 0.05, 0.14, 0.28, 0.42, 0.58, 0.76, 0.9, 1];
  const TOP = [0.016, 0.052, 0.086, 0.112, 0.122, 0.112, 0.088, 0.070, 0.066];
  const BOT = [0.012, 0.056, 0.104, 0.142, 0.150, 0.122, 0.088, 0.070, 0.066];
  function sample(vs, t) {
    let i = 0; while (i < T.length - 2 && t > T[i + 1]) i++;
    const u = Math.min(1, Math.max(0, (t - T[i]) / (T[i + 1] - T[i]))), n = T.length - 1;
    const p0 = vs[Math.max(0, i - 1)], p1 = vs[i], p2 = vs[i + 1], p3 = vs[Math.min(n, i + 2)];
    return p1 + 0.5 * u * (p2 - p0 + u * (2 * p0 - 5 * p1 + 4 * p2 - p3 + u * (3 * (p1 - p2) + p3 - p0)));
  }
  function bodyPath(g) {
    const N = 40;
    g.beginPath(); g.moveTo(0.506, -0.008);
    for (let i = 0; i <= N; i++) g.lineTo(0.5 - i / N, -sample(TOP, i / N));
    for (let i = N; i >= 0; i--) g.lineTo(0.5 - i / N, sample(BOT, i / N));
    g.closePath();
  }
  // đuôi quạt tam giác, mép sau lượn sóng
  function tailPath(g) {
    g.beginPath(); g.moveTo(-0.45, -0.062);
    g.bezierCurveTo(-0.58, -0.10, -0.78, -0.27, -0.97, -0.365);
    const N = 5, y0 = -0.365, y1 = 0.365;
    for (let i = 0; i < N; i++) {
      const a = lerp(y0, y1, i / N), b = lerp(y0, y1, (i + 1) / N), x = (y) => -1.045 + 0.075 * Math.pow(y / 0.365, 2);
      g.quadraticCurveTo(x((a + b) / 2) - 0.032, (a + b) / 2, x(b), b);
    }
    g.bezierCurveTo(-0.78, 0.27, -0.58, 0.10, -0.45, 0.062);
    g.closePath();
  }
  // vây lưng dài phất về sau
  function dorsalPath(g) {
    g.beginPath(); g.moveTo(0.06, -0.112);
    g.bezierCurveTo(0.02, -0.23, -0.10, -0.31, -0.40, -0.325);
    g.bezierCurveTo(-0.33, -0.27, -0.31, -0.22, -0.34, -0.175);
    g.quadraticCurveTo(-0.24, -0.15, -0.16, -0.094);
    g.closePath();
  }
  function analPath(g) { g.beginPath(); g.moveTo(-0.02, 0.128); g.quadraticCurveTo(-0.08, 0.23, -0.20, 0.265); g.quadraticCurveTo(-0.17, 0.17, -0.17, 0.10); g.closePath(); }
  function pelvicPath(g) { g.beginPath(); g.moveTo(0.13, 0.142); g.quadraticCurveTo(0.08, 0.22, 0.0, 0.245); g.quadraticCurveTo(0.03, 0.18, 0.05, 0.142); g.closePath(); }
  function pectoralPath(g) { g.beginPath(); g.moveTo(0.24, 0.03); g.quadraticCurveTo(0.14, 0.04, 0.07, 0.115); g.quadraticCurveTo(0.16, 0.12, 0.235, 0.065); g.closePath(); }

  // toạ độ cực của đuôi: q ngang quạt (-1..1), r từ gốc (0) ra mép (1)
  const O = { x: -0.30, y: 0 };
  function tp(q, r) { const a = q * 0.50, d = lerp(0.17, 0.76, r); return [O.x - Math.cos(a) * d, O.y + Math.sin(a) * d]; }
  const dot = (g, x, y, rx, ry, rot) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, PI * 2); g.fill(); };

  function tailPattern(g, st, seed) {
    const R = rng(seed), c = st.tc;
    g.lineCap = 'round';
    if (st.tp === 'rainbow') {
      for (let i = c.length - 1; i >= 0; i--) { g.fillStyle = c[i]; g.beginPath(); g.moveTo(O.x, O.y); g.arc(O.x, O.y, lerp(0.17, 0.80, (i + 1) / c.length), PI - 0.75, PI + 0.75); g.closePath(); g.fill(); }
    } else if (st.tp === 'leopard') {
      g.fillStyle = c[0];
      for (let j = 0; j < 6; j++) { const n = 3 + j; for (let i = 0; i < n; i++) { const p = tp(((i + 0.5 + (R() - 0.5) * 0.5) / n) * 2 - 1, 0.14 + j * 0.155 + (R() - 0.5) * 0.05); dot(g, p[0], p[1], 0.017 + 0.013 * R() + j * 0.0015, 0.014 + 0.008 * R(), R() * 3); } }
    } else if (st.tp === 'dots') {
      for (let j = 0; j < 5; j++) { const n = 2 + j; for (let i = 0; i < n; i++) { const p = tp(((i + 0.5) / n) * 2 - 1, 0.18 + j * 0.175); g.fillStyle = c[(i + j) % c.length]; dot(g, p[0], p[1], 0.026, 0.026); } }
    } else if (st.tp === 'mosaic') {
      for (let j = 0; j < 6; j++) { const n = 3 + j; for (let i = 0; i < n; i++) { const p = tp(((i + 0.5 + (R() - 0.5) * 0.4) / n) * 2 - 1, 0.10 + j * 0.16); const s = 0.024 + 0.014 * R(), a = R() * 3; g.fillStyle = c[0]; dot(g, p[0], p[1], s * 1.25, s * 0.85, a); g.fillStyle = c[1]; dot(g, p[0], p[1], s * 0.55, s * 0.36, a); } }
    } else if (st.tp === 'lace') {
      g.strokeStyle = c[0]; g.lineWidth = 0.013;
      for (const sg of [-1, 1]) for (let k = -5; k <= 5; k++) { g.beginPath(); for (let i = 0; i <= 14; i++) { const r = i / 14 * 1.05, p = tp(k / 3.4 + sg * (r - 0.5) * 0.9 + 0.05 * Math.sin(i * 1.7 + k), r); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); } g.stroke(); }
    } else if (st.tp === 'rays') {
      g.fillStyle = c[0];
      for (let k = 0; k < 7; k++) { const q = (k + 0.5) / 7 * 2 - 1, a = tp(q, 0), b = tp(q - 0.075, 0.90), d = tp(q + 0.075, 0.90); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fill(); }
    } else if (st.tp === 'bands') {
      g.strokeStyle = c[0];
      for (let k = 0; k < 4; k++) { g.lineWidth = 0.030 + k * 0.005; g.beginPath(); for (let i = 0; i <= 20; i++) { const q = i / 10 - 1, p = tp(q * 1.1, 0.14 + k * 0.235 + 0.035 * Math.sin(q * 7 + k * 2)); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); } g.stroke(); }
    } else if (st.tp === 'patch') {
      g.fillStyle = c[0];
      for (const a of [[-0.55, 0.62, 0.17, 0.10], [0.45, 0.30, 0.11, 0.075], [0.62, 0.88, 0.12, 0.09], [-0.1, 0.98, 0.09, 0.07]]) { const p = tp(a[0], a[1]); dot(g, p[0], p[1], a[2], a[3], a[0]); }
    }
  }

  function bodyPattern(g, st, seed) {
    const R = rng(seed + 50), c = st.bc;
    g.lineCap = 'round';
    if (st.bp === 'rainbow') {
      const gr = g.createLinearGradient(0.30, 0, -0.5, 0); c.forEach((k, i) => gr.addColorStop(i / (c.length - 1), k));
      g.globalAlpha = 0.85; g.fillStyle = gr; g.fillRect(-0.55, -0.2, 0.82, 0.4); g.globalAlpha = 1;
    } else if (st.bp === 'snake') {
      g.strokeStyle = c[0]; g.lineWidth = 0.017;
      for (let k = 0; k < 11; k++) { const x = 0.22 - k * 0.068; g.beginPath(); for (let i = 0; i <= 10; i++) { const y = -0.13 + i * 0.026, dx = 0.017 * Math.sin(i * 1.5 + k * 1.9); if (i) g.lineTo(x + dx, y); else g.moveTo(x + dx, y); } g.stroke(); }
    } else if (st.bp === 'spots') {
      g.fillStyle = c[0];
      for (let k = 0; k < 15; k++) dot(g, 0.20 - (k % 8) * 0.088 - R() * 0.03, (k < 8 ? -0.055 : 0.035) + (R() - 0.5) * 0.045, 0.015 + 0.009 * R(), 0.013 + 0.007 * R());
    } else if (st.bp === 'tuxedo') {
      const gr = g.createLinearGradient(0.12, 0, 0.0, 0); gr.addColorStop(0, c[0] + '00'); gr.addColorStop(1, c[0]);
      g.fillStyle = gr; g.fillRect(-0.55, -0.2, 0.70, 0.4);
    } else if (st.bp === 'tiger') {
      g.fillStyle = c[0];
      for (let k = 0; k < 7; k++) { const x = 0.20 - k * 0.10; g.beginPath(); g.moveTo(x + 0.026, -0.17); g.quadraticCurveTo(x - 0.012, -0.03, x - 0.02, 0.07); g.quadraticCurveTo(x - 0.035, -0.04, x - 0.022, -0.17); g.closePath(); g.fill(); }
    } else if (st.bp === 'patch') {
      g.fillStyle = c[0]; dot(g, 0.40, -0.05, 0.12, 0.085, 0.3); dot(g, 0.03, -0.07, 0.13, 0.08, -0.1); dot(g, -0.33, 0.0, 0.10, 0.09, 0.2);
    }
  }

  function finFill(g, st, x0, y0, x1, y1) {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, st.tail[0]); gr.addColorStop(0.5, st.tail[1]); gr.addColorStop(1, st.tail[2]);
    return gr;
  }

  function paint(i) {
    const st = STYLES[i];
    return function (g) {
      g.lineJoin = 'round'; g.lineCap = 'round';
      const edge = 'rgba(20,24,40,0.45)';

      // đuôi
      tailPath(g); g.fillStyle = finFill(g, st, -0.46, 0, -1.04, 0); g.fill();
      g.save(); tailPath(g); g.clip();
      tailPattern(g, st, i + 1);
      g.strokeStyle = 'rgba(255,255,255,0.20)'; g.lineWidth = 0.005; g.beginPath();
      for (let k = 0; k <= 14; k++) { const a = tp(k / 7 - 1, 0), b = tp(k / 7 - 1, 1.05); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
      g.stroke();
      g.restore();
      tailPath(g); g.strokeStyle = edge; g.lineWidth = 0.009; g.stroke();

      // vây lưng cùng tông với đuôi
      dorsalPath(g); g.fillStyle = finFill(g, st, 0.02, -0.12, -0.38, -0.31); g.fill();
      g.save(); dorsalPath(g); g.clip();
      g.fillStyle = st.tc[0] || st.tail[2]; g.globalAlpha = st.tc.length ? 0.85 : 0.35;
      if (st.tp === 'rainbow') { st.tc.forEach((k, n) => { g.fillStyle = k; g.fillRect(0.08 - (n + 1) * 0.07, -0.36, 0.071, 0.3); }); }
      else { for (const p of [[-0.05, -0.18], [-0.14, -0.23], [-0.15, -0.14], [-0.24, -0.27], [-0.25, -0.19]]) dot(g, p[0], p[1], 0.021, 0.016, 0.5); }
      g.restore();
      dorsalPath(g); g.strokeStyle = edge; g.lineWidth = 0.007; g.stroke();

      for (const p of [analPath, pelvicPath]) { p(g); g.globalAlpha = 0.72; g.fillStyle = st.tail[1]; g.fill(); g.globalAlpha = 1; g.strokeStyle = edge; g.lineWidth = 0.006; g.stroke(); }

      // thân
      let gr = g.createLinearGradient(0, -0.125, 0, 0.15);
      gr.addColorStop(0, st.body[0]); gr.addColorStop(0.42, st.body[1]); gr.addColorStop(1, st.body[2]);
      bodyPath(g); g.fillStyle = gr; g.fill();
      g.save(); bodyPath(g); g.clip();
      bodyPattern(g, st, i + 1);
      // vệt ánh kim ở sườn, bóng khối ở lưng và bụng
      gr = g.createLinearGradient(0.34, 0, -0.4, 0);
      gr.addColorStop(0, st.iri + '00'); gr.addColorStop(0.35, st.iri + 'aa'); gr.addColorStop(1, st.iri + '00');
      g.fillStyle = gr; dot(g, -0.02, -0.035, 0.36, 0.017, 0.02);
      gr = g.createLinearGradient(0, -0.125, 0, 0.15);
      gr.addColorStop(0, 'rgba(0,0,20,0.34)'); gr.addColorStop(0.28, 'rgba(0,0,20,0)'); gr.addColorStop(0.78, 'rgba(0,0,30,0)'); gr.addColorStop(1, 'rgba(0,0,30,0.22)');
      g.fillStyle = gr; g.fillRect(-0.6, -0.2, 1.2, 0.4);
      g.restore();
      g.beginPath(); g.arc(0.31, 0.01, 0.105, -0.9, 1.0); g.strokeStyle = 'rgba(20,24,40,0.30)'; g.lineWidth = 0.007; g.stroke();
      bodyPath(g); g.strokeStyle = 'rgba(16,20,34,0.60)'; g.lineWidth = 0.008; g.stroke();

      pectoralPath(g); g.fillStyle = 'rgba(255,255,255,0.42)'; g.fill();

      // mắt
      const ex = 0.395, ey = -0.022, er = 0.042;
      g.fillStyle = 'rgba(14,18,28,0.95)'; dot(g, ex, ey, er * 1.16, er * 1.16);
      g.fillStyle = '#f6edc8'; dot(g, ex, ey, er, er);
      g.fillStyle = '#05070c'; dot(g, ex + 0.003, ey, er * 0.62, er * 0.62);
      g.fillStyle = '#ffffff'; dot(g, ex - er * 0.2, ey - er * 0.3, er * 0.22, er * 0.22);
    };
  }

  // lớp ánh sáng nhấp nháy: sườn ánh kim, đuôi sáng rất nhẹ
  function glow(i) {
    const st = STYLES[i];
    return function (g, px) {
      g.globalAlpha = 0.10; g.fillStyle = st.iri; tailPath(g); g.fill();
      g.globalAlpha = 1;
      g.save(); bodyPath(g); g.clip();
      g.filter = `blur(${(0.012 * px).toFixed(2)}px)`;
      g.globalAlpha = 0.42; dot(g, -0.03, -0.038, 0.30, 0.020, 0.02);
      g.filter = 'none';
      g.restore();
    };
  }

  function shadow(g, px) {
    g.filter = `blur(${(0.032 * px).toFixed(2)}px)`;
    g.fillStyle = '#000'; g.globalAlpha = 0.75;
    for (const p of [tailPath, dorsalPath, analPath]) { p(g); g.fill(); }
    g.globalAlpha = 1; bodyPath(g); g.fill();
    g.filter = 'none';
  }

  window.Guppy = { STYLES, paint, glow, shadow };
})();
