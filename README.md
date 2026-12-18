# 🎓 CareerLens AI

### Student Placement Prediction | Employability Assessment | Explainable Machine Learning | Full-Stack Development

CareerLens AI helps students explore how their academic record compares with historical placement data, identify gaps in their skills, and plan what to practise next.

<p align="center">
  <img alt="Python 3.13" src="https://img.shields.io/badge/Python-3.13-blue?logo=python" />
  <img alt="Scikit-learn" src="https://img.shields.io/badge/Scikit--Learn-Machine%20Learning-orange?logo=scikitlearn" />
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white" />
  <img alt="React" src="https://img.shields.io/badge/React-Frontend-20232a?logo=react" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white" />
</p>

---

## 📌 Project Overview

**AI-Based Student Placement Prediction and Employability Assessment Using Machine Learning**

A student can have strong grades and still need practice explaining a project or writing SQL. CareerLens AI gives students two separate ways to assess their progress.

- **Placement estimate** uses three academic percentages to estimate the probability of placement in a historical MBA cohort.
- **Readiness score** combines academic performance, quiz results, communication, practical experience and interview practice using a transparent rubric.

For example, completing a technical quiz updates readiness. The placement estimate stays unchanged because the training dataset does not contain the student's quiz results.

![CareerLens student dashboard with a fictional demonstration profile](documentation/dashboard.png)

---

## ⭐ Project Highlights

| Feature | What students and staff can do |
|---|---|
| Prediction lab | Compare hypothetical marks with a saved estimate and inspect each feature's contribution in percentage points. |
| Skills checkpoint | Answer two aptitude and two technical questions. Each visit excludes the previous four questions from a bank of 16. |
| Career roadmap | Compare reported skills against 17 roles and track daily activities over 30, 60 or 90 days. |
| Resume matcher | Upload a PDF or DOCX up to 3 MB and compare its vocabulary with a job description. |
| Interview practice | Review the structure of a written response using the STAR method. |
| Career assistant | Ask about scores and missing skills using local rules or an optional Ollama model. |
| Staff workspace | Review department completion and average readiness. Administrators can also inspect audit events. |
| Reports | Export assessment summaries to PDF, Excel or CSV. |

---

## 🔗 Quick Navigation

[Architecture](#architecture) · [Dataset](#dataset) · [Methodology](#methodology) · [Results](#results) · [Preview](#preview) · [Installation](#installation) · [Testing](#testing) · [Limitations](#limitations)

---

<a id="architecture"></a>
## 🏗️ System Architecture

~~~mermaid
flowchart LR
    UI[React student and staff portals] --> API[FastAPI]
    API --> DB[(SQLite)]
    API --> R[Readiness rubric and skill matching]
    API --> N[Resume parsing and TF-IDF]
    API --> P[Calibrated prediction pipeline]
    D[Campus Recruitment CSV] --> V[Validation and stratified split]
    V --> T[Cross-validation and model selection]
    T --> P
~~~

## 🛠️ Technology Stack

| Layer | Tools |
|---|---|
| User interface | React, TypeScript, Vite, Recharts, Axios |
| API and authentication | FastAPI, Pydantic, Uvicorn, JWT, Argon2 |
| Persistence | SQLAlchemy, Alembic, SQLite |
| Data science | pandas, NumPy, scikit-learn, XGBoost, Matplotlib, Seaborn |
| Documents and exports | PyMuPDF, python-docx, ReportLab, OpenPyXL |
| Verification | pytest, HTTPX, Vitest, Playwright |

---

<a id="dataset"></a>
## 📂 Dataset

The [Campus Recruitment dataset](https://www.kaggle.com/datasets/benroshan/factors-affecting-campus-placement) contains 215 MBA student records across 15 columns. Kaggle lists it under CC0. Of these students, 148 were placed and 67 were not placed.

| CSV field | Meaning | Use |
|---|---|---|
| `ssc_p` | Secondary school percentage | Input |
| `hsc_p` | Higher secondary percentage | Input |
| `degree_p` | Undergraduate degree percentage | Input |
| `status` | Placed or not placed | Target |

Salary, identifiers and gender are excluded from prediction. The application requests the degree percentage directly because CGPA conversion rules vary by institution.

[Original CSV](datasets/raw/Placement_Data_Full_Class.csv) · [Dataset documentation](documentation/DATASET_DOCUMENTATION.md)

---

<a id="methodology"></a>
## ⚙️ Machine Learning Methodology

1. Validate percentages, class labels and duplicate academic records.
2. Reserve 43 records for final evaluation using a stratified split with seed 42.
3. Compare eight classifiers on the remaining 172 records. Fit scaling inside each training pipeline and use three-fold sigmoid calibration within four-fold model selection.
4. Choose the lowest validation log loss. This metric penalises confident errors when estimating probabilities.
5. Evaluate the selected model on the held-out records. Explain individual estimates using all eight combinations of the three features against a training-median reference.

[Training code](machine_learning/train.py) · [Scoring formulas](documentation/ML_METHODOLOGY.md) · [Model card](documentation/MODEL_CARD.md)

<a id="results"></a>
## 📊 Model Comparison and Results

| Classifier | Validation log loss ↓ |
|---|---:|
| **Logistic regression** | **0.3784** |
| Random forest | 0.4050 |
| XGBoost | 0.4182 |
| Support vector machine | 0.4237 |
| K-nearest neighbours | 0.4328 |
| Gradient boosting | 0.4336 |
| Decision tree | 0.4913 |
| Dummy baseline | 0.6225 |

**Calibrated logistic regression** correctly classified 36 of 43 held-out records at a probability threshold of 0.5.

| Accuracy | Precision | Recall | F1 score | ROC-AUC | Brier loss |
|---:|---:|---:|---:|---:|---:|
| 83.72% | 82.86% | 96.67% | 0.8923 | 0.9256 | 0.1063 |

The model identified 29 of the 30 placed students. It also predicted placement for six of the 13 students who were not placed. That error pattern matters when interpreting the high recall.

![Academic correlations, distributions, missing values, calibration and model comparison](documentation/evaluation.png)

[View the full evaluation results](machine_learning/results.json)

---

<a id="preview"></a>
## 📈 Application Preview

The screenshots use fictional student inputs. The evaluation charts above use the public campus dataset.

![CareerLens AI landing page](documentation/home.png)

<details>
<summary>View the mobile dashboard</summary>

<img src="documentation/mobile.png" alt="Student dashboard at 390 pixels wide" width="390" />
</details>

## 📁 Repository Structure

~~~text
CareerLens-AI/
├── backend/app/          API routes, database models and scoring services
├── database/migrations/ Alembic schema revisions
├── datasets/raw/        Original campus recruitment data
├── documentation/       Screenshots, methodology and verification notes
├── frontend/src/        React workspace and styles
├── machine_learning/    Training pipeline and measured results
├── scripts/             Windows launcher, backup and packaging utilities
└── tests/               API and browser workflows
~~~

---

<a id="installation"></a>
## 🚀 Installation and Execution

### 1. Clone the repository

On Windows, install Git, Python 3.13 with the Python launcher, and Node.js 24. Open PowerShell and run

~~~powershell
git clone https://github.com/Dharshank471/CareerLens-AI.git
cd CareerLens-AI
.\setup.bat
~~~

Setup creates a virtual environment, installs dependencies, applies migrations, trains the model locally and builds the frontend. The core workflow requires no paid API key.

### 2. Start CareerLens AI

~~~powershell
.\start.bat
~~~

Open the [student portal](http://127.0.0.1:5174), choose **Get started** and register a demo account. Save a profile, complete the quiz and interview exercise, then explore **Prediction lab**. The [interactive API documentation](http://127.0.0.1:8001/docs) is available while the backend runs.

### 3. Optional staff access

Run either command and follow the prompts to create a staff account.

~~~powershell
.\.venv\Scripts\python -m backend.app.database Administrator
.\.venv\Scripts\python -m backend.app.database Coordinator
~~~

Use `.\stop.bat` to stop the development services. For a single local server, run `.\serve.bat` and open [port 8081](http://127.0.0.1:8081).

[Deployment guide](documentation/DEPLOYMENT_GUIDE.md) · [Troubleshooting](documentation/TROUBLESHOOTING.md)

<a id="testing"></a>
## 🧪 Testing and Verification

Run from the repository root with Microsoft Edge installed for the browser workflow.

~~~powershell
.\.venv\Scripts\python -m pytest
npm --prefix frontend test
npm --prefix frontend run build
.\.venv\Scripts\python tests/browser.py
~~~

The browser test uses a temporary database and regenerates the screenshots. [Read the testing report](documentation/TESTING_REPORT.md).

---

<a id="limitations"></a>
## ⚠️ Limitations and Responsible AI

- A single MBA cohort and 43 test records provide limited evidence for students at other institutions. Use estimates for education only. Never use them to rank or reject applicants.
- Feature contributions describe statistical associations. The simulator cannot establish how a change in grades would affect employment.
- The readiness rubric includes self-reported information and short practice exercises. Resume similarity measures vocabulary overlap.
- This project is designed for local demonstrations. Use fictional profiles. Resume files are processed in memory, while analysis results and account history are stored locally.

## 🔮 Future Improvements

- Evaluate calibration across institutions and graduation years.
- Expand the question bank and add topic-level progress tracking.
- Add richer department filters and role-specific learning resources.

---

## 👨‍💻 Author

**Rakesh Darsi**

- [GitHub profile](https://github.com/Dharshank471)
- [CareerLens AI repository](https://github.com/Dharshank471/CareerLens-AI)
