@echo off
title GameHub - Local Arcade Launcher
cd /d "%~dp0"

echo ==================================================
echo   GameHub - Starting Local Arcade Server
echo ==================================================
echo.

if not exist "node_modules" (
  echo [1/3] Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo Failed to install dependencies.
    pause
    exit /b 1
  )
)

if not exist "dist\index.html" (
  echo [2/3] Building production bundle...
  call npm run build
  if errorlevel 1 (
    echo Build failed.
    pause
    exit /b 1
  )
)

echo [3/3] Launching http://127.0.0.1:4173/ ...
start "" /b cmd /c "timeout /t 2 /nobreak >nul & start http://127.0.0.1:4173/"
call npx vite preview --port 4173 --host 127.0.0.1 --strictPort

if errorlevel 1 (
  echo.
  echo Server stopped with an error.
  pause
)
