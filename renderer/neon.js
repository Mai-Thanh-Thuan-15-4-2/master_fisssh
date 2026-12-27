/* Cá neon (neon tetra) mini — hình cá được vẽ sẵn một lần bằng Canvas 2D thành texture,
 * sau đó cả đàn được vẽ bằng WebGL trong một lượt (mỗi con là một dải lưới uốn theo nhịp quẫy đuôi).
 * Đơn vị hình vẽ: chiều dài thân = 1, đầu hướng +x, bụng hướng +y.
 */
(function () {
  'use strict';

  const PI = Math.PI;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;

  function curve(ts, vs) {
    const n = ts.length - 1;
    return function (t) {
      if (t <= ts[0]) return vs[0];
      if (t >= ts[n]) return vs[n];
      let i = 0; while (t > ts[i + 1]) i++;
      const h = ts[i + 1] - ts[i], u = (t - ts[i]) / h;
      const m0 = i > 0 ? (vs[i + 1] - vs[i - 1]) / (ts[i + 1] - ts[i - 1]) : (vs[1] - vs[0]) / (ts[1] - ts[0]);
      const m1 = i < n - 1 ? (vs[i + 2] - vs[i]) / (ts[i + 2] - ts[i]) : (vs[n] - vs[n - 1]) / (ts[n] - ts[n - 1]);
      const u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * vs[i] + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * vs[i + 1] + (u3 - u2) * h * m1;
    };
  }

  // Vùng toạ độ mà mỗi ô texture bao phủ (có lề cho bóng mờ)
  const REG = { x: -1.16, y: -0.46, w: 1.76, h: 0.92 };   // đủ rộng cho cả đuôi quạt của cá bảy màu

  // ───────────────────────── Dáng cá ─────────────────────────
  const PT = [0, 0.04, 0.12, 0.25, 0.40, 0.55, 0.72, 0.88, 1.0];
  const topF = curve(PT, [0.013, 0.058, 0.102, 0.133, 0.141, 0.129, 0.097, 0.060, 0.046]);
  const botF = curve(PT, [0.015, 0.060, 0.108, 0.148, 0.161, 0.146, 0.105, 0.060, 0.046]);
  const bx = (t) => 0.5 - t;
  const by = (t, v) => (v < 0 ? v * topF(t) : v * botF(t));

  function bodyPath(g) {
    const N = 44;
    g.beginPath();
    g.moveTo(bx(0) + 0.006, 0);
    for (let i = 0; i <= N; i++) g.lineTo(bx(i / N), by(i / N, -1));
    for (let i = N; i >= 0; i--) g.lineTo(bx(i / N), by(i / N, 1));
    g.closePath();
  }
  function tailPath(g) {
    g.beginPath();
    g.moveTo(-0.47, -0.044);
    g.quadraticCurveTo(-0.62, -0.105, -0.80, -0.19);
    g.quadraticCurveTo(-0.705, -0.06, -0.655, 0);
    g.quadraticCurveTo(-0.705, 0.06, -0.80, 0.19);
    g.quadraticCurveTo(-0.62, 0.105, -0.47, 0.044);
    g.closePath();
  }
  function dorsalPath(g) { g.beginPath(); g.moveTo(0.075, -0.132); g.quadraticCurveTo(0.03, -0.25, -0.045, -0.295); g.quadraticCurveTo(-0.07, -0.21, -0.118, -0.116); g.closePath(); }
  function adiposePath(g) { g.beginPath(); g.moveTo(-0.262, -0.082); g.quadraticCurveTo(-0.305, -0.13, -0.338, -0.108); g.quadraticCurveTo(-0.32, -0.085, -0.305, -0.07); g.closePath(); }
  function analPath(g) { g.beginPath(); g.moveTo(-0.065, 0.138); g.quadraticCurveTo(-0.085, 0.23, -0.15, 0.278); g.quadraticCurveTo(-0.24, 0.17, -0.348, 0.068); g.closePath(); }
  function pelvicPath(g) { g.beginPath(); g.moveTo(0.045, 0.150); g.quadraticCurveTo(0.0, 0.22, -0.062, 0.238); g.quadraticCurveTo(-0.03, 0.18, -0.02, 0.148); g.closePath(); }
  function pectoralPath(g) { g.beginPath(); g.moveTo(0.248, 0.052); g.quadraticCurveTo(0.17, 0.10, 0.098, 0.138); g.quadraticCurveTo(0.15, 0.07, 0.226, 0.032); g.closePath(); }

  // Sọc xanh neon: chạy từ mắt tới vây mỡ, thuôn nhỏ dần về sau
  function bluePath(g, k, dy) {
    const t0 = 0.085, t1 = 0.75, N = 26;
    const cy = (t) => lerp(-0.16, -0.46, Math.pow((t - t0) / (t1 - t0), 0.85)) * topF(t) + (dy || 0);
    const hw = (t) => { const q = (t - t0) / (t1 - t0); return (0.030 - 0.020 * q) * Math.pow(Math.min(1, q * 9), 0.5) * Math.pow(Math.min(1, (1 - q) * 7), 0.7) * k; };
    g.beginPath();
    for (let i = 0; i <= N; i++) { const t = lerp(t0, t1, i / N); const x = bx(t), y = cy(t) - hw(t); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    for (let i = N; i >= 0; i--) { const t = lerp(t0, t1, i / N); g.lineTo(bx(t), cy(t) + hw(t)); }
    g.closePath();
  }
  // Sọc đỏ: từ giữa thân tới gốc đuôi
  function redPath(g) {
    const t0 = 0.44, t1 = 1.03, N = 20;
    g.beginPath();
    for (let i = 0; i <= N; i++) { const q = i / N, t = lerp(t0, t1, q); const x = bx(t), y = by(Math.min(t, 1), lerp(0.22, -0.42, Math.pow(q, 0.8))); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    for (let i = N; i >= 0; i--) { const q = i / N, t = lerp(t0, t1, q); g.lineTo(bx(t), by(Math.min(t, 1), lerp(0.30, 0.98, Math.pow(q, 0.6)))); }
    g.closePath();
  }

  function fin(g, path, fill, rays) {
    path(g); g.fillStyle = fill; g.fill();
    if (rays) {
      g.save(); path(g); g.clip();
      g.strokeStyle = 'rgba(255,255,255,0.42)'; g.lineWidth = 0.0045;
      g.beginPath();
      for (const r of rays) { g.moveTo(r[0], r[1]); g.lineTo(r[2], r[3]); }
      g.stroke(); g.restore();
    }
    path(g); g.strokeStyle = 'rgba(96,120,132,0.62)'; g.lineWidth = 0.0055; g.stroke();
  }
  const fan = (x0, y0, x1, y1, x2, y2, n) => { const a = []; for (let i = 0; i < n; i++) { const q = (i + 0.5) / n; a.push([x0, y0, lerp(x1, x2, q), lerp(y1, y2, q)]); } return a; };

  // px: số điểm ảnh cho 1 đơn vị (để tính độ nhoè)
  function paintFish(g, px) {
    g.lineJoin = 'round'; g.lineCap = 'round';
    const clearFin = 'rgba(226,240,243,0.36)';

    // vây đuôi: trong, gốc ửng đỏ
    let gr = g.createLinearGradient(-0.47, 0, -0.80, 0);
    gr.addColorStop(0, 'rgba(236,60,52,0.62)'); gr.addColorStop(0.32, 'rgba(226,238,242,0.38)'); gr.addColorStop(1, 'rgba(226,238,242,0.26)');
    fin(g, tailPath, gr, fan(-0.44, 0, -0.80, -0.19, -0.80, 0.19, 11));
    fin(g, dorsalPath, clearFin, fan(-0.03, -0.10, 0.04, -0.25, -0.10, -0.25, 6));
    fin(g, adiposePath, 'rgba(226,240,243,0.45)');
    fin(g, analPath, clearFin, fan(-0.14, 0.09, -0.07, 0.27, -0.36, 0.27, 9));
    g.beginPath(); g.moveTo(-0.068, 0.140); g.quadraticCurveTo(-0.085, 0.225, -0.146, 0.272);
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 0.009; g.stroke();          // mép trắng sữa của vây hậu môn
    fin(g, pelvicPath, clearFin);

    // thân: lưng xanh ô-liu, bụng bạc
    gr = g.createLinearGradient(0, -0.142, 0, 0.162);
    gr.addColorStop(0, '#46542f'); gr.addColorStop(0.20, '#7c8d63'); gr.addColorStop(0.40, '#c7d4ca');
    gr.addColorStop(0.58, '#eef4f2'); gr.addColorStop(0.86, '#ffffff'); gr.addColorStop(1, '#d9e4e7');
    bodyPath(g); g.fillStyle = gr; g.fill();

    g.save(); bodyPath(g); g.clip();
    // sọc đỏ
    g.filter = `blur(${(0.007 * px).toFixed(2)}px)`;
    gr = g.createLinearGradient(0.07, 0, -0.52, 0);
    gr.addColorStop(0, 'rgba(232,24,44,0)'); gr.addColorStop(0.16, 'rgba(232,24,44,0.95)'); gr.addColorStop(1, '#ff3d2c');
    redPath(g); g.fillStyle = gr; g.fill();
    // bóng tối dưới sọc xanh
    bluePath(g, 1.35, 0.012); g.fillStyle = 'rgba(18,40,58,0.55)'; g.fill();
    g.filter = 'none';
    // sọc xanh neon
    gr = g.createLinearGradient(0.42, 0, -0.25, 0);
    gr.addColorStop(0, '#22f2d6'); gr.addColorStop(0.35, '#10c6ff'); gr.addColorStop(0.72, '#2a82ff'); gr.addColorStop(1, '#5a52ff');
    bluePath(g, 1); g.fillStyle = gr; g.fill();
    bluePath(g, 0.42, -0.004); g.fillStyle = 'rgba(214,255,255,0.88)'; g.fill();
    // nắp mang + ánh bạc ở má
    g.beginPath(); g.arc(0.345, 0.02, 0.125, -0.95, 1.05);
    g.strokeStyle = 'rgba(70,92,96,0.40)'; g.lineWidth = 0.006; g.stroke();
    // khối: lưng tối, bụng hơi tối
    gr = g.createLinearGradient(0, -0.135, 0, 0.15);
    gr.addColorStop(0, 'rgba(20,30,10,0.42)'); gr.addColorStop(0.22, 'rgba(20,30,10,0)');
    gr.addColorStop(0.8, 'rgba(30,50,70,0)'); gr.addColorStop(1, 'rgba(30,50,70,0.22)');
    g.fillStyle = gr; g.fillRect(-0.6, -0.2, 1.2, 0.4);
    g.restore();

    bodyPath(g); g.strokeStyle = 'rgba(34,46,34,0.66)'; g.lineWidth = 0.0065; g.stroke();

    // miệng
    g.beginPath(); g.moveTo(0.503, 0.004); g.lineTo(0.474, 0.022);
    g.strokeStyle = 'rgba(40,40,36,0.75)'; g.lineWidth = 0.006; g.stroke();

    // mắt to, mống mắt bạc ánh xanh
    const ex = 0.398, ey = -0.012, er = 0.046;
    g.beginPath(); g.arc(ex, ey, er * 1.10, 0, PI * 2); g.fillStyle = 'rgba(22,34,36,0.92)'; g.fill();
    gr = g.createLinearGradient(0, ey - er, 0, ey + er);
    gr.addColorStop(0, '#2fe6ff'); gr.addColorStop(0.45, '#c9eef2'); gr.addColorStop(1, '#f4f8f8');
    g.beginPath(); g.arc(ex, ey, er, 0, PI * 2); g.fillStyle = gr; g.fill();
    g.beginPath(); g.arc(ex + 0.004, ey, er * 0.56, 0, PI * 2); g.fillStyle = '#05080a'; g.fill();
    g.beginPath(); g.arc(ex - er * 0.18, ey - er * 0.28, er * 0.20, 0, PI * 2); g.fillStyle = 'rgba(255,255,255,0.95)'; g.fill();

    fin(g, pectoralPath, 'rgba(236,246,247,0.40)');
  }

  // Lớp phát sáng của sọc neon (cộng thêm ánh sáng, nhấp nháy theo từng con)
  function paintGlow(g, px) {
    g.save(); bodyPath(g); g.clip();
    const gr = g.createLinearGradient(0.42, 0, -0.25, 0);
    gr.addColorStop(0, '#30ffe0'); gr.addColorStop(0.4, '#30d4ff'); gr.addColorStop(1, '#6a7cff');
    g.filter = `blur(${(0.016 * px).toFixed(2)}px)`;
    bluePath(g, 1.5); g.fillStyle = gr; g.fill();
    g.filter = 'none';
    bluePath(g, 0.8); g.fillStyle = gr; g.fill();
    g.restore();
  }

  function paintShadow(g, px) {
    g.filter = `blur(${(0.032 * px).toFixed(2)}px)`;
    g.fillStyle = '#000';
    for (const p of [tailPath, dorsalPath, analPath, pelvicPath]) { g.globalAlpha = 0.45; p(g); g.fill(); }
    g.globalAlpha = 1; bodyPath(g); g.fill();
    g.filter = 'none';
  }

  // ───────────────────────── WebGL ─────────────────────────
  const TOP_FIRST = 1 + Guppy.STYLES.length;      // từ số này trở đi là cá vây dài
  const BIRD_FIRST = TOP_FIRST + LongFin.STYLES.length;      // rồi tới các tư thế cánh của chim én
  const VS = `#version 300 es
in vec2 aUV;
in vec4 iA;   // x, y (px), chiều dài thân (px), hướng mặt (-1..1)
in vec4 iB;   // độ chúc/ngóc, pha quẫy đuôi, biên độ, độ sáng sọc neon
in vec4 iC;   // độ sáng thân, độ trong, kiểu cá (0 = neon, rồi cá bảy màu, rồi cá vây dài), độ cong thân khi rẽ
uniform vec2 uRes;
uniform vec2 uOff;
out vec2 vUV; out float vGlow; out vec2 vBA; flat out float vLayer; flat out float vHalo;
void main() {
  vec2 l = vec2(${REG.x}, ${REG.y}) + aUV * vec2(${REG.w}, ${REG.h});
  float t = clamp(0.5 - l.x, 0.0, 1.6);
  bool top = iC.z >= ${TOP_FIRST}.0 - 0.5;    // cá vây dài: nhìn từ trên xuống
  bool bird = iC.z >= ${BIRD_FIRST}.0 - 0.5;
  if (bird) l.y += iC.w * 0.45 * t * t;
  else if (top) {
    l.y *= 1.0 + 0.10 * sin(iB.y * 0.45) * smoothstep(0.35, 0.05, l.x) * smoothstep(-0.55, -0.1, l.x);   // vây ngực khép mở nhẹ
    l.y += iC.w * t * t + iB.z * t * t * sin(iB.y - 4.0 * t);
  } else l.y += iB.z * t * t * sin(iB.y - 3.2 * t);
  vHalo = top ? 1.0 : 0.0;
  float c = cos(iB.x), s = sin(iB.x);
  vec2 p = vec2(iA.x + iA.w * iA.z * (l.x * c - l.y * s), iA.y + iA.z * (l.x * s + l.y * c)) + uOff;
  gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
  vUV = aUV; vGlow = iB.w; vBA = iC.xy; vLayer = iC.z * 3.0;
}`;
  const FS = `#version 300 es
precision mediump float;
precision mediump sampler2DArray;
in vec2 vUV; in float vGlow; in vec2 vBA; flat in float vLayer; flat in float vHalo;
uniform sampler2DArray uAtlas;
uniform float uPass;
out vec4 o;
void main() {
  if (uPass < 0.5) {   // bóng đổ
    float a = texture(uAtlas, vec3(vUV, vLayer + 2.0)).a * 0.26 * vBA.y;
    o = vec4(vec3(0.0, 0.03, 0.08) * a, a);
    return;
  }
  vec4 c = texture(uAtlas, vec3(vUV, vLayer));
  vec4 g = texture(uAtlas, vec3(vUV, vLayer + 1.0));
  c.rgb *= vBA.x;
  if (vHalo > 0.5) c += g * clamp(vGlow, 0.0, 1.2) * 0.62 * (1.0 - c.a) + vec4(g.rgb * vGlow * 0.10 * c.a, 0.0);   // quầng sáng toả ra ngoài thân
  else c.rgb += g.rgb * vGlow * c.a;
  o = c * vBA.y;
}`;

  const COLS = 20, STRIDE = 12;
  // mỗi kiểu cá góp 3 lớp texture: hình cá, lớp phát sáng, bóng đổ
  const KINDS = [[paintFish, paintGlow, paintShadow]].concat(Guppy.STYLES.map((_, i) => [Guppy.paint(i), Guppy.glow(i), Guppy.shadow]), LongFin.STYLES.map((_, i) => [LongFin.paint(i), LongFin.glow(i), LongFin.shadow]), Array.from({ length: Swallow.POSES }, (_, p) => [Swallow.paint(p), Swallow.glow, Swallow.shadow(p)]));

  function createRenderer(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) throw new Error('Máy không hỗ trợ WebGL2');
    const mk = (type, src) => {
      const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      return sh;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const uRes = gl.getUniformLocation(prog, 'uRes'), uOff = gl.getUniformLocation(prog, 'uOff'), uPass = gl.getUniformLocation(prog, 'uPass');
    gl.uniform1i(gl.getUniformLocation(prog, 'uAtlas'), 0);

    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const mesh = new Float32Array(COLS * 4);
    for (let i = 0; i < COLS; i++) { const u = i / (COLS - 1); mesh.set([u, 0, u, 1], i * 4); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
    let loc = gl.getAttribLocation(prog, 'aUV'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    let cap = 64;
    const ibuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); gl.bufferData(gl.ARRAY_BUFFER, cap * STRIDE * 4, gl.DYNAMIC_DRAW);
    const inst = (name, size, off) => {
      const l = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, size, gl.FLOAT, false, STRIDE * 4, off * 4); gl.vertexAttribDivisor(l, 1);
    };
    inst('iA', 4, 0); inst('iB', 4, 4); inst('iC', 4, 8);

    const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); const TA = gl.TEXTURE_2D_ARRAY; gl.bindTexture(TA, tex);
    gl.texParameteri(TA, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(TA, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(TA, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(TA, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    let baked = 0, lost = false;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });

    // maxL: chiều dài thân lớn nhất sẽ hiển thị (px thật) — texture dựng nét gấp đôi
    function bake(maxL) {
      if (Math.abs(maxL - baked) < 0.5) return;
      baked = maxL;
      const px = clamp(maxL * 2, 60, 420);
      const w = Math.ceil(REG.w * px), h = Math.ceil(REG.h * px);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true });
      gl.bindTexture(TA, tex);
      gl.texImage3D(TA, 0, gl.RGBA, w, h, KINDS.length * 3, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      KINDS.forEach((set, v) => set.forEach((paint, k) => {
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
        g.save();
        g.setTransform(px, 0, 0, px, -REG.x * px, -REG.y * px);
        paint(g, px);
        g.restore();
        gl.texSubImage3D(TA, 0, 0, 0, v * 3 + k, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, c);
      }));
      gl.generateMipmap(TA);
    }

    // data: mỗi con STRIDE số thực; shadow: [dx, dy] px thật
    function draw(data, n, shadow) {
      if (lost) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (!n) return;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, ibuf);
      if (n > cap) { cap = n * 2; gl.bufferData(gl.ARRAY_BUFFER, cap * STRIDE * 4, gl.DYNAMIC_DRAW); }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * STRIDE);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uPass, 0); gl.uniform2f(uOff, shadow[0], shadow[1]);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, COLS * 2, n);
      gl.uniform1f(uPass, 1); gl.uniform2f(uOff, 0, 0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, COLS * 2, n);
    }

    return { bake, draw, STRIDE, TOP_FIRST, BIRD_FIRST };
  }

  // Ảnh biểu tượng: ba chú cá neon
  function renderIcon(size) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d');
    const one = (cx, cy, L, rot, alpha) => {
      const put = (paint, op, a, dx, dy) => {
        g.save();
        g.globalAlpha = a; g.globalCompositeOperation = op;
        g.translate(cx + dx, cy + dy); g.rotate(rot); g.scale(L, L);
        paint(g, L);
        g.restore();
      };
      put(paintShadow, 'source-over', 0.30 * alpha, size * 0.01, size * 0.022);
      put(paintFish, 'source-over', alpha, 0, 0);
      put(paintGlow, 'lighter', 0.55 * alpha, 0, 0);
    };
    one(size * 0.60, size * 0.24, size * 0.44, -0.10, 0.92);
    one(size * 0.50, size * 0.80, size * 0.50, 0.06, 0.96);
    one(size * 0.57, size * 0.52, size * 0.68, -0.04, 1);
    return c;
  }

  window.Neon = { createRenderer, renderIcon, paintFish, paintGlow };
})();
