const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fishHost', {
  onCursor: (fn) => ipcRenderer.on('cursor', (_e, x, y) => fn(x, y)),
  onConfig: (fn) => ipcRenderer.on('config', (_e, cfg) => fn(cfg)),
  onFeed: (fn) => ipcRenderer.on('feed', (_e, x) => fn(x)),
  onTrick: (fn) => ipcRenderer.on('trick', () => fn()),
  onBait: (fn) => ipcRenderer.on('bait', (_e, mode) => fn(mode)),
  onScreens: (fn) => ipcRenderer.on('screens', (_e, list) => fn(list)),
  onSkill: (fn) => ipcRenderer.on('skill', (_e, name) => fn(name)),
  grab: (on) => ipcRenderer.send('grab', on),
  icon: (dataUrl) => ipcRenderer.send('icon', dataUrl),
});
