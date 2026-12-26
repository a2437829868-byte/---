
from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
root=Path(__file__).resolve().parents[1];qa=Path(tempfile.gettempdir())/'dynasty-portraits-v013-qa';qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 page=b.new_page(viewport={'width':1440,'height':900})
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto((root/'ui/map.html').as_uri());page.wait_for_selector('.r13-portrait')
 rows=page.evaluate("""()=>[...A.court,...Object.values(A.provinces).map(o=>o.州牧)].map(s=>({id:s.actor,name:BY[s.actor].name,office:s.office,area:s.area}))""")
 assert len(rows)==23 and len({x['id'] for x in rows})==23
 for row in rows:
  page.evaluate("""id=>{if(!ledger.selectPlayerActor(id).ok)throw Error('选人失败');roleHome()}""",row['id'])
  page.wait_for_function("id=>{const e=document.querySelector('.r13-portrait');return e?.dataset.portraitId===id&&e.complete&&e.naturalWidth===512&&e.naturalHeight===512}",arg=row['id'])
  assert row['name'] in page.locator('.r13-portrait').get_attribute('alt')
  if row['name'] in ('刘秀','张居正','曹操','刘备','刘秉忠'):
   page.screenshot(path=str(qa/(row['name']+'.png')))
 page.click('#playerButton')
 assert page.locator('#rolePickerList .r13-picker-illustrated').count()==23
 unknown=page.evaluate("A.commanderies['豫州/1'].actor")
 assert page.evaluate("id=>portraitV013(BY[id])===null",unknown)
 page.evaluate("id=>{ledger.selectPlayerActor(id);roleHome()}",unknown)
 assert page.locator('.r10-monogram').count()==1
 assert page.locator('.r13-portrait').count()==0
 page.set_viewport_size({'width':390,'height':844})
 row=rows[0];page.evaluate("id=>{ledger.selectPlayerActor(id);roleHome()}",row['id'])
 page.wait_for_function("document.querySelector('.r13-portrait')?.naturalWidth===512")
 page.screenshot(path=str(qa/'mobile-emperor.png'))
 assert page.evaluate("()=>{const e=document.querySelector('.r13-portrait').getBoundingClientRect(),p=document.querySelector('#info').getBoundingClientRect();return e.left>=p.left&&e.right<=p.right}")
 assert not errors,errors
 print('23 identity-bound portraits all loaded at 512x512; role picker thumbnails, missing-portrait fallback, mobile and page errors verified.')
 print('QA',qa)
 b.close()
