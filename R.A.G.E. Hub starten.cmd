@echo off
title R.A.G.E. Hub
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js fehlt. Bitte von https://nodejs.org installieren. & pause & exit /b 1)
start "" http://127.0.0.1:8795
node pc\server.js
pause
