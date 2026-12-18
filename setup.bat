@echo off
cd /d "%~dp0"
where node || exit /b 1
where npm.cmd || exit /b 1
if not exist .venv\Scripts\python.exe py -3.13 -m venv .venv
if not exist .venv\Scripts\python.exe exit /b 1
.venv\Scripts\python -m pip install -r backend\lock.txt || exit /b 1
if not exist database mkdir database
.venv\Scripts\python -m alembic upgrade head || exit /b 1
.venv\Scripts\python machine_learning\train.py || exit /b 1
cd frontend
call npm.cmd ci || exit /b 1
call npm.cmd run build
