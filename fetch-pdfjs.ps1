# Downloads pdf.js and pdf.worker.js into ./libs for offline/local development
# Usage: run this in PowerShell from the repo root.
# Requires network access to CDN.

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Definition
$libs = Join-Path $root 'libs'
if (-not (Test-Path $libs)) { New-Item -ItemType Directory -Path $libs | Out-Null }

$files = @(
    @{ url = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.311/pdf.min.js'; out = (Join-Path $libs 'pdf.min.js') },
    @{ url = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.311/pdf.worker.min.js'; out = (Join-Path $libs 'pdf.worker.min.js') }
)

Write-Host "Downloading pdf.js files to: $libs" -ForegroundColor Cyan
foreach ($f in $files) {
    try {
        Write-Host "Downloading $($f.url) ... " -NoNewline
        Invoke-WebRequest -Uri $f.url -OutFile $f.out -UseBasicParsing -TimeoutSec 60
        Write-Host "Done" -ForegroundColor Green
    } catch {
        Write-Host "Failed: $($_.Exception.Message)" -ForegroundColor Red
        Write-Host "You can manually download $($f.url) and save as $($f.out)" -ForegroundColor Yellow
    }
}

Write-Host "All done. Start the local server and open http://localhost:8000/convert-pdf.html" -ForegroundColor Cyan
