"""Real browser QA for all 77 identity-bound portraits (V0.20)."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile

root=Path(__file__).resolve().parents[1]
qa=Path(tempfile.gettempdir())/'dynasty-portraits-v020-qa'
qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 page=b.new_page(viewport={'width':1440,'height':900})
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto((root/'ui/map.html').as_uri());page.wait_for_selector('.r13-portrait')

 rows=page.evaluate("""()=>Object.entries(PORTRAITS_V013).map(([id,name])=>{const p=BY[id],s=ledger.officeSeats(id)[0];return {id,name,office:s?.office,area:s?.area,actual:p?.name}})""")
 assert len(rows)==77 and len({r['id'] for r in rows})==77
 assert rows[23]['id']=='P0246' and rows[-1]['id']=='P0203'
 assert all(r['name']==r['actual'] for r in rows)
 decoded=page.evaluate("""async()=>Promise.all(Object.entries(PORTRAITS_V013).map(async([id,name])=>{ const im=new Image();im.src=portraitV013(BY[id]); try{await im.decode();return {id,ok:true,width:im.naturalWidth,height:im.naturalHeight}}catch(err){return {id,ok:false,error:String(err)}} }))""")
 assert len(decoded)==77 and all(x['ok'] and x['width']==512 and x['height']==512 for x in decoded),decoded
 screenshot_ids={
  'P0001':'emperor-original','P0178':'minister-original','P0228':'governor-original',
  'P0246':'state-deputy-new','P0261':'state-military-new','P0189':'state-inspector-new',
  'P0058':'county-governor-new','P0203':'county-last-new'
 }
 # All 77 assets rendered in their real profile, never merely loaded from filesystem.
 for row in rows:
  page.evaluate("""id=>{if(id===ledger.playerActor)roleHome();else roleShowPerson(id)}""",row['id'])
  page.wait_for_function("id=>{const e=document.querySelector('.r13-portrait');return e?.dataset.portraitId===id&&e.complete&&e.naturalWidth===512&&e.naturalHeight===512}",arg=row['id'])
  assert row['name'] in page.locator('.r13-portrait').get_attribute('alt')
  assert page.evaluate("""id=>portraitV013({...BY[id],office:'太守',area:'调任试验'})===portraitV013(BY[id])&&portraitV013({...BY[id],name:BY[id].name+'改'})===null""",row['id'])
  if row['id'] in screenshot_ids:page.screenshot(path=str(qa/(screenshot_ids[row['id']]+'.png')))
 # Existing mini portrait of every painted character visible in initial actor picker.
 page.evaluate("roleShowPicker()")
 assert page.locator('#rolePickerList .r13-picker-illustrated').count()==77
 unknown=page.evaluate("Object.values(A.commanderies).find(s=>!PORTRAITS_V013[s.actor]).actor")
 assert page.evaluate("id=>portraitV013(BY[id])===null",unknown)
 page.evaluate("id=>roleShowPerson(id)",unknown)
 assert page.locator('.r10-monogram').count()==1
 assert page.locator('.r13-portrait').count()==0
 page.set_viewport_size({'width':390,'height':844})
 for id,label in [('P0001','mobile-emperor'),('P0261','mobile-military-new')]:
  page.evaluate("id=>{if(id===ledger.playerActor)roleHome();else roleShowPerson(id)}",id)
  page.wait_for_function("id=>document.querySelector('.r13-portrait')?.dataset.portraitId===id&&document.querySelector('.r13-portrait')?.naturalWidth===512",arg=id)
  page.screenshot(path=str(qa/(label+'.png')))
  assert page.evaluate("()=>{const e=document.querySelector('.r13-portrait').getBoundingClientRect(),p=document.querySelector('#info').getBoundingClientRect();return e.left>=p.left&&e.right<=p.right}")
 assert not errors,errors
 print('V0.20: all 77 original portraits decoded at 512×512 and rendered in actual identity cards; strict name and appointment independence; picker, fallback, mobile and no page errors passed.')
 print('QA',qa)
 b.close()
