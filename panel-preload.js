const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('panelHost', {
  get: () => ipcRenderer.invoke('panel:get'),
  onState: (fn) => ipcRenderer.on('state', (_e, st) => fn(st)),
  set: (key, value) => ipcRenderer.send('panel:set', key, value),
  act: (name) => ipcRenderer.send('panel:act', name),
  height: (h) => ipcRenderer.send('panel:height', h),
  close: () => ipcRenderer.send('panel:close'),
});
