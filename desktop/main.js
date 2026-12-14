// InspectPro for Windows — Electron main process.
// Data is stored as plain files in "Documents\InspectPro Data" (changeable in Settings → Backup & Data):
//   inspectpro-data.json   all inspections, contacts, templates, settings
//   photos\<id>.jpg        every photo
//   backups\               an automatic copy each day (last 60 days kept)
const { app, BrowserWindow, ipcMain, shell, dialog, Menu } = require('electron');
const fs = require('fs');
const path = require('path');

const DATA_FILE = 'inspectpro-data.json';
const cfgPath = () => path.join(app.getPath('userData'), 'config.json');
function readCfg() { try { return JSON.parse(fs.readFileSync(cfgPath(), 'utf8')); } catch (e) { return {}; } }
function writeCfg(c) { fs.mkdirSync(path.dirname(cfgPath()), { recursive: true }); fs.writeFileSync(cfgPath(), JSON.stringify(c, null, 2)); }
function dataDir() {
  const d = readCfg().dataDir || path.join(app.getPath('documents'), 'InspectPro Data');
  fs.mkdirSync(path.join(d, 'photos'), { recursive: true });
  fs.mkdirSync(path.join(d, 'backups'), { recursive: true });
  return d;
}
const safeId = id => String(id).replace(/[^\w.-]/g, '_');
function photoFile(id) {
  const base = path.join(dataDir(), 'photos', safeId(id));
  for (const ext of ['.jpg', '.png', '.webp']) if (fs.existsSync(base + ext)) return base + ext;
  return null;
}

/* ---------- database ---------- */
ipcMain.on('db-load', e => {
  try { e.returnValue = fs.readFileSync(path.join(dataDir(), DATA_FILE), 'utf8') || null; }
  catch (err) { e.returnValue = null; }
});
ipcMain.handle('db-save', async (e, json) => {
  const d = dataDir(); const f = path.join(d, DATA_FILE); const tmp = f + '.tmp';
  await fs.promises.writeFile(tmp, json, 'utf8');
  await fs.promises.rename(tmp, f);
  if (json) {
    const day = new Date().toISOString().slice(0, 10);
    const b = path.join(d, 'backups', `inspectpro-${day}.json`);
    if (!fs.existsSync(b)) {
      await fs.promises.copyFile(f, b);
      const old = fs.readdirSync(path.join(d, 'backups')).filter(n => /^inspectpro-\d{4}-\d\d-\d\d\.json$/.test(n)).sort();
      old.slice(0, Math.max(0, old.length - 60)).forEach(n => fs.unlink(path.join(d, 'backups', n), () => { }));
    }
  }
  return true;
});

/* ---------- photos ---------- */
ipcMain.handle('photo-put', async (e, id, dataUrl) => {
  const m = /^data:image\/(\w+);base64,(.*)$/s.exec(dataUrl || ''); if (!m) throw new Error('Not an image');
  const ext = m[1] === 'png' ? '.png' : m[1] === 'webp' ? '.webp' : '.jpg';
  const old = photoFile(id); if (old && !old.endsWith(ext)) fs.unlinkSync(old);
  await fs.promises.writeFile(path.join(dataDir(), 'photos', safeId(id) + ext), Buffer.from(m[2], 'base64'));
  return true;
});
ipcMain.handle('photo-get', async (e, id) => {
  const f = photoFile(id); if (!f) return null;
  const mime = f.endsWith('.png') ? 'image/png' : f.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
  return `data:${mime};base64,` + (await fs.promises.readFile(f)).toString('base64');
});
ipcMain.handle('photo-del', async (e, id) => { const f = photoFile(id); if (f) await fs.promises.unlink(f); return true; });
ipcMain.handle('photo-all', async () => {
  const dir = path.join(dataDir(), 'photos'); const out = {};
  for (const n of fs.readdirSync(dir)) {
    const id = n.replace(/\.(jpg|png|webp)$/, ''); const mime = n.endsWith('.png') ? 'image/png' : n.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
    out[id] = `data:${mime};base64,` + fs.readFileSync(path.join(dir, n)).toString('base64');
  }
  return out;
});

/* ---------- folder ---------- */
ipcMain.handle('info', () => ({ dataDir: dataDir(), version: app.getVersion() }));
ipcMain.handle('open-dir', () => shell.openPath(dataDir()));
ipcMain.handle('choose-dir', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Choose where InspectPro saves its data', properties: ['openDirectory', 'createDirectory'] });
  if (r.canceled || !r.filePaths[0]) return null;
  const from = dataDir(); const to = path.join(r.filePaths[0], 'InspectPro Data');
  if (path.resolve(from) === path.resolve(to)) return to;
  fs.mkdirSync(to, { recursive: true });
  fs.cpSync(from, to, { recursive: true, force: false, errorOnExist: false });
  const c = readCfg(); c.dataDir = to; writeCfg(c);
  return dataDir();
});

/* ---------- Stripe (called from here so the browser security rules don't block it) ---------- */
ipcMain.handle('stripe', async (e, { method, path: p, body, key }) => {
  if (!/^[a-z_/]+[\w\-/?=&%.]*$/i.test(p)) throw new Error('Bad Stripe path');
  const r = await fetch('https://api.stripe.com/v1/' + p, {
    method, headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: method === 'GET' ? undefined : body || ''
  });
  let json = {}; try { json = await r.json(); } catch (err) { }
  return { status: r.status, json };
});

/* ---------- window ---------- */
let win;
function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 920, minWidth: 900, minHeight: 600, title: 'InspectPro', backgroundColor: '#f2f4f6',
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: true }
  });
  win.removeMenu();
  // Remember permissions: microphone, camera, clipboard and notifications are allowed once and never asked again.
  const ALLOW = ['media', 'microphone', 'camera', 'clipboard-read', 'clipboard-sanitized-write', 'notifications', 'fullscreen', 'speaker-selection'];
  win.webContents.session.setPermissionRequestHandler((wc, perm, cb) => cb(ALLOW.includes(perm)));
  win.webContents.session.setPermissionCheckHandler((wc, perm) => ALLOW.includes(perm));
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  // Links (email, maps, Stripe, PayPal…) open in the normal browser / email program
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^(https?|mailto|tel|sms):/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); shell.openExternal(url); } });
  // Right-click menu with copy/paste and spelling suggestions
  win.webContents.on('context-menu', (e, p) => {
    const items = p.dictionarySuggestions.slice(0, 5).map(s => ({ label: s, click: () => win.webContents.replaceMisspelling(s) }));
    if (items.length) items.push({ type: 'separator' });
    items.push({ role: 'cut', enabled: p.editFlags.canCut }, { role: 'copy', enabled: p.editFlags.canCopy }, { role: 'paste', enabled: p.editFlags.canPaste }, { role: 'selectAll' });
    Menu.buildFromTemplate(items).popup();
  });
  // Ctrl+R reload, Ctrl+Shift+I developer tools, F11 full screen
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return;
    if (i.control && i.key.toLowerCase() === 'r') win.reload();
    if (i.control && i.shift && i.key.toLowerCase() === 'i') win.webContents.toggleDevTools();
    if (i.key === 'F11') win.setFullScreen(!win.isFullScreen());
  });
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(createWindow);
  app.on('window-all-closed', () => app.quit());
}
