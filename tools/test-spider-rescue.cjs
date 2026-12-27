/* Run with: electron tools/test-spider-rescue.cjs */
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const root = path.resolve(__dirname, '..');
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'fissh-rescue-test-')));
app.disableHardwareAcceleration();
const errors = [];
const check = (value, message) => { if (!value) throw new Error(message); };
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function ready(win, code) {
  for (let i = 0; i < 200; i++) {
    if (await win.webContents.executeJavaScript(code)) return;
    await pause(30);
  }
  throw new Error('Page not ready: ' + code);
}
async function simulate() {
  const outcomes = [], frames = [];
  const labels = ['Mây đang rơi', 'Đu xuống đón Mây', 'Võng tơ đỡ sau lưng', 'Ôm Mây đu qua', 'Hạ xuống an toàn', 'Vẫy chào Mây'];
  const envs = [
    { W: 1100, H: 720, size: 64, dpr: 1, quiet: false, inside: true, cx: 900, cy: 650, speed: 0 },
    { W: 960, H: 600, size: 12, dpr: 1, quiet: true, inside: true, cx: 790, cy: 420, speed: 0 },
    { W: 1920, H: 1080, size: 64, dpr: 2, quiet: false, inside: false, cx: 0, cy: 0, speed: 0 }
  ];
  const required = ['save-aim', 'save-dive', 'save-swing', 'save-lower', 'save-bye'];
  function run(factory, env, capture) {
    const originalRandom = Math.random; let seed = 188731;
    Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    try {
      const cv = document.createElement('canvas'), hero = factory(cv), trace = [], states = new Set(), passengers = new Set();
      hero.set(true); hero.update(1 / 60, env);
      for (let i = 0; i < 120; i++) hero.update(1 / 60, env);
      hero.rescue();
      let anchored = 0, cling = false, safe = false;
      for (let i = 0; i < 1200 && hero.rescued === 0; i++) {
        hero.update(1 / 60, env);
        const a = hero.state, r = hero.passenger;
        if (i === 20 && r) { const same = hero.passenger; hero.rescue(); if (hero.passenger !== same) throw new Error('Duplicate rescue'); }
        states.add(a.state); if (r) passengers.add(r.state);
        const numbers = [a.x, a.y, a.rot, a.spin, ...a.j, ...(r ? [r.x, r.y, r.rot, r.alpha] : [])];
        if (!numbers.every(Number.isFinite)) throw new Error('Nonfinite rescue coordinates');
        if (a.state.startsWith('save-') && a.t > .15) {
          if (!hero.lines.length) throw new Error('Rescue lost its supporting thread');
          anchored++;
        }
        if (r && r.state === 'fall' && Math.abs(r.rot - r.rot0) > .121) throw new Error('May is not falling on her back');
        if (r && r.state === 'cling') cling = true;
        if (r && r.state === 'safe') safe = true;
        trace.push({ state: a.state, passenger: r ? r.state : null, numbers, anchors: hero.lines.map(q => [q.ax, q.ay, q.from, q.t]) });
        if (capture) {
          hero.draw();
          let index = -1;
          if (a.state === 'save-aim' && a.t > .36) index = 0;
          else if (a.state === 'save-dive' && r.state === 'fall' && a.t > .14) index = 1;
          else if (r && r.state === 'tethered' && r.t > .24) index = 2;
          else if (a.state === 'save-swing' && a.t > .34) index = 3;
          else if (a.state === 'save-lower' && a.t > 1.3) index = 4;
          else if (a.state === 'save-bye' && a.t > .8) index = 5;
          if (index >= 0 && !frames[index]) {
            const shot = document.createElement('canvas'); shot.width = 330; shot.height = 240;
            const g = shot.getContext('2d'), s = 38 + env.size * .6;
            const r0 = r || { x: a.x, y: a.y }, loX = Math.min(a.x - s * .3, r0.x - s * .2), hiX = Math.max(a.x + s * .4, r0.x + s * .3);
            const loY = Math.min(a.y, r0.y - s * .4), hiY = Math.max(a.y + s, r0.y + s * .3);
            const width = Math.max(245, hiX - loX + 70), height = Math.max(160, hiY - loY + 70), scale = Math.min(330 / width, 214 / height);
            const cx = (loX + hiX) / 2, cy = (loY + hiY) / 2;
            g.fillStyle = '#102a43'; g.fillRect(0, 0, 330, 240);
            g.drawImage(cv, cx - 165 / scale, cy - 107 / scale, 330 / scale, 214 / scale, 0, 26, 330, 214);
            g.fillStyle = '#eef4ff'; g.font = '14px Segoe UI'; g.fillText(labels[index], 12, 19);
            frames[index] = shot;
          }
        } else if (i % 90 === 0) hero.draw();
      }
      if (hero.rescued !== 1 || !cling || !safe || !required.every(p => states.has(p))) throw new Error('Incomplete May rescue: ' + [...states]);
      hero.rescue(); hero.update(1 / 60, Object.assign({}, env, { W: env.W - 60 })); hero.draw();
      if (hero.passenger) throw new Error('Resize left a stale May');
      hero.rescue(); hero.set(false); hero.update(1 / 60, env); hero.draw();
      if (hero.on || hero.passenger) throw new Error('Switching away left a passenger');
      return { trace, report: { viewport: [env.W, env.H], quiet: env.quiet, dpr: env.dpr, rescued: hero.rescued, anchored, stages: [...states], passengerStates: [...passengers] } };
    } finally { Math.random = originalRandom; }
  }
  function same(reference, candidate) {
    if (reference.trace.length !== candidate.trace.length) throw new Error('Rescue duration differs from Bach To');
    let maximumDifference = 0;
    reference.trace.forEach((row, i) => {
      const other = candidate.trace[i];
      if (row.state !== other.state || row.passenger !== other.passenger || JSON.stringify(row.anchors) !== JSON.stringify(other.anchors)) throw new Error('Rescue timing or anchors differ at frame ' + i);
      row.numbers.forEach((value, k) => { maximumDifference = Math.max(maximumDifference, Math.abs(value - other.numbers[k])); });
    });
    if (maximumDifference > 1e-8) throw new Error('Position/pose differs: ' + maximumDifference);
    return maximumDifference;
  }
  for (const [i, env] of envs.entries()) {
    const original = window.BachToReference ? run(BachToReference.create, env, false) : null;
    const spider = run(Spider.create, env, i === 0);
    const maximumDifference = original ? same(original, spider) : null;
    outcomes.push(Object.assign(spider.report, { maximumDifference }));
  }
  if (frames.filter(Boolean).length !== 6) throw new Error('Missing rescue preview phase');
  const sheet = document.createElement('canvas'); sheet.width = 990; sheet.height = 480;
  const g = sheet.getContext('2d'); frames.forEach((cv, i) => g.drawImage(cv, i % 3 * 330, Math.floor(i / 3) * 240));
  return { outcomes, preview: sheet.toDataURL('image/png').split(',')[1] };
}
async function recordDemo() {
  const cv = document.createElement('canvas');
  document.body.style.background = '#102a43';
  document.body.replaceChildren(cv);
  const hero = Spider.create(cv), env = { W: 1100, H: 720, size: 64, dpr: 1, quiet: false, inside: false, cx: 0, cy: 0, speed: 0 };
  hero.set(true); hero.update(1 / 30, env); hero.rescue(); hero.draw();
  const stream = cv.captureStream(30), mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2200000 }), chunks = [];
  const done = new Promise(resolve => { recorder.onstop = resolve; });
  recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  recorder.start();
  await new Promise(resolve => {
    let n = 0;
    const timer = setInterval(() => {
      hero.update(1 / 30, env); hero.draw();
      const g = cv.getContext('2d'); g.save(); g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#102a43'; g.fillRect(0, 0, cv.width, cv.height); g.restore();
      if (++n >= 360) { clearInterval(timer); resolve(); }
    }, 1000 / 30);
  });
  recorder.stop(); await done; stream.getTracks().forEach(t => t.stop());
  const blob = new Blob(chunks, { type: mimeType });
  return await new Promise(resolve => { const reader = new FileReader(); reader.onloadend = () => resolve(reader.result.split(',')[1]); reader.readAsDataURL(blob); });
}
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 1100, height: 760, webPreferences: { backgroundThrottling: false } });
  win.webContents.on('console-message', (_event, level, text) => { if (level >= 3) errors.push(text); });
  await win.loadFile(path.join(root, 'renderer/index.html'), { query: { species: 'bachto', size: '64', quiet: '0' } });
  await ready(win, 'Boolean(window.__school && window.__school.spi.state)');
  const integration = await win.webContents.executeJavaScript('(' + function () {
    const s = window.__school;
    s.applyConfig({ species: 'bachto' });
    const result = { species: s.cfg.species, oneSpider: s.spi.on && !s.bto && !window.BachTo && !document.getElementById('bto'), spiderCanvases: document.querySelectorAll('#spi').length };
    s.spi.rescue(); s.applyConfig({ species: 'neon' });
    result.switchedOff = !s.spi.on && !s.spi.passenger;
    return result;
  }.toString() + ')()');
  check(integration.species === 'spider' && integration.oneSpider && integration.spiderCanvases === 1 && integration.switchedOff, 'Only the selected rescuer should be active');
  const referencePath = (process.argv.find(arg => arg.startsWith('--reference=')) || '').slice(12);
  if (referencePath) {
    const reference = fs.readFileSync(referencePath, 'utf8').replace('window.BachTo =', 'window.BachToReference =');
    await win.webContents.executeJavaScript(reference);
  }
  const simulation = await win.webContents.executeJavaScript('(' + simulate.toString() + ')()');
  fs.writeFileSync(path.join(root, 'docs/spiderman-rescue-preview.png'), Buffer.from(simulation.preview, 'base64'));
  console.log('RESCUE_CHECKS', JSON.stringify({ integration, cases: simulation.outcomes }));
  const movie = await win.webContents.executeJavaScript('(' + recordDemo.toString() + ')()');
  fs.writeFileSync(path.join(root, 'docs/spiderman-rescue-demo.webm'), Buffer.from(movie, 'base64'));
  await win.loadFile(path.join(root, 'renderer/panel.html'), { query: { species: 'bachto' } });
  await ready(win, 'Boolean(document.querySelector("input[value=spider]:checked"))');
  const panel = await win.webContents.executeJavaScript('({ count: document.querySelectorAll(".solo input").length, duplicates: document.querySelectorAll("input[value=bachto]").length, rescue: document.querySelector("[data-act=rescue]")?.textContent === "Cứu Mây", flower: !!document.querySelector("[data-act=flower]") })');
  check(panel.count === 2 && panel.duplicates === 0 && panel.rescue && !panel.flower, 'Panel consolidation failed');
  check(errors.length === 0, errors.join('\n'));
  console.log('PANEL_CHECKS', JSON.stringify(panel));
  console.log('SPIDER_RESCUE_OK');
  app.exit(0);
}).catch(error => { console.error(error.stack); app.exit(1); });
