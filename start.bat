@echo off
title MiGPT Stack - Web Manager
cd /d "%~dp0migpt-cli"

echo.
echo  ============================================================
echo   MiGPT Stack  -  One-Click Start
echo  ============================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo  [ERROR] Node.js not found. Install Node.js 20+ and add it to PATH.
  echo.
  pause
  exit /b 1
)

for /f "tokens=*" %%v in ('node -v') do set NODEVER=%%v
echo  Node.js version : %NODEVER%
echo.
echo  Starting web manager ...
echo  URL      : http://localhost:36592
echo  Login    : admin / admin123
echo.
echo  The bot is started on demand from the web UI (tab "Config",
echo  then click "Start"). Live console output is in the "Logs" tab.
echo.
echo  ------------------------------------------------------------
echo.

rem Integrated original startup command; --open launches the browser when ready.
node apps/server/dist/index.js --port 36592 --user admin --pwd admin123 --open

echo.
echo  Server stopped. Press any key to close this window.
pause >nul
