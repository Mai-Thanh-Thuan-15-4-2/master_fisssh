/* Chim én nhìn từ trên xuống: cánh nhọn vút về sau, đuôi chẻ. Mỗi tư thế cánh là một hình, app.js đổi hình để vỗ cánh. */
(function () {
  'use strict';
  const SPAN = [1, 0.93, 0.82, 0.68, 0.53, 0.40];      // độ xoè cánh nhìn từ trên: 0 = dang hết, 5 = cụp nhất

  function wingPath(g, s, k) {
    const y = (v) => s * (0.045 + (v - 0.045) * k), sw = (1 - k) * 0.10;     // cánh cụp thì chóp kéo thêm về sau
    g.beginPath(); g.moveTo(0.285, s * 0.05);
    g.bezierCurveTo(0.27, y(0.15), 0.235, y(0.22), 0.13, y(0.27));
    g.bezierCurveTo(0.02 - sw, y(0.33), -0.12 - sw, y(0.41), -0.27 - sw, y(0.45));
    g.bezierCurveTo(-0.17 - sw, y(0.36), -0.07 - sw * 0.6, y(0.25), -0.005, y(0.18));
    g.quadraticCurveTo(0.03, y(0.12), 0.0, s * 0.045);
    g.closePath();
  }
  function bodyPath(g) {
    g.beginPath(); g.moveTo(0.5, 0);
    g.quadraticCurveTo(0.465, -0.012, 0.445, -0.038);
    g.bezierCurveTo(0.40, -0.075, 0.33, -0.062, 0.26, -0.072);
    g.bezierCurveTo(0.10, -0.082, -0.04, -0.058, -0.17, -0.026);
    g.lineTo(-0.17, 0.026);
    g.bezierCurveTo(-0.04, 0.058, 0.10, 0.082, 0.26, 0.072);
    g.bezierCurveTo(0.33, 0.062, 0.40, 0.075, 0.445, 0.038);
    g.quadraticCurveTo(0.465, 0.012, 0.5, 0);
    g.closePath();
  }
  function tailPath(g) {
    g.beginPath(); g.moveTo(-0.11, -0.036);
    g.bezierCurveTo(-0.24, -0.075, -0.40, -0.125, -0.70, -0.165);
    g.bezierCurveTo(-0.50, -0.095, -0.37, -0.045, -0.305, 0);
    g.bezierCurveTo(-0.37, 0.045, -0.50, 0.095, -0.70, 0.165);
    g.bezierCurveTo(-0.40, 0.125, -0.24, 0.075, -0.11, 0.036);
    g.closePath();
  }
  const RIM = 'rgba(176,206,255,0.55)';     // viền sáng mảnh để thấy được cả trên nền tối

  function paint(p) {
    const k = SPAN[p];
    return function (g) {
      g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = 0.010;
      let gr = g.createLinearGradient(-0.1, 0, -0.66, 0);
      gr.addColorStop(0, '#1d3270'); gr.addColorStop(1, '#0c1226');
      tailPath(g); g.fillStyle = gr; g.fill(); g.strokeStyle = RIM; g.stroke();
      g.fillStyle = 'rgba(240,246,255,0.85)';
      for (const s of [-1, 1]) for (const q of [[-0.30, 0.050], [-0.37, 0.078], [-0.44, 0.101]]) { g.beginPath(); g.ellipse(q[0], s * q[1], 0.020, 0.008, -s * 0.35, 0, 6.2832); g.fill(); }
      for (const s of [-1, 1]) {
        gr = g.createLinearGradient(0.22, s * 0.05, -0.22, s * 0.45 * k);
        gr.addColorStop(0, '#2c4fa8'); gr.addColorStop(0.42, '#1b2c5c'); gr.addColorStop(1, '#0b1020');
        wingPath(g, s, k); g.fillStyle = gr; g.fill();
        g.save(); wingPath(g, s, k); g.clip();      // các lông cánh
        g.strokeStyle = 'rgba(150,182,240,0.38)'; g.lineWidth = 0.006;
        for (let i = 0; i < 7; i++) { const t = i / 6; g.beginPath(); g.moveTo(0.20 - t * 0.12, s * (0.07 + t * 0.21 * k)); g.lineTo(-0.02 - t * 0.27, s * (0.06 + t * 0.39 * k)); g.stroke(); }
        g.restore();
        wingPath(g, s, k); g.strokeStyle = RIM; g.lineWidth = 0.010; g.stroke();
      }
      gr = g.createLinearGradient(0, -0.08, 0, 0.08);
      gr.addColorStop(0, '#12204c'); gr.addColorStop(0.5, '#4672dc'); gr.addColorStop(1, '#12204c');
      bodyPath(g); g.fillStyle = gr; g.fill(); g.strokeStyle = RIM; g.stroke();
      g.save(); bodyPath(g); g.clip();              // trán màu gạch
      gr = g.createRadialGradient(0.455, 0, 0.005, 0.455, 0, 0.055); gr.addColorStop(0, '#c4552c'); gr.addColorStop(0.7, '#b04a26'); gr.addColorStop(1, '#b04a2600');
      g.fillStyle = gr; g.fillRect(0.36, -0.1, 0.2, 0.2);
      g.restore();
      g.fillStyle = '#0a0d18'; g.beginPath(); g.moveTo(0.507, 0); g.lineTo(0.468, -0.016); g.lineTo(0.468, 0.016); g.closePath(); g.fill();
    };
  }
  function glow() { /* chim không phát sáng */ }
  function shadow(p) {
    return function (g, px) {
      g.filter = `blur(${(0.035 * px).toFixed(2)}px)`; g.fillStyle = '#000';
      bodyPath(g); g.fill(); tailPath(g); g.fill();
      for (const s of [-1, 1]) { wingPath(g, s, SPAN[p]); g.fill(); }
      g.filter = 'none';
    };
  }
  window.Swallow = { POSES: SPAN.length, paint, glow, shadow };
})();
