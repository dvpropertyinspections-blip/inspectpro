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
  for (const ext of ['.jpg', '.png', '.webp', '.mp4', '.webm', '.mov', '.3gp']) if (fs.existsSync(base + ext)) return base + ext;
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
const MEDIA_EXT = { png: '.png', webp: '.webp', jpeg: '.jpg', jpg: '.jpg', mp4: '.mp4', webm: '.webm', quicktime: '.mov', '3gpp': '.3gp' };
const MIME = { '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.3gp': 'video/3gpp' };
ipcMain.handle('photo-put', async (e, id, dataUrl) => {
  const m = /^data:(?:image|video)\/([\w.+-]+);base64,(.*)$/s.exec(dataUrl || ''); if (!m) throw new Error('Not an image or video');
  const ext = MEDIA_EXT[m[1].toLowerCase()] || (/^data:video/.test(dataUrl) ? '.mp4' : '.jpg');
  const old = photoFile(id); if (old && !old.endsWith(ext)) fs.unlinkSync(old);
  await fs.promises.writeFile(path.join(dataDir(), 'photos', safeId(id) + ext), Buffer.from(m[2], 'base64'));
  return true;
});
ipcMain.handle('photo-get', async (e, id) => {
  const f = photoFile(id); if (!f) return null;
  const mime = MIME[path.extname(f)] || 'image/jpeg';
  return `data:${mime};base64,` + (await fs.promises.readFile(f)).toString('base64');
});
ipcMain.handle('photo-del', async (e, id) => { const f = photoFile(id); if (f) await fs.promises.unlink(f); return true; });
ipcMain.handle('photo-all', async () => {
  const dir = path.join(dataDir(), 'photos'); const out = {};
  for (const n of fs.readdirSync(dir)) {
    if (!/\.(jpg|png|webp)$/.test(n)) continue; // videos are not part of photo migration/backup bundles
    const id = n.replace(/\.(jpg|png|webp)$/, ''); const mime = MIME[path.extname(n)] || 'image/jpeg';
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

/* ---------- Web services that block calls from pages (Twilio texting, GitHub sync) — only these hosts are allowed ---------- */
const HTTP_ALLOW = ['api.twilio.com', 'api.github.com', 'api.stripe.com', 'api.anthropic.com', 'ntfy.sh', 'www.saferproducts.gov', 'recalls-rappels.canada.ca'];
ipcMain.handle('http', async (e, { url, method, headers, body }) => {
  const u = new URL(url); if (u.protocol !== 'https:' || !HTTP_ALLOW.includes(u.hostname)) throw new Error('Host not allowed: ' + u.hostname);
  const r = await fetch(url, { method: method || 'GET', headers: headers || {}, body: method && method !== 'GET' ? body : undefined });
  let json = {}; const t = await r.text(); try { json = JSON.parse(t); } catch (err) { json = { text: t }; }
  return { status: r.status, json };
});

/* ---------- Data plate scanner: free text reader built into Windows ---------- */
ipcMain.handle('read-text', (e, images) => require('./ocr.js').readText(images));

/* ---------- E-mail the report: make PDFs, then open a ready-to-send e-mail (.eml) with them attached ---------- */
ipcMain.handle('mail-report', async (e, { to, subject, body, files, from }) => {
  const outDir = path.join(dataDir(), 'reports'); fs.mkdirSync(outDir, { recursive: true });
  const clean = s => String(s).replace(/[<>:"/\\|?*\x00-\x1f]/g, '').trim().slice(0, 120) || 'report';
  const pdfs = [];
  for (const f of files) {
    const htmlPath = path.join(app.getPath('temp'), 'inspectpro-' + Date.now() + '.html'); fs.writeFileSync(htmlPath, f.html);
    const w = new BrowserWindow({ show: false, width: 900, height: 1200, webPreferences: { sandbox: true, javascript: false } });
    await w.loadFile(htmlPath); await new Promise(r => setTimeout(r, 2500));
    const pdf = await w.webContents.printToPDF({ printBackground: true, preferCSSPageSize: true, pageSize: 'A4' });
    w.destroy(); fs.unlink(htmlPath, () => { });
    const pf = path.join(outDir, clean(f.name) + '.pdf'); fs.writeFileSync(pf, pdf); pdfs.push(pf);
  }
  const b = 'IPB' + Date.now(); const enc = s => '=?UTF-8?B?' + Buffer.from(s, 'utf8').toString('base64') + '?=';
  const wrap = s => s.replace(/(.{76})/g, '$1\r\n');
  let eml = `X-Unsent: 1\r\nTo: ${to.join(', ')}\r\n${from ? `From: ${from}\r\n` : ''}Subject: ${enc(subject)}\r\nMIME-Version: 1.0\r\nContent-Type: multipart/mixed; boundary="${b}"\r\n\r\n--${b}\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${wrap(Buffer.from(body, 'utf8').toString('base64'))}\r\n`;
  for (const pf of pdfs) eml += `--${b}\r\nContent-Type: application/pdf; name="${path.basename(pf)}"\r\nContent-Disposition: attachment; filename="${path.basename(pf)}"\r\nContent-Transfer-Encoding: base64\r\n\r\n${wrap(fs.readFileSync(pf).toString('base64'))}\r\n`;
  eml += `--${b}--\r\n`;
  const ef = path.join(outDir, clean(subject) + '.eml'); fs.writeFileSync(ef, eml);
  const err = await shell.openPath(ef);
  if (err) { shell.showItemInFolder(pdfs[0]); shell.openExternal(`mailto:${to.join(',')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body + '\n\n(Attach the PDF report from the folder that just opened.)')}`); }
  return { opened: !err, pdfs, eml: ef };
});

/* ---------- PDF from HTML (reports, invoices) ---------- */
async function htmlToPdf(html) {
  const htmlPath = path.join(app.getPath('temp'), 'inspectpro-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.html'); fs.writeFileSync(htmlPath, html);
  const w = new BrowserWindow({ show: false, width: 900, height: 1200, webPreferences: { sandbox: true, javascript: false } });
  try {
    await w.loadFile(htmlPath);
    await w.webContents.executeJavaScript('1').catch(() => { });
    await new Promise(r => setTimeout(r, 1500));
    return await w.webContents.printToPDF({ printBackground: true, preferCSSPageSize: true, pageSize: 'A4' });
  } finally { w.destroy(); fs.unlink(htmlPath, () => { }); }
}
ipcMain.handle('print-pdf', async (e, { html }) => (await htmlToPdf(html)).toString('base64'));
/* E-mail ready-made PDFs: write them to "reports" and open a ready-to-send e-mail (.eml) with them attached */
ipcMain.handle('mail-files', async (e, { to, subject, body, files, from }) => {
  const outDir = path.join(dataDir(), 'reports'); fs.mkdirSync(outDir, { recursive: true });
  const clean = s => String(s).replace(/[<>:"/\\|?*\x00-\x1f]/g, '').trim().slice(0, 120) || 'file';
  const saved = files.map(f => { const pf = path.join(outDir, clean(f.name)); fs.writeFileSync(pf, Buffer.from(f.b64, 'base64')); return pf; });
  const b = 'IPB' + Date.now(); const enc = s => '=?UTF-8?B?' + Buffer.from(s, 'utf8').toString('base64') + '?=';
  const wrap = s => s.replace(/(.{76})/g, '$1\r\n');
  let eml = `X-Unsent: 1\r\nTo: ${to.join(', ')}\r\n${from ? `From: ${from}\r\n` : ''}Subject: ${enc(subject)}\r\nMIME-Version: 1.0\r\nContent-Type: multipart/mixed; boundary="${b}"\r\n\r\n--${b}\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${wrap(Buffer.from(body, 'utf8').toString('base64'))}\r\n`;
  for (const pf of saved) { const nm = path.basename(pf); eml += `--${b}\r\nContent-Type: application/pdf; name="${nm}"\r\nContent-Disposition: attachment; filename="${nm}"\r\nContent-Transfer-Encoding: base64\r\n\r\n${wrap(fs.readFileSync(pf).toString('base64'))}\r\n`; }
  eml += `--${b}--\r\n`;
  const ef = path.join(outDir, clean(subject) + '.eml'); fs.writeFileSync(ef, eml);
  if (mailApp === 'gmail') { if (saved[0]) shell.showItemInFolder(saved[0]); openLink(`mailto:${to.join(',')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`); return { opened: false, gmail: true, files: saved, eml: ef }; }
  const err = await shell.openPath(ef);
  if (err) { shell.showItemInFolder(saved[0]); shell.openExternal(`mailto:${to.join(',')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body + '\n\n(Attach the PDF from the folder that just opened.)')}`); }
  return { opened: !err, files: saved, eml: ef };
});
/* Gmail in the browser instead of a mail program (most users read mail in Gmail on the web) */
let mailApp = 'gmail';
ipcMain.handle('set-mail-app', (e, v) => { mailApp = v === 'program' ? 'program' : 'gmail'; return mailApp; });
function gmailUrl(mailto) {
  const u = new URL(mailto); const q = u.searchParams; const to = decodeURIComponent(u.pathname || '');
  const p = new URLSearchParams({ view: 'cm', fs: '1' }); if (to) p.set('to', to); if (q.get('cc')) p.set('cc', q.get('cc')); if (q.get('bcc')) p.set('bcc', q.get('bcc'));
  if (q.get('subject')) p.set('su', q.get('subject')); if (q.get('body')) p.set('body', q.get('body').slice(0, 6000));
  return 'https://mail.google.com/mail/?' + p.toString();
}
function openLink(url) { if (mailApp === 'gmail' && /^mailto:/i.test(url)) { try { return shell.openExternal(gmailUrl(url)); } catch (err) { } } return shell.openExternal(url); }
/* Save a file (PDF) with a normal "Save as" box */
ipcMain.handle('save-file', async (e, { name, b64 }) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), name), filters: [{ name: 'PDF', extensions: ['pdf'] }, { name: 'All files', extensions: ['*'] }] });
  if (r.canceled || !r.filePath) return null; fs.writeFileSync(r.filePath, Buffer.from(b64, 'base64')); shell.openPath(r.filePath); return r.filePath;
});

/* ---------- Send e-mail through the user's own mail server (automatic reminders, receipts, reports) ---------- */
let nodemailer = null; try { nodemailer = require('nodemailer'); } catch (e) { }
ipcMain.handle('smtp-send', async (e, o) => {
  if (!nodemailer) throw new Error('E-mail sending is not available in this version');
  const port = +o.port || 465; const secure = o.secure !== false && port === 465 ? true : !!o.secure && port !== 587;
  const t = nodemailer.createTransport({ host: o.host, port, secure, auth: { user: o.user, pass: o.pass }, requireTLS: !secure, connectionTimeout: 20000, greetingTimeout: 15000, socketTimeout: 60000 });
  const to = (o.to || []).filter(Boolean); if (!to.length) throw new Error('No recipient');
  const info = await t.sendMail({ from: o.fromName ? { name: o.fromName, address: o.from } : o.from, to: to.join(', '), replyTo: o.replyTo || undefined, subject: o.subject || '', text: o.text || '',
    attachments: (o.files || []).map(f => ({ filename: f.name, content: Buffer.from(f.b64, 'base64'), contentType: /\.pdf$/i.test(f.name) ? 'application/pdf' : undefined })) });
  return { id: info.messageId, accepted: info.accepted };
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
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^(https?|mailto|tel|sms):/i.test(url)) openLink(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); openLink(url); } });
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
