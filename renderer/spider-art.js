/* Shared SVG geometry: exported assets and the live articulated Canvas character. */
(function () {
  'use strict';
  const C = { ink: '#171c30', red: '#ed263a', redDark: '#ad132c', redLight: '#ff6972', blue: '#087db8', blueDark: '#064d83', white: '#faffff', lens: '#c6e5ec' };
  const pathCache = new Map();
  const mask = 'M-169-73C-159-149-97-198-14-201C83-211 161-151 174-64C190 39 145 137 48 167C-49 195-143 134-166 45C-177 8-178-34-169-73Z';
  const capsule = 'M-39 1Q-52 10-47 40L-40 83Q-35 107 0 108Q35 107 40 83L47 40Q52 10 39 1Q0-13-39 1Z';
  const hand = 'M-24-7C-35-20-50-23-54-13C-59-3-42 6-38 17L-36 41C-34 57-22 65-5 62L17 59C33 56 37 45 32 31L25 5C21-8 10-15-1-10L-24-7Z';
  const webHand = 'M-25 7L-39-25C-43-35-54-31-51-19L-41 21L-30 45C-23 57-8 60 6 54L24 45L52 33C63 28 60 16 48 18L28 24L28-35C28-49 15-50 14-36L11-4L0-13C-7-20-16-15-13-5L-8 13L-17-1C-23-10-31-3-25 7Z';
  const boot = 'M-35-15L36-15L37 27Q44 37 67 44C83 49 89 68 74 75L-11 80Q-40 78-43 57Z';
  const emblem = 'M-7-21Q0-29 7-21L11-10Q23 2 11 17L5 27L-5 27L-11 17Q-23 2-11-10ZM-8-12L-26-24L-30-43M8-12L26-24L30-43M-13-3L-35-12L-46-29M13-3L35-12L46-29M-13 7L-36 17L-40 37M13 7L36 17L40 37M-8 16L-25 35L-22 52M8 16L25 35L22 52';
  const torso = 'M-91-8Q-122 15-101 65L-69 173L-70 215Q0 245 70 215L69 173L101 65Q122 15 91-8Q0-31-91-8Z';
  const chest = 'M-75-12Q0-29 75-12L66 49L40 98L40 171L64 216Q0 239-64 216L-40 171L-40 98L-66 49Z';
  const torsoWeb = 'M0-12L0 223M-54 2L-31 57L-22 111L-21 171L-30 225M54 2L31 57L22 111L21 171L30 225M-69 30Q0 62 69 30M-51 73Q0 99 51 73M-40 118Q0 140 40 118M-40 161Q0 183 40 161M-52 199Q0 219 52 199';
  const maskWeb = 'M-14-201Q-6-84 0 72L48 167M-145-127Q-81-40 0 72L-74 158M95-178Q72-52 0 72L152 93M-172-23Q-86 8 0 72L174-26M-81-186Q-53-140 3-139Q66-141 123-124M-153-106Q-101-71-61-82Q-15-48 33-75Q94-57 164-94M-173-14Q-132 9-105-11M87-12Q123 8 178-14M-152 77Q-112 69-95 97Q-53 96-32 122Q6 112 24 136Q67 121 88 130Q119 100 152 93';

  function scene(j, options) {
    const o = options || {}, groups = [], P = (i) => [j[i] * 1000, j[i + 1] * 1000];
    const H = P(0), N = P(2), B = P(4);
    const shape = (d, fill, stroke, width, rim, opacity) => ({ d, fill: fill || 'none', stroke: stroke || 'none', width: width || 0, rim: !!rim, opacity: opacity == null ? 1 : opacity });
    function group(matrix, shapes) { groups.push({ matrix, shapes }); }
    function axis(a, b, sx, sy) {
      const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy) || 1;
      return [dy / length * sx, -dx / length * sx, dx / length * sy, dy / length * sy, a[0], a[1]];
    }
    function limb(a, b, width, color, glove) {
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const shapes = [shape(capsule, color, C.ink, 10, true), shape('M-24 17Q-35 41-22 75', 'none', '#ffffff', 7, false, .22)];
      if (glove) shapes.push(shape('M-43 43Q0 53 43 43L40 83Q35 107 0 108Q-35 107-40 83Z', C.red, C.ink, 5), shape('M0 49L0 103M-41 63Q0 77 41 63M-39 85Q0 97 39 85', 'none', C.ink, 3.5, false, .75));
      group(axis(a, b, width / 100, length / 100), shapes);
    }
    function arm(i, rear) {
      const E = P(i), F = P(i + 2), shoulder = [N[0] + (E[0] < N[0] ? -53 : 53), N[1] + 24];
      limb(shoulder, E, 92, rear ? C.blueDark : C.blue);
      limb(E, F, 83, rear ? C.redDark : C.red, true);
      const gesture = o.pose === 'reach' || o.pose === 'star' || o.pose === 'wall' || o.pose === 'shoot';
      group(axis(F, [F[0] + F[0] - E[0], F[1] + F[1] - E[1]], .92, .92), [shape(gesture ? webHand : hand, rear ? C.redDark : C.red, C.ink, 8, true), shape('M-25 21Q0 10 25 21M-29 37Q0 27 28 37M-10 2L-7 54M11 5L13 49', 'none', C.ink, 3, false, .75)]);
    }
    function leg(i, rear) {
      const K = P(i), F = P(i + 2), hip = [B[0] + (K[0] < B[0] ? -38 : 38), B[1] - 8];
      limb(hip, K, 117, rear ? C.blueDark : C.blue);
      limb(K, F, 92, rear ? C.blueDark : C.blue, true);
      group(axis(F, [F[0] + F[0] - K[0], F[1] + F[1] - K[1]], .94, .94), [shape(boot, rear ? C.redDark : C.red, C.ink, 9, true), shape('M-34 9Q0 25 36 9M-38 34Q0 49 52 42M-39 58Q7 72 72 57M-10-12L-12 71M16-12L21 43L52 70', 'none', C.ink, 3.5, false, .75), shape('M-24 3L-25 31', 'none', C.redLight, 8, false, .8)]);
    }
    arm(10, true); leg(18, true); leg(14, false);
    const bodyLength = Math.hypot(B[0] - N[0], B[1] - N[1]);
    group(axis(N, B, 1, bodyLength / 220), [shape(torso, C.blue, C.ink, 11, true), shape('M65 31L67 174L65 215Q27 235 0 235L26 161L42 76Z', C.blueDark), shape(chest, C.red, C.ink, 5), shape(torsoWeb, 'none', C.ink, 3, false, .85), shape('M-58 4L-44 34', 'none', C.redLight, 10, false, .8)]);
    group(axis(N, B, .66, .66).map((v, i) => i === 4 ? v + (B[0] - N[0]) * .48 : i === 5 ? v + (B[1] - N[1]) * .48 : v), [shape(emblem, C.ink, C.ink, 5)]);
    arm(6, false);
    const look = o.look || [0, 0], headX = H[0] + (look[0] || 0) * 4, headY = H[1] + (look[1] || 0) * 3;
    const face = [shape(mask, C.red, C.ink, 12, true), shape('M86-180C167-135 181-43 173 20C159 120 75 174 1 172C79 124 118 70 124-17C129-87 118-138 86-180Z', C.redDark), shape('M-151-77C-142-139-85-176-25-181C-91-150-121-109-135-51Z', C.redLight), shape(maskWeb, 'none', C.ink, 4, false, .88), shape('M-132 87Q-64 164 25 154', 'none', '#ff8c8c', 6, false, .65)];
    if (o.wink) {
      face.push(shape('M-139-28Q-76 10-20 63M25 62Q78 7 145-37', 'none', C.ink, 24), shape('M-126-23L-36 49M41 49L133-29', 'none', C.white, 7));
    } else {
      face.push(shape('M-145-47Q-66-14-13 59Q-35 119-92 91Q-142 66-145-47Z', C.ink), shape('M-128-18Q-66 10-30 60Q-47 96-86 74Q-120 56-128-18Z', C.lens), shape('M-114 9Q-72 19-47 60Q-57 79-83 62Q-108 45-114 9Z', C.white), shape('M145-60Q64-18 15 59Q36 116 94 84Q143 55 145-60Z', C.ink), shape('M129-29Q71 4 32 59Q48 93 88 68Q122 47 129-29Z', C.lens), shape('M115-4Q76 19 49 59Q61 77 86 57Q110 39 115-4Z', C.white));
    }
    const headCos = Math.cos(o.headAngle || 0) * 1.13, headSin = Math.sin(o.headAngle || 0) * 1.13;
    group([headCos, headSin, -headSin, headCos, headX, headY], face);
    return groups;
  }

  function paint(g, o) {
    const groups = scene(o.j, o);
    g.save(); g.translate(o.x, o.y); g.rotate(o.rot || 0); g.scale(o.s * (o.face || 1) / 1000, o.s / 1000);
    if (o.squash) { g.translate(310, 500); g.scale(1 - .45 * o.squash, 1 + .22 * o.squash); g.translate(-310, -500); }
    if (o.spin) { g.translate(0, 450); g.rotate(o.spin); g.translate(0, -450); }
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const item of groups) {
      g.save(); g.transform(...item.matrix);
      for (const p of item.shapes) {
        if (o.ink && !p.rim) continue;
        let path = pathCache.get(p.d); if (!path) { path = new Path2D(p.d); pathCache.set(p.d, path); }
        g.save(); g.globalAlpha *= p.opacity;
        if (o.ink) { g.fillStyle = g.strokeStyle = '#0b0c10'; g.lineWidth = p.width; g.fill(path); g.stroke(path); g.restore(); continue; }
        if (p.rim) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = p.width + 8; g.stroke(path); }
        if (p.fill !== 'none') { g.fillStyle = p.fill; g.fill(path); }
        if (p.stroke !== 'none') { g.strokeStyle = p.stroke; g.lineWidth = p.width; g.stroke(path); }
        g.restore();
      }
      g.restore();
    }
    g.restore();
  }

  function svg(j, options) {
    const groups = scene(j, options), fmt = (n) => Number(n.toFixed(4));
    const points = [];
    // A conservative viewBox also includes wrists, fingers, boots, and mask.
    for (let i = 0; i < j.length; i += 2) points.push([j[i] * 1000, j[i + 1] * 1000]);
    const minX = Math.min(...points.map((p) => p[0] - 215)), minY = Math.min(...points.map((p, i) => p[1] - (i === 0 ? 220 : 95)));
    const maxX = Math.max(...points.map((p) => p[0] + 215)), maxY = Math.max(...points.map((p) => p[1] + 125));
    const edge = Math.max(maxX - minX, maxY - minY) + 60, x = (minX + maxX - edge) / 2, y = (minY + maxY - edge) / 2;
    const body = groups.map((item) => '<g transform="matrix(' + item.matrix.map(fmt).join(' ') + ')">' + item.shapes.map((p) => (p.rim ? '<path d="' + p.d + '" fill="none" stroke="#ffffff" stroke-opacity=".85" stroke-width="' + (p.width + 8) + '"/>' : '') + '<path d="' + p.d + '" fill="' + p.fill + '" stroke="' + p.stroke + '" stroke-width="' + p.width + '" opacity="' + p.opacity + '"/>').join('') + '</g>').join('');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="' + [x, y, edge, edge].map(fmt).join(' ') + '" fill="none" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Spider-Man chibi">' + body + '</svg>\n';
  }

  const api = { paint, svg };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.SpiderArt = api;
})();
