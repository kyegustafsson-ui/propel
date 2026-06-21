# Deployment & Packaging Guide

## 🚀 Development Mode (Current State)

You're currently running in **development mode**:
```bash
npm start
```

This gives you:
- Live reload (changes update automatically)
- DevTools (F12 for debugging)
- Fast iteration
- Development warnings

**Use this mode while testing and customizing.**

---

## 📦 Building for Production

When you're ready to package the app as a standalone executable:

### Step 1: Build React
```bash
npm run react-build
```
This creates a `build/` folder with optimized React code.

### Step 2: Create Installer
```bash
npm run build
```

This creates:
- `dist/Trading Journal App Setup.exe` (Windows installer)
- Or `.dmg` (Mac)
- Or AppImage (Linux)

The installer is **self-contained** — no dependencies needed on target machine.

---

## 💾 Standalone Executable

After running `npm run build`, you get a standalone app that:
- Doesn't require Node.js
- Doesn't require npm
- Works on any Windows 10+ machine
- Can be installed via the Setup.exe
- Updates automatically (via electron-builder)

### How Users Install
1. Download `Trading Journal App Setup.exe`
2. Double-click
3. Click "Install"
4. App launches

**No technical knowledge required.**

---

## 🔄 Auto-Updates

The app is configured for auto-updates. To set up:

1. **Create a release folder** on a web server or S3
2. **Upload newer version** to that location
3. **App checks on startup** and auto-downloads if newer version exists

Current config in `package.json`:
```json
"build": {
  "publish": {
    "provider": "generic",
    "url": "https://your-domain.com/releases/"
  }
}
```

For now, manual updates (reinstall the new .exe) is fine.

---

## 🔐 Code Signing (Optional)

For production, you may want to code-sign the executable so Windows doesn't warn about "unknown publisher":

```bash
# If you have a code-signing certificate
npm run build -- --win --sign --certificateFile=path/to/cert.pfx
```

For now, unsigned is fine — just shows a warning.

---

## 📊 Package Contents

The final installer includes:
- Electron runtime (~150MB)
- React app (~2MB)
- SQLite binding (~5MB)
- All dependencies

**Total size:** ~200MB installer, ~500MB installed

---

## 🧪 Testing the Build

Before releasing, test the packaged app:

```bash
# Build it
npm run build

# Find the executable
# Windows: dist\Trading Journal App Setup.exe
# Or: dist\Trading Journal App-[version].exe

# Run it
./dist/Trading\ Journal\ App\ Setup.exe
```

Verify:
- App launches
- Can log a trade
- Database saves locally
- Memory files sync
- All features work

---

## 📝 Release Checklist

Before creating a production release:

- [ ] All features tested
- [ ] No console errors (F12 check)
- [ ] Database path correct
- [ ] Memory sync works
- [ ] All rules audit correctly
- [ ] No hardcoded test data
- [ ] Update version in `package.json`
- [ ] Test on clean Windows machine
- [ ] Update CHANGELOG.md
- [ ] Sign executable (optional but recommended)

---

## 🔄 Version Updates

In `package.json`, update version:
```json
{
  "version": "1.0.0"  // Change this
}
```

Follow semantic versioning:
- `1.0.0` → `1.0.1` (bug fix)
- `1.0.0` → `1.1.0` (new feature)
- `1.0.0` → `2.0.0` (breaking change)

---

## 📦 Distribution Methods

### Option 1: Installer File
- Create `Release/` folder
- Put `.exe` file there
- Share via email or cloud
- User clicks install
- Best for production

### Option 2: Portable ZIP
```bash
# Manually create a ZIP with:
# - build/ folder
# - main.js
# - preload.js
# - package.json
# - node_modules/

# User extracts and runs:
npm start
```
Best for testing, not production.

### Option 3: GitHub Releases
1. Create GitHub repo
2. Push code
3. Create release
4. Attach `.exe` file
5. Auto-update points to latest release

Best for shared development.

---

## 🐛 Troubleshooting Build

**Build fails?**
```bash
# Clean and retry
rm -r build/ dist/ node_modules/
npm install
npm run build
```

**App won't install?**
- Try admin mode: Right-click Setup.exe → Run as Administrator
- Disable antivirus temporarily (may block unsigned .exe)
- Check Windows Defender SmartScreen

**App crashes after install?**
- Check database path: `AppData\Local\trading-journal-app\`
- Check memory folder is accessible
- Check file permissions

---

## 📊 Current State

✅ **Ready for development:**
- `npm start` works perfectly
- Live reload on changes
- All features functional
- Database saves locally

⏳ **Ready for production:**
- Just run `npm run build`
- Generates standalone .exe
- Ready to distribute

---

## 🎯 Next Steps (When Ready)

1. Test everything in dev mode (`npm start`)
2. Make final tweaks
3. Build production version (`npm run build`)
4. Test the .exe on a clean machine
5. Share with yourself or team

You can stay in dev mode indefinitely. Production build only needed if you want to:
- Share with others
- Remove Node.js dependency
- Create desktop shortcut
- Set up auto-updates

---

## 💡 Pro Tips

**Development:**
- Keep `npm start` running in terminal
- Edit files, save, app reloads instantly
- Use F12 for debugging

**Before Production:**
- Test on Windows 10 and Windows 11
- Disable antivirus during first test
- Check that database persists across restarts
- Verify memory files sync correctly

**After Release:**
- Keep a backup of the .exe
- Save `package.json` (shows version history)
- Version your releases on GitHub or cloud storage
- Document changes in CHANGELOG.md

---

## 📞 Support

If something breaks in production:
1. Check that `trades.db` file exists (database backup)
2. Check that memory files exist (markdown backup)
3. Reinstall the app
4. Data is always recoverable from these two sources

Everything is backed up. You won't lose trades.
