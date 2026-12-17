"""Run after python -m http.server 7391 --bind 127.0.0.1"""

from playwright.sync_api import sync_playwright
from shutil import which
import os

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"))
    p = browser.new_page()
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_default_timeout(4000)
    p.goto(os.getenv("POETRY_URL", "http://127.0.0.1:7391"))

    def check(sel, text):
        assert text in p.inner_text(sel), p.inner_text(sel)

    check("#proof", "74 ÷ 311")
    p.click('[data-side="1"][data-j="0"]')
    check("#proof", "4,045")
    p.locator("[data-doc]").first.click()
    assert p.locator("dialog mark").count() >= 2
    p.keyboard.press("Escape")
    p.select_option("#period", "1")
    check(".pair", "北宋")
    p.check("#omit")
    check(".pair", "苏轼")
    p.select_option("#window", "1")
    p.select_option("#support", "4")
    p.fill("#query", "故乡")
    p.click("#submit")
    check(".orb", "故乡")
    with p.expect_download() as dl:
        p.click("#save")
    assert "故乡" in dl.value.path().read_text()
    p.click('a[href="#lineage"]')
    check(".similarity", "0.9266")
    p.click('[data-rel="5"]')
    check(".citation", "词效稼轩")
    p.locator(".balance").first.click()
    p.locator("#text0 .record").first.click()
    check("dialog", "辛弃疾")
    p.keyboard.press("Escape")
    p.click("#tree")
    p.select_option("#groups", "3")
    assert p.locator(".tree path").count() == 32
    p.select_option("#cap", "1")
    p.click("#contrast")
    check(".duoHead", "50 篇")
    p.click('a[href="#land"]')
    check("#local", "105 / 358")
    p.click("#bio")
    check("dialog", "眉山")
    p.keyboard.press("Escape")
    p.select_option("#dynasty", "2")
    p.select_option("#equal", "1")
    check(".province", "每位作者")
    p.locator("[data-site]").first.click()
    p.click('[data-map="1"]')
    p.select_option("#journey", "5")
    check(".itinerary", "黄州")
    p.locator("[data-reading]").first.click()
    check("dialog", "大江东去")
    p.keyboard.press("Escape")
    assert not errors, errors
    print("Atlas UI OK")
