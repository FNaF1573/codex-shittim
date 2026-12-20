@echo off
setlocal
chcp 65001 >nul
pushd "%~dp0" || exit /b 1
echo.
echo    什亭之匣   /   Codex Prism 0.3.11
echo.
echo    1    跟随 Codex 的明暗设置
echo    2    阿罗娜   浅色
echo    3    普拉娜   深色
echo    4    还原 Prism 外观并移除点击特效
echo    5    查看状态
echo    6    启用或更新点击特效
echo    7    关闭点击特效
echo    0    退出
echo.
choice /c 12345670 /n /m "请选择 [1-7 / 0] "
set "pick=%errorlevel%"
if "%pick%"=="1" node ".\prism\apply.mjs" auto
if "%pick%"=="2" node ".\prism\apply.mjs" arona
if "%pick%"=="3" node ".\prism\apply.mjs" plana
if "%pick%"=="4" node ".\prism\apply.mjs" restore
if "%pick%"=="5" node ".\prism\apply.mjs" status
if "%pick%"=="6" node ".\prism\apply.mjs" fx-on
if "%pick%"=="7" node ".\prism\apply.mjs" fx-off
popd
if not "%pick%"=="8" pause
endlocal
