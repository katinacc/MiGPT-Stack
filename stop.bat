@echo off
title MiGPT Stack - Stop Services
echo.
echo  ============================================================
echo   MiGPT Stack  -  Stop Services
echo  ============================================================
echo.

echo  Stopping web manager and its bot child process ...
for /f "tokens=1" %%p in ('wmic process where "name='node.exe' and CommandLine like '%%migpt-stack%%'" get ProcessID 2^>nul ^| findstr /r "[0-9]"') do (
  taskkill /PID %%p /F >nul 2>nul && echo  Stopped PID %%p
)

echo.
echo  Done. Press any key to close this window.
pause >nul
