# Auto-Update & Release Management

**Version:** 1.2.2  
**Status:** Auto-updates enabled (GitHub Releases)

How to release updates and manage app versions.

---

## How It Works

### Users (Auto-Update)

1. App launches
2. Checks GitHub Releases for new version
3. If update available → Notification appears
4. User clicks "Update Now"
5. Download in background
6. Once complete → "Restart to Install"
7. App restarts with new version
8. **Zero manual intervention needed**

### Developers (Release Process)

1. Update version in `package.json`
2. Build: `npm run electron-build-win`
3. Push .exe to GitHub Releases
4. electron-updater auto-detects new release
5. Users get update notification

---

## Setup: GitHub Releases

### Step 1: Create GitHub Repository

```bash
# If not already done
git init
git add .
git commit -m "Initial commit - v1.2.2"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/trading-journal-app.git
git push -u origin main
```

### Step 2: Verify Configuration

Check `electron-builder.yml`:

```yaml
publish:
  provider: github
  owner: YOUR_GITHUB_USERNAME
  repo: trading-journal-app
```

Replace `YOUR_GITHUB_USERNAME` with your actual GitHub username.

### Step 3: Generate GitHub Personal Access Token

1. Go to https://github.com/settings/tokens
2. Click "Generate new token"
3. Select scopes:
   - `public_repo` (if repo is public)
   - `repo` (if repo is private)
4. Copy token
5. Set environment variable:

**Windows (PowerShell):**
```powershell
$env:GH_TOKEN = "your_token_here"
```

**Windows (Command Prompt):**
```cmd
set GH_TOKEN=your_token_here
```

**Or in .env file:**
```
GH_TOKEN=your_token_here
```

---

## Releasing an Update

### 1. Update Version

Edit `package.json`:

```json
{
  "name": "trading-journal-app",
  "version": "1.2.3"  // Changed from 1.2.2
}
```

Follow [Semantic Versioning](https://semver.org/):
- **MAJOR.MINOR.PATCH** (e.g., 1.2.3)
- MAJOR: Breaking changes
- MINOR: New features (backward compatible)
- PATCH: Bug fixes

### 2. Commit Changes

```bash
git add package.json
git commit -m "Bump version to 1.2.3"
git push origin main
```

### 3. Build for Release

```powershell
npm run electron-build-win
```

This creates `dist/TradingJournal-1.2.3.exe`

### 4. Create GitHub Release

**Option A: Via GitHub Web UI**

1. Go to your repo: `https://github.com/YOUR_USERNAME/trading-journal-app`
2. Click "Releases" (right sidebar)
3. Click "Create a new release"
4. Tag: `v1.2.3` (matches package.json version)
5. Title: `Trading Journal v1.2.3`
6. Description: Write release notes (features, fixes, known issues)
7. Upload file: Drag `TradingJournal-1.2.3.exe` into the box
8. Click "Publish release"

**Option B: Via Command Line (gh cli)**

```bash
# Install GitHub CLI if needed
# https://cli.github.com

gh release create v1.2.3 \
  --title "Trading Journal v1.2.3" \
  --notes "Release notes here" \
  dist/TradingJournal-1.2.3.exe
```

### 5. Users Get Notified

- Next time app launches, it checks GitHub
- Detects new version 1.2.3
- Shows update notification
- User clicks "Update"
- Download happens in background
- User clicks "Restart to Install"
- App updates and restarts

---

## Release Notes Template

**GitHub Release Description:**

```markdown
## 🎉 What's New in v1.2.3

### ✨ Features
- Feature 1 description
- Feature 2 description

### 🐛 Bug Fixes
- Fixed issue with trade validation
- Fixed theme persistence on restart

### 📈 Improvements
- Improved performance when loading 1000+ trades
- Better error messages for invalid data

### 🔧 Technical
- Updated dependency versions
- Fixed TypeScript type warnings

### Known Issues
- None at this time

### Installation
Download `TradingJournal-1.2.3.exe` and run it. Existing installations will auto-update.
```

---

## Auto-Update Flow (Technical)

**electron/main.js** handles updates:

```javascript
// Check for updates every 5 seconds after app loads
setTimeout(() => {
  autoUpdater.checkForUpdatesAndNotify();
}, 5000);

// Send update events to React UI
autoUpdater.on('update-available', (info) => {
  mainWindow.webContents.send('update-available', {
    version: info.version
  });
});

autoUpdater.on('update-downloaded', (info) => {
  mainWindow.webContents.send('update-downloaded', {
    version: info.version
  });
});
```

**React Components** receive updates:

```javascript
// In useEffect or component
ipcRenderer.on('update-available', (event, { version }) => {
  console.log(`Update available: v${version}`);
  // Show notification to user
});

ipcRenderer.on('update-downloaded', (event, { version }) => {
  console.log(`Update ready to install`);
  // Show "Restart" button to user
});
```

**User restarts app:**

```javascript
// When user clicks "Restart Now"
ipcRenderer.send('restart-app');

// electron/main.js receives it
ipcMain.on('restart-app', () => {
  autoUpdater.quitAndInstall();
});
```

---

## Troubleshooting

### Users Don't See Update Notification

**Check:**
- Version in package.json matches release tag (e.g., both say 1.2.3)
- Release is published on GitHub (not in draft)
- .exe file is attached to release
- User's version is older than release version

**Fix:**
- Verify GitHub release is "Published" (not draft)
- Check release tag format: must be `vX.Y.Z`
- Re-download app and check version: Help → About

### Update Downloaded But Won't Install

**Check:**
- App was closed properly (not force-killed)
- Disk has space for installation
- User has permissions to write to Program Files

**Fix:**
- Ask user to restart app manually
- If still stuck, uninstall and reinstall fresh .exe

### electron-updater Can't Find GitHub Release

**Check:**
- Repository owner/name in electron-builder.yml matches GitHub
- Repository is public (or GH_TOKEN is set for private)
- Release tag format is `vX.Y.Z`

**Fix:**
- Run `npm run electron-build-win` with GH_TOKEN set
- Or manually upload .exe to GitHub release

---

## Version Strategy

### Semantic Versioning

**1.2.3**
- **1** = MAJOR (major features, breaking changes)
- **2** = MINOR (new features, backward compatible)
- **3** = PATCH (bug fixes)

### Release Cadence Recommendation

- **PATCH:** Weekly (bug fixes, small improvements)
- **MINOR:** Monthly (new features)
- **MAJOR:** Quarterly (significant changes)

---

## GitHub Releases Tips

1. **Always create a release**, even for PATCH versions
   - Users depend on update checks
   - Missing release = users don't know about fix

2. **Write clear release notes**
   - Users want to know what changed
   - List features, fixes, and known issues

3. **Tag format must be `vX.Y.Z`**
   - electron-updater expects this format
   - `1.2.3` won't work, must be `v1.2.3`

4. **Keep releases in order**
   - Don't delete old releases
   - Users may skip versions and need archives

5. **Test before releasing**
   - Install the .exe locally
   - Verify it works
   - Then upload to GitHub

---

## Monitoring Updates

**Check GitHub Release Stats:**
- https://github.com/YOUR_USERNAME/trading-journal-app/releases
- See download counts per version
- Identify which versions users prefer

**In electron-log:**
```javascript
log.info('Update available: v' + version);
log.info('Update downloaded, ready to install');
log.error('Update failed: ' + error);
```

Logs saved to user's AppData: `%APPDATA%/Trading Journal/logs/`

---

## Future: Self-Hosted Updates

If GitHub Releases becomes insufficient (commercial scale), migrate to:

1. **AWS S3** — Host .exe files, electron-updater can check S3
2. **Custom Server** — Point electron-updater to your domain
3. **Electron Update Service** — Professional update management

But for personal/small team use, **GitHub Releases is perfect**.

---

**Next Steps:**

1. Create GitHub repo (if not done)
2. Set GH_TOKEN environment variable
3. Build: `npm run electron-build-win`
4. Create first release `v1.2.2` on GitHub
5. Test: Install fresh .exe, check for update notification
6. Share with users

---

**Your users will now get automatic, frictionless updates. Ship with confidence!**
