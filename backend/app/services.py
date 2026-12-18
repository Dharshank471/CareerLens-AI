import re, io, zipfile, itertools, json
from pathlib import Path
import joblib, pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from functools import lru_cache

roles = dict(line.split(":") for line in """Software Developer:Git Algorithms SQL
Full Stack Developer:React SQL Node CSS
Python Developer:Python Git FastAPI
Java Developer:Java Spring SQL
Data Analyst:SQL Excel Python Tableau
Data Engineer:SQL Spark Python
Data Scientist:Python Statistics SQL
Machine Learning Engineer:Python sklearn Docker
AI Engineer:Python PyTorch NLP
Cybersecurity Analyst:Networking Linux SIEM
SOC Analyst:SIEM Linux Networking Splunk
Network Engineer:TCP/IP Routing DNS
Cloud Engineer:AWS Linux Networking
DevOps Engineer:Docker Kubernetes Git
QA Engineer:Testing Playwright SQL
Database Administrator:SQL PostgreSQL Backup
Business Analyst:Excel Communication SQL""".splitlines())
weights = dict(
    Academic=15,
    Technical=25,
    Aptitude=15,
    Communication=15,
    Projects=15,
    Exposure=10,
    Interview=5,
)


def insights(p, history):
    skills = {
        s.strip().lower() for s in re.split("[,;]", p.get("Skills", "")) if s.strip()
    }
    matches = {}
    for role, req in roles.items():
        missing = [s for s in req.split() if s.lower() not in skills]
        matches[role] = dict(
            missing=missing, fit=round(100 * (1 - len(missing) / len(req.split())))
        )
    scores = {k: p.get(k) for k in weights}
    if p.get("CGPA") != None:
        scores["Academic"] = p["CGPA"] * 10
    for k, n in [("Projects", "Projects"), ("Exposure", "Internships")]:
        if n in p:
            scores[k] = min(100, p[n] * 50)
    for k in ["Technical", "Aptitude", "Interview"]:
        values = [h["score"] for h in history if h["kind"] == k]
        if values:
            scores[k] = round(sum(values) / len(values), 1)
    total = category = None
    if None not in scores.values():
        total = round(sum(v * weights[k] for k, v in scores.items()) / 100, 1)
        category = next(
            label
            for cutoff, label in [
                (85, "Strong Readiness"),
                (70, "Good Readiness"),
                (55, "Developing Readiness"),
                (40, "Improvement Recommended"),
                (0, "Foundation Building"),
            ]
            if total >= cutoff
        )
    return dict(
        scores=scores,
        total=total,
        category=category,
        matches=dict(sorted(matches.items(), key=lambda i: -i[1]["fit"])),
    )


def metadata():
    path = Path("machine_learning/results.json")
    return json.loads(path.read_text()) if path.exists() else {}


@lru_cache(maxsize=1)
def load(version):
    return joblib.load("machine_learning/" + version + ".joblib")


def predict(p):
    version = metadata()["version"]
    model, base = load(version)
    keys = list(base)
    rows = [
        {k: p[k] if i & (1 << j) else base[k] for j, k in enumerate(keys)}
        for i in range(8)
    ]
    probs = model.predict_proba(pd.DataFrame(rows))[:, 1] * 100
    effects = {}
    for j, k in enumerate(keys):
        effects[k] = round(
            sum(
                (probs[i | (1 << j)] - probs[i]) / [3, 6, 3][i.bit_count()]
                for i in range(8)
                if not i & (1 << j)
            ),
            2,
        )
    return dict(
        version=version,
        probability=round(probs[-1], 2),
        baseline=round(probs[0], 2),
        effects=effects,
    )


def analyze(data, ext, jd):
    if ext == "pdf":
        import pymupdf

        with pymupdf.open(stream=data, filetype="pdf") as doc:
            if len(doc) > 12:
                raise ValueError()
            text = " ".join(page.get_text() for page in doc)
    elif ext == "docx":
        import docx

        with zipfile.ZipFile(io.BytesIO(data)) as z:
            if sum(i.file_size for i in z.infolist()) > 15000000:
                raise ValueError()
        text = " ".join(p.text for p in docx.Document(io.BytesIO(data)).paragraphs)
    else:
        raise ValueError()
    if not text.strip():
        raise ValueError()
    vocab = set(" ".join(roles.values()).split() + ["Teamwork", "Leadership"])

    def extract(t):
        return {k for k in vocab if re.search(r"\b" + re.escape(k) + r"\b", t, re.I)}

    found = extract(text)
    checks = {
        s: s.lower() in text.lower()
        for s in "Summary Skills Project Education Experience Certificat".split()
    }
    checks.update(
        email="@" in text,
        keywords=bool(found),
        length=150 <= len(text.split()) <= 900,
        impact=bool(re.search(r"\d+%", text)),
    )
    result = dict(
        quality=sum(checks.values()) * 10,
        skills=sorted(found),
        review=[k for k, v in checks.items() if not v],
    )
    if jd:
        result.update(
            similarity=round(
                float(
                    cosine_similarity(TfidfVectorizer().fit_transform([text, jd]))[0, 1]
                )
                * 100,
                1,
            ),
            missing=sorted(extract(jd) - found),
            overlap=sorted(extract(jd) & found),
        )
    return result
