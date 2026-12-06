@echo off
title Albion Ledger
cd /d "%~dp0"

rem Already built? Just open it.
if exist "Albion Ledger.exe" (
  start "" "Albion Ledger.exe"
  exit /b
)

where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed.
  echo Download the LTS version from https://nodejs.org , install it, then run this file again.
  pause
  exit /b 1
)
if not exist node_modules (
  echo First launch: installing app files, this takes a minute...
  call npm install
  if errorlevel 1 (
    echo Install failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)

echo Building Albion Ledger.exe (first time only, takes a few minutes)...
call npm run make
if exist "Albion Ledger.exe" (
  start "" "Albion Ledger.exe"
) else (
  echo Build failed - opening the app directly instead.
  call npm start
)
