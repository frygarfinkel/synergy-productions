@echo off
rem Windows: double-click this file. Starts the tracker and opens your browser.
cd /d "%~dp0"
python -m pip install -q -r requirements.txt
if errorlevel 1 (
  echo Install Python from python.org first, and tick "Add Python to PATH".
  pause
  exit /b 1
)
start "" cmd /c "timeout /t 2 >nul & start http://127.0.0.1:5000"
echo Tracker running at http://127.0.0.1:5000  -  close this window to stop.
python -m tracker.app
pause
