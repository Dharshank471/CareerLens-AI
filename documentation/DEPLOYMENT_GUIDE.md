# Local operation
Use the README setup. Copy .env.example to .env for overrides. Use a strong random JWT_SECRET for persistent sessions. DATABASE_URL can use postgresql+psycopg. OLLAMA_MODEL enables local generation at loopback port 11434. Leave it blank for deterministic guidance.

Stop services before python scripts/backup.py. Move the original local.db to secure storage before python scripts/backup.py restore. Protect snapshot.bak like the original. Docker Compose option is docker compose up --build with a named volume. Do not expose publicly without TLS, hardened document processing, shared throttling and privacy review.
