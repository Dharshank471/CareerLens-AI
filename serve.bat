@echo off
cd /d "%~dp0"
if not exist frontend\dist\index.html (echo Run setup.bat first & exit /b 1)
.venv\Scripts\python -m uvicorn backend.app.main:app --port 8081
