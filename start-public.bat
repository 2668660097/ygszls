@echo off
chcp 65001 >nul
echo ============================================
echo   工业设备数字孪生系统 - 公网发布工具
echo ============================================
echo.

:: 启动HTTP服务器
echo [1/2] 启动本地HTTP服务器 (端口9000)...
start "HTTP Server" cmd /k "cd /d d:\AI\ygszls\web && python -m http.server 9000"

:: 等待服务器启动
timeout /t 3 /nobreak > nul

:: 启动ngrok
echo [2/2] 启动ngrok隧道...
echo.
echo ============================================
echo   请在弹出的ngrok窗口中查找公网地址
echo   格式: https://xxxx.ngrok-free.app
echo.
echo   分享给他人的完整地址:
echo   https://xxxx.ngrok-free.app/index-industrial.html
echo ============================================
echo.

ngrok http 9000

pause
