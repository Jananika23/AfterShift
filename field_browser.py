"""Exercise public sample playback and drills on an isolated test server."""

import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(
        executable_path=os.getenv("CHROME", "/usr/bin/chromium"), args=["--no-sandbox"]
    )
    p = b.new_page()
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_default_timeout(6000)
    p.goto(os.getenv("BASE_URL", "http://localhost:8313") + "/")
    p.wait_for_selector("#listen")
    for width in [320, 375, 768, 1024, 1440]:
        p.set_viewport_size({"width": width, "height": 860})
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
        assert p.evaluate(
            'document.querySelector("#listen").scrollWidth<=document.querySelector("#listen").offsetWidth'
        )
    p.evaluate("scrollTo(0,400)")
    p.wait_for_function('document.querySelector("#example").style.transform.includes("rotateX")')
    p.emulate_media(reduced_motion="reduce")
    assert not p.locator(".flight").is_visible()
    p.emulate_media(reduced_motion="no-preference")
    p.click("#fullDemo")
    p.wait_for_function("document.querySelector('video').currentTime>0.1")
    p.keyboard.press("Escape")
    p.wait_for_selector("video",state="detached")
    p.click("#listen")
    p.wait_for_function('document.querySelector("audio").currentTime>0.2')
    p.click("#listen")
    p.click('[data-stage="2"]')
    assert "Brief for Sam" in p.inner_text("#example")
    p.click(".lessons button:first-child")
    for index in [1, 2, 0]:
        p.click(f'[data-answer="{(index+1)%3}"]')
        p.click(f'[data-answer="{index}"]')
        p.click("#next button")
    p.wait_for_function(
        'document.querySelector("#progress").textContent.startsWith("3")'
    )
    p.add_init_script("""window.SpeechRecognition=class {
      start(){setTimeout(()=>{this.onresult({results:[[{transcript:'Pool usage normalized'}]]});this.onend()},50)}
      abort(){} stop(){this.onend()}
    }""")
    p.click("#demo")
    p.wait_for_selector(".trace")
    p.get_by_text("Log update", exact=False).first.click()
    assert p.locator(".talk").count() == 1
    p.click(".talk")
    p.wait_for_function(
        'document.querySelector("textarea").value==="Pool usage normalized"'
    )
    p.keyboard.press("Escape")
    p.click("#practice")
    p.wait_for_selector(".lesson")
    p.keyboard.press("Escape")
    p.click(".wordmark")
    p.wait_for_selector(".vista")
    p.click("#demo")
    p.wait_for_selector(".trace")
    assert not errors, errors
    print("Homepage, audio, practice, demo, and dictation controls passed")
