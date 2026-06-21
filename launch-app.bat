@echo off
cd /d "%~dp0"
start "" npm start
timeout /t 5 /nobreak
start http://localhost:3000