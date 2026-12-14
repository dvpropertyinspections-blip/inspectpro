@echo off
REM Try InspectPro as a desktop app without building an .exe (needs Node.js).
cd /d "%~dp0"
call npm install --no-audit --no-fund && call npm start
