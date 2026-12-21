$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
Write-Host "Setting up VerbatimAI..." -ForegroundColor Cyan
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Set-Location "$PSScriptRoot\frontend"
npm install
Set-Location $PSScriptRoot
Write-Host "Setup completed successfully!" -ForegroundColor Green
Write-Host "Run .\launch.ps1 to start the application."