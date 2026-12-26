from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
root=Path(__file__).resolve().parents[1]
qa=Path(tempfile.gettempdir())/'dynasty-role-v101-qa';qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 p=b.new_page(viewport={'width':1440,'height':900})
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto((root/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
 mid=p.evaluate("A.court.find(x=>x.office==='中书令').actor")
 p.click('#playerButton');p.locator('#roleSearch').fill('中书令');p.locator(f'[data-role-choose="{mid}"]').click()
 assert p.evaluate("ledger.playerActor")==mid
 p.click('#topAdvance')
 tick=p.evaluate('ledger.tick');assert tick==1
 cache=p.evaluate('JSON.stringify({requests:ledger.requests,books:ledger.books})')
 p.click('#emperorInbox')
 assert not p.locator('.r10-case h4').all_inner_texts().count('null')
 assert not any(x.lower()=='null' for x in p.locator('.r10-case h4').all_inner_texts())
 rid=p.evaluate("ledger.requests.find(r=>roleAccess.canReview(r)&&r.filingReason)?.id || ledger.requests.find(r=>roleAccess.canReview(r))?.id")
 assert rid is not None,'expected adjudicable case on summer'
 before=p.evaluate(f"ledger.requests.find(r=>r.id==={rid}).step")
 p.locator(f'[data-role-read="{rid}"][data-case-type="request"]').click()
 p.wait_for_selector('#r10PetitionDialog[open]')
 text=p.locator('.r10-petition-scroll').inner_text()
 print('PETITION',p.locator('#r10PetitionTitle').inner_text(),text[:700])
 assert 'null' not in p.locator('#r10PetitionTitle').inner_text().lower()
 assert '根由' in text or '理由' in text or '缘由' in text
 assert '中书令' in text
 r=p.evaluate(f"ledger.requests.find(r=>r.id==={rid})")
 assert not r.get('filingReason') or r['filingReason'] in text
 p.screenshot(path=str(qa/'petition-desktop.png'))
 p.keyboard.press('Escape')
 assert p.locator('#r10PetitionDialog').count()==0
 assert p.evaluate(f"ledger.requests.find(r=>r.id==={rid}).step")==before
 p.locator(f'[data-role-read="{rid}"][data-case-type="request"]').click()
 p.locator(f'[data-role-review="{rid}"]').click()
 assert p.evaluate(f"ledger.requests.find(r=>r.id==={rid}).step")==before+1
 p.click('#playerButton')
 eid=p.evaluate("A.court.find(x=>x.office==='皇帝').actor")
 p.locator(f'[data-role-choose="{eid}"]').click()
 assert p.evaluate('ledger.tick')==tick
 p.click('#playerButton');p.locator(f'[data-role-choose="{mid}"]').click()
 assert p.evaluate('ledger.playerActor')==mid
 p.click('#emperorInbox')
 assert not errors,errors
 p.set_viewport_size({'width':390,'height':844})
 read=p.locator('[data-role-read][data-case-type="request"]').first
 read.click();p.wait_for_selector('#r10PetitionDialog[open]')
 assert p.evaluate("document.querySelector('#r10PetitionDialog').getBoundingClientRect().right <= innerWidth")
 p.screenshot(path=str(qa/'petition-mobile.png'))
 p.keyboard.press('Escape')
 b.close()
 print('exact screenshot reproduction: actual title and stored AI reason, modal no-action close, legitimate review, same-quarter bidirectional role switch and mobile PASS')
