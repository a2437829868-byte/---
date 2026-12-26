
from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
root=Path(__file__).resolve().parents[1];qa=Path(tempfile.gettempdir())/'dynasty-registry-list-v022';qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':1440,'height':900});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto((root/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
 p.click('#officeRegistryButton');p.wait_for_selector('.r14-registry')
 assert p.evaluate("document.querySelector('#info').getBoundingClientRect().width>1300")
 assert p.locator('.r22-list-head').is_visible(), 'missing unified column headings'
 assert p.locator('.r14-grade h3').first.is_visible(), 'missing visible grade group'
 rows=p.locator('.r14-office-row'); assert rows.count()>10
 emperor=rows.filter(has=p.locator('h4',has_text='皇帝')).first; assert '1,000' in emperor.locator('.r15-power-cell b').inner_text()
 assert rows.nth(0).bounding_box()['width']>rows.nth(0).bounding_box()['height']*5
 assert abs(rows.nth(0).bounding_box()['x']-rows.nth(1).bounding_box()['x'])<2
 p.fill('#r14RegistrySearch','州牧')
 row=p.locator('.r14-office-row').filter(has=p.locator('h4',has_text='州牧')).first
 assert '核拨预算' in row.locator('.r22-rights-summary').inner_text()
 assert row.locator('.r22-rights-more li').count()>0
 row.locator('.r22-rights-more summary').click()
 assert '考课州属官及太守' in row.locator('.r22-rights-more').inner_text()
 row.locator('.r22-rights-more summary').click()
 rule=p.evaluate("ledger.officialPayRule('州牧')")
 row.locator('.r15-pay-cell').hover()
 tip=p.locator('#v021-detail-tooltip').inner_text()
 assert f"{rule['grossMin']:,}" in tip and f"{rule['grossMax']:,}" in tip
 assert f"{rule['grossMin']-rule['base']:,}" in tip and f"{rule['grossMax']-rule['base']:,}" in tip
 p.keyboard.press('Escape')
 assert '2,200' in row.locator('.r15-pay-cell').inner_text() and '本人约' not in row.locator('.r15-pay-cell').inner_text()
 base=p.evaluate("CAREER_POWER_V015.office('州牧','从三品','州')")
 assert row.locator('.r15-power-cell b').inner_text()==f'+{base}'
 aid=p.evaluate("A.provinces['直隶'].州牧.actor")
 row.locator('.r23-roster-toggle').click()
 p.wait_for_selector(f'#r14RegistryRows [data-person="{aid}"]')
 exact=p.evaluate("id=>ledger.compensation(id).lines.find(l=>l.office==='州牧'&&l.area==='直隶').annual",aid)
 assert exact==rule['min']==rule['max'] and f'{exact:,}' in row.locator('.r15-pay-cell').inner_text()
 assert row.locator('[data-r15-holderpay]').count()==0, 'fixed salaries should not be repeated on every holder card'
 p.screenshot(path=str(qa/'office.png'))
 p.fill('#r14RegistrySearch','');p.click('[data-r14-tab="rank"]');p.select_option('#r14RegistryGrade','从三品')
 assert p.locator('.r14-office-row').count()==2
 rank=p.locator('.r14-office-row').filter(has_text='银青光禄大夫')
 assert '1,500' in rank.locator('.r15-pay-cell').inner_text()
 rank_bonus=p.evaluate("CAREER_POWER_V015.rank('从三品')")
 assert rank.locator('.r15-power-cell b').inner_text()==f'+{rank_bonus}'
 p.screenshot(path=str(qa/'rank.png'))
 p.click('[data-r14-tab="noble"]')
 assert p.locator('.r14-office-row h4').first.inner_text()=='王爵'
 p.select_option('#r14RegistryGrade','爵序 6')
 assert p.locator('.r14-office-row').count()==1
 assert '8,000' in p.locator('.r15-pay-cell').inner_text()
 assert p.locator('.r15-power-cell b').inner_text()=='+200'
 p.select_option('#r14RegistryGrade','')
 p.fill('#r14RegistrySearch','乡侯')
 noble=p.locator('.r14-office-row')
 assert '1,800' in noble.locator('.r15-pay-cell').inner_text()
 assert noble.locator('.r15-power-cell b').inner_text()=='+55'
 assert '主要实职所在地' in (noble.locator('.r15-pay-cell').get_attribute('data-v021-tip') or '')
 p.fill('#r14RegistrySearch','');p.click('[data-r14-tab="commission"]');p.fill('#r14RegistrySearch','都督中外诸军事')
 assert p.locator('.r15-pay-cell b').inner_text()=='未启用'
 assert p.locator('.r15-power-cell b').inner_text()=='不产生'
 p.fill('#r14RegistrySearch','兼领');assert p.locator('.r15-power-cell b').inner_text()=='按实职累加'
 assert '逐项累加权势' in (p.locator('.r14-office-row .r15-pay-cell').get_attribute('data-v021-tip') or '')
 p.fill('#r14RegistrySearch','');p.click('[data-r14-tab="office"]');p.screenshot(path=str(qa/'full.png'))
 p.set_viewport_size({'width':1920,'height':1080});p.screenshot(path=str(qa/'wide.png'))
 assert p.evaluate("()=>{const e=document.querySelector('#detail');return e.scrollWidth<=e.clientWidth+2}")
 county=p.evaluate("A.commanderies['豫州/1'].actor")
 p.click('#playerButton');p.click(f'[data-role-choose="{county}"]')
 p.click('#officeRegistryButton');p.fill('#r14RegistrySearch','州牧')
 assert p.locator('.r14-holder').count()==0
 assert p.locator('.r15-pay-cell b').count()==1
 p.set_viewport_size({'width':390,'height':844});p.screenshot(path=str(qa/'mobile.png'))
 assert p.evaluate("()=>{const e=document.querySelector('#detail');return e.scrollWidth<=e.clientWidth+2}")
 assert not errors,errors
 print('V0.22 browser: single list, visible grade groups and rights, computed office compensation breakdown, actual pay/power, rank/noble, reserved, scoped holders, 1440/1920/390 PASS')
 print(qa)
 b.close()
