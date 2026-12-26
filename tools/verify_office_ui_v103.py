from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];qa=Path(tempfile.gettempdir())/'dynasty-role-v103-qa';qa.mkdir(exist_ok=True)
def verify():
 with sync_playwright() as pw:
  b=pw.chromium.launch(channel='msedge')
  p=b.new_page(viewport={'width':1440,'height':900});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto((root/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
  county=p.evaluate("Object.keys(CM).find(a=>CM[a].name==='陈留郡')")
  magistrate=p.evaluate("a=>A.commanderies[a].actor",county)
  def choose(id):
   p.click('#playerButton');p.locator(f'[data-role-choose="{id}"]').click();assert p.evaluate('ledger.playerActor')==id
  def position():
   return p.evaluate("""() => {const e=document.querySelector('.r103-area-heading'),n=document.querySelector('.r103-tabs,.gov-tabs');const b=e.getBoundingClientRect(),t=n.getBoundingClientRect();return [b.x,b.y,b.width,b.height,t.y,t.height].map(x=>Math.round(x*10)/10)}""")
  def no_dead_buttons():
   return p.evaluate("""() => [...document.querySelectorAll('#detail button')].filter(b=>!b.disabled&&!b.hidden&&b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden'&&!b.onclick&&!b.closest('form[data-role-command]')&&!b.dataset.person).map(b=>({text:b.innerText.slice(0,60),attrs:Object.keys(b.dataset)}))""")
  choose(magistrate)
  p.locator(f'[data-role-area="{county}"]:not([data-role-tab])').click()
  pos=position();p.screenshot(path=str(qa/'county-summary.png'))
  for tab in ['fiscal','land','military','build','buffs','orders','summary']:
   p.locator(f'.r103-tabs [data-role-tab="{tab}"]').click()
   assert position()==pos,(tab,pos,position())
   assert p.evaluate("document.querySelector('.r10-area-content').scrollTop===0")
   p.evaluate("document.querySelector('.r10-area-content').scrollTop=100000")
   assert position()==pos,(tab,'scrolled',pos,position())
   dead=no_dead_buttons()
   assert not dead,(tab,dead)
  p.locator('.r103-tabs [data-role-tab="land"]').click()
  p.screenshot(path=str(qa/'county-land.png'))
  tax=p.locator('.r10-area-content [data-tab="fiscal"]')
  assert tax.count()==1
  tax.click()
  assert p.locator('.r103-tabs [data-role-tab="fiscal"].on').count()==1
  assert p.locator('.v06-finance-nav [data-v06-finance-view="overview"].on').count()==1
  assert position()==pos
  for v in ['remittance','aid','overview']:
   p.locator(f'[data-v06-finance-view="{v}"]').first.click()
   assert p.locator(f'.v06-finance-nav [data-v06-finance-view="{v}"].on').count()==1
   assert position()==pos
   assert not no_dead_buttons(), (v,no_dead_buttons())
  print('Chenliu magistrate: 7 tabs fixed, all visible buttons wired, highlighted land tax shortcut and 3 finance sub-tabs pass')
  governor=p.evaluate("a=>A.provinces[a.split('/')[0]].州牧.actor",county)
  choose(governor);area=county.split('/')[0]
  p.locator(f'[data-role-area="{area}"]:not([data-role-tab])').click();st=position()
  for tab in ['land','fiscal','military','build','buffs','orders','summary']:
   p.locator(f'.r103-tabs [data-role-tab="{tab}"]').click();assert position()==st,(tab,st,position())
   assert not no_dead_buttons(),(tab,no_dead_buttons())
  p.locator('.r103-tabs [data-role-tab="land"]').click()
  p.locator(f'[data-v03-land="{county}"]').click()
  assert p.locator(f'.r103-area-heading[data-fixed-area-title="{county}"]').count()==1
  assert p.locator('.r103-tabs [data-role-tab="land"].on').count()==1
  print('governor: fixed 7 tabs; province land table drills down to county')
  choose(p.evaluate("A.court.find(x=>x.office==='皇帝').actor"))
  p.evaluate(f"showCommandery('{county}')");e=position()
  for tab in ['fiscal','military','build','buffs','orders','summary']:
   b1=p.locator(f'.gov-tabs [data-tab="{tab}"]')
   if b1.count()==0: b1=p.locator('.gov-tabs [data-tab="ai"]') if tab=='orders' else b1
   b1.click();assert position()==e,(tab,e,position())
  print('imperial legacy county header/nav unified')
  choose(magistrate);p.set_viewport_size({'width':390,'height':844})
  p.locator(f'[data-role-area="{county}"]:not([data-role-tab])').click();n=position()
  for tab in ['land','fiscal','military','build','buffs','orders','summary']:
   p.locator(f'.r103-tabs [data-role-tab="{tab}"]').click()
   assert position()==n,(tab,n,position())
   assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
   p.evaluate("document.querySelector('.r10-area-content').scrollTop=100000")
   assert position()==n,(tab,'mobile scrolled',n,position())
  p.locator('.r103-tabs [data-role-tab="land"]').click()
  p.screenshot(path=str(qa/'county-land-390.png'))
  p.locator('.r10-area-content [data-tab="fiscal"]').click()
  assert p.locator('.v06-finance-nav [data-v06-finance-view="overview"].on').count()==1
  assert not errors,errors
  b.close()
  print('390px 7 tabs fixed and tax link works, no page errors')
if __name__=='__main__':verify()
