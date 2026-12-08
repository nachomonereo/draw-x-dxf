@echo off
chcp 65001 >nul
title Instalar DRAW-X en este ordenador
cd /d "%~dp0"

set "INSTALL_DIR=%LOCALAPPDATA%\DRAW-X"

echo ============================================================
echo   INSTALADOR DRAW-X — Drawing to DXF (Portable Windows)
echo ============================================================
echo.
echo Instalando en: %INSTALL_DIR%
echo.

if not exist "%INSTALL_DIR%" mkdir "%INSTALL_DIR%"

copy /Y "%~dp0DRAW-X-OFFLINE.html" "%INSTALL_DIR%\" >nul 2>nul
copy /Y "%~dp0index.html" "%INSTALL_DIR%\" >nul 2>nul
copy /Y "%~dp0styles.css" "%INSTALL_DIR%\" >nul 2>nul
copy /Y "%~dp0vision.js" "%INSTALL_DIR%\" >nul 2>nul
copy /Y "%~dp0dxf.js" "%INSTALL_DIR%\" >nul 2>nul
copy /Y "%~dp0app.js" "%INSTALL_DIR%\" >nul 2>nul
copy /Y "%~dp0INICIAR-DRAW-X.bat" "%INSTALL_DIR%\" >nul 2>nul
copy /Y "%~dp0README.md" "%INSTALL_DIR%\" >nul 2>nul

echo Creando acceso directo en el Escritorio y Menu Inicio...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $desk = [Environment]::GetFolderPath('Desktop'); $sc = $ws.CreateShortcut((Join-Path $desk 'DRAW-X.lnk')); $sc.TargetPath = '%INSTALL_DIR%\INICIAR-DRAW-X.bat'; $sc.WorkingDirectory = '%INSTALL_DIR%'; $sc.WindowStyle = 7; $sc.Description = 'DRAW-X — Drawing to DXF'; $sc.Save(); $sm = Join-Path ([Environment]::GetFolderPath('Programs')) 'DRAW-X.lnk'; $sc2 = $ws.CreateShortcut($sm); $sc2.TargetPath = '%INSTALL_DIR%\INICIAR-DRAW-X.bat'; $sc2.WorkingDirectory = '%INSTALL_DIR%'; $sc2.WindowStyle = 7; $sc2.Description = 'DRAW-X — Drawing to DXF'; $sc2.Save();"

echo.
echo ============================================================
echo   INSTALACION COMPLETADA!
echo   Ya tienes el icono "DRAW-X" en tu Escritorio.
echo ============================================================
echo.
echo Abriendo DRAW-X...
start "" "%INSTALL_DIR%\INICIAR-DRAW-X.bat"
timeout /t 3 >nul
