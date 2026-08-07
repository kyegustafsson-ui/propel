const { app, BrowserWindow, Menu, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const { autoUpdater } = require('electron-updater');
const log = require('electron-log');

// Configure logging
log.transports.file.level = 'info';
autoUpdater.logger = log;

// ---- Sentry crash reporting ----
// Gated on SENTRY_DSN env var — set it at build time in the shell before
// running electron-release-win (e.g. `set SENTRY_DSN=https://...@sentry.io/123`).
// Without a DSN, this is a no-op and the app boots normally. The renderer's
// Sentry SDK inherits config from this main-process init via IPC.
try {
  if (process.env.SENTRY_DSN) {
    // eslint-disable-next-line global-require
    const { init: sentryInit } = require('@sentry/electron/main');
    sentryInit({
      dsn: process.env.SENTRY_DSN,
      release: `propel@${require('../package.json').version}`,
      environment: app.isPackaged ? 'production' : 'development',
      tracesSampleRate: 0,          // error reporting only, no performance tracing
      autoSessionTracking: false    // opt out of the "sessions" metric — not useful here
    });
    log.info('[sentry] initialized');
  } else {
    log.info('[sentry] no DSN set, skipping init');
  }
} catch (e) {
  // Never let Sentry init failure crash the app. Log and continue.
  log.error('[sentry] init failed:', e && e.message);
}

// Force the app's display name so window titles, taskbar, alt-tab, etc.
// always read "Propel" — not "propel v1.7.x" or anything pulled from package.json.
app.setName('Propel');

let mainWindow;

// Detect if running in development mode
const isDev = !app.isPackaged;

// Create the browser window
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    title: 'Propel',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      enableRemoteModule: false,
      nodeIntegration: false
    },
    icon: path.join(__dirname, '../build/icon.ico')
  });

  // Prevent the HTML <title> from overriding our explicit window title.
  // Without this, any future change to public/index.html's <title> would
  // bleed through to the window chrome.
  mainWindow.on('page-title-updated', (e) => e.preventDefault());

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

  // Check for updates (production only)
  if (!isDev) {
    setTimeout(() => {
      autoUpdater.checkForUpdatesAndNotify();
    }, 5000); // Wait 5 seconds for app to fully load

    // Check for updates every hour
    setInterval(() => {
      autoUpdater.checkForUpdates();
    }, 60 * 60 * 1000);

    // Retry on focus — covers ERR_NETWORK_IO_SUSPENDED from wake-from-sleep,
    // VPN reconnect, wifi drop+recover etc. Throttled so we don't hammer GH.
    let lastFocusCheck = Date.now();
    mainWindow.on('focus', () => {
      if (Date.now() - lastFocusCheck > 5 * 60 * 1000) {
        lastFocusCheck = Date.now();
        autoUpdater.checkForUpdates();
      }
    });
  }
}

// Auto-updater event handlers
autoUpdater.on('checking-for-update', () => {
  log.info('Checking for updates...');
});

autoUpdater.on('update-available', (info) => {
  log.info(`Update available: v${info.version}`);
  if (mainWindow) {
    mainWindow.webContents.send('update-available', {
      version: info.version,
      releaseDate: info.releaseDate
    });
  }
});

autoUpdater.on('update-not-available', () => {
  log.info('App is up to date');
});

autoUpdater.on('error', (err) => {
  log.error('Update error:', err);
  if (mainWindow) {
    mainWindow.webContents.send('update-error', err.message);
  }
});

autoUpdater.on('download-progress', (progressObj) => {
  log.info(`Download progress: ${Math.round(progressObj.percent)}%`);
  if (mainWindow) {
    mainWindow.webContents.send('download-progress', {
      percent: Math.round(progressObj.percent),
      transferred: progressObj.transferred,
      total: progressObj.total
    });
  }
});

autoUpdater.on('update-downloaded', (info) => {
  log.info(`Update downloaded: v${info.version}`);
  if (mainWindow) {
    mainWindow.webContents.send('update-downloaded', {
      version: info.version
    });
  }
});

// App event listeners
app.on('ready', createWindow);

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

// Create application menu
const createMenu = () => {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Exit',
          accelerator: 'CmdOrCtrl+Q',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' }
      ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About',
          click: () => {
            // TODO: Show about dialog
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
};

app.on('ready', createMenu);

// ---- Durable disk backups ----
const backupDir = () => {
  const dir = path.join(app.getPath('userData'), 'backups');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
};

ipcMain.handle('backup:save', (event, data) => {
  try {
    const dir = backupDir();
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    fs.writeFileSync(path.join(dir, `backup-${stamp}.json`), JSON.stringify(data, null, 2));
    const files = fs.readdirSync(dir).filter((x) => x.startsWith('backup-') && x.endsWith('.json')).sort();
    while (files.length > 20) {
      const old = files.shift();
      try { fs.unlinkSync(path.join(dir, old)); } catch (e) { /* ignore */ }
    }
    return { success: true };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('backup:latest', () => {
  try {
    const dir = backupDir();
    const files = fs.readdirSync(dir).filter((x) => x.startsWith('backup-') && x.endsWith('.json')).sort();
    if (!files.length) return { success: true, data: null };
    const latest = files[files.length - 1];
    const data = JSON.parse(fs.readFileSync(path.join(dir, latest), 'utf-8'));
    return { success: true, data, file: latest, dir };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('backup:info', () => {
  try {
    const dir = backupDir();
    const files = fs.readdirSync(dir).filter((x) => x.startsWith('backup-') && x.endsWith('.json')).sort();
    return { success: true, count: files.length, latest: files.length ? files[files.length - 1] : null, dir };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

// IPC handlers
ipcMain.on('restart-app', () => {
  autoUpdater.quitAndInstall();
});

module.exports = { mainWindow };
