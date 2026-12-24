// Free text reader for data plates: uses the text recognition built into Windows 10/11. Nothing leaves the computer.
const fs = require('fs'), os = require('os'), path = require('path'), { execFile } = require('child_process');
async function readText(images) {
  if (!Array.isArray(images) || !images.length || images.length > 8) throw new Error('No photos to read');
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'inspectpro-ocr-'));
  try {
    const list = [];
    for (const [n, d] of images.entries()) {
      const m = /^data:image\/(png|jpeg);base64,(.*)$/s.exec(d || ''); if (!m) throw new Error('Not a photo');
      const f = path.join(dir, n + (m[1] === 'png' ? '.png' : '.jpg')); await fs.promises.writeFile(f, Buffer.from(m[2], 'base64')); list.push(f);
    }
    // The script is copied out because PowerShell cannot open files inside the packaged app.
    const ps = path.join(dir, 'ocr.ps1'), lf = path.join(dir, 'list.txt');
    await fs.promises.writeFile(ps, '\ufeff' + fs.readFileSync(path.join(__dirname, 'ocr.ps1'), 'utf8').replace(/^\ufeff/, '')); await fs.promises.writeFile(lf, list.join('\r\n'), 'utf8');
    const exe = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    const out = await new Promise((ok, no) => execFile(exe, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', ps, '-List', lf], { windowsHide: true, timeout: 60000, maxBuffer: 2e7, encoding: 'utf8' }, (e, so, se) => e ? no(new Error('Windows text reader: ' + String(se || e.message).trim().split('\n')[0])) : ok(so)));
    return out.split(/\r?\n/).filter(l => l.trim().startsWith('{')).map(l => JSON.parse(l).lines || []);
  } finally { fs.promises.rm(dir, { recursive: true, force: true }).catch(() => { }); }
}
module.exports = { readText };
