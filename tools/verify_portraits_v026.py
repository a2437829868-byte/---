"""V0.26 fourth portrait batch: actual Edge decode, profile, picker and mobile sample."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile,collections
root=Path(__file__).resolve().parents[1]
qa=Path(tempfile.gettempdir())/'dynasty-portraits-v026-qa'
qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 page=b.new_page(viewport={'width':1440,'height':900})
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto((root/'ui/map.html').as_uri());page.wait_for_selector('.r13-portrait')
 rows=page.evaluate("""()=>Object.entries(PORTRAITS_V013).map(([id,name])=>{const p=BY[id],s=ledger.officeSeats(id)[0];return {id,name,office:s?.office,actual:p?.name}})""")
 assert len(rows)>=277 and len({r['id'] for r in rows})==len(rows)
 assert all(r['name']==r['actual'] for r in rows)
 assert rows[177]['id']=='P0015' and rows[276]['id']=='P0367'
 assert collections.Counter(r['office'] for r in rows[177:277])=={'太守':28,'郡丞':39,'都尉':33}
 decoded=page.evaluate("""async()=>Promise.all(Object.entries(PORTRAITS_V013).map(async([id,name])=>{const im=new Image();im.src=portraitV013(BY[id]);try{await im.decode(); return {id,ok:im.naturalWidth===512&&im.naturalHeight===512}}catch(e){return {id,ok:false,error:String(e)}}}))""")
 assert len(decoded)==len(rows) and all(x['ok'] for x in decoded),decoded
 sample=[0,9,18,27,36,45,54,63,72,81,90,99]
 for offset in sample:
  row=rows[177+offset];id=row['id']
  page.evaluate("id=>roleShowPerson(id)",id)
  page.wait_for_function("id=>{const e=document.querySelector('.r13-portrait');return e?.dataset.portraitId===id&&e.naturalWidth===512&&e.naturalHeight===512}",arg=id)
  assert row['name'] in page.locator('.r13-portrait').get_attribute('alt')
  assert page.evaluate("id=>portraitV013({...BY[id],office:'调任试验'})===portraitV013(BY[id])&&portraitV013({...BY[id],name:BY[id].name+'改'})===null",id)
  if id in ['P0015','P0319','P0367','P0068']:page.screenshot(path=str(qa/(id+'.png')))
 page.evaluate('roleShowPicker()')
 eligible=page.evaluate('roleAccess.list().filter(o=>portraitV013(BY[o.actor])).map(o=>o.actor)')
 assert page.locator('#rolePickerList .r13-picker-illustrated').count()==len(eligible)
 thumbs=page.evaluate("""async()=>Promise.all([...document.querySelectorAll('#rolePickerList .r13-picker-illustrated')].map(async el=>{const id=el.dataset.roleChoose,im=el.querySelector('img');if(!im)return {id,ok:false};im.loading='eager';try{await im.decode();return {id,ok:im.naturalWidth===512&&im.naturalHeight===512&&im.getAttribute('src')===portraitV013(BY[id])&&im.alt===BY[id].name}}catch(e){return {id,ok:false,error:String(e)}}}))""")
 assert len(thumbs)==len(eligible) and {x['id'] for x in thumbs}==set(eligible) and all(x['ok'] for x in thumbs)
 fallback=page.evaluate("Object.values(BY).find(p=>!PORTRAITS_V013[p.id]).id")
 page.evaluate("id=>roleShowPerson(id)",fallback)
 assert page.locator('.r10-monogram').count()==1 and not page.locator('.r13-portrait').count()
 page.set_viewport_size({'width':390,'height':844})
 for id in ['P0015','P0367']:
  page.evaluate("id=>roleShowPerson(id)",id)
  page.wait_for_function("id=>document.querySelector('.r13-portrait')?.dataset.portraitId===id&&document.querySelector('.r13-portrait')?.naturalWidth===512",arg=id)
  assert page.evaluate("()=>{const e=document.querySelector('.r13-portrait').getBoundingClientRect(),p=document.querySelector('#info').getBoundingClientRect();return e.left>=p.left&&e.right<=p.right}")
  page.screenshot(path=str(qa/('mobile-'+id+'.png')))
 assert not errors,errors
 b.close()
 print('V0.26 Edge all image decode and picker thumbnail identity and 12 new profile samples, mobile and unpainted fallback PASS',qa)