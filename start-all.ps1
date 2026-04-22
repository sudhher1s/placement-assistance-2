# ============================================================
# PlacePrep - Start All Services Script
# Run this file from PowerShell in the project root folder
# ============================================================

$rootDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host ""
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  PlacePrep - Starting All Services" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Resume ATS Backend (port 5000)
Write-Host "[1/4] Starting Resume ATS Backend on port 5000..." -ForegroundColor Yellow
$atsDir = Join-Path $rootDir "resume anylsis\backend"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$atsDir'; Write-Host 'ATS Backend - port 5000' -ForegroundColor Green; node server.js"

Start-Sleep -Seconds 1

# 2. Job Search Backend (port 5001)
Write-Host "[2/4] Starting Job Search Backend on port 5001..." -ForegroundColor Yellow
$jobDir = Join-Path $rootDir "job search"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$jobDir'; Write-Host 'Job Search Backend - port 5001' -ForegroundColor Green; node server.js"

Start-Sleep -Seconds 1

# 3. Main Express API Server (port 4000)
Write-Host "[3/4] Starting Main API Server on port 4000..." -ForegroundColor Yellow
$serverDir = Join-Path $rootDir "server"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$serverDir'; Write-Host 'Main API Server - port 4000' -ForegroundColor Green; npm run dev"

Start-Sleep -Seconds 2

# 4. Vite Frontend (port 8080)
Write-Host "[4/4] Starting Vite Frontend on port 8080..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$rootDir'; Write-Host 'Vite Frontend - port 8080' -ForegroundColor Green; npm run dev"

Start-Sleep -Seconds 3

Write-Host ""
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  All services started!" -ForegroundColor Green
Write-Host ""
Write-Host "  Frontend:        http://localhost:8080" -ForegroundColor White
Write-Host "  Main API:        http://localhost:4000" -ForegroundColor White
Write-Host "  Resume ATS API:  http://localhost:5000" -ForegroundColor White
Write-Host "  Job Search API:  http://localhost:5001" -ForegroundColor White
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host ""
