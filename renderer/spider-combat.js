/* Spider-Man combat poses; paint uses the same SVG paths as the desktop hero. */
(function () {
  'use strict';
  const D = Math.PI / 180;
  // nghiêng thân, nghiêng đầu | tay trước: bắp, cẳng | tay sau: bắp, cẳng | chân trước: đùi, ống | chân sau: đùi, ống
  const POSES = {
    stand: [0, 0, 16, 40, -18, 6, 8, 2, -10, -8],
    guard: [12, -4, 66, 118, 30, 96, 48, -8, -34, -58],
    palm: [26, -10, 88, 90, -48, -112, 62, 4, -46, -58],
    block: [-6, 2, 112, 158, 52, 74, 40, -6, -36, -50],
    kick: [-30, 14, -36, 20, -76, -40, 98, 94, -6, -12],
    fly: [24, -8, 112, 132, -104, -132, 58, -24, -52, -96],
    tuck: [52, 18, 62, 118, 50, 108, 122, 6, 108, -8],
    cast: [16, -4, 94, 92, 74, 86, 46, -4, -38, -54],
    raise: [-8, -8, 158, 174, 140, 168, 22, -2, -24, -30],
    hang: [6, -10, 172, 178, 64, 96, 44, -34, -14, -46],
    pull: [-24, 8, 56, 112, 40, 104, 58, 16, -30, -34],
    star: [0, 0, 112, 126, -112, -126, 34, 22, -34, -22],
    wind: [-14, 0, 150, 208, 40, 70, 44, -4, -36, -50],
    blade: [28, -14, -58, -78, 60, 104, 66, 0, -52, -66],
    slash: [32, -8, 92, 88, -70, -96, 78, 4, -62, -66],
    hit: [-30, -22, 74, 40, -64, -20, 38, -14, 6, -42],
    limp: [-4, -8, 24, 40, -30, -50, 14, 4, -8, -20],
    kneel: [20, 24, 26, 14, -6, 24, 88, 2, 8, -86],
    offer: [14, 6, 78, 86, -20, 4, 26, -2, -20, -28],
    bow: [46, 22, 30, 12, 24, 8, 4, 0, -5, -5],
  };
  const N = POSES.stand.length;
  const runPose = (ph) => { const s = Math.sin(ph) * 56, c = Math.cos(ph) * 34; return [34, -16, -s * 0.9 + 10, -s * 0.9 + 78, s * 0.9, s * 0.9 + 66, s + 12, s - 28 - Math.max(0, -c), -s + 12, -s - 28 - Math.max(0, c)]; };

  // đầu, cổ, hông | tay trước: khuỷu, bàn | tay sau: khuỷu, bàn | chân trước: gối, bàn | chân sau: gối, bàn
  function solve(p) {
    const go = (o, deg, len) => [o[0] + Math.sin(deg * D) * len, o[1] + Math.cos(deg * D) * len];
    const up = 180 - p[0], B = [0, 0], C = go(B, up, 0.225), H = go(C, up + p[1] * 0.5, 0.135), S = go(B, up, 0.2);
    const e1 = go(S, p[2], 0.165), h1 = go(e1, p[3], 0.175), e2 = go(S, p[4], 0.165), h2 = go(e2, p[5], 0.175);
    const k1 = go(B, p[6], 0.195), f1 = go(k1, p[7], 0.19), k2 = go(B, p[8], 0.195), f2 = go(k2, p[9], 0.19);
    return [H[0] + 0.02, H[1], ...C, ...B, ...e1, ...h1, ...e2, ...h2, ...k1, ...f1, ...k2, ...f2];
  }
  const footOf = (p) => { const j = solve(p); return Math.max(j[15], j[17], j[19], j[21]) + 0.08; };

  function paint(g, o) {
    const j = o.j || solve(POSES[o.pose || 'guard']);
    const headAngle = Math.atan2(j[0] - .02 - j[2], j[3] - j[1]) * .6;
    const gesture = o.shooting || ['cast', 'palm', 'raise', 'star', 'offer'].includes(o.pose) ? 'shoot' : o.pose;
    SpiderArt.paint(g, Object.assign({}, o, { j, headAngle, pose: gesture }));
  }
  window.SpiderCombat = { POSES, N, runPose, solve, footOf, paint };
})();
