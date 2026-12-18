from pathlib import Path
import subprocess, zipfile

paths = [
    Path(p)
    for p in subprocess.check_output(
        ["git", "ls-files", "--cached", "--others", "--exclude-standard"], text=True
    ).splitlines()
]
paths += list(Path("frontend/dist").rglob("*")) + [
    Path("machine_learning/f4f6ad9e1331.joblib")
]
archive = "CareerLens_AI_v1.0.zip"
with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED) as z:
    for path in paths:
        if not path.is_file():
            continue
        assert not set(path.parts) & {
            ".venv",
            "node_modules",
            ".env",
            ".git",
            "__pycache__",
        }
        assert path.suffix not in {
            ".db",
            ".log",
            ".bak",
            ".key",
            ".pid",
            ".zip",
            ".pdf",
            ".docx",
        }
        z.write(path, "CareerLens_AI/" + path.as_posix())
    for d in [
        "datasets/processed",
        "datasets/synthetic",
        "datasets/metadata",
        "reports",
        "data_engineering",
        "notebooks",
        "deployment",
    ]:
        z.mkdir("CareerLens_AI/" + d + "/")
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    print(len(z.namelist()), Path(archive).stat().st_size)
    print([n for n in z.namelist() if n.endswith((".csv", ".joblib", ".png"))])
