"""V0.27 compact workspaces and rich geographic/wonder previews, real Edge."""
from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
QA=Path(tempfile.gettempdir())/'dynasty-compact-v027';QA.mkdir(exist_ok=True)
def navigate(page,a,office='皇帝',tab='summary'):
    page.evaluate("""({a,office,tab})=>{
      const x=office==='皇帝'?A.court.find(o=>o.office===office):office==='州牧'||office==='州别驾'||office==='都督'?A.provinces[a][office]:office==='太守'?A.commanderies[a]:A.staff[a][office];
      if(!ledger.selectPlayerActor(x.actor).ok)throw new Error('role select failed');
      roleNotice=govNotice='';roleHeader();roleArea(a,tab);
    }""",{'a':a,'office':office,'tab':tab})
def geometry(page):
    return page.evaluate("""()=>[...document.querySelectorAll('#info,.r10-topnav,.r103-area-heading,.v025-building,.r27-region-jump')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})""")
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge')
    for w,h,touch in [(1440,900,False),(390,844,True)]:
        page=browser.new_page(viewport={'width':w,'height':h},has_touch=touch)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto((ROOT/'ui/map.html').as_uri());page.wait_for_selector('.r10-profile')
        assert page.locator('.r27-fold').count()>=4,'character secondary content not folded'
        folds=page.locator('.r27-fold:not([open])');assert folds.count()>=4
        assert page.locator('.r10-six').is_visible()
        fixed=page.locator('.r10-topnav').bounding_box()['y']
        page.screenshot(path=str(QA/f'{w}-person.png'))
        gear=page.locator('#r27-person-equipment .r27-equipment-summary')
        assert gear.count()==1 and gear.is_visible(), 'equipped slots should not be collapsed'
        gear.scroll_into_view_if_needed()
        page.screenshot(path=str(QA/f'{w}-person-equipment.png'))
        page.locator('[data-role-scroll="r18-development"]').first.click()
        assert page.locator('#r18-development .r27-fold[open]').count()>=1
        assert abs(page.locator('.r10-topnav').bounding_box()['y']-fixed)<1
        page.locator('[data-role-scroll="r16-personal-treasury"]').first.click()
        assert page.locator('#r16-personal-treasury').is_visible()
        navigate(page,'兖州','州牧')
        page.wait_for_selector('[data-province-dashboard]')
        assert page.locator('[data-province-dashboard] .r27-fold:not([open])').count()>=3
        link=page.locator('[data-province-county] .r27-region-jump').first
        assert link.count()==1 and link.bounding_box()['height']<70
        page.screenshot(path=str(QA/f'{w}-province.png'))
        link.scroll_into_view_if_needed();page.mouse.move(0,0);page.wait_for_timeout(160)
        before=geometry(page)
        if touch:link.focus()
        else:link.hover()
        tooltip=page.locator('#v021-detail-tooltip');tooltip.wait_for()
        assert tooltip.locator('.v027-rich-grid').count()>=1
        assert all(x in tooltip.inner_text() for x in ('人口','钱库','守军'))
        assert geometry(page)==before,'region hover caused layout change'
        page.screenshot(path=str(QA/f'{w}-region-hover.png'))
        key=link.get_attribute('data-role-area')
        link.click()
        assert page.locator('[data-fixed-area-title]').get_attribute('data-fixed-area-title')==key
        navigate(page,'兖州/12','太守','build')
        name=page.locator('[data-v025-id="specialty_dingtao"] [data-v025-building-detail]')
        name.scroll_into_view_if_needed();page.mouse.move(0,0);page.wait_for_timeout(160)
        before=geometry(page)
        if touch:name.tap()
        else:name.hover()
        tooltip.wait_for()
        assert tooltip.locator('.v027-rich-head').count()==1
        assert tooltip.locator('.v027-beneficiary').count()>=2
        assert tooltip.locator('.v027-rich-grid').count()>=1
        assert '定陶商埠' in tooltip.inner_text()
        assert tooltip.evaluate("e=>{const r=e.getBoundingClientRect();return r.left>=14&&r.top>=14&&r.right<=innerWidth-13&&r.bottom<=innerHeight-13}")
        if w==1440:assert tooltip.bounding_box()['height']<510,tooltip.bounding_box()
        assert geometry(page)==before
        page.screenshot(path=str(QA/f'{w}-dingtao.png'))
        page.keyboard.press('Escape')
        # A county military officer cannot see unrelated provinces or civilian money/land.
        navigate(page,'兖州/12','都尉')
        page.evaluate("()=>openPanel(null)")
        region=page.locator('#atlas [data-cmd="兖州/12"]')
        if not touch:
            region.hover(force=True)
            tooltip.wait_for()
            assert '守军' in tooltip.inner_text() and '钱库' not in tooltip.inner_text() and '人口' not in tooltip.inner_text()
            page.keyboard.press('Escape')
            page.locator('#atlas [data-cmd="豫州/1"]').hover(force=True)
            tooltip.wait_for()
            assert '权限' in tooltip.inner_text() and all(x not in tooltip.inner_text() for x in ('钱库','人口','守军'))
        assert not errors,errors
        page.close()
    browser.close()
print('V0.27 real Edge compact person/territory, fold navigation, rich wonder/territory preview, scope, fixed geometry, touch PASS')
print(QA)
