"""V0.24: real Edge regression for trait hover/click/focus geometry, flicker and dismissal."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile

root=Path(__file__).resolve().parents[1]
qa=Path(tempfile.gettempdir())/'dynasty-trait-hover-v024';qa.mkdir(exist_ok=True)

def snapshot(page):
    return page.evaluate("""()=>[...document.querySelectorAll('#masthead,#info,.r17-person-shell,.r17-person-scroll,.r10-profile,.r10-six,.r19-trait-slots,.r19-trait-tile,.r11-card')].map(e=>{let r=e.getBoundingClientRect();return [e.id||e.className,r.x,r.y,r.width,r.height,e.scrollTop,e.scrollHeight]})""")
def stable(page,base,tag):
    new=snapshot(page)
    assert base==new, (tag,[(a,b) for a,b in zip(base,new) if a!=b][:5])
def tooltip(page,btn):
    t=page.locator('#r19-trait-tooltip');t.wait_for(timeout=2000)
    assert btn.get_attribute('data-r19-name') in t.inner_text()
    assert btn.get_attribute('data-r19-description') in t.inner_text()
    assert t.count()==1
    assert t.evaluate("""e=>{let r=e.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth+.1&&r.bottom<=innerHeight+.1&&getComputedStyle(e).pointerEvents===(e.classList.contains('v029-card-locked')?'auto':'none')}""")
    return t

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge')
    for w,h,touch in [(1440,900,False),(1280,720,False),(390,844,False),(390,844,True)]:
        page=browser.new_page(viewport={'width':w,'height':h},has_touch=touch)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto((root/'ui/map.html').as_uri());page.wait_for_selector('.r19-compact-slots .r19-trait-tile')
        for selector in ['.r19-compact-slots .r19-trait-tile','.r19-trait-board .r19-trait-tile']:
            if selector.startswith(".r19-trait-board"):
                fold=page.locator('details[data-r27-fold="traits"]')
                if fold.count() and fold.get_attribute("open") is None: fold.locator(":scope > summary").click()
            tiles=page.locator(selector)
            assert tiles.count()>=2
            tiles.first.scroll_into_view_if_needed();page.wait_for_timeout(100);page.mouse.move(0,0)
            base=snapshot(page)
            if not touch:
                for i in [0,1,2,1,0]:
                    tile=tiles.nth(i);r=tile.bounding_box()
                    page.mouse.move(r['x']+r['width']/2,r['y']+r['height']/2)
                    tooltip(page,tile);stable(page,base,(w,selector,i,'hover'))
                    # stationary pointer does not create/remove tooltip repeatedly or drag neighboring badges
                    tipid=page.evaluate("""()=>{let t=document.getElementById('r19-trait-tooltip');t.dataset.qa='stable';return t.dataset.qa}""")
                    page.wait_for_timeout(200);stable(page,base,(w,selector,i,'held hover'))
                    assert page.locator('#r19-trait-tooltip').get_attribute('data-qa')==tipid
                    page.mouse.move(0,0);page.wait_for_timeout(510)
                    assert not page.locator('#r19-trait-tooltip').count()
                    stable(page,base,(w,selector,i,'leave'))
                # focus and Enter pin; Escape dismisses without movement
                tile=tiles.first;tile.focus();tooltip(page,tile);stable(page,base,(w,selector,'focus'))
                page.keyboard.press('Enter');tooltip(page,tile);stable(page,base,(w,selector,'pin'))
                page.keyboard.press('Escape');assert not page.locator('#r19-trait-tooltip').count()
                stable(page,base,(w,selector,'escape'))
                tile.evaluate('e=>e.blur()')
            else:
                tile=tiles.first;tile.tap();tooltip(page,tile);stable(page,base,(w,selector,'tap'))
                tile.tap();assert not page.locator('#r19-trait-tooltip').count()
                stable(page,base,(w,selector,'untap'))
            tile=tiles.first
            if touch:tile.tap()
            else:tile.hover()
            tooltip(page,tile)
            page.screenshot(path=str(qa/f'{w}-{h}-{touch}-{selector.split()[0][1:]}.png'))
            # genuine user scroll dismisses the tip; verify scrolling is not overridden
            old=page.locator('.r17-person-scroll').evaluate('e=>e.scrollTop')
            page.locator('.r17-person-scroll').evaluate('e=>e.scrollTop+=70')
            page.wait_for_timeout(150)
            assert not page.locator('#r19-trait-tooltip').count()
            assert page.locator('.r17-person-scroll').evaluate('e=>e.scrollTop')>=old
            page.mouse.move(0,0)
        assert not errors,errors
        page.close()
    browser.close()
print('V0.24 trait hover/keyboard/touch stable geometry, repeated stationary pointer, scroll and dismissal PASS')
print(qa)
