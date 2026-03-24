# Quick PowerShell helper to serve this folder over HTTP using Python 3
# Run this script from the repo root (double-click or right-click -> Run with PowerShell)

$root = Split-Path -Parent $MyInvocation.MyCommand.Definition
Write-Host "Serving folder: $root" -ForegroundColor Cyan
Write-Host "If Python 3 is installed, this will start a simple HTTP server on port 8000." -ForegroundColor Yellow
Write-Host "Press Ctrl+C to stop the server." -ForegroundColor Yellow
Push-Location $root
python -m http.server 8000
Pop-Location
