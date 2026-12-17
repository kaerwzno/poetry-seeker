"""Run after python -m http.server 7391 --bind 127.0.0.1"""

from playwright.sync_api import sync_playwright
from shutil import which
import os
import csv
from pathlib import Path

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"))
    p = browser.new_page()
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_default_timeout(4000)
    packed = os.getenv("POETRY_HTML")
    if packed:
        p.context.set_offline(True)
        p.set_content(Path(packed).read_text(encoding="utf-8"))
        p.click("a.cross")
        frame = p.frame_locator("#reader iframe")
        frame.locator("#results #sc").wait_for()
        frame.locator("#query").fill("明月几时有")
        frame.locator("#submit").click()
        assert "苏轼" in frame.locator("#results").inner_text()
        frame.locator("a.cross").click()
        p.locator("#reader").wait_for(state="hidden")
        assert not p.locator("#reader").is_visible()
    else:
        p.goto(os.getenv("POETRY_URL", "http://127.0.0.1:7391"))

    def check(sel, text):
        assert text in p.inner_text(sel), p.inner_text(sel)

    check("#proof", "74 ÷ 311")
    p.click('a[href="huajian.html"]')
    frame = p.frame_locator("#reader iframe")
    frame.locator("#stats").wait_for()
    frame.locator("a.logo").click()
    p.locator("#reader").wait_for(state="hidden")
    for terms in (["月", "明月"], ["明月", "月"]):
        marks = p.evaluate(
            """keys => {
          const block = document.createElement('article');
          block.innerHTML = evidenceLines(['明月','明月明月'], keys);
          return [block.innerText, ...['m1','m2'].map(cls => block.querySelector('.'+cls).textContent)];
        }""",
            terms,
        )
        assert marks == ["明月明月", *terms]
    with p.expect_download() as dl:
        p.click("#save")
    with dl.value.path().open(encoding="utf-8-sig") as handle:
        rows = list(csv.reader(handle))
    assert len(rows) == 17 and len(rows[0]) > 13
    for row in rows[1:]:
        assert len(row) == len(rows[0]) and max(map(len, row)) < 32767
        assert len(set(" ".join(row[12:]).split())) == int(row[9])
    p.click('[data-side="1"][data-j="0"]')
    check("#proof", "4,045")
    p.locator("[data-doc]").first.click()
    assert p.locator("dialog mark").count() >= 2
    p.keyboard.press("Escape")
    for i, phrase in enumerate(
        ["月出皎兮", "秦时明月", "月明花满枝", "杨柳岸", "月明归", "月似当时"]
    ):
        p.click(f'[data-era="{i}"]')
        check("#leaf", phrase)
    p.click("#readLeaf")
    check("#modal", "月似当时")
    p.keyboard.press("Escape")
    p.click("#toWeb")
    check(".mesh", "纳兰性德集")
    p.locator(".knots button").first.click()
    p.click('[data-measure="1"]')
    p.click("#recenter")
    p.click('a[href="#time"]')
    p.click("#playEras")
    check("#playEras", "暂停")
    p.click("#playEras")
    p.select_option("#period", "1")
    check(".pair", "北宋")
    p.check("#omit")
    check(".pair", "苏轼")
    p.click("a.cross")
    frame.locator("#sc .record").first.wait_for()
    frame.locator("a.cross").click()
    p.locator("#reader").wait_for(state="hidden")
    assert p.is_checked("#omit") and p.input_value("#period") == "1"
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
    p.click("#robust")
    check('[data-pair="0"]', "第 5 名")
    check('[data-pair="0"]', "第 24 名")
    p.click('[data-pair="0"]')
    check(".duoHead", "358 篇")
    p.click('[data-rel="5"]')
    check(".citation", "词效稼轩")
    p.locator(".balance").first.click()
    p.locator("#text0 .record").first.click()
    check("dialog", "辛弃疾")
    p.keyboard.press("Escape")
    p.click("#tree")
    check(".clusterKey", "11人")
    p.select_option("#policy", "0")
    check(".clusterKey", "33人")
    p.select_option("#policy", "1")
    p.click("#replay")
    assert p.locator(".tree path").count() == 35
    p.wait_for_selector(".tree line")
    p.click("#replay")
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
    check(".twin", "36.37%")
    p.select_option("#areaWord", label="孤雁")
    assert p.locator("[data-site]").count() == 1
    check("#local", "刘过")
    p.select_option("#dynasty", "1")
    assert p.locator("[data-site]").count() == 0
    check("#local", "未检出")
    p.select_option("#areaWord", label="月")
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
    p.click('a[href="#lab"]')
    check(".experiments", "17.47")
    check(".experiments", "23.83")
    p.click('[data-example="春水"]')
    check("#readPath", "鸳鸯")
    check("#readPath", "桃花春水绿")
    p.click('[data-hop="1"]')
    check("#modal", "桃花春水绿")
    p.keyboard.press("Escape")
    p.locator("[data-bridge]").first.click()
    check("#proof", "邻接词数")
    p.select_option("#to", "100")
    check(".experiments", "起终点相同")
    p.click('[data-lab="1"]')
    check(".experiments", "2,975")
    p.fill("#query", "帘")
    p.click("#submit")
    check(".experiments", "KMP · 99")
    p.click("#forward")
    check("#iteration", "第 2")
    p.fill("#query", "天涯陌上不可能")
    p.click("#submit")
    check("#proof", "0 处")
    for w in (360, 768, 920, 1440):
        p.set_viewport_size(dict(width=w, height=900))
        for view in ("time", "lineage", "land", "network", "lab"):
            p.click('a[href="#' + view + '"]')
            p.wait_for_function(
                'document.title.includes(document.querySelector("#menu .current").textContent)'
            )
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), (
                w,
                view,
            )
    assert not errors, errors
    print("Atlas UI OK")
