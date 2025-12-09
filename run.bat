@echo off
chcp 65001 >nul
echo.
echo ========================================
echo   数字孪生管道3D模型生成器
echo ========================================
echo.
echo 请选择操作:
echo   1. 生成所有模型 (推荐)
echo   2. 生成基础管道架构模型
echo   3. 生成智能感知节点模型  
echo   4. 生成地理环境与地形模型
echo   5. 生成应力云图仿真模型
echo   6. 生成阴极保护系统模型
echo   7. 列出所有可用模型
echo   8. 生成Web集成指南
echo   0. 退出
echo.

set /p choice="请输入选择 (0-8): "

if "%choice%"=="0" goto :end
if "%choice%"=="1" goto :all
if "%choice%"=="2" goto :pipeline
if "%choice%"=="3" goto :sensor
if "%choice%"=="4" goto :terrain
if "%choice%"=="5" goto :fea
if "%choice%"=="6" goto :protection
if "%choice%"=="7" goto :list
if "%choice%"=="8" goto :guide

echo 无效的选择，请重新运行脚本。
goto :end

:all
echo 开始生成所有模型...
python generate_models.py
goto :end

:pipeline
echo 生成基础管道架构模型...
python generate_models.py --model pipeline_base
goto :end

:sensor  
echo 生成智能感知节点模型...
python generate_models.py --model smart_sensor
goto :end

:terrain
echo 生成地理环境与地形模型...
python generate_models.py --model geo_terrain  
goto :end

:fea
echo 生成应力云图仿真模型...
python generate_models.py --model fea_simulation
goto :end

:protection
echo 生成阴极保护系统模型...
python generate_models.py --model cathodic_protection
goto :end

:list
python generate_models.py --list
pause
goto :start

:guide
python generate_models.py --guide
goto :end

:end
echo.
echo 操作完成！
pause
