@echo off
title MarbleForge 3D Console
cd /d "%~dp0"
echo Starting MarbleForge 3D Level Editor...
echo The game will open in your default browser momentarily.
npm run dev -- --open /true.html
pause
