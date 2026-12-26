"""Real browser QA for all identity-bound portraits (V0.26)."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile

root=Path(__file__).resolve().parents[1]
qa=Path(tempfile.gettempdir())/'dynasty-portraits-v021-qa'
qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 page=b.new_page(viewport={'width':1440,'height':900})
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto((root/'ui/map.html').as_uri());page.wait_for_selector('.r13-portrait')

 rows=page.evaluate("""()=>Object.entries(PORTRAITS_V013).map(([id,name])=>{const p=BY[id],s=ledger.officeSeats(id)[0];return {id,name,office:s?.office,area:s?.area,actual:p?.name}})""")
 assert len(rows)>=277 and len({r['id'] for r in rows})==len(rows)
 assert rows[23]['id']=='P0246' and rows[76]['id']=='P0203'
 assert rows[77]['id']=='P0256' and rows[176]['id']=='P0125' and rows[276]['id']=='P0367'
 assert all(r['office']=='太守' for r in rows[77:205])
 assert all(r['name']==r['actual'] for r in rows)
 decoded=page.evaluate("""async()=>Promise.all(Object.entries(PORTRAITS_V013).map(async([id,name])=>{ const im=new Image();im.src=portraitV013(BY[id]); try{await im.decode();return {id,ok:true,width:im.naturalWidth,height:im.naturalHeight}}catch(err){return {id,ok:false,error:String(err)}} }))""")
 assert len(decoded)==len(rows) and all(x['ok'] and x['width']==512 and x['height']==512 for x in decoded),decoded
 screenshot_ids={
  'P0001':'emperor-original','P0178':'minister-original','P0228':'governor-original',
  'P0246':'state-deputy-new','P0261':'state-military-new','P0189':'state-inspector-new',
  'P0058':'county-governor-v020','P0203':'county-last-v020',
  'P0256':'county-first-v021','P0090':'county-yong-v021','P0035':'county-liang-v021',
  'P0201':'county-xu-v021','P0181':'county-yi-v021','P0065':'county-di-renjie-v021',
  'P0125':'county-last-v021'
 }
 # All 277 assets rendered in their real profile, never merely loaded from filesystem.
 for row in rows:
  page.evaluate("""id=>{if(id===ledger.playerActor)roleHome();else roleShowPerson(id)}""",row['id'])
  page.wait_for_function("id=>{const e=document.querySelector('.r13-portrait');return e?.dataset.portraitId===id&&e.complete&&e.naturalWidth===512&&e.naturalHeight===512}",arg=row['id'])
  assert row['name'] in page.locator('.r13-portrait').get_attribute('alt')
  assert page.evaluate("""id=>portraitV013({...BY[id],office:'太守',area:'调任试验'})===portraitV013(BY[id])&&portraitV013({...BY[id],name:BY[id].name+'改'})===null""",row['id'])
  if row['id'] in screenshot_ids:page.screenshot(path=str(qa/(screenshot_ids[row['id']]+'.png')))
 # Existing mini portrait of every painted character visible in initial actor picker.
 page.evaluate("roleShowPicker()")
 eligible=page.evaluate('roleAccess.list().filter(o=>portraitV013(BY[o.actor])).map(o=>o.actor)')
 assert page.locator('#rolePickerList .r13-picker-illustrated').count()==len(eligible)
 thumbs=page.evaluate("""async()=>Promise.all([...document.querySelectorAll('#rolePickerList .r13-picker-illustrated')].map(async el=>{const id=el.dataset.roleChoose,im=el.querySelector('img');if(!im)return {id,ok:false,error:'missing thumbnail'};im.loading='eager';try{await im.decode();return {id,ok:im.naturalWidth===512&&im.naturalHeight===512&&im.getAttribute('src')===portraitV013(BY[id])&&im.alt===BY[id].name}}catch(err){return {id,ok:false,error:String(err)}}}))""")
 assert len(thumbs)==len(eligible) and {x['id'] for x in thumbs}==set(eligible) and all(x['ok'] for x in thumbs),thumbs
 unknown=page.evaluate("Object.values(BY).find(p=>!PORTRAITS_V013[p.id]).id")
 assert page.evaluate("id=>portraitV013(BY[id])===null",unknown)
 page.evaluate("id=>roleShowPerson(id)",unknown)
 assert page.locator('.r10-monogram').count()==1
 assert page.locator('.r13-portrait').count()==0
 page.set_viewport_size({'width':390,'height':844})
 for id,label in [('P0001','mobile-emperor'),('P0261','mobile-military-new'),('P0256','mobile-county-first-v021'),('P0125','mobile-county-last-v021')]:
  page.evaluate("id=>{if(id===ledger.playerActor)roleHome();else roleShowPerson(id)}",id)
  page.wait_for_function("id=>document.querySelector('.r13-portrait')?.dataset.portraitId===id&&document.querySelector('.r13-portrait')?.naturalWidth===512",arg=id)
  page.screenshot(path=str(qa/(label+'.png')))
  assert page.evaluate("()=>{const e=document.querySelector('.r13-portrait').getBoundingClientRect(),p=document.querySelector('#info').getBoundingClientRect();return e.left>=p.left&&e.right<=p.right}")
 page.evaluate('roleShowPicker()')
 page.locator('[data-role-choose="P0256"]').first.click()
 page.wait_for_function("()=>ledger.playerActor==='P0256'&&document.querySelector('#playerButton img')?.naturalWidth===512&&document.querySelector('.r13-portrait')?.dataset.portraitId==='P0256'")
 assert page.locator('#playerButton img').get_attribute('src')=='portraits-v013/P0256.webp'
 assert not errors,errors
 print('V0.26: all original portraits decoded at 512×512 and rendered in actual identity cards; strict name and appointment independence; all actual picker thumbnails, controlled-character top bar, fallback, mobile and no page errors passed.')
 print('QA',qa)
 b.close()
