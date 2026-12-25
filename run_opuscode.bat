@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 opuscode.py
) else (
  python opuscode.py
)
if errorlevel 1 (
  echo.
  echo OpusCode could not start. Check that Python 3.10+ with Tkinter is installed.
  pause
)
endlocal
