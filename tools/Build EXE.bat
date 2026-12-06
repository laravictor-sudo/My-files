@echo off
title Build Albion Ledger .exe
cd /d "%~dp0.."
where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get the LTS version from https://nodejs.org first.
  pause
  exit /b 1
)
if not exist node_modules call npm install
call npm run make
echo.
echo Done! "Albion Ledger.exe" is in the main folder (installer + portable copies are in "dist").
pause
