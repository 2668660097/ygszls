@echo off
echo 启动数字孪生Web监控系统...
echo.

cd web

echo 检查Python环境...
python --version >nul 2>&1
if %errorlevel% == 0 (
    echo Python已安装，启动HTTP服务器...
    echo.
    echo 访问地址: http://localhost:8000
    echo 按Ctrl+C停止服务器
    echo.
    python -m http.server 8000
) else (
    echo Python未安装或未添加到PATH
    echo.
    echo 请手动启动Web服务器：
    echo 1. 安装Live Server扩展（VS Code）
    echo 2. 或使用其他HTTP服务器
    echo.
    pause
)
