const { contextBridge, ipcRenderer } = require('electron');

// Expose limited APIs to the renderer process
contextBridge.exposeInMainWorld('electron', {
  // App info
  getVersion: () => require('../package.json').version,

  // Auto-updater
  onUpdateAvailable: (callback) => {
    ipcRenderer.on('update-available', callback);
  },
  onUpdateDownloaded: (callback) => {
    ipcRenderer.on('update-downloaded', callback);
  },
  onDownloadProgress: (callback) => {
    ipcRenderer.on('download-progress', callback);
  },
  onUpdateError: (callback) => {
    ipcRenderer.on('update-error', callback);
  },
  restartApp: () => {
    ipcRenderer.send('restart-app');
  },

  // Durable disk backups (desktop only)
  backup: {
    save: (data) => ipcRenderer.invoke('backup:save', data),
    latest: () => ipcRenderer.invoke('backup:latest'),
    info: () => ipcRenderer.invoke('backup:info')
  }
});
