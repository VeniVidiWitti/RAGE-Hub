@echo off
title R.A.G.E. Hub: Spieldaten laden
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js fehlt. Bitte von https://nodejs.org installieren. & pause & exit /b 1)
node pc\bergbau-laden.js && node pc\rezepte-laden.js && node pc\karte-laden.js && node pc\schiffe-laden.js
pause
