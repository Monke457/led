"""Run against a disposable Critter database with Python Playwright."""
import os
from playwright.sync_api import sync_playwright

url = os.getenv("CRITTER_URL", "http://127.0.0.1:8090")


def state(page):
    return page.request.get(url + "/api/state").json()


def open_profile(page):
    page.locator("#profileButton").tap()
    page.locator("#profileDialog").wait_for()


def switch(page, key=None):
    page.once("dialog", lambda dialog: dialog.accept())
    with page.expect_navigation():
        if key:
            page.fill("#restoreKey", key)
            page.locator("#restoreProfile button").tap()
        else:
            page.locator("#newGuest").tap()
    page.locator("[data-game]").first.wait_for()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN"))
    errors = []
    phone, tablet = [
        browser.new_page(viewport={"width": w, "height": 844}, is_mobile=True, has_touch=True)
        for w in (390, 768)
    ]
    for p in (phone, tablet):
        p.set_default_timeout(6000)
        p.on("pageerror", lambda e: errors.append(str(e)))
        assert p.goto(url).ok
        p.locator("[data-game]").first.wait_for()
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert "critter_session" not in p.evaluate("document.cookie")
    a, b = state(phone), state(tablet)
    assert a["player"] != b["player"]
    phone.locator("[data-page=hatchery]").tap()
    phone.locator("[data-action=hatch]").tap()
    phone.locator(".hatch-result").wait_for()
    phone.locator("#closeHatch").tap()
    saved = state(phone)["state"]["Bits"]
    assert saved < a["state"]["Bits"]
    assert state(tablet)["state"]["Bits"] == b["state"]["Bits"]
    open_profile(phone)
    if os.getenv("PROFILE_SHOT"):
        phone.screenshot(path=os.environ["PROFILE_SHOT"])
    phone.locator("#generateKey").tap()
    phone.locator("#privateKey").wait_for()
    key = phone.input_value("#privateKey")
    assert key and key not in str(state(phone))
    phone.locator("#closeProfile").tap()
    phone.wait_for_function("!document.querySelector('#privateKey').value")
    open_profile(tablet)
    tablet.once("dialog", lambda dialog: dialog.accept())
    tablet.fill("#restoreKey", "invalid")
    tablet.locator("#restoreProfile button").tap()
    tablet.get_by_text("Key not recognised", exact=False).wait_for()
    assert state(tablet)["player"] == b["player"]
    switch(tablet, key.lower())
    assert state(tablet)["player"] == a["player"]
    assert state(tablet)["state"]["Bits"] == saved
    open_profile(tablet)
    switch(tablet)
    assert state(tablet)["player"] not in (a["player"], b["player"])
    assert state(phone)["player"] == a["player"]
    assert not errors, errors
    browser.close()
    print("Guest isolation, hatching, private keys, restore and guest switching passed.")
