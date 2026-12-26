"""V0.29 real Edge interactive two-level game hover cards, accessibility and scope."""
from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
QA=Path(tempfile.gettempdir())/'dynasty-nested-tooltip-v029';QA.mkdir(exist_ok=True)
def open_empire(page):
    page.evaluate("""()=>{const actor=A.court.find(x=>x.office==='皇帝').actor;
      if(!ledger.selectPlayerActor(actor).ok)throw Error('select emperor');
      roleHeader();roleArea('帝国','summary');}""")
def bounded(page,locator,w,h):
    b=locator.bounding_box();assert b and b['x']>=0 and b['y']>=0 and b['x']+b['width']<=w+1 and b['y']+b['height']<=h+1,b
def cross_gap(page,from_node,to_node):
    box=to_node.bounding_box()
    assert box, 'target card not displayed'
    page.mouse.move(box['x']+box['width']/2,box['y']+min(12,box['height']/2),steps=12)
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge')
    page=browser.new_page(viewport={'width':1440,'height':900})
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((ROOT/'ui/map.html').as_uri());page.wait_for_selector('.r10-profile')
    open_empire(page)
    region=page.locator('[data-role-area="幽州"][data-role-tab="summary"]').first
    region.scroll_into_view_if_needed();region.hover()
    first=page.locator('#v021-detail-tooltip');first.wait_for()
    page.wait_for_timeout(650)
    assert first.evaluate("e=>e.classList.contains('v029-card-locked')"),'first card did not lock after hover'
    cross_gap(page,region,first);page.wait_for_timeout(180);assert first.is_visible()
    metric=first.locator('.v027-rich-cell').filter(has_text='行政效率').first
    assert metric.get_attribute('data-v021-tip'), 'live region metric has no explanation'
    metric.hover();page.wait_for_timeout(650)
    second=page.locator('#v021-detail-tooltip-level2');second.wait_for()
    assert '行政效率' in second.inner_text()
    assert first.is_visible();bounded(page,first,1440,900);bounded(page,second,1440,900)
    cross_gap(page,metric,second);page.wait_for_timeout(220);assert second.is_visible()
    page.screenshot(path=str(QA/'two-level-region.png'))
    weight=second.locator('[data-v021-tip-title="主官素质"]').first
    weight.hover();third=page.locator('#v021-detail-tooltip-level3');third.wait_for();page.wait_for_timeout(620)
    assert first.is_visible() and second.is_visible();bounded(page,third,1440,900)
    assert '50%' in third.inner_text() and third.locator('[data-v021-tip]').count()==0
    page.mouse.move(0,0);page.wait_for_timeout(650);assert first.count()==0 and second.count()==0
    region.hover();page.wait_for_timeout(650);page.keyboard.press('Escape');assert first.count()==0
    region.click();assert page.locator('[data-fixed-area-title]').get_attribute('data-fixed-area-title')=='幽州'
    # Restricted role must not expose a province-wide fiscal or civil metric.
    page.evaluate("""()=>{ledger.selectPlayerActor(A.provinces['幽州'].都督.actor);roleHeader();roleDirectory()}""")
    county=page.locator('[data-role-area="幽州/1"]').first
    county.scroll_into_view_if_needed();county.hover();first.wait_for();page.wait_for_timeout(650)
    assert '钱库实存' not in first.inner_text() and '辖郡人口' not in first.inner_text()
    page.mouse.move(0,0);page.wait_for_timeout(600)
    page.evaluate("()=>openPanel(null)")
    page.locator('#atlas [data-prov="幽州"]').first.hover(force=True);page.wait_for_timeout(800)
    assert first.count()==0 and second.count()==0
    # Person preview can itself enter the shared nested card system.
    open_empire(page)
    avatar=page.locator('[data-person]:visible').first
    if avatar.count()==0:
        page.evaluate("()=>openPanel('roster')");avatar=page.locator('[data-person]:visible').first
    avatar.scroll_into_view_if_needed();avatar.hover();person=page.locator('#v023-person-preview');person.wait_for()
    page.wait_for_timeout(650);assert person.evaluate("e=>e.classList.contains('v029-card-locked')")
    cross_gap(page,avatar,person)
    stat=person.locator('.v023-preview-stat').first;stat.hover();second.wait_for()
    assert person.is_visible();bounded(page,person,1440,900);bounded(page,second,1440,900)
    page.keyboard.press('Escape');assert person.count()==0 and second.count()==0
    # Modal top-layer cards must mount inside the dialog rather than behind it.
    page.evaluate("""()=>{const d=document.createElement('dialog');d.id='v029-modal-qa';d.style.cssText='width:420px;padding:30px;overflow:visible';const b=document.createElement('button');b.textContent='测试真实说明卡';b.dataset.v021TipTitle='军政说明';b.dataset.v021Tip='实际兵员：1000 人';d.append(b);document.body.append(d);d.showModal()}""")
    modal=page.locator('#v029-modal-qa button');modal.hover();first.wait_for()
    assert first.evaluate("e=>e.closest('dialog')?.id==='v029-modal-qa'")
    bounded(page,first,1440,900);page.keyboard.press('Escape')
    page.evaluate("()=>{const d=document.querySelector('#v029-modal-qa');d.close();d.remove()}")
    # Personal army entry is restricted to the real appointed commander.
    commander=page.evaluate("""()=>{const id=ledger.armyMandate('帝国')?.commander;if(!id)throw Error('imperial guard has no commander');if(!ledger.selectPlayerActor(id).ok)throw Error('commander select');roleHeader();roleHome();return id;}""")
    personal=page.locator('#v029-person-command');personal.wait_for()
    self_army=personal.locator('[data-v029-open-self-army="帝国"]');assert self_army.count()==1
    self_army.scroll_into_view_if_needed();self_army.click()
    dossier=page.locator('#v029-army-record');dossier.wait_for()
    dossier.locator('[data-v029-close]').first.click();open_empire(page)
    page.evaluate('id=>roleShowPerson(id)',commander)
    assert page.locator('#v029-person-command').count()==0
    assert not errors,errors
    page.close()
    phone=browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    phone.goto((ROOT/'ui/map.html').as_uri());phone.wait_for_selector('.r10-profile');open_empire(phone)
    region=phone.locator('[data-role-area="幽州"][data-role-tab="summary"]').first
    region.scroll_into_view_if_needed();region.tap()
    first=phone.locator('#v021-detail-tooltip');first.wait_for();bounded(phone,first,390,844)
    metric=first.locator('.v027-rich-cell').filter(has_text='行政效率').first
    metric.tap();second=phone.locator('#v021-detail-tooltip-level2');second.wait_for();bounded(phone,second,390,844)
    assert first.is_visible();phone.screenshot(path=str(QA/'phone-two-level.png'))
    phone.keyboard.press('Escape');assert first.count()==0
    phone.close();browser.close()
print('V0.29 actual Edge nested region/person, lock, gap, dismissal, scope, map exclusion, click and touch PASS')
print(QA)
