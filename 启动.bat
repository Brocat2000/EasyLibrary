@echo off
chcp 65001 >nul
cd /d "%~dp0"

REM If the service is already running, just open the browser
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 8765 -State Listen -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }"
if %errorlevel%==0 goto open

REM Start service in a separate window (close that window to stop it)
start "USTB Seat Service" python server.py

REM Wait up to 30 seconds for the port to be ready
set n=0
:wait
ping 127.0.0.1 -n 2 >nul
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 8765 -State Listen -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }"
if %errorlevel%==0 goto open
set /a n+=1
if %n% lss 30 goto wait

echo Service startup timed out. Please run install-deps first and make sure Python is installed.
pause
exit /b 1

:open
start "" http://127.0.0.1:8765
exit /b 0
