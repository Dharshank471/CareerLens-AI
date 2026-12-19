# Verification

Run from the repository root after setup with Edge installed.

```powershell
.\.venv\Scripts\python -m pytest -q
npm.cmd --prefix frontend test
npm.cmd --prefix frontend run build
.\.venv\Scripts\python tests/browser.py
```

Pytest covers model selection, API integration, document handling and permissions. Vitest checks score differences. The build runs TypeScript before Vite. Playwright uses temporary SQLite storage and regenerates the gallery.

The portfolio run passed two pytest tests, one Vitest test, type checking, production bundling and Edge restart persistence. The dashboard width checks cover 1920, 1440, 1366, 1280, 768, 390 and 360 pixels. This coverage does not establish accessibility compliance.
