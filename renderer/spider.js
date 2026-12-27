/* Spider-Man SVG artwork with the shared May rescue and web motion. */
(function () {
  'use strict';
  const POSES = Object.assign({}, WebHero.POSES, {
    idle: [0, 0.24, 0, 0.4, 0, 0.64, -0.15, 0.5, -0.19, 0.65, 0.15, 0.5, 0.19, 0.65, -0.09, 0.8, -0.12, 0.97, 0.09, 0.8, 0.12, 0.97],
    run: [0.08, 0.24, 0.02, 0.4, -0.05, 0.62, 0.16, 0.39, 0.22, 0.26, -0.15, 0.46, -0.25, 0.59, 0.13, 0.69, 0.23, 0.91, -0.21, 0.73, -0.34, 0.62],
    wall: [0.09, 0.25, 0.01, 0.4, -0.04, 0.63, 0.13, 0.23, 0.24, 0.08, -0.14, 0.38, -0.23, 0.23, 0.16, 0.62, 0.22, 0.82, -0.19, 0.72, -0.22, 0.9],
  });
  function paint(g, o) {
    SpiderArt.paint(g, Object.assign({}, o, { j: o.j || POSES[o.pose || 'swing'] }));
  }
  const create = (cv) => WebHero.create(cv, { paint, poses: POSES, accent: '255,68,86' });
  window.Spider = { create, paint, POSES };
})();
