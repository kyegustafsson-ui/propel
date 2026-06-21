const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

// Check if running in development mode (electron from node_modules or NODE_ENV set)
const isDev = process.env.NODE_ENV === 'development' || process.defaultApp === true || /[\\/]electron[\\/]/.test(process.execPath);

let mainWindow;
let tradesData = { trades: [], patterns: [] };

const getDataPath = () => {
  const appDataPath = path.join(os.homedir(), 'AppData', 'Local', 'trading-journal-app');
  if (!fs.existsSync(appDataPath)) {
    fs.mkdirSync(appDataPath, { recursive: true });
  }
  return path.join(appDataPath, 'trades.json');
};

const initializeDatabase = () => {
  const dataPath = getDataPath();

  // Load existing data or create new
  if (fs.existsSync(dataPath)) {
    try {
      tradesData = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    } catch (e) {
      tradesData = { trades: [], patterns: [], weeklyGoals: [] };
    }
  }

  // Ensure weeklyGoals exists
  if (!tradesData.weeklyGoals) {
    tradesData.weeklyGoals = [];
  }

  // Initialize default patterns if not present
  const defaultPatterns = [
    { id: 1, name: 'Displacement', description: 'Huge displacement candle' },
    { id: 2, name: 'IFVG', description: 'Intermediate Fair Value Gap confirmation' },
    { id: 3, name: 'Neutral Bias + LTF', description: 'Neutral on HTF, LTF picks direction' },
    { id: 4, name: 'TP Overrun', description: 'TP set above liquidity draw, not at it' },
    { id: 5, name: 'Clean HTF', description: 'Clear HTF structure, no chop' },
    { id: 6, name: 'Poor Delivery Filter', description: 'Weird wicks on 3m = sit out' }
  ];

  if (tradesData.patterns.length === 0) {
    tradesData.patterns = defaultPatterns;
  }

  saveData();
};

const saveData = () => {
  const dataPath = getDataPath();
  fs.writeFileSync(dataPath, JSON.stringify(tradesData, null, 2));
};

const createWindow = () => {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      enableRemoteModule: false,
      sandbox: true
    }
  });

  const startUrl = isDev
    ? 'http://localhost:3000'
    : `file://${path.join(__dirname, '../build/index.html')}`;

  mainWindow.loadURL(startUrl);

  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
};

app.on('ready', () => {
  initializeDatabase();
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

// IPC Handlers
ipcMain.handle('log-trade', (event, tradeData) => {
  try {
    const newTrade = {
      id: tradesData.trades.length + 1,
      ...tradeData,
      violations: tradeData.violations || [],
      createdAt: new Date().toISOString()
    };

    tradesData.trades.push(newTrade);
    saveData();

    return { success: true, id: newTrade.id };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('get-trades', (event) => {
  try {
    const trades = [...tradesData.trades].sort((a, b) => {
      const dateComp = new Date(b.date) - new Date(a.date);
      if (dateComp !== 0) return dateComp;
      return (b.entryTime || '').localeCompare(a.entryTime || '');
    });
    return trades;
  } catch (error) {
    return { error: error.message };
  }
});

ipcMain.handle('get-patterns', (event) => {
  try {
    return tradesData.patterns;
  } catch (error) {
    return { error: error.message };
  }
});

ipcMain.handle('get-account-stats', (event) => {
  try {
    const allTrades = tradesData.trades;
    const wins = allTrades.filter(t => t.result === 'WIN').length;
    const losses = allTrades.filter(t => t.result === 'LOSS').length;
    const winRate = allTrades.length > 0 ? (wins / allTrades.length * 100).toFixed(2) : 0;

    const bySetup = {};
    allTrades.forEach(trade => {
      if (!bySetup[trade.setupType]) {
        bySetup[trade.setupType] = { total: 0, wins: 0, winRate: 0 };
      }
      bySetup[trade.setupType].total++;
      if (trade.result === 'WIN') bySetup[trade.setupType].wins++;
    });

    Object.keys(bySetup).forEach(setup => {
      bySetup[setup].winRate = (bySetup[setup].wins / bySetup[setup].total * 100).toFixed(2);
    });

    return {
      totalTrades: allTrades.length,
      wins,
      losses,
      winRate,
      bySetup
    };
  } catch (error) {
    return { error: error.message };
  }
});

// Weekly Goals Handlers
ipcMain.handle('get-weekly-goals', (event, week) => {
  try {
    const goals = tradesData.weeklyGoals.filter(g => g.week === week);
    return goals;
  } catch (error) {
    return { error: error.message };
  }
});

ipcMain.handle('add-weekly-goal', (event, goal) => {
  try {
    tradesData.weeklyGoals.push(goal);
    saveData();
    return { success: true, id: goal.id };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('update-weekly-goal', (event, id, updates) => {
  try {
    const goal = tradesData.weeklyGoals.find(g => g.id === id);
    if (goal) {
      Object.assign(goal, updates);
      saveData();
      return { success: true };
    }
    return { success: false, error: 'Goal not found' };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('delete-weekly-goal', (event, id) => {
  try {
    tradesData.weeklyGoals = tradesData.weeklyGoals.filter(g => g.id !== id);
    saveData();
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('delete-trade', (event, tradeId) => {
  try {
    tradesData.trades = tradesData.trades.filter(t => t.id !== tradeId);
    saveData();
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('sync-to-memory', (event, tradeData) => {
  try {
    const tradingFolder = path.join(os.homedir(), 'OneDrive', 'Documents', 'Claude', 'Projects', 'Trading');
    const fileName = `trade_${tradeData.date.replace(/-/g, '')}.md`;
    const filePath = path.join(tradingFolder, fileName);

    const violations = tradeData.violations || [];
    const violationsList = violations.length > 0
      ? violations.map(v => `- ${v}`).join('\n')
      : '- None';

    const content = `# Trade Log — ${tradeData.date}

**Account:** ${tradeData.account} | **Patterns:** ${(tradeData.patterns || []).join(', ') || 'N/A'}

---

## Trade Details

| Field | Value |
|-------|-------|
| Direction | ${tradeData.direction} |
| Entry | ${tradeData.entryPrice} @ ${tradeData.entryTime} |
| Exit | ${tradeData.exitPrice} @ ${tradeData.exitTime || 'pending'} |
| Stop Loss | ${tradeData.stopLoss} |
| Take Profit | ${tradeData.takeProfit} |
| R:R | ${tradeData.riskReward || 'N/A'} |
| Result | **${tradeData.result}** |
| Emotion | ${tradeData.emotion} |
| Grade | **${tradeData.grade}** |

---

## Rule Violations

${violationsList}

---

## Notes

${tradeData.notes || 'No additional notes.'}

---

*Trade logged — ${new Date().toISOString()}*
`;

    fs.writeFileSync(filePath, content);
    return { success: true, filePath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});
