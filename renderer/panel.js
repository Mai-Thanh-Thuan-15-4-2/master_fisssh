/* Bảng tùy chọn: bấm là áp dụng ngay cho đàn ngoài màn hình, bảng vẫn mở tới khi bấm ✕ hoặc Esc. */
(function () {
  'use strict';

  const at = (S, key) => S.STYLES.findIndex((s) => s.key === key);
  // [khoá, tên, các con vẽ trong hình nhỏ]; g = bảy màu, n = neon, l = vây dài, b = chim én, j = ninja, s = Spider-Man, d = ninja đấu Người Nhện
  const FLOCKS = [['guppy', 'Bảy màu', [['g', 0]]], ['neon', 'Neon', [['n']]], ['mix', 'Trộn', [['g', at(Guppy, 'mosaic')], ['n']]], ['long', 'Vây dài', [['l', 0]]], ['bird', 'Chim én', [['b']]]];
  const SOLOS = [['ninja', 'Ninja', [['j']]], ['spider', 'Spider-Man', [['s']]], ['duel', 'Đấu Người Nhện', [['d']]]];
  const isSolo = () => SOLOS.some((x) => x[0] === st.species);
  const FISH_ACTS = [['feed', 'Cho ăn'], ['bait', 'Dán mồi'], ['clear', 'Gỡ mồi'], ['trick', 'Xếp hình']];
  const ACTS = { ninja: [['skill', 'Phân thân']], spider: [['rescue', 'Cứu Mây'], ['skill', 'Thả dây trêu'], ['net', 'Bắn tơ']], duel: [['again', 'Đấu lại'], ['skill', 'Phân thân'], ['final', 'Nhát cuối']] };
  const STYLES = [['all', 'Đủ màu', [['g', 1], ['g', 2], ['g', 3]]]].concat(Guppy.STYLES.map((s, i) => [s.key, s.label, [['g', i]]]));
  const gold = at(LongFin, 'gold');
  const LONGS = LongFin.STYLES.map((s, i) => [s.key, s.label, [['l', i]]]);
  LONGS.splice(gold, 0, ['nhieu', 'Dạ quang đủ màu', [['l', at(LongFin, 'hong')], ['l', 0], ['l', at(LongFin, 'lam')]]]);
  // [khoá, tên, nhỏ nhất, lớn nhất]; khớp với ALLOWED trong main.js
  const SLIDERS = [['count', 'Số lượng', 1, 60], ['size', 'Kích thước', 6, 64]];
  const SWITCHES = [['quiet', 'Không làm phiền'], ['show', 'Xếp hình liên tục'], ['login', 'Khởi động cùng máy']];

  // mở bằng trình duyệt thì chạy với trạng thái giả để xem thử
  const demo = { count: 16, size: 24, species: new URLSearchParams(location.search).get('species') || 'guppy', style: 'all', long: 'xanh', quiet: true, show: false, login: false };
  const host = window.panelHost || { get: async () => demo, onState() {}, set(k, v) { demo[k] = v; }, act() {}, height() {}, close() {} };

  const $ = (s) => document.querySelector(s);
  const arts = new Map();
  let st = null, colorOf = null, actsOf = '', dragging = '', tall = 0;

  const group = (name, list, named) => `<div class="grid" role="radiogroup">${list.map(([k, label, art]) => {
    arts.set(name + k, art);
    return `<label class="opt" title="${label}"><input type="radio" name="${name}" value="${k}" aria-label="${label}"><canvas data-art="${name + k}"></canvas>${named ? `<span>${label}</span>` : ''}</label>`;
  }).join('')}</div>`;
  const slider = ([k, title, min, max]) => `<div class="row"><span id="s-${k}">${title}</span><input type="range" name="${k}" min="${min}" max="${max}" aria-labelledby="s-${k}"><output></output></div>`;

  $('.flock').innerHTML = group('species', FLOCKS, true);
  $('.solo').innerHTML = `<div class="top">Nhân vật <span>không có cá</span></div>${group('species', SOLOS, true)}`;
  $('.rows').innerHTML = SLIDERS.map(slider).join('')
    + SWITCHES.map(([k, t]) => `<div class="row"><span id="s-${k}">${t}</span><button type="button" class="switch" role="switch" data-sw="${k}" aria-labelledby="s-${k}"><i></i></button></div>`).join('');

  const colors = () => (st.species === 'long' ? ['long', LONGS] : st.species === 'guppy' || st.species === 'mix' ? ['style', STYLES] : null);
  const colorName = (k) => { const c = colors(); const hit = c && c[1].find((x) => x[0] === (k || st[c[0]])); return hit ? hit[1] : ''; };
  function nameColor(k) { const el = $('.color .top span'); if (el) el.textContent = colorName(k); }

  function render(next) {
    if (next.species === 'bachto') next = Object.assign({}, next, { species: 'spider' });
    if (dragging) next = Object.assign({}, next, { [dragging]: st[dragging] });   // đang kéo thì đừng để số cũ dội về làm giật tay kéo
    st = Object.assign({}, st, next);
    const c = colors(), kind = c ? c[0] : '';
    if (kind !== colorOf) {
      colorOf = kind;
      $('.color').hidden = !c;            // neon và chim én chỉ có một màu
      $('.color').innerHTML = c ? `<div class="top">Màu <span></span></div>${group(c[0], c[1])}` : '';
    }
    for (const i of document.querySelectorAll('input[type=radio]')) i.checked = String(st[i.name]) === i.value;
    SLIDERS.forEach(showSlider);
    for (const b of document.querySelectorAll('[data-sw]')) b.setAttribute('aria-checked', String(!!st[b.dataset.sw]));
    const solo = isSolo(), acts = solo ? st.species : 'fish';
    for (const el of [$('input[name=count]'), $('[data-sw=show]')]) el.closest('.row').hidden = solo;      // nhân vật thì không có số lượng, không xếp hình
    if (acts !== actsOf) { actsOf = acts; const list = ACTS[acts] || FISH_ACTS; $('.acts').style.setProperty('--n', list.length); $('.acts').innerHTML = list.map(([k, t]) => `<button type="button" data-act="${k}">${t}</button>`).join(''); }
    nameColor();
    paintAll();
    const h = Math.ceil($('main').getBoundingClientRect().bottom + window.scrollY);
    if (h !== tall) { tall = h; host.height(h); }      // chỉ khi bảng thật sự cao thấp khác đi
  }
  function set(key, value) { render({ [key]: value }); host.set(key, value); }

  function showSlider([k, , min, max]) {
    const el = $(`input[name=${k}]`);
    if (+el.value !== st[k]) el.value = st[k];
    el.style.setProperty('--p', (st[k] - min) / (max - min));
    el.nextElementSibling.textContent = st[k];
  }
  for (const row of SLIDERS) {
    const k = row[0], el = $(`input[name=${k}]`);
    let timer = 0;
    el.addEventListener('pointerdown', () => { dragging = k; });
    el.addEventListener('input', () => {      // gửi tối đa ~25 lần/giây, luôn gửi số cuối cùng
      st[k] = +el.value; showSlider(row);
      if (!timer) timer = setTimeout(() => { timer = 0; host.set(k, st[k]); }, 40);
    });
  }
  for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, () => { dragging = ''; });

  document.addEventListener('change', (e) => { const i = e.target; if (i.type === 'radio') set(i.name, i.value); });
  document.addEventListener('click', (e) => {
    const sw = e.target.closest('[data-sw]'), act = e.target.closest('[data-act]');
    if (sw) set(sw.dataset.sw, !st[sw.dataset.sw]);
    else if (act) host.act(act.dataset.act);
    else if (e.target.closest('.close')) host.close();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') host.close(); });
  document.addEventListener('pointerover', (e) => { const o = e.target.closest('.color .opt'); if (st) nameColor(o ? o.querySelector('input').value : ''); });

  // ───────── hình nhỏ: vẽ bằng đúng nét của đàn thật, chỉ con đang chọn hoặc được rê mới bơi ─────────
  const sprites = new Map();
  function sprite(a, L, pose) {
    const id = [a, L, pose].join('|');
    if (sprites.has(id)) return sprites.get(id);
    const c = document.createElement('canvas'); c.width = Math.ceil(1.76 * L); c.height = Math.ceil(0.96 * L);
    const g = c.getContext('2d');
    const put = (paint, op, alpha) => { g.save(); g.globalAlpha = alpha; g.globalCompositeOperation = op; g.translate(1.16 * L, 0.48 * L); g.scale(L, L); paint(g, L); g.restore(); };
    if (a[0] === 'n') { put(Neon.paintFish, 'source-over', 1); put(Neon.paintGlow, 'lighter', 0.4); }
    else put(a[0] === 'b' ? Swallow.paint(pose) : (a[0] === 'g' ? Guppy : LongFin).paint(a[1]), 'source-over', 1);
    sprites.set(id, c);
    return c;
  }
  const SPOTS = { 1: [[0, 0]], 2: [[-0.16, -0.18], [0.16, 0.2]], 3: [[-0.22, -0.2], [0.22, 0], [-0.14, 0.24]] };
  function paint(cv, t) {
    const k = Math.max(2, window.devicePixelRatio || 1), W = Math.round(cv.clientWidth * k), H = Math.round(cv.clientHeight * k);
    if (!W) return;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
    const list = arts.get(cv.dataset.art); if ('jsd'.includes(list[0][0])) { hero(g, W, H, t, list[0][0]); return; }
    const L = Math.floor(Math.min(W * 0.94 / 1.76, H / 0.96) * (list.length > 1 ? 0.68 : 1));
    list.forEach((a, n) => {
      const pose = a[0] === 'b' ? Math.round((1 - Math.cos(t * 9)) / 2 * (Swallow.POSES - 1)) : 0;
      const s = sprite(a, L, pose), [dx, dy] = SPOTS[list.length][n];
      const x0 = W / 2 - s.width / 2 + dx * W, y0 = H / 2 - s.height / 2 + dy * H;
      if (a[0] === 'b' || !t) { g.drawImage(s, x0, y0); return; }
      for (let x = 0; x < s.width; x += 2) { const u = 1 - x / s.width; g.drawImage(s, x, 0, 2, s.height, x0 + x, y0 + Math.sin(u * 5 - t * 7 + n) * u * u * 0.07 * L, 2, s.height); }
    });
  }
  function hero(g, W, H, t, who) {
    if (who === 's') { Spider.paint(g, { x: W / 2 + H * 0.12, y: H * 0.06, s: H * 0.98, rot: 0.12 + Math.sin(t * 4) * 0.12, pose: t > 0 ? 'fly' : 'swing', t: t || 0.3, wind: [-0.96, 0.28] }); return; }
    const two = who === 'd', s = H * (two ? 0.94 : 1.12), f = Ninja.solve(Ninja.POSES.lunge, two ? W / 2 - H * 0.62 : W / 2, H * 0.74 + Math.sin(t * 5) * H * 0.02, 0, 1, s);
    if (two) SpiderCombat.paint(g, { x: W / 2 + H * 0.62, y: H * 0.66 - Math.sin(t * 5) * H * 0.02, s: s * 0.94, face: -1, pose: 'guard', t: t || 0.3, wind: [-0.98, 0.1 + Math.sin(t * 3) * 0.1] });
    const tail = (p, dy) => [0, 1, 2, 3].map((i) => [p[0] - i * s * 0.09, p[1] + (dy * i * 0.03 + Math.sin(t * 7 - i) * 0.012 * i) * s]);
    Ninja.paint(g, f, [tail(f.knot, -1), tail(f.knot, 1), tail(f.belt, -1).slice(0, 3), tail(f.belt, 0.6).slice(0, 3)], false);
  }
  function paintAll() { for (const c of document.querySelectorAll('canvas')) paint(c, 0); }
  window.addEventListener('resize', () => st && paintAll());
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let moving = new Set();
  (function tick(ms) {
    const live = new Set(calm.matches ? [] : document.querySelectorAll('.opt:hover canvas, .opt:has(:checked) canvas'));
    for (const c of moving) if (!live.has(c)) paint(c, 0);
    for (const c of live) paint(c, ms / 1000 || 0.01);
    moving = live;
    requestAnimationFrame(tick);
  })(0);

  host.onState((next) => render(next));
  host.get().then(render);
})();
