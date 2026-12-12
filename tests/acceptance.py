"""Run against the built site with Playwright and a local Chrome installation."""
from pathlib import Path
from hashlib import sha256
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def url(path):
    return (ROOT / path).as_uri()


def check_layout(page):
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")


def toss(page, values, original, changed, moving):
    page.goto(url("toss.html"))
    for value in values:
        page.get_by_role("button", name=f"{value - 6} 枚", exact=True).click()
    links = page.locator("#result a").all_text_contents()
    assert links[0].startswith(original + "卦")
    assert len(links) == (2 if changed else 1)
    if changed:
        assert links[1].startswith(changed + "卦")
    assert page.locator(".throws li").filter(has_text="动爻").count() == moving


def run():
    art = sorted((ROOT / "assets/art").glob("*.webp"))
    assert len(art) == len({sha256(f.read_bytes()).digest() for f in art}) == 64
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome", headless=True)
        page = browser.new_page(viewport={"width": 1280, "height": 800})
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.goto(url("index.html"))
        page.get_by_role("link", name="从乾卦开始", exact=False).click()
        assert page.url.endswith("/stories/01.html")
        page.locator("summary").focus()
        page.keyboard.press("Enter")
        assert page.locator("details").get_attribute("open") is not None
        assert page.locator(".verses").inner_text().count("用九") == 1
        page.goto(url("catalog.html"))
        page.get_by_label("找故事").fill("燕子")
        assert page.locator(".entry:visible").count() >= 1
        page.get_by_label("找故事").fill("不存在的故事")
        assert page.locator(".entry:visible").count() == 0
        page.get_by_label("找故事").fill("")
        assert page.locator(".entry:visible").count() == 64
        toss(page, [9, 7, 7, 7, 7, 7], "乾", "姤", 1)
        assert "潜龙勿用" in page.locator("#result").inner_text()
        page.get_by_text("撤回上一次").click()
        assert "第 6 投" in page.locator("#progress").inner_text()
        page.get_by_role("button", name="2 枚").click()
        assert page.locator("#result a").first.inner_text().startswith("夬卦")
        toss(page, [8] * 6, "坤", None, 0)
        toss(page, [6] * 6, "坤", "乾", 6)
        assert "用六" in page.locator("#result").inner_text()
        toss(page, [9] * 6, "乾", "坤", 6)
        toss(page, [9, 9, 7, 7, 7, 7], "乾", "遁", 2)
        page.get_by_role("button", name="重新记录").click()
        assert "第 1 投" in page.locator("#progress").inner_text()
        for width, scale in [(1280,1), (375,1), (320,2)]:
            page.set_viewport_size({"width": width, "height": 800})
            for path in ["index.html","catalog.html","stories/01.html","toss.html"]:
                page.goto(url(path))
                page.add_style_tag(content=f"html {{font-size:{scale*100}%}}")
                check_layout(page)
        assert not errors, errors
        static = browser.new_context(java_script_enabled=False).new_page()
        static.goto(url("catalog.html"))
        assert static.locator(".entry").count() == 64
        static.locator(".entry").first.click()
        for number in range(1,65):
            assert static.url.endswith(f"/stories/{number:02}.html")
            assert static.locator("article h1").inner_text()
            assert static.locator(".cover").evaluate("img => !!img.alt && img.complete && img.naturalWidth > 0")
            static.locator("summary").click()
            assert static.locator(".verses li").count() == (7 if number < 3 else 6)
            static.locator(".prose a.button").click()
        assert static.url.endswith("/catalog.html")
        browser.close()
    print("Reading sequence, no-JS text, search, casting, keyboard and responsive checks passed.")


if __name__ == "__main__":
    run()