from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
qa=Path(tempfile.gettempdir())/'dynasty-role-v102-qa';qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':1440,'height':900});errs=[]
 p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto((root/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
 # Use the actual current seat records, not fabricated names.
 result=p.evaluate("""() => {
   const ids=[A.court.find(x=>x.office==='皇帝').actor,A.court.find(x=>x.office==='中书令').actor,A.court.find(x=>x.office==='尚书令').actor,A.provinces['直隶'].州牧.actor,A.commanderies['直隶/1'].actor,A.staff['直隶/1'].郡丞.actor,A.staff['直隶/1'].都尉.actor];
   const all=roleAccess.list(),checked=[];
   for(const id of ids){
    if(!ledger.selectPlayerActor(id).ok)throw Error('switch rejected');
    const doc=new DOMParser().parseFromString(roleDirectHierarchy(BY[id]),'text/html');
    const up=doc.querySelector('[data-hierarchy=superior]')?.dataset.hierarchyId??null;
    const wants=ledger.relationships.superiorOf(id);if(up!==(wants??null))throw Error('wrong superior '+id);
    const actual=Array.from(doc.querySelectorAll('[data-hierarchy=subordinate]'),x=>x.dataset.hierarchyId).sort();
    const expected=all.filter(o=>ledger.relationships.superiorOf(o.actor)===id&&roleAccess.canSeePerson(o.actor)).map(o=>o.actor).sort();
    if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error('wrong direct subordinates '+id);
    if(doc.body.textContent.includes('好感'))throw Error('generic relation leaked');
    checked.push([BY[id].name,up,actual.length]);
   }
   return checked;
 }""")
 print('hierarchy',result)
 magistrate=p.evaluate("A.commanderies['直隶/1'].actor")
 p.click('#playerButton');p.locator(f'[data-role-choose="{magistrate}"]').click()
 p.locator('[data-role-area="直隶/1"]:not([data-role-tab])').click()
 p.wait_for_selector('[data-county-dashboard="直隶/1"]')
 body=p.locator('[data-county-dashboard]').inner_text()
 assert not any(word in body for word in ['undefined','NaN','null'])
 for k in ['钱粮收支','户口与田赋','郡城守备','郡府政务','太守','郡丞','都尉']:
  assert k in body,k
 assert p.evaluate("""() => {
 const b=ledger.books['直隶/1'], f=ledger.fiscal('直隶/1').forecast;
 const t=document.querySelector('.r102-county-dashboard').textContent;
 return t.includes(fmt(b.money))&&t.includes(fmt(b.grain))&&t.includes(signed(f.money.balance))&&t.includes(signed(f.grain.balance));
 }""")
 p.screenshot(path=str(qa/'county-desktop.png'))
 p.evaluate("document.querySelector('.r10-area-content').scrollTop=document.querySelector('.r10-area-content').scrollHeight")
 p.screenshot(path=str(qa/'county-bottom.png'))
 p.click('#playerButton');p.locator(f'[data-role-choose="{magistrate}"]').click()
 p.locator('[data-role-scroll="r10-relation-tree"]').click()
 p.screenshot(path=str(qa/'hierarchy-desktop.png'))
 p.set_viewport_size({'width':390,'height':844})
 p.click('#playerButton');p.locator(f'[data-role-choose="{magistrate}"]').click()
 p.locator('[data-role-area="直隶/1"]:not([data-role-tab])').click()
 assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
 p.screenshot(path=str(qa/'county-390.png'))
 # Functional navigation from a quick card to actual fiscal details.
 p.locator('.r102-sheet-head [data-role-tab="fiscal"]').click()
 assert p.locator('.v03').count()>0
 # Unrelated county remains restricted for local player; no new data is visible.
 p.evaluate("showProvince('豫州')")
 assert '不在当前职权范围' in p.locator('#detail').inner_text()
 assert not errs,errs
 b.close()
 print('actual county data, 7 representative hierarchies, quick navigation, permission scope and 390px browser layout passed')
