# Build self-contained DRAW-X-OFFLINE.html and portable DRAW-X-PORTABLE.zip
$ErrorActionPreference = "Stop"
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path

$html   = [System.IO.File]::ReadAllText((Join-Path $dir "index.html"), [System.Text.Encoding]::UTF8)
$css    = [System.IO.File]::ReadAllText((Join-Path $dir "styles.css"), [System.Text.Encoding]::UTF8)
$vision = [System.IO.File]::ReadAllText((Join-Path $dir "vision.js"),  [System.Text.Encoding]::UTF8)
$dxf    = [System.IO.File]::ReadAllText((Join-Path $dir "dxf.js"),     [System.Text.Encoding]::UTF8)
$app    = [System.IO.File]::ReadAllText((Join-Path $dir "app.js"),     [System.Text.Encoding]::UTF8)

# Strip ES module import/export keywords cleanly so the 3 modules run together in one standard <script>
function Strip-EsModule([string]$code) {
  # Remove multi-line or single-line import statements
  $c = [System.Text.RegularExpressions.Regex]::Replace($code, '(?ms)^\s*import\s+.*?from\s+[''"][^''"]+[''"];?\s*$', '')
  # Replace `export function`, `export const`, `export let` with plain declarations
  $c = [System.Text.RegularExpressions.Regex]::Replace($c, '(?m)^export\s+(?=(function|const|let|var|class)\b)', '')
  return $c
}

$bundleJs = "// DRAW-X Self-Contained Bundle`n(function() {`n'use strict';`n" +
  (Strip-EsModule $vision) + "`n" +
  (Strip-EsModule $dxf) + "`n" +
  (Strip-EsModule $app) + "`n})();`n"

# Inline stylesheet & replace module script tag
$offlineHtml = [System.Text.RegularExpressions.Regex]::Replace(
  $html,
  '<link\s+rel="stylesheet"\s+href="styles\.css[^"]*"\s*/?>',
  ("<style>`n" + $css.Replace('$', '$$') + "`n</style>")
)
$offlineHtml = [System.Text.RegularExpressions.Regex]::Replace(
  $offlineHtml,
  '<script\s+type="module"\s+src="app\.js[^"]*"></script>',
  ("<script>`n" + $bundleJs.Replace('$', '$$') + "`n</script>")
)

$offlinePath = Join-Path $dir "DRAW-X-OFFLINE.html"
[System.IO.File]::WriteAllText($offlinePath, $offlineHtml, (New-Object System.Text.UTF8Encoding($false)))

# Build clean portable ZIP package ready to copy to any Windows PC
$zipPath = Join-Path $dir "DRAW-X-PORTABLE.zip"
if (Test-Path $zipPath) { Remove-Item -Force $zipPath }

$tmpPkg = Join-Path ([System.IO.Path]::GetTempPath()) "DRAW-X-Portable-Stage"
if (Test-Path $tmpPkg) { Remove-Item -Recurse -Force $tmpPkg }
$pkgRoot = Join-Path $tmpPkg "DRAW-X"
New-Item -ItemType Directory -Force -Path $pkgRoot | Out-Null

$filesToPack = @(
  "INICIAR-DRAW-X.bat",
  "INSTALAR-EN-ESCRITORIO.bat",
  "DRAW-X-OFFLINE.html",
  "index.html",
  "styles.css",
  "vision.js",
  "dxf.js",
  "app.js",
  "ABRIR-DRAW-X-ONLINE.url",
  "README.md"
)
foreach ($f in $filesToPack) {
  $src = Join-Path $dir $f
  if (Test-Path $src) { Copy-Item -Force $src $pkgRoot }
}

Compress-Archive -Path $pkgRoot -DestinationPath $zipPath -CompressionLevel Optimal
Remove-Item -Recurse -Force $tmpPkg

Write-Host "Built: $offlinePath ($([math]::Round((Get-Item $offlinePath).Length / 1KB, 1)) KB)"
Write-Host "Built: $zipPath ($([math]::Round((Get-Item $zipPath).Length / 1KB, 1)) KB)"
