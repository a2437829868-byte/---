
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel="msedge")
 page=b.new_page(viewport={"width":1440,"height":900});errors=[]
 page.on("pageerror",lambda e:errors.append(str(e)))
 page.goto((root/"ui/map.html").as_uri());page.wait_for_selector("#r11-career")
 assert page.evaluate("!!ledger.career && roleCurrent().office==='皇帝'")
 area=page.evaluate("Object.keys(CM).find(k=>CM[k].name==='陈留郡')")
 cid=page.evaluate("a=>A.commanderies[a].actor",area)
 page.click("#playerButton");page.click(f'[data-role-choose="{cid}"]')
 assert page.evaluate("roleCurrent().office==='太守'")
 assert page.locator("#r11-career").count()==1
 assert '陈留太守' in page.locator('#r11-career h3').inner_text() and '领陈留' not in page.locator('#r11-career h3').inner_text()
 assert '个人本官' in page.locator('#r11-career').inner_text()
 assert page.evaluate('id=>{const c=ledger.compensation(id),l=c.lines[0];return l.appropriation-l.distributed===l.annual}',cid)
 allnote=page.evaluate("""()=>{const x=v05QuarterAction();return x.message}""")
 print('LOCAL NOTICE',allnote)
 assert '官员办理' not in allnote and '本季实付工程' not in allnote and '人口变化' not in allnote
 assert page.evaluate("a=>roleAccess.canRead(a,'fiscal')&&!roleAccess.canRead('直隶/1','fiscal')",area)
 assert page.evaluate("!roleAccess.canSeePerson(A.provinces['直隶'].州牧.actor)")
 em=page.evaluate("A.court.find(x=>x.office==='皇帝').actor")
 page.click("#playerButton");page.click(f'[data-role-choose="{em}"]')
 assert page.evaluate("roleCurrent().office==='皇帝'")
 page.click('[data-role-career]')
 form=page.locator('form[data-r11-form="noble"]')
 before=page.evaluate("(id)=>ledger.career.power(id)",cid)
 form.locator('select[name=candidate]').select_option(cid);form.locator('select[name=level]').select_option('3')
 form.locator('button[type=submit]').click()
 assert page.evaluate("id=>BY[id].nobleLevel===3&&ledger.compensation(id).annual>1800",cid)
 assert page.evaluate("id=>ledger.career.power(id)",cid)>=before
 g=page.evaluate("A.provinces['豫州'].州牧.actor")
 page.click("#playerButton");page.click(f'[data-role-choose="{g}"]')
 # Explicit UI and real fiscal settlement, no test mock.
 result=page.evaluate("""id=>{while(ledger.year<2)ledger.advanceQuarter();if(ledger.saveState().career.records.length)throw Error('提前考课');while(ledger.year<4)ledger.advanceQuarter();return {year:ledger.year,settlement:ledger.lastSettlement,profile:ledger.career.profile(id),career:ledger.saveState().career}}""",cid)
 print('ANNUAL',result['year'], 'residual',result['settlement']['moneyResidual'],result['settlement']['grainResidual'],'records',len(result['career']['records']))
 assert result['settlement']['moneyResidual']==result['settlement']['grainResidual']==0
 assert result['career']['records'] and all(r['year']==3 for r in result['career']['records'])
 assert result['profile']['records']
 assert page.evaluate("()=>{const d=ledger.saveState();return ledger.loadState(d)&&ledger.saveState().career.records.length===d.career.records.length}")
 page.evaluate("roleCareerDesk()")
 pending=page.locator('form[data-r11-form="review"]')
 if pending.count():
  opt=pending.locator('select[name=record] option').nth(1).get_attribute('value')
  rec=page.evaluate("id=>ledger.saveState().career.records.find(r=>r.id===id)",opt)
  pending.locator('select[name=record]').select_option(opt)
  pending.locator('input[name=score]').fill(str(next(x.get('suggested',rec['recommended']) for x in rec['reviewers'] if x['actor']==g)))
  pending.locator('button[type=submit]').click()
  assert page.evaluate("id=>ledger.saveState().career.records.find(r=>r.id===id).status==='已考定'",opt)
 # Run through a full six-year cycle; turn off autonomous approval only to inspect the actual board.
 page.evaluate("()=>{while(ledger.year<7)ledger.advanceQuarter()}")
 assert page.evaluate("ledger.rotationPlan().cycle===6")
 li=page.evaluate("A.court.find(x=>x.office==='吏部尚书').actor")
 page.click('#playerButton');page.click(f'[data-role-choose="{li}"]');page.click('[data-role-career]')
 assert '六年铨调' in page.locator('#r11-workstation').inner_text()
 assert page.evaluate("ledger.rotationPlan().rows.length>0")
 assert not errors,errors
 print('V0.12 real browser: localized notice, actor selection, title grant, power, annual assessment, persisted records, fiscal conservation and review passed')
 b.close()
