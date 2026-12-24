// Safe bridge between the InspectPro page and the Windows file system (nothing else is exposed).
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('inspectproDesktop', {
  loadDB: () => ipcRenderer.sendSync('db-load'),
  saveDB: json => ipcRenderer.invoke('db-save', json),
  photoPut: (id, dataUrl) => ipcRenderer.invoke('photo-put', id, dataUrl),
  photoGet: id => ipcRenderer.invoke('photo-get', id),
  photoDel: id => ipcRenderer.invoke('photo-del', id),
  photoAll: () => ipcRenderer.invoke('photo-all'),
  info: () => ipcRenderer.invoke('info'),
  openDir: () => ipcRenderer.invoke('open-dir'),
  chooseDir: () => ipcRenderer.invoke('choose-dir'),
  stripe: req => ipcRenderer.invoke('stripe', req),
  http: req => ipcRenderer.invoke('http', req),
  mailReport: req => ipcRenderer.invoke('mail-report', req),
  printPDF: req => ipcRenderer.invoke('print-pdf', req),
  mailFiles: req => ipcRenderer.invoke('mail-files', req),
  setMailApp: v => ipcRenderer.invoke('set-mail-app', v),
  saveFile: req => ipcRenderer.invoke('save-file', req),
  readText: images => ipcRenderer.invoke('read-text', images),
  smtpSend: req => ipcRenderer.invoke('smtp-send', req)
});
