# Architecture

```mermaid
flowchart LR
  User --> React --> API[FastAPI]
  API --> Auth[JWT and Argon2] --> DB[(SQLite)]
  API --> DB
  CSV --> Validation --> Split --> Pipeline[Scaling and calibrated classifiers]
  Pipeline --> Model[Selected joblib model]
  API --> Model
  API --> Rules[Readiness and role recommendations]
  API --> Documents[Resume parsing and TF-IDF]
  API --> Reports[PDF / Excel / CSV]
```

The users table stores profiles. Records hold owner-scoped events. Quiz draws store one active selection per owner. Staff receive department summaries and administrators also receive audit metadata.
