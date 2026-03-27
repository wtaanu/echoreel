@echo off
REM EchoReel Backend — Windows launcher
REM Installs all Python packages then starts the FastAPI server.
REM Double-click this file from the EchoReel folder.

cd /d "%~dp0backend"

echo Installing Python dependencies...
pip install -r requirements.txt --quiet

if errorlevel 1 (
  echo.
  echo  ERROR: pip install failed. Make sure Python is in your PATH.
  pause
  exit /b 1
)

echo.
echo  Backend starting at http://localhost:8000
echo  API docs at       http://localhost:8000/docs
echo  Press Ctrl+C to stop.
echo.
uvicorn main:app --reload --host 0.0.0.0 --port 8000
pause
