@echo off
setlocal
cd /d "%~dp0"
set "MANDY_PREVIEW_PYTHON=python"
for /d %%P in ("%USERPROFILE%\AppData\Local\Python\pythoncore-*") do (
    if exist "%%~fP\python.exe" set "MANDY_PREVIEW_PYTHON=%%~fP\python.exe"
)
"%MANDY_PREVIEW_PYTHON%" server.py --port 0 --theme-preview output/haravan-zip-preview --open-browser
if errorlevel 1 echo Demo failed to start. See the error above.
pause
