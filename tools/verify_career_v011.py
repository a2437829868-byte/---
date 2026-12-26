
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel="msedge")
 page=b.new_page(viewport={"width":1440,"height":900});errors=[]
 page.on("pageerror",lambda e:errors.append(str(e)))
 page.goto((root/"ui/map.html").as_uri());page.wait_for_selector("#r11-career")
 assert page.evaluate("!!ledger.career && roleCurrent().office==='皇帝'")
 cid=page.evaluate("A.commanderies['豫州/1'].actor")
 page.click("#playerButton");page.click(f'[data-role-choose="{cid}"]')
 assert page.evaluate("roleCurrent().office==='太守'")
 assert page.locator("#r11-career").count()==1
 allnote=page.evaluate("""()=>{const x=v05QuarterAction();return x.message}""")
 print('LOCAL NOTICE',allnote)
 assert '官员办理' not in allnote and '本季实付工程' not in allnote and '人口变化' not in allnote
 assert page.evaluate("roleAccess.canRead('豫州/1','fiscal')&&!roleAccess.canRead('直隶/1','fiscal')")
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
 result=page.evaluate("""()=>{const y=ledger.year;while(ledger.year===y)ledger.advanceQuarter();return {year:ledger.year,settlement:ledger.lastSettlement,profile:ledger.career.profile(A.commanderies['豫州/1'].actor),career:ledger.saveState().career}}""")
 print('ANNUAL',result['year'], 'residual',result['settlement']['moneyResidual'],result['settlement']['grainResidual'],'records',len(result['career']['records']))
 assert result['settlement']['moneyResidual']==result['settlement']['grainResidual']==0
 assert result['career']['records']
 assert result['profile']['records']
 assert page.evaluate("()=>{const d=ledger.saveState();return ledger.loadState(d)&&ledger.saveState().career.records.length===d.career.records.length}")
 page.evaluate("roleCareerDesk()")
 pending=page.locator('form[data-r11-form="review"]')
 if pending.count():
  opt=pending.locator('select[name=record] option').nth(1).get_attribute('value')
  rec=page.evaluate("id=>ledger.saveState().career.records.find(r=>r.id===id)",opt)
  pending.locator('select[name=record]').select_option(opt)
  pending.locator('input[name=score]').fill(str(rec['recommended']))
  pending.locator('button[type=submit]').click()
  assert page.evaluate("id=>ledger.saveState().career.records.find(r=>r.id===id).status==='已考定'",opt)
 assert not errors,errors
 print('V0.11 real browser: localized notice, actor selection, title grant, power, annual assessment, persisted records, fiscal conservation and review passed')
 b.close()
