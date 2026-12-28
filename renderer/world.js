/* Bản đồ các màn hình trong cùng một cửa sổ. Màn có thể lệch nhau, to nhỏ khác nhau, nên giữa hai màn chỉ có một
   đoạn mép chung đi qua được, gọi là "cửa". Mọi toạ độ tính theo cửa sổ. */
(function () {
  'use strict';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const GAP = 100, MIN = 120;      // thanh tác vụ đặt dọc có thể chen giữa hai màn; cửa hẹp quá thì bỏ

  function create() {
    let rs = [{ x: 0, y: 0, w: 1, h: 1 }], gates = [];
    const has = (r, x, y, p) => x >= r.x - p && x <= r.x + r.w + p && y >= r.y - p && y <= r.y + r.h + p;
    const dist = (r, x, y) => Math.hypot(Math.max(r.x - x, 0, x - r.x - r.w), Math.max(r.y - y, 0, y - r.y - r.h));

    function set(list) {
      rs = list.length ? list : rs; gates = [];
      rs.forEach((a, i) => rs.forEach((b, j) => {
        if (i === j) return;
        const lx = Math.max(a.x, b.x), hx = Math.min(a.x + a.w, b.x + b.w), ly = Math.max(a.y, b.y), hy = Math.min(a.y + a.h, b.y + b.h);
        for (const d of [1, -1]) {
          const ex = d > 0 ? a.x + a.w : a.x, fx = d > 0 ? b.x : b.x + b.w, ey = d > 0 ? a.y + a.h : a.y, fy = d > 0 ? b.y : b.y + b.h;
          if (hy - ly >= MIN && Math.abs(ex - fx) <= GAP) gates.push({ from: i, to: j, axis: 'x', d, a: ex, b: fx, lo: ly, hi: hy });
          else if (hx - lx >= MIN && Math.abs(ey - fy) <= GAP) gates.push({ from: i, to: j, axis: 'y', d, a: ey, b: fy, lo: lx, hi: hx });
        }
      }));
    }
    // màn chứa điểm này, không có thì màn gần nhất
    function at(x, y) { let best = 0, bd = 1e9; for (let i = 0; i < rs.length; i++) { const d = dist(rs[i], x, y); if (d < bd) { bd = d; best = i; } } return best; }
    // cửa đầu tiên trên đường từ màn này sang màn kia
    function first(from, to) {
      const seen = new Set([from]), q = gates.filter((g) => g.from === from).map((g) => [g, g.to]);
      while (q.length) { const [g, i] = q.shift(); if (i === to) return g; if (seen.has(i)) continue; seen.add(i); for (const n of gates) if (n.from === i && !seen.has(n.to)) q.push([g, n.to]); }
      return null;
    }
    const doorway = (x, y) => gates.some((g) => { const u = g.axis === 'x' ? x : y, v = g.axis === 'x' ? y : x; return u >= Math.min(g.a, g.b) - 1 && u <= Math.max(g.a, g.b) + 1 && v >= g.lo && v <= g.hi; });
    const inside = (x, y, p) => rs.some((r) => has(r, x, y, p || 0)) || doorway(x, y);
    // điểm cần nhắm tới ngay lúc này để sang được màn của đích mà không chui qua chỗ trống
    function via(x, y, tx, ty) {
      if (rs.length < 2) return [tx, ty];
      const i = at(x, y), j = at(tx, ty); if (i === j) return [tx, ty];
      const g = first(i, j); if (!g) return [clamp(tx, rs[i].x, rs[i].x + rs[i].w), clamp(ty, rs[i].y, rs[i].y + rs[i].h)];
      const v = g.axis === 'x' ? y : x, pad = Math.min(70, (g.hi - g.lo) / 3), w = clamp(v, g.lo + pad, g.hi - pad), u = Math.abs(w - v) > 45 ? g.a - g.d * 90 : g.b + g.d * 90;      // chưa ngang tầm cửa thì tới trước cửa đã
      return g.axis === 'x' ? [u, w] : [w, u];
    }
    // mép nào của màn i đang mở ở vị trí này: [trái, phải, trên, dưới]
    function open(i, x, y) {
      const o = [false, false, false, false];
      for (const g of gates) if (g.from === i) { const v = g.axis === 'x' ? y : x; if (v > g.lo + 24 && v < g.hi - 24) o[(g.axis === 'x' ? 0 : 2) + (g.d > 0 ? 1 : 0)] = true; }
      return o;
    }
    function clampTo(x, y, p) { if (inside(x, y, p)) return [x, y]; const r = rs[at(x, y)]; return [clamp(x, r.x - p, r.x + r.w + p), clamp(y, r.y - p, r.y + r.h + p)]; }
    return { set, at, via, open, inside, clampTo, get list() { return rs; }, get gates() { return gates; }, region: (x, y) => rs[at(x, y)], from: (i) => gates.filter((g) => g.from === i) };
  }
  window.World = { create };
})();
