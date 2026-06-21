const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tradingAPI', {
  logTrade: (tradeData) => ipcRenderer.invoke('log-trade', tradeData),
  getTrades: () => ipcRenderer.invoke('get-trades'),
  getPatterns: () => ipcRenderer.invoke('get-patterns'),
  getAccountStats: () => ipcRenderer.invoke('get-account-stats'),
  syncToMemory: (tradeData) => ipcRenderer.invoke('sync-to-memory', tradeData),
  deleteTrade: (tradeId) => ipcRenderer.invoke('delete-trade', tradeId),
  getWeeklyGoals: (week) => ipcRenderer.invoke('get-weekly-goals', week),
  addWeeklyGoal: (goal) => ipcRenderer.invoke('add-weekly-goal', goal),
  updateWeeklyGoal: (id, updates) => ipcRenderer.invoke('update-weekly-goal', id, updates),
  deleteWeeklyGoal: (id) => ipcRenderer.invoke('delete-weekly-goal', id)
});
