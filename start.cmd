@echo off
cd /d "%~dp0"
python server.py --port 4182 --theme-preview output/haravan-zip-preview
pause
