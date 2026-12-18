import tempfile, os, secrets, io
from pathlib import Path

tmp = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
os.environ["DATABASE_URL"] = "sqlite:///" + tmp.name + "/test.db"
from backend.app.main import app, Session, User, hasher
from backend.app.services import predict, metadata
from fastapi.testclient import TestClient
from machine_learning.train import prepare, F
import docx


def test_data():
    d, x, y = prepare(Path("datasets/raw/Placement_Data_Full_Class.csv"))
    assert (
        len(x) == 215 and list(x) == F and not set(x) & {"salary", "gender", "status"}
    )
    assert metadata()["selected"] == min(
        metadata()["validation_loss"], key=metadata()["validation_loss"].get
    )
    assert predict(x.iloc[0]) == predict(x.iloc[0])


def test_flow():
    c = TestClient(app)
    pwd = secrets.token_urlsafe()
    with Session() as db:
        db.add(
            User(
                email="admin@example.org",
                password=hasher.hash(pwd),
                role="Administrator",
            )
        )
        db.commit()

    def login(name, path="login"):
        r = c.post(
            "/api/auth/" + path, json=dict(email=name + "@example.org", password=pwd)
        )
        assert r.status_code == 200, r.text
        c.headers["Authorization"] = "Bearer " + r.json()

    assert c.get("/api/me").status_code == 401
    login("demo", "register")
    login("demo")

    def post(k, **kw):
        r = c.post("/api/" + k, **kw)
        assert r.status_code == 200, r.text
        return r.json()

    p = dict(
        Name="Demo",
        College="Demo",
        Department="CS",
        Year=2027,
        Domain="Python Developer",
        Skills="Python, SQL",
        CGPA=8,
        Communication=80,
        Projects=2,
        Internships=1,
        ssc_p=80,
        hsc_p=76,
        degree_p=71,
    )
    post("profile", json=p)
    from backend.app.main import bank

    first = c.get("/api/quiz").json()
    second = c.get("/api/quiz").json()
    assert not {q[1] for q in first["questions"]} & {q[1] for q in second["questions"]}
    assert (
        sorted(q[0] for q in second["questions"])
        == ["Aptitude"] * 2 + ["Technical"] * 2
    )
    key = {q[1]: q[3] for q in bank}
    answers = [key[q[1]] for q in second["questions"]]
    assert (
        c.post(
            "/api/quiz", json=dict(token=first["token"], answers=answers)
        ).status_code
        == 409
    )
    post("quiz", json=dict(token=second["token"], answers=answers))
    assert (
        c.post(
            "/api/quiz", json=dict(token=second["token"], answers=answers)
        ).status_code
        == 409
    )
    scores = c.get("/api/me").json()["scores"]
    assert scores["Technical"] == scores["Aptitude"] == 100
    post("interview", data=dict(answer="Situation I had to debug an app"))
    a = post("predict")
    assert a == post("simulate", json=p)
    assert abs(a["baseline"] + sum(a["effects"].values()) - a["probability"]) < 0.04
    buf = io.BytesIO()
    doc = docx.Document()
    doc.add_paragraph("Python Skills Education Projects")
    doc.save(buf)
    assert post(
        "resume",
        files={"file": ("sample.docx", buf.getvalue())},
        data={"jd": "Python SQL"},
    )["missing"] == ["SQL"]
    assert c.post("/api/resume", files={"file": ("bad.pdf", b"bad")}).status_code == 400
    post("task/1")
    post("chat", data={"question": "score"})
    for fmt in ["pdf", "xlsx", "csv"]:
        assert len(c.get("/api/report/" + fmt).content) > 500
    assert c.get("/api/me").json()["total"] > 0
    post("logout")
    assert c.get("/api/me").status_code == 401
    login("other", "register")
    assert not c.get("/api/me").json()["profile"]
    login("admin")
    assert post_admin(c)
    assert c.post("/api/predict").status_code == 403


def post_admin(c):
    return any(a["completed"] == 1 for a in c.get("/api/me").json()["stats"])
