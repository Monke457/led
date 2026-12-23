"""Optional Chromium checks against a running Dung Ho server using disposable farms."""
import os

from playwright.sync_api import expect, sync_playwright

URL = os.getenv("DUNGHO_URL", "http://127.0.0.1:8092")


def phone(browser, errors):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(URL)
    page.wait_for_selector("#go:enabled")
    page.evaluate("document.fonts.ready")
    return page


def hold(page, x, y):
    rect = page.locator("#canvas").bounding_box()
    finger = {"x": rect["x"] + rect["width"] * x / 900,
              "y": rect["y"] + rect["height"] * y / 600 + 62}
    session = page.context.new_cdp_session(page)
    session.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [finger]})
    page.wait_for_timeout(550)
    session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    session.detach()


def fits(page):
    for w, h in [(320, 568), (360, 640), (390, 844), (640, 320), (844, 390)]:
        page.set_viewport_size({"width": w, "height": h})
        diff = page.evaluate("""() => {
            const el = document.querySelector('dialog[open]') || document.documentElement
            return [el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight]
        }""")
        assert diff == [0, 0], (page.inner_text("h3:visible >> nth=-1"), w, h, diff)
    page.set_viewport_size({"width": 390, "height": 844})


def retire(page):
    page.tap("#pause")
    page.tap("[data-do=retire]")
    with page.expect_response(lambda r: r.url.endswith("/farm") and r.request.method == "POST"):
        page.tap("[data-do=end]")
    page.wait_for_selector(".at-home #go")


def check_linking(browser, first, errors):
    first.tap("#profileButton")
    farm = first.inner_text("#farmNumber")
    first.tap("#generateKey")
    first.wait_for_selector("#privateKey")
    key = first.input_value("#privateKey")
    assert len(key) == 39
    first.tap("#closeProfile")
    expect(first.locator("#privateKey")).to_have_value("")

    other = phone(browser, errors)
    other.on("dialog", lambda dialog: dialog.accept())
    other.tap("#profileButton")
    assert farm != other.inner_text("#farmNumber")
    other.fill("#restoreKey", "bad-key")
    other.tap("#restoreProfile button")
    expect(other.locator("#profileMessage")).to_contain_text("unchanged")
    other.fill("#restoreKey", key.lower().replace("-", ""))
    with other.expect_navigation():
        other.tap("#restoreProfile button")
    expect(other.locator("#result")).to_contain_text("1 caught · +1 Squidly")
    expect(other.locator("#farmNumber")).to_have_text(farm)
    other.tap("#go")
    other.tap("#pause")
    other.tap("[data-do=profile]")
    expect(other.locator("#generateKey")).to_have_text("Replace recovery key")
    other.tap("#generateKey")
    other.wait_for_selector("#privateKey")
    assert other.input_value("#privateKey") != key
    other.tap("#closeProfile")
    other.tap("[data-do=retire]")
    with other.expect_response(lambda r: r.url.endswith("/farm") and r.request.method == "POST"):
        other.tap("[data-do=end]")
    expect(other.locator("#records")).to_contain_text("2")
    first.reload()
    expect(first.locator("#records")).to_contain_text("2")
    expect(first.locator("#farmNumber")).to_have_text(farm)
    other.tap("#profileButton")
    with other.expect_navigation():
        other.tap("#newGuest")
    expect(other.locator("#result")).to_contain_text("Your first shift")
    expect(other.locator("#farmNumber")).not_to_have_text(farm)
    other.close()


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN"))
    errors = []
    page = phone(browser, errors)
    fits(page)
    page.tap("#go")
    room = page.locator("#canvas").bounding_box()
    for selector in ("#vacName", "#meter"):
        status = page.locator(selector).bounding_box()
        assert status["y"] + status["height"] <= room["y"]
    hold(page, 192, 215)
    expect(page.locator("#squidlies")).to_have_text("1")
    retire(page)
    page.reload()
    expect(page.locator("#result")).to_contain_text("1 caught · +1 Squidly")
    page.tap("[data-do=history]")
    expect(page.locator("#sheet")).to_contain_text("#1 · Day 1 · Retired")
    page.tap(".close")
    check_linking(browser, page, errors)
    page.close()

    # Resume a pre-HQ save, vacuum the last zapped fly from the hint strip, then
    # exercise the largest shop layouts before spending the migrated balance.
    page = phone(browser, errors)
    page.evaluate("""async () => {
        const {fresh} = await import('/static/dungho/sim.js')
        const state = fresh()
        Object.assign(state, {phase:'live', time:0, day:3, coins:1e12, vac:13,
            herd:[1,6,11,18,2,19], piles:16, bugs:[{...state.bugs[0],x:450,y:540,dead:true}]})
        state.meta = {buzz:1200, skills:[0,1,0,0,0,0,0], best:3, runs:2, seen:[0], caught:[]}
        delete state.run
        const {revision} = await (await fetch('/farm')).json()
        const res = await fetch('/farm', {method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({revision,state})})
        if (!res.ok) throw Error(res.status)
    }""")
    page.reload()
    page.tap("[data-do=close]")
    hold(page, 450, 540)
    page.wait_for_selector(".market", timeout=3000)
    fits(page)
    page.tap("[data-do=profile]")
    page.tap("#closeProfile")
    page.tap("[data-do=draw]")
    fits(page)
    for choice in (0, 1):
        button = page.locator(f"[data-do=pick-{choice}]")
        details = button.text_content().strip()
        button.tap()
        incoming = page.locator(".incoming")
        assert incoming.text_content().replace("Incoming · ", "", 1).strip() == details
        expect(incoming.locator("svg")).to_be_visible()
        expect(page.locator("[data-do^=swap-]")).to_have_count(6)
        if choice == 0:
            page.tap("[data-do=back]")
    fits(page)
    page.tap("[data-do=swap-0]")
    page.tap("[data-do=next]")
    retire(page)
    page.tap("[data-do=workshop]")
    fits(page)
    with page.expect_response(lambda r: r.url.endswith("/farm") and r.request.method == "POST"):
        page.tap("[data-do=skill-0]")
    page.reload()
    expect(page.locator("#squidlies")).to_have_text("1")
    page.tap("[data-do=workshop]")
    expect(page.locator("[data-do=select-0]")).to_contain_text("1/3")
    expect(page.locator("[data-do=select-1]")).to_contain_text("1/4")
    assert not errors, errors
    browser.close()
    print("Dung Ho touch, HQ, profile linking, migration and shop checks passed")
