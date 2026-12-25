@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  set PY=py -3
) else (
  set PY=python
)
%PY% -c "import sys; assert sys.version_info >= (3,10), 'Python 3.10 or newer is required'" || goto :error
%PY% -m pip install --upgrade pyinstaller || goto :error
%PY% -m PyInstaller --noconfirm --clean --onefile --windowed --name OpusCode --hidden-import=difflib --hidden-import=json --hidden-import=os --hidden-import=queue --hidden-import=re --hidden-import=subprocess --hidden-import=sys --hidden-import=threading --hidden-import=time --hidden-import=urllib.error --hidden-import=urllib.request --hidden-import=urllib.parse --hidden-import=webbrowser --hidden-import=dataclasses --hidden-import=pathlib --hidden-import=typing --hidden-import=tkinter --hidden-import=tkinter.ttk --hidden-import=tkinter.filedialog --hidden-import=tkinter.messagebox --hidden-import=tkinter.simpledialog opuscode.py || goto :error
echo.
echo Build complete: %CD%\dist\OpusCode.exe
pause
exit /b 0
:error
echo.
echo Build failed. Check the error above.
pause
exit /b 1
