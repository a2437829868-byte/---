from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="msedge")
    for w,h in [(1920,1080),(1440,900),(390,844)]:
        page=browser.new_page(viewport={"width":w,"height":h});errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto((root/"ui/map.html").as_uri())
        page.wait_for_selector("#r11-career")
        assert page.locator("#info").bounding_box()["width"]>=w-34
        assert page.locator(".r17-person-scroll").count()==1
        assert page.locator(".r17-person-stage").count()==1
        assert page.locator("#r16-personal-treasury").count()==1
        assert page.evaluate("document.querySelector('.r17-person-scroll').scrollWidth <= document.querySelector('.r17-person-scroll').clientWidth+2")
        page.locator("[data-role-scroll='r11-career']").first.click()
        assert page.evaluate("document.querySelector('.r17-person-scroll').scrollHeight > document.querySelector('.r17-person-scroll').clientHeight")
        nav=page.locator(".r10-topnav").bounding_box()["y"]
        page.locator("[data-role-scroll='r10-history-log']").click()
        assert abs(page.locator(".r10-topnav").bounding_box()["y"]-nav)<2
        page.locator(".r17-person-scroll").evaluate("(e)=>e.scrollTop=0")
        page.screenshot(path=str(root/"tools"/f"person-v017-{w}.png"))
        cid=page.evaluate("A.commanderies['豫州/1'].actor")
        page.evaluate("(id)=>roleShowPerson(id)",cid)
        assert page.locator("#r16-personal-treasury").count()==0
        assert page.locator(".r16-private-chip").count()==0
        assert page.locator(".r17-person-stage").count()==1
        assert page.evaluate("document.querySelector('.r17-person-scroll').scrollWidth <= document.querySelector('.r17-person-scroll').clientWidth+2")
        page.screenshot(path=str(root/"tools"/f"person-v017-other-{w}.png"))
        assert not errors,errors
        page.close()
    browser.close()
print("V0.17: 3 viewport widths, fixed nav, full person dossier, private vault and other person access")
