"""V0.27.2 actual desktop/touch management region badges, safe summaries and silent atlas."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
ROOT=Path(__file__).resolve().parents[1]; QA=Path(tempfile.gettempdir())/'dynasty-region-v0272';QA.mkdir(exist_ok=True)
def show(p,a,t='summary'):p.evaluate("([a,t])=>roleArea(a,t)",[a,t])
def hover(p,e,touch):
    e.scroll_into_view_if_needed();p.mouse.move(0,0);p.wait_for_timeout(160)
    if touch:e.focus()
    else:e.hover()
    tip=p.locator('#v021-detail-tooltip');tip.wait_for();assert ('v027-rich-region' in tip.get_attribute('class') and tip.locator('.r272-region-badge').count()==1),tip.inner_text()
    assert tip.evaluate("e=>{const r=e.getBoundingClientRect();return r.left>=14&&r.top>=14&&r.right<=innerWidth-13&&r.bottom<=innerHeight-13}")
    return tip
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge')
    for w,h,touch in [(1440,900,False),(390,844,True)]:
        p=browser.new_page(viewport={'width':w,'height':h},has_touch=touch);errors=[];p.on('pageerror',lambda e:errors.append(e.stack))
        p.goto((ROOT/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
        art=p.evaluate("""()=>{const div=document.createElement('div');return Object.keys(A.provinces).map(k=>{div.innerHTML=regionBadgeV0272(k);return div.firstElementChild.outerHTML;});}""")
        assert len(art)==13 and len(set(art))==13
        show(p,'帝国');states=p.locator('[data-empire-province] .r27-region-jump')
        assert states.count()==13 and states.locator('.r272-region-badge').count()==13
        assert p.locator('[data-fixed-area-title] .r272-region-badge').count()==1
        p.screenshot(path=str(QA/f'{w}-state-list.png'))
        target=states.first;region=target.get_attribute('data-role-area');tip=hover(p,target,touch)
        assert all(x in tip.inner_text() for x in ('辖郡人口','钱库实存','州府守军','行政效率'))
        p.screenshot(path=str(QA/f'{w}-state-hover.png'));target.click()
        assert p.locator('[data-fixed-area-title]').get_attribute('data-fixed-area-title')==region
        assert p.locator('[data-fixed-area-title] .r272-region-badge').count()==1
        counties=p.locator('[data-province-county] .r27-region-jump');assert counties.count() and counties.locator('.r272-region-badge').count()==counties.count()
        p.screenshot(path=str(QA/f'{w}-county-list.png'));target=counties.first;key=target.get_attribute('data-role-area');tip=hover(p,target,touch)
        assert all(x in tip.inner_text() for x in ('人口','钱库实存','固定守军','行政效率'));p.screenshot(path=str(QA/f'{w}-county-hover.png'));target.click()
        assert p.locator('[data-fixed-area-title]').get_attribute('data-fixed-area-title')==key
        assert p.locator('[data-fixed-area-title] .r272-region-badge').count()==1
        p.evaluate("()=>openPanel(null)");assert p.locator('#atlas title,#atlas [title]').count()==0
        if not touch:
            for selector in ['#atlas [data-prov]','#atlas [data-cmd]','#atlas [data-v027-unit]','#atlas [data-gate]']:
                obj=p.locator(selector).first
                if obj.count():
                    obj.hover(force=True);p.wait_for_timeout(300);assert p.locator('#v021-detail-tooltip,#v023-person-preview,#r19-trait-tooltip').count()==0,selector
            flag=p.locator('#atlas [data-v027-unit]').first
            if flag.count():flag.click(force=True);assert p.locator('#r27-flag-dialog').is_visible();p.locator('#r27-flag-dialog [data-r27-close]').first.click()
            p.screenshot(path=str(QA/f'{w}-atlas-silent.png'))
        # Real military role and manufactured DOM trigger must respect existing permissions.
        p.evaluate("()=>{ledger.selectPlayerActor(A.staff['兖州/12'].都尉.actor);roleHeader();roleDirectory();}")
        panel=p.locator('#roleDirRows');panel.wait_for();own=panel.locator('[data-role-area="兖州/12"]')
        assert own.count()==1
        tip=hover(p,own,touch);assert '固定守军' in tip.inner_text() and '钱库' not in tip.inner_text() and '人口' not in tip.inner_text()
        p.keyboard.press('Escape')
        p.evaluate("()=>{const b=document.createElement('button');b.id='qa-forged-region';b.dataset.roleArea='益州/1';b.textContent='测试';document.querySelector('#roleDirRows').prepend(b);}")
        tip=hover(p,p.locator('#qa-forged-region'),touch);assert '权限外' in tip.inner_text() and all(x not in tip.inner_text() for x in ('守军','钱库','人口','行政效率'))
        assert not errors,errors;p.close()
    browser.close()
print('V0.27.2 13 unique badges, county seals, scope, silent atlas, king/county navigation, desktop/touch PASS')
print(QA)
