from playwright.sync_api import sync_playwright
from pathlib import Path
from shutil import which
import os

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=which("chromium"))
    p = b.new_page(viewport={"width": 1366, "height": 940})
    p.set_default_timeout(3500)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.goto(
        os.getenv("POETRY_URL", "http://127.0.0.1:7391").rstrip("/") + "/huajian.html"
    )

    def click(s):
        p.locator(s).first.click()

    def search(w):
        p.fill("#query", w)
        click("#submit")

    def check(s, w):
        assert w in p.inner_text(s), p.inner_text(s)

    check(".summary", "17 次")
    click("[data-action=trace]")
    check("dialog", "共 17 处")
    click("#forward")
    check("#iteration", "第 2")
    click(".traceRow.match")
    check(".reading", "相思")
    click("[data-action=close]")
    # 真实点击一条连接线，避开交叉点和节点。
    point = p.eval_on_selector_all(
        ".spoke path:first-of-type",
        """paths=>{
  for(const path of paths){
    const pt=path.getPointAtLength(path.getTotalLength()*0.5).matrixTransform(path.getScreenCTM());
    if(document.elementFromPoint(pt.x, pt.y)?.closest('.link')) return [pt.x,pt.y];
  }
 }""",
    )
    p.mouse.click(*point)
    check(".summary", "共现")
    click("[data-action=unpair]")
    click(".ranking button")
    check(".summary", "0.158")
    with p.expect_download() as dl:
        click(".more")
    assert len(Path(dl.value.path()).read_text().splitlines()) == 7
    click("[data-action=unpair]")
    click(".more")
    assert p.locator("dialog .record").count() == 17
    click("dialog .record")
    click("[data-action=close]")
    click('.node[data-word="落花"]')
    check(".summary", "23 次")
    click('.words [data-word="相思"]')
    click("[data-action=plus]")
    click("[data-action=reset]")
    click("[data-action=expand]")
    assert p.locator(".expanded").count()
    p.keyboard.press("Escape")
    click("[data-page=path]")
    check(".routes", "39.50")
    check(".routes", "36.33")
    click(".step")
    check(".summary", "3 首")
    p.select_option("#limit", "2")
    check(".routes", "22.00")
    p.select_option("#limit", "5")
    check(".routes", "36.33")
    p.fill("[aria-label=终点]", "阿尔卑斯")
    click("#route button")
    check(".routes", "没有可达路径")
    click("[data-page=compare]")
    check(".columns", "3.0%")
    check(".columns", "6.3%")
    p.select_option('[data-side="1"]', "李珣")
    click("[data-page=library]")
    search("菩萨蛮")
    click("[data-action=next]")
    click(".shelf button")
    click("[data-action=close]")
    click("[data-page=graph]")
    search("帘")
    check(".summary", "99 次")
    check(".summary", "98 首")
    p.select_option("#author", "韦庄")
    check(".summary", "8 次")
    search("空空空空")
    check(".stage", "未找到")
    p.select_option("#author", "")
    search("相思")
    click("#help")
    check(".guide", "2975")
    click("[data-action=close]")
    for w in [360, 768, 1024, 1536]:
        p.set_viewport_size({"width": w, "height": 840})
        for page in ["graph", "library", "path", "compare"]:
            click("[data-page=" + page + "]")
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), (
                w,
                page,
            )
    click('a[href="collections.html"]')
    p.wait_for_selector("#sc .record")
    check("#mode", "C++")
    check("#hj", "132 / 497")
    check("#sc", "6,519 / 21,022")
    click('#sc [data-turn="1"]')
    check("#sc .pager", "2 /")
    p.fill("#sc input", "苏轼")
    check("#sc .record", "苏轼")
    check("#sc", "6,519 / 21,022")
    search("明月几时有")
    check("#mode", "逐段")
    click("#sc .record")
    check("dialog", "把酒问青天")
    check("dialog", "第 1 段第 1 字")
    click("dialog .tool")
    search("回时陇月低")
    click("#sc .record")
    check("dialog", "欧阳修")
    click("dialog .tool")
    click("#choices button")
    check("#hj", "135 次")
    search("岁月")
    check("#hj", "此集未检出")
    check("#sc", "102 / 21,022")
    search("四月")
    click("#hj .record")
    check("dialog", "除却天边月")
    click("dialog .tool")
    click("#info")
    check("dialog", "23 组")
    click("dialog .tool")
    for width in [360, 768, 1024, 1536]:
        p.set_viewport_size(dict(width=width, height=800))
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
    click("a.cross")
    check("#proof", "74 ÷ 311")
    assert not errors, errors
    print("UI OK")
