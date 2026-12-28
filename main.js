// Đàn Cá Neon — cửa sổ trong suốt phủ lên desktop, chuột bấm xuyên qua được.
const { app, BrowserWindow, Tray, Menu, screen, ipcMain, nativeImage, shell, globalShortcut } = require('electron');
const path = require('path');
const fs = require('fs');

const APP_ID = 'vn.calia.neon';
const NAME = 'Đàn Cá Neon';
const MAC = process.platform === 'darwin', WIN = process.platform === 'win32';
const OLD_NAME = 'Cá Lia Thia Rồng';   // shortcut của bản trước, sẽ được thay thế
const argv = process.argv.slice(1);
const MAKE_SHORTCUT = argv.includes('--make-shortcut');
const shotArg = argv.find((a) => a.startsWith('--shot='));
const dbgArg = (argv.find((a) => a.startsWith('--dbg=')) || '').slice(6);

// các giá trị bảng tùy chọn được phép đặt; khoá phải khớp với renderer/panel.js, guppy.js và longfin.js
const SPECIES = ['guppy', 'neon', 'mix', 'long', 'bird', 'ninja', 'spider', 'duel'];
const ALLOWED = {
  species: SPECIES,
  style: ['all', 'cauvong', 'dorong', 'xanhrong', 'dabao', 'luc', 'koi', 'tuxedo', 'mosaic', 'tim', 'camsoc', 'hong', 'den'],
  long: ['xanh', 'chanh', 'cam', 'hong', 'lam', 'tim', 'nhieu', 'gold'],
  count: { includes: (v) => Number.isInteger(v) && v >= 1 && v <= 60 },
  size: { includes: (v) => Number.isInteger(v) && v >= 6 && v <= 64 },
  quiet: [true, false], show: [true, false],
};

app.setAppUserModelId(APP_ID);
const profile = (argv.find((a) => a.startsWith('--profile=')) || '').slice(10);      // thử với cấu hình riêng, chạy song song với bản đang mở
app.setPath('userData', profile ? path.resolve(profile) : path.join(app.getPath('appData'), 'dan-ca-neon'));

if (!MAKE_SHORTCUT && !app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

const assetsDir = path.join(app.getAppPath(), 'assets');
const icoPath = path.join(assetsDir, 'icon.ico');
const pngPath = path.join(assetsDir, 'icon.png');
const cfgPath = path.join(app.getPath('userData'), 'config.json');

let cfg = { count: 16, size: 24, display: 0, show: false, species: 'guppy', style: 'all', long: 'xanh', quiet: true, span: true };
try { cfg = Object.assign(cfg, JSON.parse(fs.readFileSync(cfgPath, 'utf8'))); } catch (_) { /* lần chạy đầu */ }
if (cfg.ninja) cfg.species = 'ninja';      // bản trước bật ninja bằng công tắc riêng
delete cfg.ninja;
if (cfg.species === 'bachto') { cfg.species = 'spider'; saveCfg(); }
function saveCfg() {
  try { fs.mkdirSync(path.dirname(cfgPath), { recursive: true }); fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2)); } catch (_) { /* bỏ qua */ }
}

let win = null, tray = null, trayMenu = null, hidden = false;

function targetDisplay() {
  const all = screen.getAllDisplays();
  return all[cfg.display % all.length] || screen.getPrimaryDisplay();
}
function fitToDisplay() {
  if (!win || win.isDestroyed()) return;
  const l = lay = layout();
  win.setBounds(l.box);
  win.webContents.send('screens', l.screens);
}
// Windows: một cửa sổ phủ mọi màn, kể cả khi mỗi màn phóng một kiểu. Tính bằng điểm ảnh thật rồi quy về tỉ lệ của màn lớn nhất,
// vì Windows vẽ cả cửa sổ theo tỉ lệ đó. macOS không cho một cửa sổ nằm trên hai màn nên vẫn ở một màn.
const spanning = () => WIN && cfg.span !== false && screen.getAllDisplays().length > 1;
let lay = null;      // bố cục đang dùng, tính lại khi đổi màn
function layout() {
  const home = targetDisplay(), wa = home.workArea;      // dùng vùng làm việc để Windows không coi là ứng dụng toàn màn hình
  if (!spanning()) return { box: wa, screens: [{ x: 0, y: 0, w: wa.width, h: wa.height }], k: 0 };
  const all = [home, ...screen.getAllDisplays().filter((d) => d.id !== home.id)].map((d) => ({ d, work: screen.dipToScreenRect(null, d.workArea), full: screen.dipToScreenRect(null, d.bounds) }));
  const x0 = Math.min(...all.map((q) => q.work.x)), y0 = Math.min(...all.map((q) => q.work.y)), x1 = Math.max(...all.map((q) => q.work.x + q.work.width)), y1 = Math.max(...all.map((q) => q.work.y + q.work.height));
  const big = all.slice().sort((a, b) => b.work.width * b.work.height - a.work.width * a.work.height)[0], k = big.d.scaleFactor;
  const box = { x: Math.round(big.d.bounds.x + (x0 - big.full.x) / k), y: Math.round(big.d.bounds.y + (y0 - big.full.y) / k), width: Math.ceil((x1 - x0) / k), height: Math.ceil((y1 - y0) / k) };
  return { box, k, x0, y0, screens: all.map((q) => ({ x: (q.work.x - x0) / k, y: (q.work.y - y0) / k, w: q.work.width / k, h: q.work.height / k })) };
}

function createWindow() {
  const l = layout();
  win = new BrowserWindow({
    ...l.box,
    transparent: true, frame: false, hasShadow: false, show: false,
    resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false,
    focusable: false, skipTaskbar: true, alwaysOnTop: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, backgroundThrottling: false },
  });
  win.setIgnoreMouseEvents(true);              // bấm chuột xuyên qua cá xuống desktop
  win.setAlwaysOnTop(true, 'screen-saver');
  if (MAC) win.setVisibleOnAllWorkspaces(true, { skipTransformProcessType: true });   // bơi trên mọi Space
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'), { query: { count: String(cfg.count), size: String(cfg.size), show: cfg.show ? '1' : '0', species: cfg.species, style: cfg.style, long: cfg.long, quiet: cfg.quiet ? '1' : '0', screens: JSON.stringify(l.screens) } });
  win.once('ready-to-show', () => { if (!MAKE_SHORTCUT) { win.showInactive(); fitToDisplay(); } });
  win.on('closed', () => { win = null; });
}

// chỉ nhận chuột khi con trỏ ở trên cục mồi (để kéo), còn lại luôn bấm xuyên qua
let grabOn = false;
ipcMain.on('grab', (_e, on) => { grabOn = !!on; if (win && !win.isDestroyed()) win.setIgnoreMouseEvents(!on); });

// ───────── biểu tượng ─────────
function buildIco(img) {
  const sizes = [256, 128, 64, 48, 32, 24, 16];
  const pngs = sizes.map((s) => img.resize({ width: s, height: s, quality: 'best' }).toPNG());
  const head = Buffer.alloc(6);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
  let offset = 6 + 16 * sizes.length;
  const entries = sizes.map((s, i) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(s >= 256 ? 0 : s, 0); e.writeUInt8(s >= 256 ? 0 : s, 1);
    e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6);
    e.writeUInt32LE(pngs[i].length, 8); e.writeUInt32LE(offset, 12);
    offset += pngs[i].length;
    return e;
  });
  return Buffer.concat([head, ...entries, ...pngs]);
}

function makeShortcut() {
  const lnk = path.join(app.getPath('desktop'), `${NAME}.lnk`);
  try { fs.rmSync(path.join(app.getPath('desktop'), `${OLD_NAME}.lnk`), { force: true }); } catch (_) { /* không có cũng không sao */ }
  const ok = shell.writeShortcutLink(lnk, fs.existsSync(lnk) ? 'replace' : 'create', {
    target: process.execPath,
    args: app.isPackaged ? '' : `"${app.getAppPath()}"`,
    cwd: app.isPackaged ? path.dirname(process.execPath) : app.getAppPath(),
    description: 'Đàn cá neon mini bơi trên màn hình',
    icon: app.isPackaged ? process.execPath : icoPath, iconIndex: 0,
    appUserModelId: APP_ID,
  });
  return ok ? lnk : null;
}

ipcMain.on('icon', (_e, dataUrl) => {
  const img = nativeImage.createFromDataURL(dataUrl);
  if (img.isEmpty()) return;
  if (!app.isPackaged && !(fs.existsSync(icoPath) && fs.existsSync(pngPath))) try {   // muốn vẽ lại biểu tượng thì xoá thư mục assets
    fs.mkdirSync(assetsDir, { recursive: true });
    fs.writeFileSync(pngPath, img.toPNG());
    fs.writeFileSync(icoPath, buildIco(img));
  } catch (err) { console.error('Không ghi được biểu tượng:', err.message); }

  if (MAKE_SHORTCUT) {
    const lnk = makeShortcut();
    console.log(lnk ? `SHORTCUT_OK ${lnk}` : 'SHORTCUT_FAIL');
    app.quit();
    return;
  }
  const px = MAC ? 18 : 32;           // thanh menu macOS cao cỡ 22 điểm
  const small = img.resize({ width: px, height: px, quality: 'best' });
  if (MAC) small.addRepresentation({ scaleFactor: 2, width: px * 2, height: px * 2, buffer: img.resize({ width: px * 2, height: px * 2, quality: 'best' }).toPNG() });
  if (!tray) { tray = new Tray(small); tray.setToolTip(NAME); tray.on('click', togglePanel); if (MAC) tray.on('right-click', () => tray.popUpContextMenu(trayMenu)); buildMenu(); }
  else tray.setImage(small);
});

// ───────── khay hệ thống ─────────
function loginOpts() { return MAC || app.isPackaged ? {} : { path: process.execPath, args: [`"${app.getAppPath()}"`] }; }
function nextSpecies() { cfg.species = SPECIES[(SPECIES.indexOf(cfg.species) + 1) % SPECIES.length]; pushConfig(); }
function skill() { if (!['ninja', 'spider', 'duel'].includes(cfg.species)) { cfg.species = 'ninja'; pushConfig(); } if (win) win.webContents.send('skill'); }   // đang là cá thì gọi ninja ra luôn
function toggleQuiet() { cfg.quiet = !cfg.quiet; pushConfig(); }
function pushConfig() { saveCfg(); if (win) win.webContents.send('config', cfg); if (panel) panel.webContents.send('state', panelState()); buildMenu(); }
function setHidden(on) { hidden = on; if (win) { if (hidden) win.hide(); else win.showInactive(); } raisePanel(); buildMenu(); }

function buildMenu() {
  if (!tray) return;
  const multi = screen.getAllDisplays().length > 1;
  const menu = Menu.buildFromTemplate([
    { label: 'Mở bảng tùy chọn', click: openPanel },
    { type: 'separator' },
    { label: 'Không làm phiền\tCtrl+Alt+D', type: 'checkbox', checked: !!cfg.quiet, click: toggleQuiet },
    { label: 'Tạm ẩn đàn', type: 'checkbox', checked: hidden, click: (item) => setHidden(item.checked) },
    { label: 'Đi qua mọi màn hình', type: 'checkbox', visible: multi && WIN, checked: cfg.span !== false, click: () => { cfg.span = cfg.span === false; saveCfg(); fitToDisplay(); buildMenu(); } },
    { label: spanning() ? 'Đổi màn hình chính' : 'Chuyển sang màn hình khác', visible: multi, click: () => { cfg.display = (cfg.display + 1) % screen.getAllDisplays().length; saveCfg(); fitToDisplay(); } },
    { label: 'Tạo shortcut ngoài Desktop', visible: WIN, click: () => makeShortcut() },
    { type: 'separator' },
    { label: 'Thoát', click: () => app.quit() },
  ]);
  trayMenu = menu;
  if (!MAC) tray.setContextMenu(menu);     // trên macOS, gắn menu thì bấm trái cũng ra menu thay vì mở bảng
}

// ───────── bảng tùy chọn ─────────
const PANEL_W = 380, PANEL_H = 664;      // PANEL_H: chỗ chừa cho lúc bảng cao nhất, để bảng dài ra không chạm đáy
let panel = null;
function panelState() { return Object.assign({}, cfg, { login: app.getLoginItemSettings(loginOpts()).openAtLogin }); }
function raisePanel() { if (panel && panel.isVisible()) { panel.setAlwaysOnTop(true, 'screen-saver', 1); panel.moveTop(); } }
function openPanel() {
  if (panel) { panel.show(); raisePanel(); return; }
  const wa = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea;
  panel = new BrowserWindow({
    x: wa.x + wa.width - PANEL_W - 16, y: Math.max(wa.y, wa.y + wa.height - PANEL_H - 16), width: PANEL_W, height: PANEL_H, useContentSize: true,
    title: 'Tùy chọn đàn', icon: MAC ? undefined : icoPath, frame: false, show: false, backgroundColor: '#ffffff',
    resizable: false, minimizable: false, maximizable: false, fullscreenable: false, alwaysOnTop: true,
    webPreferences: { preload: path.join(__dirname, 'panel-preload.js'), contextIsolation: true },
  });
  panel.loadFile(path.join(__dirname, 'renderer', 'panel.html'));
  panel.on('closed', () => { panel = null; });
}
function togglePanel() { if (panel) panel.close(); else openPanel(); }

ipcMain.handle('panel:get', () => panelState());
ipcMain.on('panel:height', (_e, h) => {
  if (!panel || !(h > 100 && h < 2000)) return;
  const b = panel.getBounds(), wa = screen.getDisplayMatching(b).workArea;
  const height = Math.min(Math.round(h), wa.height);
  panel.setBounds({ x: b.x, y: Math.max(wa.y, Math.min(b.y, wa.y + wa.height - height)), width: PANEL_W, height });
  if (!panel.isVisible()) { panel.show(); raisePanel(); }
});
ipcMain.on('panel:set', (_e, key, value) => {
  if (key === 'login') { app.setLoginItemSettings(Object.assign({ openAtLogin: !!value }, loginOpts())); return; }
  if (!ALLOWED[key] || !ALLOWED[key].includes(value)) return;
  cfg[key] = value;
  if (hidden) setHidden(false);          // đang ẩn mà chọn thì hiện lại cho thấy kết quả
  pushConfig();
});
ipcMain.on('panel:act', (_e, name) => {
  if (!win) return;
  if (hidden) setHidden(false);
  // con trỏ đang ở trên bảng, nên rắc mồi ra giữa màn hình thay vì rơi sau lưng bảng
  if (name === 'feed') win.webContents.send('feed', Math.round(win.getBounds().width * (0.3 + Math.random() * 0.3)));
  else if (name === 'bait') win.webContents.send('bait', 'auto');
  else if (name === 'clear') win.webContents.send('bait', 'clear');
  else if (name === 'trick') win.webContents.send('trick');
  else if (name === 'skill') skill();
  else if (['net', 'rescue', 'again', 'final'].includes(name)) win.webContents.send('skill', name);
});
ipcMain.on('panel:close', () => { if (panel) panel.close(); });

// ───────── khởi động ─────────
app.whenReady().then(() => {
  if (MAC && app.dock) app.dock.hide();      // chỉ nằm ở thanh menu, không chiếm chỗ trên Dock
  createWindow();
  if (MAKE_SHORTCUT) return;

  // vị trí chuột toàn màn hình → gửi cho cá (cửa sổ không nhận sự kiện chuột vì bấm xuyên)
  let lx = null, ly = null;
  setInterval(() => {
    if (!win || win.isDestroyed() || hidden || argv.includes('--selftest')) return;
    const p = screen.getCursorScreenPoint();
    if (p.x === lx && p.y === ly) return;
    lx = p.x; ly = p.y;
    const l = lay || (lay = layout());
    if (l.k) { const q = screen.dipToScreenPoint(p); win.webContents.send('cursor', (q.x - l.x0) / l.k, (q.y - l.y0) / l.k); }
    else win.webContents.send('cursor', p.x - l.box.x, p.y - l.box.y);
  }, 16);

  setInterval(() => { if (win && !win.isDestroyed() && !hidden) { win.setAlwaysOnTop(true, 'screen-saver'); raisePanel(); } }, 10000);
  screen.on('display-metrics-changed', fitToDisplay);
  screen.on('display-added', () => { fitToDisplay(); buildMenu(); });
  screen.on('display-removed', () => { fitToDisplay(); buildMenu(); });
  globalShortcut.register('Control+Alt+C', nextSpecies);
  globalShortcut.register('Control+Alt+D', toggleQuiet);
  globalShortcut.register('Control+Alt+B', () => win && win.webContents.send('bait'));
  globalShortcut.register('Control+Alt+N', skill);
  globalShortcut.register('Control+Alt+H', () => win && win.webContents.send('trick'));

  if (argv.includes('--selftest')) {   // kiểm tra đường đi phím tắt → đàn cá đổi hình (chỉ dùng khi phát triển)
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const peek = () => win.webContents.executeJavaScript('(() => { const s = window.__school; return (s.Fm.active ? s.Fm.name : "-") + "/" + s.show.left; })()');
    setTimeout(async () => {
      const log = [];
      process.once('unhandledRejection', (e) => { console.log('SELFTEST HONG sau', log.length, 'buoc |', log.join(' | '), '|', e.message); app.quit(); });
      const q0 = cfg.quiet;
      for (let i = 0; i < 2; i++) { toggleQuiet(); await sleep(200); log.push('quiet=' + await win.webContents.executeJavaScript('window.__school.cfg.quiet')); }
      log.push('phim-D=' + globalShortcut.isRegistered('Control+Alt+D') + ' giu-nguyen=' + (cfg.quiet === q0));
      const nb = () => win.webContents.executeJavaScript('window.__school.baits.length');
      win.webContents.send('bait'); await sleep(200); log.push('dan=' + await nb());
      win.webContents.send('bait', 'auto'); await sleep(200); log.push('dan-menu=' + await nb());
      win.webContents.send('bait', 'clear'); await sleep(200); log.push('go=' + await nb() + ' phim-B=' + globalShortcut.isRegistered('Control+Alt+B'));
      // kéo cục mồi: kiểm tra Windows giao chuột cho cửa sổ nào, rồi giả lập thao tác kéo
      const topIsUs = () => !WIN ? 'bo-qua' : new Promise((res) => require('child_process').execFile('powershell.exe', ['-NoProfile', '-Command',
        "Add-Type 'using System;using System.Runtime.InteropServices;public class U{public struct P{public int X,Y;}[DllImport(\"user32.dll\")]public static extern IntPtr WindowFromPoint(P p);[DllImport(\"user32.dll\")]public static extern uint GetWindowThreadProcessId(IntPtr h,out uint i);}';$p=New-Object U+P;$p.X=500;$p.Y=300;$i=0;[void][U]::GetWindowThreadProcessId([U]::WindowFromPoint($p),[ref]$i);$i"],
        (_err, out) => res(String(out).trim() === String(process.pid))));
      const pos = () => win.webContents.executeJavaScript('(() => { const b = window.__school.baits[0]; return b ? [Math.round(b.x), Math.round(b.y), Math.round(b.r0 * 2)] : null; })()');
      const mouse = (type, x, y) => win.webContents.sendInputEvent({ type, x, y, button: 'left', clickCount: 1, modifiers: type === 'mouseUp' ? [] : ['leftButtonDown'] });
      win.webContents.send('cursor', 500, 300); await sleep(100); win.webContents.send('bait'); await sleep(200);
      win.webContents.send('cursor', 900, 600); await sleep(200);
      log.push('chuot-o-xa: nhan=' + grabOn + ' cua-so-minh=' + await topIsUs());
      win.webContents.send('cursor', 500, 300); await sleep(200);
      log.push('chuot-tren-moi: nhan=' + grabOn + ' cua-so-minh=' + await topIsUs() + ' ' + JSON.stringify(await pos()));
      mouse('mouseDown', 500, 300);
      for (let i = 1; i <= 10; i++) { mouse('mouseMove', 500 + i * 30, 300 + i * 10); win.webContents.send('cursor', 500 + i * 30, 300 + i * 10); await sleep(30); }
      mouse('mouseUp', 800, 400); await sleep(100); log.push('keo-xong=' + JSON.stringify(await pos()));
      win.webContents.send('cursor', 200, 600); await sleep(200); log.push('nha-ra: nhan=' + grabOn + ' ' + JSON.stringify(await pos()));
      // bảng tùy chọn: bấm thật vào từng ô, đàn phải đổi theo và bảng phải còn mở
      const keepCfg = Object.assign({}, cfg);
      openPanel(); await sleep(1500);
      const inPanel = (js) => panel.webContents.executeJavaScript(js);
      const school = (k) => win.webContents.executeJavaScript(`window.__school.cfg['${k}']`);
      const tap = async (sel) => {
        const p = await inPanel(`(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; })()`);
        for (const type of ['mouseDown', 'mouseUp']) panel.webContents.sendInputEvent({ type, x: p[0], y: p[1], button: 'left', clickCount: 1 });
        await sleep(250);
      };
      for (const [name, value] of [['species', 'guppy'], ['style', 'koi'], ['species', 'bird'], ['species', 'long'], ['long', 'gold']]) {
        await tap(`input[name=${name}][value="${value}"]`);
        log.push(`bang ${name}=${await school(name)} ${await school(name) === value && !!panel && panel.isVisible() ? 'OK' : 'SAI'} cao=${panel.getBounds().height}`);
      }
      // kéo thật hai thanh kéo từ trái sang phải
      const dbg = panel.webContents.debugger; dbg.attach('1.3');
      for (const key of ['count', 'size']) {
        const el = `document.querySelector('input[name=${key}]')`;
        const rg = await inPanel(`(() => { const r = ${el}.getBoundingClientRect(); return [r.x, r.y + r.height / 2, r.width]; })()`);
        const drag = (type, x) => dbg.sendCommand('Input.dispatchMouseEvent', { type, x: Math.round(x), y: Math.round(rg[1]), button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
        const seen = [];
        drag('mousePressed', rg[0] + 12);
        for (let i = 1; i <= 24; i++) { drag('mouseMoved', rg[0] + 12 + (rg[2] - 24) * i / 24); await sleep(30); if (i % 6 === 0) seen.push(await school(key)); }
        drag('mouseReleased', rg[0] + rg[2] - 12); await sleep(300);
        log.push(`keo ${key}=` + seen.join('>') + ' cuoi=' + await school(key) + ' luu=' + cfg[key] + ' so-con=' + await win.webContents.executeJavaScript('window.__school.fish.length'));
      }
      dbg.detach();
      const q1 = cfg.quiet; await tap('[data-sw=quiet]'); log.push('bang quiet ' + (await school('quiet') === !q1 ? 'OK' : 'SAI'));
      await tap('[data-act=bait]'); log.push('bang dan=' + await nb()); await tap('[data-act=clear]'); log.push('go=' + await nb());
      await tap('[data-act=feed]'); log.push('an=' + await win.webContents.executeJavaScript('window.__school.food.length > 0'));
      // nhân vật: chọn vào thì hết cá, chiêu chạy được, chọn lại cá thì đủ cá
      const see = (js) => win.webContents.executeJavaScript(`(() => { const s = window.__school; return ${js}; })()`);
      await tap('input[name=species][value="ninja"]'); await sleep(300);
      log.push('ninja: ca=' + await see('s.fish.length') + ' ninja=' + await see('s.nin.actors.length') + ' cao=' + panel.getBounds().height);
      let most = 0; await tap('[data-act=skill]'); for (let i = 0; i < 12; i++) { await sleep(150); most = Math.max(most, await see('s.nin.actors.length')); } log.push('phan than=' + most + ' phim-N=' + globalShortcut.isRegistered('Control+Alt+N'));
      await tap('input[name=species][value="spider"]'); await sleep(900);
      log.push('spider: ca=' + await see('s.fish.length') + ' ninja=' + await see('s.nin.actors.length') + ' spider=' + await see('s.spi.on'));
      await tap('[data-act=net]'); log.push('luoi=' + await see('s.spi.nets.length')); await tap('[data-act=skill]');
      let sat = false; for (let i = 0; i < 30 && !sat; i++) { await sleep(150); sat = await see('s.spi.state.state === "sit"'); } log.push('tha day=' + sat);
      await tap('[data-act=rescue]'); let got = 0; for (let i = 0; i < 100 && !got; i++) { await sleep(150); got = await see('s.spi.rescued'); } log.push('cuu nguoi=' + got);
      await tap('input[name=species][value="duel"]'); await sleep(700);
      log.push('dau: ca=' + await see('s.fish.length') + ' spider=' + await see('s.spi.on') + ' hoi=' + await see('s.duel.act'));
      await tap('[data-act=skill]'); let team = 0, cut = 0; for (let i = 0; i < 90 && !(team && cut > 3); i++) { await sleep(100); team = Math.max(team, await see('s.duel.clones.length')); cut = Math.max(cut, await see('s.duel.ropes.filter((r) => r.out >= 0).length')); } log.push('phan than tran dau=' + team + ' to dut=' + cut);
      await tap('[data-act=final]'); await sleep(400); log.push('nhat cuoi=' + await see('s.duel.act'));
      const shotPanel = (argv.find((a) => a.startsWith('--shot-panel=')) || '').slice(13);
      if (shotPanel) fs.writeFileSync(shotPanel, (await panel.webContents.capturePage()).toPNG());
      const pb = panel.getBounds(), wa0 = screen.getDisplayMatching(pb).workArea;
      log.push('trong-man-hinh=' + (pb.x >= wa0.x && pb.y >= wa0.y && pb.x + pb.width <= wa0.x + wa0.width && pb.y + pb.height <= wa0.y + wa0.height));
      await tap('input[name=species][value="neon"]'); log.push('ve lai ca=' + await see('s.fish.length') + '/' + cfg.count);
      await tap('.close'); log.push('dong=' + (panel === null));
      Object.assign(cfg, keepCfg); pushConfig();
      if (argv.includes('--quick')) { console.log('SELFTEST', log.join(' | ')); app.quit(); return; }
      const kinds = () => win.webContents.executeJavaScript('(() => { const v = window.__school.fish.map((f) => f.v); return v.filter((k) => k === 0).length + " neon + " + v.filter((k) => k > 0).length + " bay mau (" + new Set(v.filter((k) => k > 0)).size + " kieu)"; })()');
      log.push(cfg.species + '=' + await kinds());
      for (let i = 0; i < SPECIES.length; i++) { nextSpecies(); await sleep(300); log.push(cfg.species + '=' + await kinds()); }
      const keep = cfg.style; cfg.style = 'koi'; pushConfig(); await sleep(300); log.push('koi=' + await kinds()); cfg.style = keep; pushConfig(); await sleep(300);
      log.push('phim-C=' + globalShortcut.isRegistered('Control+Alt+C'));
      win.webContents.send('trick'); await sleep(400); log.push('bam1=' + await peek());
      win.webContents.send('trick'); await sleep(400); log.push('bam2=' + await peek());
      for (let i = 0; i < 4; i++) { await sleep(7600); log.push('tu-doi=' + await peek()); }
      console.log('SELFTEST', log.join(' | '), 'hotkey=' + globalShortcut.isRegistered('Control+Alt+H'));
      app.quit();
    }, 2500);
  }

  if (dbgArg) {
    setTimeout(async () => {
      const f0 = await win.webContents.executeJavaScript('window.__frames');
      setTimeout(async () => {
        const f1 = await win.webContents.executeJavaScript('window.__frames');
        const gs = app.getGPUFeatureStatus();
        console.log('DBG', dbgArg, 'fps=' + ((f1 - f0) / 4).toFixed(1), 'canvas2d=' + gs['2d_canvas'], 'gpu_comp=' + gs.gpu_compositing, 'raster=' + gs.rasterization);
        app.quit();
      }, 4000);
    }, 3500);
  }

  if (shotArg) {   // chụp ảnh con cá để kiểm tra (chỉ dùng khi phát triển)
    setTimeout(async () => {
      try {
        const b = await win.webContents.executeJavaScript('(() => { const f = window.__school.fish; return { x: f.reduce((a, q) => a + q.x, 0) / f.length, y: f.reduce((a, q) => a + q.y, 0) / f.length, n: f.length }; })()');
        const r = 260;
        const wb = win.getBounds();
        const x = Math.max(0, Math.round(b.x) - r), y = Math.max(0, Math.round(b.y) - r);
        const img = await win.webContents.capturePage({ x, y, width: Math.min(2 * r, wb.width - x), height: Math.min(2 * r, wb.height - y) });
        fs.writeFileSync(shotArg.slice(7), img.toPNG());
        console.log('SHOT_OK', JSON.stringify(b), JSON.stringify(wb));
      } catch (err) { console.log('SHOT_FAIL', err.message); }
    }, 5000);
  }
});

app.on('second-instance', () => { if (hidden) setHidden(false); openPanel(); });   // bấm shortcut lần nữa: mở bảng tùy chọn
app.on('activate', () => { if (app.isReady() && win) openPanel(); });      // macOS: mở lại ứng dụng thì hiện bảng
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());
