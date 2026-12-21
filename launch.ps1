$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
Write-Host "Starting VerbatimAI..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$PSScriptRoot\backend'; & '$PSScriptRoot\venv\Scripts\python.exe' app.py"
)
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$PSScriptRoot\frontend'; npm run dev"
)
Write-Host "VerbatimAI is starting..." -ForegroundColor Green
Write-Host "Backend:  http://localhost:5000"