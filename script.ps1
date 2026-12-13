.//.venv/scripts/activate.ps1;
Set-Location frontend;
npm run build;
Set-Location ../backend;
python app.py;