@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  set "PY=py -3"
) else (
  set "PY=python"
)
%PY% -c "import sys; assert sys.version_info >= (3,10), 'Python 3.10 or newer is required'" || goto :error
%PY% -m pip install --upgrade pyinstaller || goto :error
%PY% tools\unpack_source.py || goto :error
%PY% -m PyInstaller --noconfirm --clean --onefile --windowed --name OpusCode --collect-submodules=tkinter opuscode_source.py || goto :error
echo.
echo Build complete: %CD%\dist\OpusCode.exe
pause
exit /b 0
:error
echo.
echo Build failed. Check the error above.
pause
exit /b 1
