# CareerLens AI

**AI-Based Student Placement Prediction and Employability Assessment Using Machine Learning**

Developed by Dharshan

![Python](https://img.shields.io/badge/Python-3.13-70243E) ![React](https://img.shields.io/badge/React-TypeScript-67416D) ![FastAPI](https://img.shields.io/badge/FastAPI-SQLite-50352C)

A student can improve an interview response without changing a historical placement estimate. CareerLens shows both measures and explains which evidence contributes to each.

![Student dashboard](docs/screenshots/03-student-dashboard.png)

_Fictional student session with a saved estimate, rubric results and practice history._

## Project overview

Students enter academic percentages, complete practice exercises and compare their skills with role requirements. Placement teams can review department-level completion. The application is a local educational demonstration based on one MBA cohort.

## Key features

| Workspace         | What it measures                                                              |
| ----------------- | ----------------------------------------------------------------------------- |
| Prediction lab    | Calibrated probability, feature contributions and unsaved scenarios           |
| Employability     | Seven weighted components including technical quizzes and STAR practice       |
| Career planning   | Keyword gaps across 17 roles and 30, 60 or 90 days of practice                |
| Resume matcher    | Ten document checks and optional job description similarity                   |
| Career assistant  | Local responses with optional Ollama integration                              |
| Staff and reports | Department summaries, administrator audit events and PDF, XLSX or CSV exports |

## Application preview

| Authentication                                                     | Machine learning                                              |
| ------------------------------------------------------------------ | ------------------------------------------------------------- |
| ![Login](docs/screenshots/02-login.png)                            | ![Prediction](docs/screenshots/05-placement-prediction.png)   |
| Student and staff sign-in                                          | Contributions relative to training medians                    |
| ![Employability](docs/screenshots/06-employability-assessment.png) | ![Job match](docs/screenshots/10-job-description-matcher.png) |
| Rubric weights and practice results                                | Fictional document and job keywords                           |
| ![Departments](docs/screenshots/14-admin-dashboard.png)            | ![Skills](docs/screenshots/07-skill-gap-analysis.png)         |
| Administrator department summary                                   | Role coverage and missing terms                               |

[Mobile dashboard](docs/screenshots/15-mobile-dashboard.png) / [Full gallery](docs/SCREENSHOTS.md) / [Student guide](docs/USER_GUIDE.md)

## System architecture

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

[Data ownership and architecture](docs/ARCHITECTURE.md)

## Technology stack

| Layer         | Technologies                            | Purpose                                   |
| ------------- | --------------------------------------- | ----------------------------------------- |
| Frontend      | React, TypeScript, Axios, Vite          | Workspace and API requests                |
| Backend       | Python, FastAPI, JWT, Argon2            | Routes and sessions                       |
| Storage       | SQLite, SQLAlchemy, Alembic             | Profiles, history and migrations          |
| Processing    | pandas, NumPy, PyMuPDF, python-docx     | Training data and document extraction     |
| Modeling      | scikit-learn, XGBoost                   | Calibration and comparison                |
| Visualization | HTML progress bars, Matplotlib, Seaborn | Accessible values and evaluation figures  |
| Testing       | pytest, Vitest, Playwright              | API, UI logic and browser flows           |
| Deployment    | Uvicorn, Docker Compose                 | Local serving and container configuration |

## Machine learning pipeline

1. Read the campus CSV and validate percentages and status. Reject missing predictors, invalid labels and duplicate academic triples. Ignore salary, including its missing values.
2. Map placement to the positive class. Use raw school and degree percentages. Exclude identifiers, gender and post-placement salary to limit leakage.
3. Stratify by status with seed 42. Reserve 43 rows and compare eight models on 172 training rows. Fit scaling inside the pipeline, with three-fold sigmoid calibration and four-fold grid search.
4. Minimize validation log loss, then evaluate only the winner on the holdout. Persist the estimator and training medians with joblib. The version identifies dataset bytes.
5. FastAPI loads the selected artifact. Shapley contributions compare all eight feature subsets against those medians. They describe associations. Quiz results affect the separate weighted rubric, while role suggestions use exact keyword coverage.

[Methodology](docs/MACHINE_LEARNING.md)

## Dataset information

[Campus Recruitment](https://www.kaggle.com/datasets/benroshan/factors-affecting-campus-placement) contains 215 MBA records and 15 columns. The repository records a CC0 dataset license. Inputs are secondary (ssc_p), higher secondary (hsc_p) and undergraduate (degree_p) percentages. The status target has 148 placed and 67 unplaced students. A single cohort limits generalization.

[Dataset details](docs/DATASET.md)

## Model performance

Logistic regression achieved the lowest four-fold validation log loss (0.3784). Only the selected pipeline was evaluated on the 43 held-out rows.

| Model                          | Accuracy | Precision | Recall |     F1 | ROC-AUC |
| ------------------------------ | -------: | --------: | -----: | -----: | ------: |
| Calibrated logistic regression |   83.72% |    82.86% | 96.67% | 0.8923 |  0.9256 |

Six of 13 unplaced students were classified as placed. [Compare all eight validation results](docs/MODEL_CARD.md) or inspect the [measured results](machine_learning/results.json).

![Evaluation plots](documentation/evaluation.png)

## Project structure

```text
backend/app/          FastAPI routes, persistence and scoring
database/migrations/  Alembic revisions
datasets/raw/         Public training CSV
docs/                 Guides and browser captures
documentation/        Research notes and evaluation figure
frontend/src/         React workspace and design tokens
machine_learning/     Training code and evaluation JSON
scripts/              Local service and backup utilities
tests/                Integration and browser workflows
```

## Installation and execution

Use Git, Python 3.13 with the Windows launcher, Node.js 24 and PowerShell. Skip cloning when using the extracted archive.

```powershell
git clone https://github.com/Dharshank471/CareerLens-AI.git
Set-Location CareerLens-AI
.\setup.bat
.\start.bat
```

Setup creates .venv, installs backend/lock.txt, applies migrations, trains locally and builds with npm ci. Run setup on a fresh checkout. It replaces generated model artifacts. Default SQLite needs no configuration. For overrides copy .env.example to .env before setup and keep secrets private.

Open [CareerLens](http://127.0.0.1:5174) and register a fictional student. Use .\stop.bat to stop both services. Alternatively .\serve.bat serves the built UI and API on port 8081.

[Manual setup and staff accounts](docs/INSTALLATION.md) / [Troubleshooting](docs/TROUBLESHOOTING.md)

## API documentation

| Method       | Endpoint           | Purpose                         | Access    |
| ------------ | ------------------ | ------------------------------- | --------- |
| POST         | /api/auth/{action} | register or login               | Public    |
| GET          | /api/me            | Workspace state by role         | Signed in |
| DELETE       | /api/me            | Remove student account          | Student   |
| POST         | /api/logout        | Invalidate sessions             | Signed in |
| POST         | /api/profile       | Save academic and career inputs | Student   |
| GET, POST    | /api/quiz          | Draw or grade questions         | Student   |
| POST         | /api/interview     | Check STAR structure            | Student   |
| POST         | /api/predict       | Save placement estimate         | Student   |
| POST         | /api/simulate      | Evaluate hypothetical marks     | Student   |
| POST, DELETE | /api/resume        | Analyze or erase results        | Student   |
| POST         | /api/task/{day}    | Record practice                 | Student   |
| POST, DELETE | /api/chat          | Ask or clear history            | Student   |
| GET          | /api/report/{fmt}  | Export pdf, xlsx or csv         | Signed in |

[Request notes](docs/API_REFERENCE.md) / [Swagger UI](http://127.0.0.1:8001/docs) / [OpenAPI](http://127.0.0.1:8001/openapi.json)

## Testing

Run from the repository root after setup with Edge installed.

```powershell
.\.venv\Scripts\python -m pytest -q
npm.cmd --prefix frontend test
npm.cmd --prefix frontend run build
.\.venv\Scripts\python tests/browser.py
```

Pytest covers model selection, API integration, document handling and permissions. Vitest checks score differences. The build runs TypeScript before Vite. Playwright uses temporary SQLite storage and regenerates the gallery.

[Verification results](docs/TESTING.md)

## Privacy and responsible use

Use fictional inputs. Argon2 protects passwords and bearer sessions expire after two hours. Resume files are parsed in memory. Profiles, derived analyses and chat history persist locally. Protect database files and downloads.

Historical bias and small samples limit predictive confidence. Self-reports and vocabulary overlap are imperfect measures. CareerLens cannot guarantee employment. Never use it to rank or reject candidates.

## Future improvements

Validate calibration across universities and graduation years, expand topic-level assessment coverage and add account recovery before public deployment.

## Developer

**Dharshan** developed the student and staff workflows, API, training pipeline and evaluation tools for this individual portfolio project. [GitHub](https://github.com/Dharshank471)

## License

No repository-wide license file is present. The dataset and bundled fonts retain their own terms.
