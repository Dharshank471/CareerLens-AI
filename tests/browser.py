import subprocess, sys, time, tempfile, os, secrets, httpx
from playwright.sync_api import sync_playwright

url = "http://127.0.0.1:18081"
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
    env = dict(os.environ, DATABASE_URL="sqlite:///" + tmp + "/browser.db")

    def start():
        proc = subprocess.Popen(
            [
                sys.executable,
                "-m",
                "uvicorn",
                "backend.app.main:app",
                "--port",
                "18081",
                "--log-level",
                "warning",
            ],
            env=env,
        )
        for _ in range(120):
            if proc.poll() != None:
                raise RuntimeError("server")
            try:
                if httpx.get(url).is_success:
                    return proc
            except httpx.HTTPError:
                pass
            time.sleep(0.5)
        proc.terminate()
        raise RuntimeError("timeout")

    proc = start()
    try:
        with sync_playwright() as pw:
            b = pw.chromium.launch(channel="msedge", headless=True)
            page = b.new_page(viewport=dict(width=1440, height=900))
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type=="error" else None)
            def capture(name):
                page.evaluate("document.fonts.ready")
                page.wait_for_timeout(350)
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), name
                page.screenshot(path="docs/screenshots/"+name+".png")
            page.goto(url)
            page.wait_for_timeout(1200)
            capture("01-landing-page")
            click = lambda name: page.get_by_role(
                "button", name=name, exact=True
            ).click(timeout=8000)
            fill = lambda name, v: page.locator("[name=" + name + "]").fill(str(v))
            click("Sign in")
            capture("02-login")
            click("Back")
            click("Get started")
            pwd = secrets.token_urlsafe()
            fill("email", "demo@example.org")
            fill("password", pwd)
            click("Register")
            click("Set up profile")
            for k, v in dict(
                Name="Demo Student",
                College="Example",
                Department="CS",
                Degree="MBA",
                Year=2027,
                Skills="Python, SQL, Git",
                CGPA=8,
                Communication=80,
                Projects=2,
                Internships=1,
                ssc_p=80,
                hsc_p=76,
                degree_p=71,
            ).items():
                fill(k, v)
            click("Save profile")
            page.get_by_text("Welcome, Demo Student").wait_for(timeout=8000)
            click("Assessments")
            page.locator("legend").first.wait_for()
            first = set(page.locator("legend").all_text_contents())
            click("Overview")
            click("Assessments")
            page.locator("legend").first.wait_for()
            second = set(page.locator("legend").all_text_contents())
            assert len(first) == len(second) == 4 and first.isdisjoint(second)
            for group in page.locator("fieldset").all():
                group.locator("input").first.check()
            click("Grade answers")
            page.get_by_text("Grade answers").wait_for(state="hidden", timeout=8000)
            click("New questions")
            page.locator("legend").first.wait_for()
            assert second.isdisjoint(page.locator("legend").all_text_contents())
            assert page.locator("input:checked").count() == 0
            page.locator("[name=answer]").fill("Situation Our team missed a project milestone\nTask I needed to restore the schedule\nAction I reduced scope and added tests")
            click("Check structure")
            page.get_by_text("75%", exact=False).first.wait_for(timeout=6000)
            capture("12-assessment-results")
            click("Prediction lab")
            click("Estimate placement")
            page.get_by_text("Hypothetical scenario").wait_for(timeout=8000)
            capture("05-placement-prediction")
            for route, name in [
                ("My profile","04-student-profile"),("Employability","06-employability-assessment"),
                ("Skill gaps","07-skill-gap-analysis"),("Career roadmap","11-learning-roadmap"),
                ("Career assistant","16-assistant"),("Reports","17-reports"),
                ("Notifications","18-notifications"),("Settings","19-settings"),
                ("About project","20-about"),("Resume matcher","09-resume-analyzer")
            ]:
                click(route)
                capture(name)
            import docx, io
            doc = docx.Document()
            doc.add_paragraph("Skills SQL Python Git Education MBA Project built a database")
            buf = io.BytesIO()
            doc.save(buf)
            page.locator("[name=file]").set_input_files(dict(name="example.docx",mimeType="application/octet-stream",buffer=buf.getvalue()))
            fill("jd","Python SQL and Excel")
            click("Analyze resume")
            page.get_by_text("Delete analyses").wait_for(timeout=8000)
            capture("10-job-description-matcher")
            click("Overview")
            capture("03-student-dashboard")
            for w,height in [(1920,1080),(1366,768),(1280,720),(768,1024),(360,800),(390,844)]:
                page.set_viewport_size(dict(width=w,height=height))
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), w
            capture("15-mobile-dashboard")
            click("Navigation")
            click("Sign out")
            page.get_by_text("Get started").wait_for(timeout=8000)
            page.set_viewport_size(dict(width=1440,height=900))
            subprocess.run([sys.executable,"-c",
                "from backend.app.database import Session, User; from argon2 import PasswordHasher; import sys; db=Session(); db.add(User(email='staff@example.org',password=PasswordHasher().hash(sys.stdin.read()),role='Administrator')); db.commit()"],
                input=pwd,text=True,env=env,check=True)
            click("Sign in")
            fill("email","staff@example.org")
            fill("password",pwd)
            page.locator("form button").last.click()
            page.get_by_role("heading",name="Departments").wait_for(timeout=8000)
            capture("14-admin-dashboard")
            click("Model evaluation")
            capture("13-model-evaluation")
            click("Audit log")
            capture("21-audit")
            assert not errors, errors
            b.close()
        proc.terminate()
        proc.wait()
        proc = start()
        token = httpx.post(
            url + "/api/auth/login", json=dict(email="demo@example.org", password=pwd)
        ).json()
        assert (
            httpx.get(
                url + "/api/me", headers={"Authorization": "Bearer " + token}
            ).json()["profile"]["Name"]
            == "Demo Student"
        )
        print("Browser and restart passed")
    finally:
        proc.terminate()
        proc.wait()
