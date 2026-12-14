@echo off
REM ==== Build InspectPro.exe on this Windows computer ====
REM Needs Node.js (LTS) from https://nodejs.org  - install it once, then double-click this file.
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is not installed. Download the LTS version from https://nodejs.org and run this again. & pause & exit /b 1)
echo Installing build tools (first time takes a few minutes)...
call npm install --no-audit --no-fund || (echo npm install failed & pause & exit /b 1)
echo Building InspectPro...
call npm run dist || (echo Build failed & pause & exit /b 1)
echo.
echo Done! Your files are in the "dist" folder:
echo   InspectPro-Setup-1.0.0.exe    (installer - recommended)
echo   InspectPro-Portable-1.0.0.exe (runs without installing)
start "" "%~dp0dist"
pause
