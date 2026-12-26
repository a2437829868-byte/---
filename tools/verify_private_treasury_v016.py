
from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
root=Path(__file__).resolve().parents[1];qa=Path(tempfile.gettempdir())/'dynasty-private-v016';qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 p=b.new_page(viewport={'width':1440,'height':900});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto((root/'ui/map.html').as_uri());p.wait_for_selector('.r16-private-chip')
 g=p.evaluate("A.provinces['直隶'].州牧.actor");em=p.evaluate("A.court.find(t=>t.office==='皇帝').actor")
 assert p.evaluate("id=>ledger.personalTreasury(id)===null",g)
 assert p.evaluate("()=>ledger.officialPayRule('中书令').base>ledger.officialPayRule('吏部尚书').base&&ledger.officialPayRule('吏部尚书').base>ledger.officialPayRule('州牧').base")
 p.click('#officeRegistryButton');p.fill('#r14RegistrySearch','州牧')
 row=p.locator('.r14-office-row').filter(has=p.locator('h4',has_text='州牧')).first
 assert '2,200' in row.locator('.r15-pay-cell').inner_text()
 assert '本人约' not in row.locator('.r15-pay-cell').inner_text()
 row.locator('.r23-roster-toggle').click()
 assert p.locator(f'#r14RegistryRows [data-person="{g}"]').count()==1
 assert p.evaluate("id=>ledger.compensation(id).lines.find(l=>l.office==='州牧'&&l.area==='直隶').annual===2200",g)
 assert row.locator('[data-r15-holderpay]').count()==0
 p.fill('#r14RegistrySearch','中书令')
 assert '7,000' in p.locator('.r14-office-row').filter(has=p.locator('h4',has_text='中书令')).first.locator('.r15-pay-cell').inner_text()
 assert p.evaluate("([id,e])=>ledger.grantNoble(id,3,e).ok",[g,em])
 p.click('#playerButton');p.click(f'[data-role-choose="{g}"]')
 assert '0 贯' in p.locator('.r16-private-chip').inner_text()
 assert p.locator('#r16-personal-treasury').count()==1
 assert p.evaluate("id=>ledger.personalTreasury(id).balance===0",g)
 p.locator('.r16-private-chip').click()
 p.wait_for_timeout(250)
 p.screenshot(path=str(qa/'vault-initial.png'))
 result=p.evaluate("""id=>{const y=ledger.year;while(ledger.year===y)ledger.advanceQuarter();return {cash:ledger.personalTreasury(id),settle:ledger.lastSettlement,comp:ledger.compensation(id)}}""",g)
 assert result['cash']['balance']==5500 # 2200 + 1500 + 1800 noble
 assert result['settle']['moneyResidual']==result['settle']['grainResidual']==result['settle']['personalResidual']==0
 assert sum(e['amount'] for e in result['cash']['entries'])==result['cash']['balance']
 p.evaluate("roleHome()")
 assert f"{result['cash']['balance']:,}" in p.locator('.r16-private-chip').inner_text()
 p.locator('.r16-private-chip').click();p.screenshot(path=str(qa/'vault-funded.png'))
 staff=p.evaluate("A.provinces['直隶'].州别驾.actor")
 p.evaluate("id=>roleShowPerson(id)",staff)
 assert p.locator('.r16-private-chip').count()==0 and p.locator('#r16-personal-treasury').count()==0
 assert p.evaluate("id=>ledger.personalTreasury(id)===null",staff)
 p.click('#playerButton');p.click(f'[data-role-choose="{g}"]')
 assert f"{result['cash']['balance']:,}" in p.locator('.r16-private-chip').inner_text()
 assert not errors,errors
 print('V0.16 browser: central salaries outrank governor, fixed salary table, genuine personal vault credit, treasury anchor, private access and annual conservation PASS')
 print('vault',result['cash']['balance'],'private residual',result['settle']['personalResidual'])
 b.close()
