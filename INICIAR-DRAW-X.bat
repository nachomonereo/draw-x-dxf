@echo off
title DRAW-X — Drawing to DXF
cd /d "%~dp0"

if exist "%~dp0DRAW-X-OFFLINE.html" (
  start "" "%~dp0DRAW-X-OFFLINE.html"
  exit /b 0
)

where python >nul 2>nul
if %errorlevel%==0 (
  start "" http://localhost:8090/
  python -m http.server 8090
  exit /b 0
)

where py >nul 2>nul
if %errorlevel%==0 (
  start "" http://localhost:8090/
  py -m http.server 8090
  exit /b 0
)

echo Iniciando servidor local con Windows PowerShell...
start "" http://localhost:8090/
powershell -NoProfile -ExecutionPolicy Bypass -Command "$l = New-Object System.Net.HttpListener; $l.Prefixes.Add('http://localhost:8090/'); $l.Start(); $root = (Get-Location).Path; while ($l.IsListening) { $ctx = $l.GetContext(); $rel = $ctx.Request.Url.AbsolutePath.TrimStart('/'); if (-not $rel) { $rel = 'index.html' }; $f = Join-Path $root $rel; if (Test-Path $f -PathType Leaf) { $ext = [System.IO.Path]::GetExtension($f).ToLower(); $mime = switch ($ext) { '.html' { 'text/html; charset=utf-8' } '.css' { 'text/css; charset=utf-8' } '.js' { 'application/javascript; charset=utf-8' } '.svg' { 'image/svg+xml' } default { 'application/octet-stream' } }; $ctx.Response.ContentType = $mime; $bytes = [System.IO.File]::ReadAllBytes($f); $ctx.Response.ContentLength64 = $bytes.Length; $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length) } else { $ctx.Response.StatusCode = 404 }; $ctx.Response.OutputStream.Close() }"
