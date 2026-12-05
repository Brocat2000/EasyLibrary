@echo off
chcp 65001 >nul
cd /d "%~dp0"

REM Safely stop the local seat service and release the port
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0stop.ps1"
set rc=%errorlevel%

echo.
pause
exit /b %rc%
