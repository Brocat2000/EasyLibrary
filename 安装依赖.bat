@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ==========================================
echo  正在安装运行依赖（只需要做一次）
echo  1/2 安装 playwright ...
echo ==========================================
python -m pip install --upgrade playwright
echo.
echo ==========================================
echo  2/2 准备 Edge 浏览器内核 ...
echo ==========================================
python -m playwright install msedge
echo.
echo 完成。以后直接双击「启动.bat」即可。
pause
