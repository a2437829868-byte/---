from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
root=Path(__file__).resolve().parents[1]; qa=Path(tempfile.gettempdir())/'dynasty-registry-v023'; qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge'); p=b.new_page(viewport={'width':1440,'height':900}); errors=[]; p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto((root/'ui/map.html').as_uri()); p.wait_for_selector('.r10-profile')
 p.click('#officeRegistryButton')
 assert p.locator('#r14RegistryRows [data-person]').count()==0, 'all initial holder lists must be closed'
 p.fill('#r14RegistrySearch','州牧')
 row=p.locator('.r14-office-row').filter(has=p.locator('h4',has_text='州牧')).first
 assert row.locator('[data-person]').count()==0
 row.locator('.r22-rights-more summary').click()
 assert row.locator('[data-person]').count()==0, 'rights disclosure is independent'
 row.locator('.r22-rights-more summary').click()
 row.locator('.r15-pay-cell').hover(); p.wait_for_selector('#v021-detail-tooltip'); p.keyboard.press('Escape')
 assert row.locator('[data-person]').count()==0
 row.locator('h4').click()
 assert row.locator('.r14-holder').count()==13, 'whole row expands all 13 live governors'
 assert row.locator('[aria-expanded="true"]').count()==1
 p.screenshot(path=str(qa/'expanded.png'))
 row.locator('.r15-power-cell').click()
 assert row.locator('[data-person]').count()==0, 'whole row collapses'
 disclosure=row.locator('.r23-roster-toggle')
 disclosure.focus(); p.keyboard.press('Enter')
 assert row.locator('.r14-holder').count()==13
 disclosure.focus(); p.keyboard.press('Space')
 assert row.locator('[data-person]').count()==0
 em=p.evaluate("A.court.find(o=>o.office==='皇帝').actor"); name=p.evaluate("id=>BY[id].name",em)
 p.fill('#r14RegistrySearch',name)
 row=p.locator('.r14-office-row').filter(has=p.locator('h4',has_text='皇帝')).first
 assert row.count()==1 and row.locator('[data-person]').count()==0, 'search may find office, not auto-expand it'
 row.locator('h4').click(); holder=row.locator(f'[data-person="{em}"]')
 assert holder.count()==1 and holder.is_visible()
 holder.locator('span').first.hover()
 p.wait_for_selector('#v023-person-preview');assert name in p.locator('#v023-person-preview').inner_text()
 p.screenshot(path=str(qa/'preview.png'))
 holder.click(); p.wait_for_selector('.r10-profile')
 p.click('#officeRegistryButton');p.fill('#r14RegistrySearch','')
 assert p.locator('#r14RegistryRows [data-person]').count()==0
 p.click('[data-r14-tab="commission"]');p.fill('#r14RegistrySearch','都督中外诸军事')
 assert p.locator('.r23-roster-toggle').count()==0
 assert '未启用' in p.locator('.r14-office-row').inner_text()
 p.fill('#r14RegistrySearch','');p.click('[data-r14-tab="office"]')
 vacancy=p.evaluate("()=>{A.commanderies['豫州/2'].actor=null;return nameOf('豫州/2')}")
 p.evaluate("r14OfficeRegistry()");p.fill('#r14RegistrySearch','太守')
 p.select_option('#r14RegistryStatus','vacant')
 assert '空缺 1 席' in p.locator('.r23-roster-toggle').first.inner_text()
 assert p.locator('.r14-vacancy-list').count()==0
 p.locator('.r23-roster-toggle').first.click()
 assert vacancy in p.locator('.r14-vacancy-list').inner_text()
 p.select_option('#r14RegistryStatus','')
 p.fill('#r14RegistrySearch','州牧')
 p.select_option('#r14RegistryStatus','held'); assert p.locator('.r14-office-row').count()==1
 p.select_option('#r14RegistryStatus','')
 p.set_viewport_size({'width':390,'height':844});p.locator('.r23-roster-toggle').first.click()
 assert p.locator('.r14-holder').count()==13
 assert p.evaluate("()=>{const e=document.querySelector('#detail');return e.scrollWidth<=e.clientWidth+2}")
 p.screenshot(path=str(qa/'mobile.png'))
 c=p.evaluate("A.commanderies['豫州/1'].actor")
 p.click('#playerButton');p.click(f'[data-role-choose="{c}"]')
 p.click('#officeRegistryButton');p.fill('#r14RegistrySearch','太守')
 assert p.locator('#r14RegistryRows [data-person]').count()==0
 p.locator('.r23-roster-toggle').first.click()
 assert p.locator('#r14RegistryRows [data-person]').count()==1
 assert p.locator(f'#r14RegistryRows [data-person="{c}"]').count()==1
 assert not errors,errors
 b.close()
print('V0.23 registry disclosure: closed by default incl search, full-row toggle, independent nested controls, keyboard, real holders, scope and responsive Edge PASS')
print(qa)
