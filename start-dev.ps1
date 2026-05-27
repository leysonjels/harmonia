# Harmonia dev launcher — starts MariaDB, backend API, and Vue app.
# Run from PowerShell:  .\start-dev.ps1
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot

# Add Node to PATH if not present
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    $nodejs = 'C:\Program Files\nodejs'
    if (Test-Path "$nodejs\node.exe") {
        $env:Path = "$nodejs;" + $env:Path
        Write-Host "[start] Added Node to PATH" -ForegroundColor DarkGray
    } else {
        Write-Host "[start] ERROR: Node.js not found at $nodejs" -ForegroundColor Red
        exit 1
    }
}

# 1) MariaDB
$mysqld = Get-Process mysqld -ErrorAction SilentlyContinue
if (-not $mysqld) {
    Write-Host "[start] Starting MariaDB on :3306..." -ForegroundColor Cyan
    Start-Process -FilePath "$root\.mariadb\bin\mysqld.exe" `
        -ArgumentList "--datadir=$root\.mariadb\data","--port=3306","--bind-address=127.0.0.1" `
        -WindowStyle Hidden -PassThru | Out-Null
    Start-Sleep -Seconds 5
} else {
    Write-Host "[start] MariaDB already running (PID $($mysqld.Id))" -ForegroundColor DarkGray
}

# 2) Backend API
Write-Host "[start] Starting backend API on :4000..." -ForegroundColor Cyan
Start-Process -FilePath "cmd.exe" `
    -ArgumentList "/c","npm run dev > backend.log 2> backend.err.log" `
    -WorkingDirectory "$root\backend" -WindowStyle Hidden -PassThru | Out-Null
Start-Sleep -Seconds 4

# 3) Frontend
Write-Host "[start] Starting Vue app on :5173..." -ForegroundColor Cyan
Start-Process -FilePath "cmd.exe" `
    -ArgumentList "/c","npm run dev > app.log 2> app.err.log" `
    -WorkingDirectory "$root\app" -WindowStyle Hidden -PassThru | Out-Null
Start-Sleep -Seconds 4

# Verify
$healthy = $false
try {
    $r = Invoke-RestMethod -Uri "http://localhost:4000/api/health" -TimeoutSec 5
    if ($r.status -eq 'ok') { $healthy = $true }
} catch {}

Write-Host ""
if ($healthy) {
    Write-Host "================================================" -ForegroundColor Green
    Write-Host " Harmonia is running" -ForegroundColor Green
    Write-Host "================================================" -ForegroundColor Green
    Write-Host " Open:  http://localhost:5173"
    Write-Host " API:   http://localhost:4000/api/health"
    Write-Host ""
    Write-Host " Demo logins (password: Harmonia123!)"
    Write-Host "   admin@harmonia.app           (admin)"
    Write-Host "   maria@uc-banilad.edu         (instructor)"
    Write-Host "   juan@student.uc.edu.ph       (student)"
    Write-Host "   ana@student.uc.edu.ph        (student)"
    Write-Host ""
    Write-Host " To stop:  .\stop-dev.ps1"
} else {
    Write-Host "[start] WARNING: backend health check failed. Check logs:" -ForegroundColor Yellow
    Write-Host "  $root\backend\backend.err.log"
    Write-Host "  $root\app\app.err.log"
}
