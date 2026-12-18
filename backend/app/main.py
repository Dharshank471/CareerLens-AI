from .database import *
from .services import insights, predict, analyze, metadata, roles, weights
from fastapi import FastAPI, HTTPException, Depends, Header, UploadFile, Form, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.exc import IntegrityError
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
import jwt, time, io, csv, json, httpx
from collections import defaultdict
from pathlib import Path
from datetime import datetime, timezone

app = FastAPI(title="CareerLens AI")
Base.metadata.create_all(engine)
secret = os.getenv("JWT_SECRET") or secrets.token_hex(48)
hasher = PasswordHasher()
DB = Depends(database)


def log(db, u, kind, **payload):
    db.add(
        Record(
            owner=u.id,
            kind=kind,
            data=dict(
                date=datetime.now(timezone.utc).isoformat()[:16], kind=kind, **payload
            ),
        )
    )
    db.commit()
    return payload


class Login(BaseModel):
    email: EmailStr
    password: str = Field(min_length=12, max_length=128)


limits = defaultdict(list)
from fastapi import Request


@app.post("/api/auth/{action}")
def auth(action: str, x: Login, request: Request, db=DB):
    key = request.client.host
    limits[key] = [t for t in limits[key] if time.time() - t < 60]
    if len(limits[key]) >= 12:
        raise HTTPException(429, "Try again in a minute")
    limits[key].append(time.time())
    email = x.email.lower()
    if action == "register":
        u = User(email=email, password=hasher.hash(x.password))
        db.add(u)
        try:
            db.commit()
        except IntegrityError:
            raise HTTPException(409, "Account unavailable")
    else:
        u = db.query(User).filter_by(email=email).first()
        try:
            if not u or not hasher.verify(u.password, x.password):
                raise HTTPException(401, "Check credentials")
        except VerifyMismatchError:
            raise HTTPException(401, "Check credentials")
    log(db, u, "Login")
    return jwt.encode(
        dict(sub=str(u.id), v=u.version, exp=int(time.time()) + 7200),
        secret,
        algorithm="HS256",
    )


def current(authorization: str = Header(""), db=DB):
    try:
        token = jwt.decode(
            authorization.removeprefix("Bearer "), secret, algorithms=["HS256"]
        )
        u = db.get(User, int(token["sub"]))
        if u and u.version == token["v"]:
            return u
    except jwt.InvalidTokenError:
        pass
    raise HTTPException(401, "Sign in again")


def student(u=Depends(current)):
    if u.role != "Student":
        raise HTTPException(403)
    return u


S = Depends(student)
U = Depends(current)


def state(u, db):
    history = [
        r.data
        for r in db.query(Record).filter_by(owner=u.id).order_by(Record.id.desc())
    ]
    return dict(profile=u.profile, history=history, **insights(u.profile, history))


@app.get("/api/me")
def me(u=U, db=DB):
    info = dict(email=u.email, role=u.role, weights=weights, model=metadata())
    if u.role == "Student":
        return dict(**info, **state(u, db))
    groups = defaultdict(list)
    for person in db.query(User).filter_by(role="Student"):
        s = state(person, db)
        groups[person.profile.get("Department", "Other")].append(s)
    stats = []
    for name, items in groups.items():
        values = [i["total"] for i in items if i["total"] != None]
        stats.append(
            dict(
                department=name,
                students=len(items),
                completed=len(values),
                average=round(sum(values) / len(values), 1) if values else None,
            )
        )
    return dict(
        **info,
        stats=stats,
        audit=(
            [
                dict(event=r.kind, date=r.data["date"], account=r.owner)
                for r in db.query(Record).order_by(Record.id.desc()).limit(100)
            ]
            if u.role == "Administrator"
            else []
        ),
    )


@app.post("/api/logout")
def logout(u=U, db=DB):
    u.version += 1
    log(db, u, "Logout")


@app.delete("/api/me")
def delete(u=S, db=DB):
    db.query(Record).filter_by(owner=u.id).delete()
    db.query(QuizDraw).filter_by(owner=u.id).delete()
    db.delete(u)
    db.commit()


class Marks(BaseModel):
    ssc_p: float = Field(ge=0, le=100)
    hsc_p: float = Field(ge=0, le=100)
    degree_p: float = Field(ge=0, le=100)


class Profile(Marks):
    Name: str = Field(max_length=90)
    Department: str = Field(max_length=80)
    Skills: str = Field(max_length=800)
    Domain: str
    College: str = ""
    Degree: str = ""
    Year: int = Field(ge=1950, le=2100)
    CGPA: float = Field(ge=0, le=10)
    Communication: float = Field(ge=0, le=100)
    Projects: int = Field(ge=0, le=100)
    Internships: int = Field(ge=0, le=100)


@app.post("/api/profile")
def profile(p: Profile, u=S, db=DB):
    if p.Domain not in roles:
        raise HTTPException(422, "Unknown domain")
    u.profile = p.model_dump()
    log(db, u, "Profile saved")


@app.post("/api/predict")
def prediction(u=S, db=DB):
    if not u.profile:
        raise HTTPException(400, "Save your profile first")
    return log(db, u, "Prediction", **predict(u.profile))


@app.post("/api/simulate")
def simulate(p: Marks, u=S):
    return predict(p.model_dump())


@app.post("/api/resume")
def resume(file: UploadFile, jd: str = Form("", max_length=15000), u=S, db=DB):
    data = file.file.read(3000001)
    if len(data) > 3000000:
        raise HTTPException(413, "Maximum 3 MB")
    try:
        result = analyze(data, file.filename.split(".")[-1].lower(), jd)
    except Exception:
        raise HTTPException(400, "Use a readable PDF or DOCX")
    return log(db, u, "Resume", **result)


@app.delete("/api/resume")
def forget(u=S, db=DB):
    db.query(Record).filter_by(owner=u.id, kind="Resume").delete()
    db.commit()


bank = [
    (
        "Aptitude",
        "A price rises 20% then falls 20%. Net change?",
        ["No change", "4% loss", "4% gain"],
        1,
        "1.2 times 0.8 equals 0.96",
    ),
    ("Aptitude", "Next square after 49?", ["64", "56", "81"], 0, "8 squared is 64"),
    (
        "Technical",
        "Which SQL clause filters groups?",
        ["WHERE", "ORDER BY", "HAVING"],
        2,
        "HAVING filters after aggregation",
    ),
    (
        "Technical",
        "Which structure uses FIFO?",
        ["Queue", "Stack", "Set"],
        0,
        "Queue removes the oldest item first",
    ),
    (
        "Aptitude",
        "What is 15% of 240?",
        ["24", "36", "48"],
        1,
        "10% is 24 and 5% is 12, giving 36.",
    ),
    (
        "Aptitude",
        "A train travels 150 km in 2.5 hours. Average speed in km/h?",
        ["60", "75", "50"],
        0,
        "Divide 150 by 2.5 to get 60 km/h.",
    ),
    (
        "Aptitude",
        "What is the mean of 8, 12 and 25?",
        ["12", "14", "15"],
        2,
        "The sum is 45. Divide by three to get 15.",
    ),
    (
        "Aptitude",
        "Split 60 in the ratio 2 to 3. What is the smaller share?",
        ["20", "24", "30"],
        1,
        "Two of five equal parts give 24.",
    ),
    (
        "Aptitude",
        "A fair die is rolled once. Probability of a number above four?",
        ["1/3", "1/2", "1/6"],
        0,
        "Two outcomes, 5 and 6, out of six give 1/3.",
    ),
    (
        "Aptitude",
        "A book costs 180 after a 10% discount. Original price?",
        ["198", "190", "200"],
        2,
        "Divide 180 by 0.9 to recover 200.",
    ),
    (
        "Technical",
        "Which Python collection stores unique elements?",
        ["List", "Set", "Tuple"],
        1,
        "A set removes duplicate elements.",
    ),
    (
        "Technical",
        "Which HTTP status means Not Found?",
        ["200", "500", "404"],
        2,
        "404 indicates that the resource was not found.",
    ),
    (
        "Technical",
        "What is the worst-case time complexity of binary search on a sorted array?",
        ["O(log n)", "O(n)", "O(1)"],
        0,
        "Each comparison halves the remaining search space.",
    ),
    (
        "Technical",
        "Which Git command displays differences between the working tree and index?",
        ["git add", "git diff", "git init"],
        1,
        "git diff shows unstaged changes to tracked files.",
    ),
    (
        "Technical",
        "Which protocol resolves domain names to IP addresses?",
        ["FTP", "SMTP", "DNS"],
        2,
        "DNS provides address records for domain names.",
    ),
    (
        "Technical",
        "Which SQL operation combines related rows from two tables?",
        ["JOIN", "LIMIT", "ORDER BY"],
        0,
        "JOIN combines rows based on a matching condition.",
    ),
]


@app.get("/api/quiz")
def questions(response: Response, u=S, db=DB):
    response.headers["Cache-Control"] = "no-store"
    previous = db.get(QuizDraw, u.id)
    exclude = set(previous.indices if previous else [])
    rng = secrets.SystemRandom()
    indices = []
    for topic in ("Technical", "Aptitude"):
        pool = [i for i, q in enumerate(bank) if q[0] == topic and i not in exclude]
        indices.extend(rng.sample(pool, 2))
    rng.shuffle(indices)
    token = secrets.token_urlsafe()
    db.merge(QuizDraw(owner=u.id, token=token, indices=indices))
    db.commit()
    return dict(token=token, questions=[bank[i][:3] for i in indices])


class Submission(BaseModel):
    token: str
    answers: list[int] = Field(min_length=4, max_length=4)


@app.post("/api/quiz")
def grade(submission: Submission, u=S, db=DB):
    answers = submission.answers
    if any(a not in range(3) for a in answers):
        raise HTTPException(400, "Answer every question")
    draw = db.get(QuizDraw, u.id)
    if not submission.token or not draw or draw.token != submission.token:
        raise HTTPException(409, "Open Assessments again for a fresh quiz.")
    selected = [bank[i] for i in draw.indices]
    if (
        db.query(QuizDraw)
        .filter_by(owner=u.id, token=submission.token)
        .update({"token": ""})
        != 1
    ):
        raise HTTPException(409, "Quiz already submitted or replaced.")
    for topic in ("Technical", "Aptitude"):
        items = [(a, q) for a, q in zip(answers, selected) if q[0] == topic]
        db.add(
            Record(
                owner=u.id,
                kind=topic,
                data=dict(
                    date=datetime.now(timezone.utc).isoformat()[:16],
                    kind=topic,
                    score=50 * sum(a == q[3] for a, q in items),
                    review=[q[4] for _, q in items],
                ),
            )
        )
    db.commit()


@app.post("/api/interview")
def practice(answer: str = Form(max_length=5000), u=S, db=DB):
    missing = [
        k
        for k in ["situation", "task", "action", "result"]
        if not any(
            line.lower().startswith(k) and len(line.split()) >= 6
            for line in answer.splitlines()
        )
    ]
    return log(db, u, "Interview", score=100 - 25 * len(missing), review=missing)


@app.post("/api/task/{day}")
def task(day: int, u=S, db=DB):
    if not 1 <= day <= 365:
        raise HTTPException(400)
    log(db, u, "Practice", day=day, domain=u.profile.get("Domain"))


@app.post("/api/chat")
def chat(question: str = Form(max_length=500), u=S, db=DB):
    s = state(u, db)
    q = question.lower()
    domain = (
        "SOC Analyst" if "soc" in q else u.profile.get("Domain", "Software Developer")
    )
    gaps = s["matches"][domain]["missing"]
    latest = lambda k: next(
        (h for h in s["history"] if h["kind"] == k), "No result yet"
    )
    reply = f"{domain} • Practice {', '.join(gaps) or 'integration'}. Build a small demo, test it and explain one tradeoff each week."
    if "score" in q:
        reply = f"Readiness {s['total'] if s['total']!=None else 'incomplete'}. Components {s['scores']}"
    if "resume" in q:
        reply = "Review missing checks and quantify outcomes. " + str(latest("Resume"))
    if "predict" in q:
        reply = (
            "Effects are percentage points from the median reference, associations only. "
            + str(latest("Prediction"))
        )
    if os.getenv("OLLAMA_MODEL"):
        try:
            r = httpx.post(
                "http://127.0.0.1:11434/api/generate",
                json=dict(
                    model=os.environ["OLLAMA_MODEL"],
                    prompt="Career tutor. Never promise employment. Context "
                    + reply
                    + " Question "
                    + question,
                    stream=False,
                ),
                timeout=15,
            )
            reply = r.json()["response"]
        except Exception:
            pass
    log(db, u, "Chat", question=question, reply=reply)


@app.delete("/api/chat")
def clear(u=S, db=DB):
    db.query(Record).filter_by(owner=u.id, kind="Chat").delete()
    db.commit()


@app.get("/api/report/{fmt}")
def report(fmt: str, u=U, db=DB):
    s = me(u, db)
    rows = [
        ["CareerLens AI", datetime.now(timezone.utc).isoformat()],
        ["Account", u.email],
        ["Historical estimates only", "No employment guarantee"],
    ]
    for k in ["profile", "total", "scores", "matches", "history", "stats", "model"]:
        if k in s:
            v = s[k]
            rows.extend(
                [
                    [k, str(item)]
                    for item in (
                        v
                        if isinstance(v, list)
                        else v.items() if isinstance(v, dict) else [v]
                    )
                    if not isinstance(item, dict) or item.get("kind") != "Chat"
                ]
            )
    out = io.BytesIO()
    if fmt == "pdf":
        from reportlab.pdfgen.canvas import Canvas
        import textwrap

        pdf = Canvas(out)
        y = 780
        for label, value in rows:
            for line in textwrap.wrap(label + "   " + value, 85):
                if y < 50:
                    pdf.showPage()
                    y = 780
                pdf.setFont("Helvetica", 10)
                pdf.drawString(42, y, line)
                y -= 16
        pdf.save()
    elif fmt == "xlsx":
        from openpyxl import Workbook

        w = Workbook()
        for row in rows:
            w.active.append(row)
        w.save(out)
    elif fmt == "csv":
        f = io.StringIO()
        csv.writer(f).writerows(rows)
        out.write(f.getvalue().encode())
    else:
        raise HTTPException(404)
    return Response(out.getvalue(), media_type="application/octet-stream")


if Path("frontend/dist").exists():
    app.mount("/", StaticFiles(directory="frontend/dist", html=True))
