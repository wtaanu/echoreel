@echo off
REM EchoReel Frontend — Windows launcher
REM Installs npm packages then starts the Vite dev server.
REM Double-click this file from the EchoReel folder.

cd /d "%~dp0frontend"

if not exist "node_modules\" (
  echo Installing npm packages...
  npm install
)

echo.
echo  Frontend starting at http://localhost:5173
echo  Press Ctrl+C to stop.
echo.
npm run dev
pause
