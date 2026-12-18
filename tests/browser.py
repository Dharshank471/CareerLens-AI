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
            page = b.new_page(viewport=dict(width=1440, height=960))
            page.on("pageerror", lambda e: print(e))
            page.goto(url)
            page.wait_for_timeout(1200)
            page.screenshot(path="documentation/home.png")
            click = lambda name: page.get_by_role(
                "button", name=name, exact=True
            ).click(timeout=8000)
            fill = lambda name, v: page.locator("[name=" + name + "]").fill(str(v))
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
            click("Prediction lab")
            click("Estimate placement")
            page.get_by_text("Hypothetical scenario").wait_for(timeout=8000)
            click("Overview")
            page.wait_for_timeout(1400)
            page.screenshot(path="documentation/dashboard.png", full_page=True)
            page.set_viewport_size(dict(width=390, height=844))
            page.wait_for_timeout(700)
            page.screenshot(path="documentation/mobile.png", full_page=True)
            assert page.evaluate("document.documentElement.scrollWidth<=390")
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
