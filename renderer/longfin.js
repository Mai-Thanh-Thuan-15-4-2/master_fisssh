/* Cá vây dài nhìn từ trên xuống: các màu dạ quang và gold.
 * Đơn vị: chiều dài thân = 1, đầu hướng +x, đuôi hướng -x, hai bên thân là ±y. neon.js đưa lên WebGL.
 */
(function () {
  'use strict';

  const PI = Math.PI;
  // body: sống lưng, thân, mép · head: mảng sáng trên đầu · net: viền vảy · fin: gốc, giữa, chóp vây · halo: quầng sáng
  const STYLES = [
    { key: 'xanh', label: 'Dạ quang xanh lá', glow: true, body: ['#8dff5a', '#35f53c', '#0fae2c'], head: '#fff02e', net: '#0a9c55', fin: ['#22e64a', '#2ff07a', '#a6ffb4'], halo: '#3cff4e' },
    { key: 'chanh', label: 'Dạ quang vàng chanh', glow: true, body: ['#fbff8a', '#e6ff1f', '#a3c400'], head: '#ffc61a', net: '#93b400', fin: ['#dcff20', '#ecff5c', '#fbffc0'], halo: '#eaff2e' },
    { key: 'cam', label: 'Dạ quang cam', glow: true, body: ['#ffc07a', '#ff7a14', '#d64400'], head: '#ffe23a', net: '#c84a00', fin: ['#ff7a1c', '#ff9c45', '#ffdcae'], halo: '#ff8a26' },
    { key: 'hong', label: 'Dạ quang hồng', glow: true, body: ['#ffa8dc', '#ff3aa8', '#c80f74'], head: '#ffd84a', net: '#c01272', fin: ['#ff45ae', '#ff78c6', '#ffd0ec'], halo: '#ff4fb4' },
    { key: 'lam', label: 'Dạ quang xanh dương', glow: true, body: ['#8df4ff', '#1fc4ff', '#0a6fe0'], head: '#c8ff5a', net: '#0a68cc', fin: ['#22b8ff', '#58d4ff', '#c8f4ff'], halo: '#2ecbff' },
    { key: 'tim', label: 'Dạ quang tím', glow: true, body: ['#dcb0ff', '#a94dff', '#6a18d0'], head: '#ff9ae0', net: '#6614c4', fin: ['#a850ff', '#c586ff', '#ead4ff'], halo: '#b45cff' },
    { key: 'gold', label: 'Gold toàn thân', glow: false, body: ['#fff0a0', '#ffc421', '#c47a00'], head: '#fff6c8', net: '#b06a00', fin: ['#ffb81c', '#ffd45c', '#fff0b8'], halo: '#ffcf4a' },
  ];

  // nửa bề rộng thân theo t (0 = mõm, 1 = gốc đuôi)
  const T = [0, 0.03, 0.10, 0.22, 0.36, 0.52, 0.70, 0.86, 1];
  const HW = [0.022, 0.060, 0.094, 0.112, 0.112, 0.096, 0.068, 0.044, 0.032];
  function half(t) {
    let i = 0; while (i < T.length - 2 && t > T[i + 1]) i++;
    const u = Math.min(1, Math.max(0, (t - T[i]) / (T[i + 1] - T[i]))), n = T.length - 1;
    const a = HW[Math.max(0, i - 1)], b = HW[i], c = HW[i + 1], d = HW[Math.min(n, i + 2)];
    return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
  }
  function bodyPath(g, open) {      // open: chỉ vẽ hai mép, không kẻ vạch ngang ở gốc đuôi
    const N = 44;
    if (open) {
      g.beginPath();
      for (let i = N; i >= 0; i--) g.lineTo(0.5 - i / N * 0.96, -half(i / N));
      g.quadraticCurveTo(0.512, 0, 0.5, half(0));
      for (let i = 0; i <= N; i++) g.lineTo(0.5 - i / N * 0.96, half(i / N));
      return;
    }
    g.beginPath(); g.moveTo(0.508, 0);
    for (let i = 0; i <= N; i++) g.lineTo(0.5 - i / N * 0.96, -half(i / N));
    for (let i = N; i >= 0; i--) g.lineTo(0.5 - i / N * 0.96, half(i / N));
    g.closePath();
  }
  // vây ngực xoè như quạt lớn, chóp kéo thành tua dài về sau; s = ±1 là hai bên
  function pectoralPath(g, s) {
    g.beginPath(); g.moveTo(0.27, s * 0.09);
    g.bezierCurveTo(0.25, s * 0.25, 0.13, s * 0.42, -0.20, s * 0.445);
    g.quadraticCurveTo(-0.10, s * 0.405, -0.075, s * 0.365);
    g.quadraticCurveTo(-0.16, s * 0.355, -0.245, s * 0.325);
    g.quadraticCurveTo(-0.13, s * 0.295, -0.085, s * 0.250);
    g.quadraticCurveTo(-0.15, s * 0.225, -0.20, s * 0.185);
    g.quadraticCurveTo(-0.03, s * 0.165, 0.15, s * 0.09);
    g.closePath();
  }
  function pelvicPath(g, s) {
    g.beginPath(); g.moveTo(-0.02, s * 0.085);
    g.bezierCurveTo(-0.12, s * 0.17, -0.32, s * 0.245, -0.66, s * 0.300);
    g.bezierCurveTo(-0.50, s * 0.225, -0.42, s * 0.175, -0.37, s * 0.125);
    g.quadraticCurveTo(-0.26, s * 0.095, -0.17, s * 0.055);
    g.closePath();
  }
  // đuôi chẻ đôi, hai dải dài lượn sóng, chóp mảnh như sợi
  function tailPath(g) {
    g.beginPath(); g.moveTo(-0.42, -0.034);
    g.bezierCurveTo(-0.54, -0.095, -0.66, -0.165, -0.82, -0.150);
    g.bezierCurveTo(-0.95, -0.138, -1.02, -0.185, -1.15, -0.235);
    g.bezierCurveTo(-1.05, -0.150, -0.97, -0.075, -0.84, -0.072);
    g.quadraticCurveTo(-0.71, -0.066, -0.625, 0.002);
    g.quadraticCurveTo(-0.70, 0.058, -0.80, 0.078);
    g.bezierCurveTo(-0.93, 0.100, -0.98, 0.205, -1.10, 0.300);
    g.bezierCurveTo(-0.93, 0.245, -0.86, 0.180, -0.75, 0.168);
    g.bezierCurveTo(-0.60, 0.150, -0.52, 0.085, -0.42, 0.034);
    g.closePath();
  }
  // vây lưng nhìn từ trên: dải mảnh dọc sống lưng rồi phất ra sau
  function dorsalPath(g) {
    g.beginPath(); g.moveTo(0.06, -0.004);
    g.bezierCurveTo(-0.08, -0.045, -0.30, -0.040, -0.74, -0.030);
    g.bezierCurveTo(-0.46, 0.004, -0.26, 0.012, -0.12, 0.012);
    g.closePath();
  }

  const dot = (g, x, y, rx, ry, rot) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, PI * 2); g.fill(); };
  function finFill(g, st, x0, y0, x1, y1) {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, st.fin[0] + 'f2'); gr.addColorStop(0.6, st.fin[1] + 'dc'); gr.addColorStop(1, st.fin[1] + 'b4');
    return gr;
  }
  // tia vây toả từ gốc (x, y) tới dãy điểm chóp
  function rays(g, st, path, x, y, tips) {
    g.save(); path(); g.clip();
    g.lineWidth = 0.007;
    tips.forEach((p, i) => {
      g.strokeStyle = i & 1 ? st.fin[2] + '90' : st.body[2] + 'b0';
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + p[0]) / 2 + 0.02, (y + p[1]) / 2 + (p[1] - y) * 0.10, p[0], p[1]); g.stroke();
    });
    g.restore();
    path(); g.strokeStyle = st.body[2] + 'c0'; g.lineWidth = 0.007; g.stroke();
  }

  function paint(i) {
    const st = STYLES[i];
    return function (g) {
      g.lineJoin = 'round'; g.lineCap = 'round';
      const lerp = (a, b, t) => a + (b - a) * t, fan = (n, x0, y0, x1, y1) => Array.from({ length: n }, (_, k) => [lerp(x0, x1, k / (n - 1)), lerp(y0, y1, k / (n - 1))]);

      tailPath(g); g.fillStyle = finFill(g, st, -0.42, 0, -1.10, 0); g.fill();
      rays(g, st, () => tailPath(g), -0.40, 0, fan(6, -1.12, -0.25, -0.80, -0.05).concat(fan(6, -0.80, 0.06, -1.08, 0.30)));
      for (const s of [-1, 1]) {
        pelvicPath(g, s); g.fillStyle = finFill(g, st, -0.05, s * 0.08, -0.42, s * 0.28); g.fill();
        rays(g, st, () => pelvicPath(g, s), -0.03, s * 0.07, fan(6, -0.66, s * 0.30, -0.36, s * 0.11));
        pectoralPath(g, s); g.fillStyle = finFill(g, st, 0.24, s * 0.09, -0.06, s * 0.40); g.fill();
        rays(g, st, () => pectoralPath(g, s), 0.255, s * 0.085, fan(10, -0.16, s * 0.49, -0.24, s * 0.16));
      }

      // thân: sáng ở sống lưng, đậm dần ra hai mép
      let gr = g.createLinearGradient(0, -0.115, 0, 0.115);
      gr.addColorStop(0, st.body[2]); gr.addColorStop(0.24, st.body[1]); gr.addColorStop(0.5, st.body[0]); gr.addColorStop(0.76, st.body[1]); gr.addColorStop(1, st.body[2]);
      bodyPath(g); g.fillStyle = gr; g.fill();
      g.save(); bodyPath(g); g.clip();
      // lưới vảy
      g.strokeStyle = st.net + (st.glow ? '80' : 'a0'); g.lineWidth = 0.0065;
      for (let c = 0; c < 17; c++) for (let r = -3; r <= 3; r++) {
        const x = 0.245 - c * 0.042, y = (r + (c & 1 ? 0.5 : 0)) * 0.040;
        g.beginPath(); g.arc(x, y, 0.024, PI * 0.62, PI * 1.38); g.stroke();
      }
      // mảng sáng trên đầu
      gr = g.createRadialGradient(0.345, 0, 0.01, 0.345, 0, 0.17);
      gr.addColorStop(0, st.head); gr.addColorStop(0.55, st.head + 'd8'); gr.addColorStop(1, st.head + '00');
      g.fillStyle = gr; g.fillRect(0.12, -0.2, 0.42, 0.4);
      if (!st.glow) {     // gold: ánh kim chạy dọc sống lưng
        gr = g.createLinearGradient(0.36, 0, -0.42, 0);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; dot(g, -0.02, -0.022, 0.38, 0.014, 0);
      }
      g.restore();
      dorsalPath(g); g.fillStyle = st.fin[1] + 'd0'; g.fill(); g.strokeStyle = st.body[2] + 'd0'; g.lineWidth = 0.007; g.stroke();
      bodyPath(g, true); g.strokeStyle = st.body[2]; g.lineWidth = 0.008; g.stroke();
      // hai mắt ở hai bên đầu
      for (const s of [-1, 1]) {
        g.fillStyle = '#e8fff4'; dot(g, 0.402, s * 0.080, 0.030, 0.020, s * -0.35);
        g.fillStyle = '#071018'; dot(g, 0.404, s * 0.083, 0.020, 0.014, s * -0.35);
      }
    };
  }

  // quầng sáng toả ra ngoài thân (neon.js vẽ phía sau cá)
  function glow(i) {
    const st = STYLES[i];
    return function (g, px) {
      const k = st.glow ? 1 : 0.45;
      g.fillStyle = st.halo;
      g.filter = `blur(${(0.045 * px).toFixed(2)}px)`;
      g.globalAlpha = 0.85 * k; bodyPath(g); g.fill();
      g.globalAlpha = 0.42 * k; tailPath(g); g.fill();
      for (const s of [-1, 1]) { pectoralPath(g, s); g.fill(); }
      g.filter = 'none';
    };
  }
  function shadow(g, px) {
    g.filter = `blur(${(0.035 * px).toFixed(2)}px)`;
    g.fillStyle = '#000'; g.globalAlpha = 0.5;
    tailPath(g); g.fill();
    for (const s of [-1, 1]) { pectoralPath(g, s); g.fill(); pelvicPath(g, s); g.fill(); }
    g.globalAlpha = 1; bodyPath(g); g.fill();
    g.filter = 'none';
  }

  window.LongFin = { STYLES, paint, glow, shadow };
})();
