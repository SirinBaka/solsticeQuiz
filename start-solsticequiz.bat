@echo off
chcp 65001 >nul
title solsticeQuiz - Khoi dong Web App
cd /d "%~dp0"

echo ============================================
echo   Dang khoi dong solsticeQuiz (Web + API)...
echo ============================================
echo.

if not exist "node_modules" (
  echo [1/2] Chua co node_modules, dang cai dat goi...
  call npm install
  if errorlevel 1 (
    echo Loi cai dat npm install!
    pause
    exit /b 1
  )
)

echo [2/2] Dang mo trinh duyet tai http://localhost:5173 ...
start "" cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:5173"

call npm run dev
if errorlevel 1 (
  echo.
  echo Ung dung da dung voi ma loi %errorlevel%.
  pause
)
