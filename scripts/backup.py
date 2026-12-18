import sqlite3, sys
from pathlib import Path

local = Path("database/local.db")
backup = Path("database/snapshot.bak")
source, target = (backup, local) if sys.argv[1:] == ["restore"] else (local, backup)
if not source.exists() or target.exists():
    raise SystemExit(
        "Source missing or destination already exists. Archive existing destination first."
    )
with sqlite3.connect(source) as a, sqlite3.connect(target) as b:
    a.backup(b)
