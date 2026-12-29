"""Run against a disposable, freshly seeded instance on 8313."""

from playwright.sync_api import sync_playwright
import os, secrets

with sync_playwright() as pw:
    b = pw.chromium.launch(
        executable_path=os.getenv("CHROME", "/usr/bin/chromium"), args=["--no-sandbox"]
    )

    def page():
        p = b.new_page(viewport={"width": 1440, "height": 1000})
        p.set_default_timeout(3500)
        p.goto(os.getenv("BASE_URL", "http://localhost:8313") + "/signup")
        p.wait_for_selector("h1")
        return p

    def frame(i, line):
        p.evaluate(
            """line=>{document.querySelector('#caption')?.remove();let c=document.createElement('div');c.id='caption';c.style='background:#173d39;color:white;position:fixed;z-index:10;bottom:0;left:0;width:100%;text-align:center;padding:24px;font:bold 24px system-ui';c.textContent=line;document.body.append(c)}""",
            line,
        )
        p.screenshot(path=f"frames/slide{i}.png")

    def click(s):
        p.get_by_text(s, exact=False).filter(visible=True).first.click()

    def fill(name, text):
        p.fill("[name=" + name + "]", text)

    pwtest = secrets.token_urlsafe(24)

    def register(name, invite=None):
        fill("name", name)
        fill("email", secrets.token_hex(6) + "@example.org")
        fill("password", pwtest)
        if invite:
            p.select_option("#join", index=1)
            fill("code", invite)
        else:
            fill("workspace", "Field operations")
            p.check("[name=samples]")
        click("Create account")
        click("I saved it")
        p.wait_for_selector("#content h1")

    p = page()
    register("Maya Chen")
    p.click("#identity")
    p.click("#invite")
    code = p.inner_text("#code code")
    p.keyboard.press("Escape")
    maya = p
    p = page()
    register("Sam Rao", code)
    sam = p
    p = maya
    frame(
        1,
        "Checkout is slow. Maya’s shift is ending, and two fixes have already failed.",
    )
    click("Hand off shift")
    p.select_option("[name=action]", label="Sam Rao")
    fill("note", "Compare pool waits with the overnight import window.")
    click("Transfer ownership")
    p.wait_for_selector(".brief")
    frame(
        2,
        "Maya transfers ownership. The brief keeps the failed attempts and their evidence.",
    )
    p = sam
    p.reload()
    p.wait_for_selector(".meta")
    assert "Sam Rao" in p.inner_text(".meta")
    frame(3, "Sam opens a separate session and sees the same incident history.")
    click("Log update")
    p.select_option("[name=kind]", "Failed")
    fill("action", "Restart API pods")
    fill("note", "Retry during peak traffic.")
    click("Save update")
    p.wait_for_selector("#warning:not(:empty)")
    p.evaluate("document.querySelector('#caption').remove()")
    p.screenshot(path="frames/slide4.png")
    p.keyboard.press("Escape")
    p.click(".cite")
    frame(
        5,
        "A previous checkout incident points to bulk imports competing for database connections.",
    )
    click("Overview")
    click("Log update")
    p.select_option("[name=kind]", "Resolved")
    fill("action", "Reschedule bulk imports")
    fill("note", "Pool usage dropped to 42%. P95 held at 180 ms for 20 minutes.")
    click("Save update")
    p.wait_for_selector(".hero button")
    p.get_by_text("Confirm sustained recovery").wait_for()
    frame(
        6,
        "Sam records the verified recovery. The fix becomes evidence for future shifts.",
    )
    p.click("#new")
    fill("title", "Checkout timeouts return")
    fill("service", "checkout-api")
    click("Create incident")
    p.get_by_role("heading", name="Checkout timeouts return").wait_for()
    assert "42%" in p.inner_text(".agent")
    frame(
        7,
        "The next incident recalls Sam’s resolution. This demo uses shared SQLite storage.",
    )
    for w in [375, 768, 1024, 1440]:
        p.set_viewport_size({"width": w, "height": 850})
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), w
    with p.expect_download() as download:
        p.click(".export")
    assert "Checkout timeouts return" in download.value.path().read_text()
    p.click("#identity")
    p.click("#logout")
    p.wait_for_selector("#access")
    print(
        "Two sessions, duplicate detection, handoff, resolution recall and responsive layout passed."
    )
