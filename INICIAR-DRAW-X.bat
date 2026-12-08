@echo off
title DRAW-X — Drawing to DXF (Localhost)
cd /d "%~dp0"
echo ============================================================
echo   DRAW-X — Drawing to DXF
echo   Abriendo http://localhost:8090/
echo   (Cierra esta ventana para detener el servidor)
echo ============================================================
start "" http://localhost:8090/
python -m http.server 8090
pause
