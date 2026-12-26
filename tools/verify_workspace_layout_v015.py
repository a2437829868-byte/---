from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
root=Path(__file__).resolve().parents[1];qa=Path(tempfile.gettempdir())/'dynasty-workspace-v015';qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 for w,h in [(1440,900),(1920,1080),(390,844)]:
  p=b.new_page(viewport={'width':w,'height':h});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto((root/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
  panel=p.locator('#info'); bounds=panel.bounding_box();assert bounds['width']>=w-40,(w,bounds)
  p.screenshot(path=str(qa/f'home-{w}.png'))
  if w>850:
   p.locator('#info [data-workspace-dock=left]').click();left=panel.bounding_box();assert left['x']<=20 and left['width']<w*.55,(w,left)
   assert p.locator('#zoom').is_visible()
   assert p.evaluate("(()=>{const x=innerWidth-50,y=innerHeight/2;return document.elementFromPoint(x,y)?.closest('#atlas')!==null})()")
   p.screenshot(path=str(qa/f'left-{w}.png'))
   p.locator('#info [data-workspace-dock=right]').click();right=panel.bounding_box();assert right['x']>w*.45,(w,right)
   assert p.evaluate("(()=>{const x=50,y=innerHeight/2;return document.elementFromPoint(x,y)?.closest('#atlas')!==null})()")
   p.screenshot(path=str(qa/f'right-{w}.png'))
   before=p.evaluate("ledger.playerActor")
   p.reload();p.wait_for_selector('.r10-profile');assert p.evaluate("ledger.playerActor")==before
   assert panel.get_attribute('data-workspace-dock')=='right'
   p.locator('#info [data-workspace-dock=full]').click()
   assert panel.bounding_box()['width']>=w-40
   assert p.evaluate("localStorage.getItem('dynasty.workspace.dock.v015')")=='full'
  else:
   assert panel.get_attribute('data-workspace-dock')=='full'
   assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
  for office,area in [('皇帝','帝国'),('中书令','帝国'),('州牧','直隶'),('太守','直隶/1')]:
   actor=p.evaluate("([o,a])=>o==='皇帝'||o==='中书令'?A.court.find(x=>x.office===o).actor:o==='州牧'?A.provinces[a].州牧.actor:A.commanderies[a].actor",[office,area])
   p.click('#playerButton');p.locator(f'[data-role-choose="{actor}"]').first.click();assert p.evaluate('ledger.playerActor')==actor
   p.evaluate("(a)=>roleArea(a,'summary')",area)
   p.wait_for_selector('.r103-area-heading')
   rect=panel.bounding_box();header=p.locator('.r103-area-heading').bounding_box();assert rect['width']>=w-40
   p.screenshot(path=str(qa/f'{office}-{w}.png'))
   tab=p.locator('.r103-tabs [data-role-tab=fiscal],.gov-tabs [data-tab=fiscal]').first;tab.click()
   p.wait_for_selector('.v03-admin')
   assert panel.bounding_box()==rect,(office,w,rect,panel.bounding_box())
   assert p.locator('.r103-area-heading').bounding_box()==header
   assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
  p.click('#officeRegistryButton');p.wait_for_selector('.r14-registry');assert panel.bounding_box()['width']>=w-40
  if w>850:
   p.locator('#info [data-workspace-dock=left]').click();side=panel.bounding_box()
   p.evaluate("roleArea('直隶/1','summary')");assert panel.bounding_box()==side
   p.locator('.r103-tabs [data-role-tab=fiscal]').click();assert panel.bounding_box()==side
   p.set_viewport_size({'width':390,'height':844});assert panel.get_attribute('data-workspace-dock')=='full'
   assert p.evaluate("localStorage.getItem('dynasty.workspace.dock.v015')")=='left'
   p.set_viewport_size({'width':w,'height':h});p.wait_for_function("document.querySelector('#info').dataset.workspaceDock==='left'")
   assert panel.bounding_box()==side
   p.locator('#info [data-workspace-dock=full]').click();p.click('#officeRegistryButton');p.wait_for_selector('.r14-registry')
  p.screenshot(path=str(qa/f'registry-{w}.png'))
  p.locator('#info [data-close]').click();assert panel.is_hidden()
  assert p.locator('#zoom').is_visible()
  assert not errors,errors
  print(w,'PASS',flush=True);p.close()
 b.close()
print(qa)
