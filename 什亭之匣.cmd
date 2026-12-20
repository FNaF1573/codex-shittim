@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "ERRORLEVEL="
chcp 65001 >nul
pushd "%~dp0" || exit /b 1
echo.
echo    什亭之匣   /   Codex Prism 0.3.11
echo.
echo    1    跟随 Codex 的明暗设置
echo    2    阿罗娜   浅色
echo    3    普拉娜   深色
echo    4    还原 Prism 外观并移除光效和设置面板
echo    5    查看状态
echo    6    启用或更新光效和设置面板
echo    7    卸载光效和设置面板（仅暂停光效请在面板中关闭）
echo    8    设置默认配色和局部毛玻璃（面板中的个性化选择优先）
echo    0    退出
echo.
choice /c 123456780 /n /m "请选择 [1-8 / 0] "
set "pick=%errorlevel%"
if "%pick%"=="9" goto finish
if "%pick%"=="8" goto style
if "%pick%"=="1" node ".\prism\apply.mjs" auto
if "%pick%"=="2" node ".\prism\apply.mjs" arona
if "%pick%"=="3" node ".\prism\apply.mjs" plana
if "%pick%"=="4" node ".\prism\apply.mjs" restore
if "%pick%"=="5" node ".\prism\apply.mjs" status
if "%pick%"=="6" node ".\prism\apply.mjs" fx-on
if "%pick%"=="7" node ".\prism\apply.mjs" fx-off
goto done

:style
echo.
node ".\prism\apply.mjs" status
if errorlevel 1 goto done
set "palette="
set "blur="
echo.
echo    默认配色与明暗模式独立。面板中的个性化选择优先。
echo    1 保留当前配色    2 自动（浅蓝 / 深紫）
echo    3 阿罗娜蓝        4 普拉娜紫      5 薄荷绿      6 樱花粉
choice /c 1234560 /n /m "配色 [1-6 / 0 取消] "
if errorlevel 7 goto finish
if not errorlevel 1 goto finish
set "pick=%errorlevel%"
if "%pick%"=="2" set "palette=auto"
if "%pick%"=="3" set "palette=blue"
if "%pick%"=="4" set "palette=violet"
if "%pick%"=="5" set "palette=mint"
if "%pick%"=="6" set "palette=rose"
echo.
echo    局部毛玻璃只影响界面面板，保留壁纸清晰度。
echo    1 保留当前强度    2 关闭    3 轻 8px    4 中 16px    5 强 24px    6 极强 32px
choice /c 1234560 /n /m "毛玻璃 [1-6 / 0 取消] "
if errorlevel 7 goto finish
if not errorlevel 1 goto finish
set "pick=%errorlevel%"
if "%pick%"=="2" set "blur=0"
if "%pick%"=="3" set "blur=8"
if "%pick%"=="4" set "blur=16"
if "%pick%"=="5" set "blur=24"
if "%pick%"=="6" set "blur=32"
node ".\prism\apply.mjs" style %palette% %blur%

:done
pause
:finish
popd
endlocal
