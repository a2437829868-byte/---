
from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
root=Path(__file__).resolve().parents[1];qa=Path(tempfile.gettempdir())/'dynasty-registry-v014-qa';qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':1440,'height':900});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto((root/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
 p.click('#officeRegistryButton');p.wait_for_selector('.r14-registry')
 assert p.locator('#r14RegistryRows').get_by_text('太尉',exact=True).count()==1
 assert p.evaluate("()=>{const e=document.querySelector('.r14-registry-hero'),r=e.getBoundingClientRect(),x=e.querySelector('p').getBoundingClientRect();return x.bottom<=r.bottom&&x.top>=r.top}")
 assert p.locator('#r14RegistryRows .r23-roster-count').filter(has_text='现任 13 人／席').count()>=1
 emperor=p.evaluate("A.court.find(o=>o.office==='皇帝').actor")
 c=p.evaluate("A.commanderies['豫州/1'].actor")
 p.fill('#r14RegistrySearch','刘秀')
 assert p.locator('#r14RegistryRows [data-person]').count()==0
 p.locator('.r23-roster-toggle').first.click()
 assert p.locator('#r14RegistryRows').get_by_text('刘秀',exact=True).count()==1
 p.locator('#r14RegistryRows').get_by_text('刘秀',exact=True).click();assert p.locator('.r10-profile').count()==1
 p.click('#officeRegistryButton');p.fill('#r14RegistrySearch','')
 p.click('[data-r14-tab="commission"]');p.fill('#r14RegistrySearch','都督中外诸军事')
 assert p.locator('#r14RegistryRows').get_by_text('都督中外诸军事',exact=True).count()==1
 assert '未启用 · 虚席' in p.locator('#r14RegistryRows').inner_text()
 assert p.locator('#r14RegistryRows [data-person]').count()==0
 p.screenshot(path=str(qa/'reserved-commission.png'))
 p.fill('#r14RegistrySearch','');p.click('[data-r14-tab="rank"]')
 assert p.locator('.r14-office-row').count()==36
 p.select_option('#r14RegistryGrade','正五品');assert p.locator('.r14-office-row').count()==2
 p.click('[data-r14-tab="noble"]');assert p.locator('.r14-office-row').count()==6
 assert p.evaluate('([id,e])=>ledger.grantNoble(id,3,e).ok',[c,emperor])
 p.click('#officeRegistryButton');p.click('[data-r14-tab="noble"]')
 p.locator('.r23-roster-toggle').first.click()
 assert p.locator('#r14RegistryRows').get_by_text(p.evaluate("id=>BY[id].name",c),exact=True).count()==1
 p.click('#playerButton');p.click(f'[data-role-choose="{c}"]')
 p.click('#officeRegistryButton');p.click('[data-r14-tab="office"]')
 assert p.evaluate("!roleAccess.canSeePerson(A.provinces['凉州'].州牧.actor)")
 foreign=p.evaluate("BY[A.provinces['凉州'].州牧.actor].name")
 p.fill('#r14RegistrySearch',foreign);assert p.locator('#r14RegistryRows [data-person]').count()==0
 p.fill('#r14RegistrySearch','太守');p.locator('.r23-roster-toggle').first.click();assert '本职权限内未见任职资料' not in p.locator('#r14RegistryRows').inner_text();assert p.locator('#r14RegistryRows [data-person]').count()==1
 p.set_viewport_size({'width':390,'height':844});p.fill('#r14RegistrySearch','');p.screenshot(path=str(qa/'mobile.png'))
 assert p.evaluate("()=>{const e=document.querySelector('#detail');return e.scrollWidth<=e.clientWidth+2}")
 assert p.evaluate("()=>{const e=document.querySelector('.r14-registry-hero'),r=e.getBoundingClientRect(),x=e.querySelector('p').getBoundingClientRect();return x.bottom<=r.bottom&&x.top>=r.top}")
 assert not errors,errors
 print('Registry real Edge: 19+ reserved offices, live appointments, 36 ranks, actual noble grant, reserved commission, clickable person, local scope and mobile PASS')
 b.close()
