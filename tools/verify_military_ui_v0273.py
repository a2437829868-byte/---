"""Actual Edge compact military desk, permissions, flag, recruiting and movement."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
ROOT=Path(__file__).resolve().parents[1];QA=Path(tempfile.gettempdir())/'dynasty-military-v0273';QA.mkdir(exist_ok=True)
def role(p,office,a='帝国'):
    p.evaluate("""([office,a])=>{const o=a==='帝国'?A.court.find(q=>q.office===office):A.provinces[a]?.[office]||A.staff[a]?.[office];if(!ledger.selectPlayerActor(o.actor).ok)throw Error('role select');roleHeader();roleArea(a,'military')}""",[office,a])
def unfold(p,part):
    d=p.locator(f'details[data-v273-fold*="{part}|"]').first
    if not d.evaluate('e=>e.open'):d.locator(':scope > summary').click()
    return d
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge')
    for w,h,touch in [(1440,900,False),(390,844,True)]:
        p=browser.new_page(viewport={'width':w,'height':h},has_touch=touch);errors=[];p.on('pageerror',lambda e:errors.append(e.stack))
        p.goto((ROOT/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
        role(p,'皇帝');body=p.locator('.v273-military');body.wait_for()
        unit=body.locator('.v273-unit');assert unit.count()==1
        assert all(x in unit.inner_text() for x in ('长安羽林卫','兵员','实战战斗力','操练度','兵械','护甲','马具','驻扎'))
        assert body.locator('.v273-overview-metrics .v273-metric').count()==4
        assert p.locator('[data-v07-mode="recruit"],[data-v03-move]').count()==0
        assert body.locator('details[data-v273-fold]:not([open])').count()>=3
        p.screenshot(path=str(QA/f'{w}-empire.png'))
        assert unit.bounding_box()['height']< (105 if w>=1000 else 190),(w,unit.bounding_box())
        assert body.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        p.screenshot(path=str(QA/f'{w}-empire.png'))
        # The fixed flag editor remains accessible directly from the row.
        unit.locator('[data-v027-open]').click();dialog=p.locator('#r27-flag-dialog');dialog.wait_for();dialog.locator('[data-r27-close]').first.click()
        role(p,'兵部尚书');assert p.locator('[data-v07-mode="recruit"]').is_visible()
        p.locator('[data-v07-mode="recruit"]').click();p.locator('[data-v07-base]').select_option('直隶/1');p.locator('[data-v07-size]').fill('500')
        assert p.locator('[data-v07-raise]').is_enabled();p.screenshot(path=str(QA/f'{w}-recruit.png'))
        p.locator('[data-v07-raise]').click();assert p.locator('[data-v273-unit]').count()==2
        key=p.evaluate("()=>ledger.mobileArmies().find(x=>x.kind==='recruit').area");assert p.locator(f'[data-v273-unit="{key}"]').get_attribute('class').find('v273-selected')>=0
        move=unfold(p,'order');move.locator('[data-v03-destination]').select_option('直隶/2');assert move.locator('[data-v03-move]').is_enabled();p.screenshot(path=str(QA/f'{w}-move.png'));move.locator('[data-v03-move]').click()
        assert p.evaluate("k=>ledger.mobileArmies().find(x=>x.area===k).order.destination",key)=='直隶/2'
        p.locator('[data-v273-select="帝国"]').click();assert 'v273-selected' in p.locator('[data-v273-unit="帝国"]').get_attribute('class')
        p.screenshot(path=str(QA/f'{w}-two-units.png'))
        # Role switches occur in a disposable separate browser context to avoid save/player lock.
        p.close();p=browser.new_page(viewport={'width':w,'height':h},has_touch=touch);p.on('pageerror',lambda e:errors.append(e.stack));p.goto((ROOT/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
        role(p,'都督','豫州');u=p.locator('.v273-unit');assert u.count()==1 and '固定守军' in u.inner_text()
        assert p.locator('[data-v03-army]').count()==3 and p.locator('[data-v03-move]').count()==0
        assert p.locator('.v273-unit-metrics .v273-metric').count()==4
        p.screenshot(path=str(QA/f'{w}-province.png'))
        role(p,'都尉','豫州/1');assert p.locator('.v273-unit').count()==1 and p.locator('[data-v03-army]').count()==3
        p.screenshot(path=str(QA/f'{w}-county.png'));pay=unfold(p,'pay');assert '战争经验' in pay.inner_text() and '军士实领' in pay.inner_text()
        armory=unfold(p,'armory');assert armory.locator('.r27-meter').count()==4
        p.screenshot(path=str(QA/f'{w}-county-detail.png'))
        role(p,'郡丞','豫州/1');assert p.locator('.v273-military').count()==0 and p.locator('[data-v03-army],[data-r27-transfer]').count()==0
        assert p.evaluate("()=>!roleAccess.canRead('豫州/1','military')")
        p.evaluate("()=>openPanel(null)");assert p.locator('#atlas title').count()==0
        if not touch:
            p.locator('#atlas [data-cmd]').first.hover(force=True);p.wait_for_timeout(300);assert p.locator('#v021-detail-tooltip,#v023-person-preview').count()==0
        assert not errors,errors;p.close()
    browser.close()
print('V0.27.3 real Edge compact roster, 5 roles, actual recruitment & march/flag, pay/equipment, map silent, 1440/390 PASS')
print(QA)
