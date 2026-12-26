from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
qa=Path(tempfile.gettempdir()) / "dynasty-role-v010-qa"
qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel="msedge")
 page=b.new_page(viewport={"width":1440,"height":900})
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto((root/'ui/map.html').as_uri())
 page.wait_for_selector('.r10-profile')
 print('OPEN',page.locator('#detailTitle').inner_text(), 'errors', errors)
 assert not errors,errors
 page.screenshot(path=str(qa/'role-emperor-qa.png'))
 assert page.evaluate("roleCurrent().office==='皇帝'")
 page.click('[data-role-picker]')
 page.fill('#roleSearch','直隶/1')
 print('PICKER',page.locator('#rolePickerCount').inner_text())
 cid=page.evaluate("A.staff['直隶/1'].郡丞.actor")
 page.click(f'[data-role-choose="{cid}"]')
 assert page.evaluate("roleCurrent().office==='郡丞'")
 assert page.locator('#playerButton').inner_text().find('郡丞')>=0
 page.screenshot(path=str(qa/'role-civil-qa.png'))
 page.click('[data-role-directory]')
 assert page.locator('[data-role-area="豫州"]').count()==0
 page.click('[data-role-area="直隶/1"]')
 assert page.locator('[data-role-tab="military"]').count()==0
 page.click('[data-role-tab="orders"]')
 assert page.locator('[data-role-command="tax"]').count()==1
 assert page.locator('[data-role-command="army"]').count()==0
 page.select_option('form[data-role-command="tax"] select[name="value"]','0')
 page.click('form[data-role-command="tax"] button')
 assert page.evaluate("ledger.requests.some(r=>r.kind==='tax'&&r.actor===ledger.playerActor&&r.data.value===0)")
 assert page.evaluate("!ledger.setArmy('直隶/1',2,A.staff['直隶/1'].都尉.actor).ok")
 page.click('[data-role-inbox]')
 assert page.locator('.r10-case').count()>=1
 page.screenshot(path=str(qa/'role-inbox-qa.png'))
 page.click('#topAdvance')
 page.wait_for_timeout(400)
 assert not errors,errors
 assert page.evaluate("ledger.playerLocked")
 # Persist role in export/load and browser storage after advancing.
 page.wait_for_timeout(600)
 page.reload()
 page.wait_for_selector('.r10-profile')
 assert page.evaluate("roleCurrent().office==='郡丞'")
 assert page.locator('[data-role-picker]').count()==1
 same_tick=page.evaluate('ledger.tick'); before=page.evaluate('JSON.stringify(ledger.requests)')
 page.click('#playerButton'); em=page.evaluate("A.court.find(x=>x.office==='皇帝').actor"); page.click(f'[data-role-choose="{em}"]')
 assert page.evaluate('ledger.tick')==same_tick and page.evaluate('JSON.stringify(ledger.requests)')==before
 page.click('#playerButton'); page.click(f'[data-role-choose="{cid}"]')
 assert page.evaluate("roleCurrent().office==='郡丞'")
 page.evaluate("showProvince('豫州')")
 assert '不在当前职权范围' in page.locator('#detail').inner_text()
 assert not errors,errors
 # Fresh context allows another selectable role and 390px viewport.
 p=b.new_page(viewport={"width":390,"height":844})
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto((root/'ui/map.html').as_uri())
 p.wait_for_selector('.r10-profile')
 p.click('[data-role-picker]')
 gid=p.evaluate("A.provinces['直隶'].州牧.actor")
 p.fill('#roleSearch','直隶')
 p.click(f'[data-role-choose="{gid}"]')
 assert p.evaluate("roleCurrent().office==='州牧'")
 p.screenshot(path=str(qa/'role-governor-390-qa.png'))
 assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
 p.click('[data-role-area="直隶"][data-role-tab="orders"]')
 assert p.locator('[data-role-command="budget"]').count()==1
 p.screenshot(path=str(qa/'role-governor-commands-390-qa.png'))
 assert not errors,errors
 b.close()
 print('browser character selection, authority, scoped UI, saved actor, quarterly clock, mobile viewport passed')
