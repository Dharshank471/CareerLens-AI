# Windows setup

Use Git, Python 3.13 with the Windows launcher, Node.js 24 and PowerShell. Skip cloning when using the extracted archive.

```powershell
git clone https://github.com/Dharshank471/CareerLens-AI.git
Set-Location CareerLens-AI
.\setup.bat
.\start.bat
```

Setup creates .venv, installs backend/lock.txt, applies migrations, trains locally and builds with npm ci. Run setup on a fresh checkout. It replaces generated model artifacts. Default SQLite needs no configuration. For overrides copy .env.example to .env before setup and keep secrets private.

Open [CareerLens](http://127.0.0.1:5174) and register a fictional student. Use .\stop.bat to stop both services. Alternatively .\serve.bat serves the built UI and API on port 8081.

Manual equivalent for a fresh checkout

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\python -m pip install -r backend/lock.txt
.\.venv\Scripts\python -m alembic upgrade head
.\.venv\Scripts\python machine_learning/train.py
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
.\.venv\Scripts\python -m uvicorn backend.app.main:app --port 8001
```

In a second terminal run npm.cmd --prefix frontend exec -- vite from the project root or change into frontend and run npx.cmd vite. Provision staff interactively with .\.venv\Scripts\python -m backend.app.database Administrator or substitute Coordinator.
