from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
root=Path(__file__).resolve().parents[1];qa=Path(tempfile.gettempdir())/'dynasty-admin-workbench-v016';qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 for w,h in [(1440,900),(1920,1080),(390,844)]:
  p=b.new_page(viewport={'width':w,'height':h});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto((root/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
  p.evaluate("localStorage.setItem('dynasty.workspace.dock.v015','left')")
  p.reload();p.wait_for_selector('.r10-profile')
  panel=p.locator('#info');bounds=panel.bounding_box();assert bounds['width']>=w-40,(w,bounds)
  assert p.evaluate("localStorage.getItem('dynasty.workspace.dock.v015')") is None
  assert p.locator('.workspace-dock-controls,[data-workspace-dock=left],[data-workspace-dock=right]').count()==0
  for office,area in [('皇帝','直隶'),('皇帝','直隶/1'),('中书令','直隶'),('州牧','直隶'),('太守','直隶/1')]:
   actor=p.evaluate("([o,a])=>o==='皇帝'||o==='中书令'?A.court.find(x=>x.office===o).actor:o==='州牧'?A.provinces[a].州牧.actor:A.commanderies[a].actor",[office,area])
   p.click('#playerButton');p.locator(f'[data-role-choose="{actor}"]').first.click()
   p.evaluate("(a)=>roleArea(a,'summary')",area)
   p.wait_for_selector('.r16-board')
   rect=panel.bounding_box();heading=p.locator('.r103-area-heading').bounding_box();assert rect['width']>=w-40
   assert p.locator('.r16-primary>.r16-card').count()==3
   assert p.evaluate("(()=>{const b=document.querySelector('.r16-board'),q=b.querySelector('.r16-primary');return q.getBoundingClientRect().width>=b.getBoundingClientRect().width-2&&b.scrollWidth<=b.clientWidth+2})()")
   if w>1000:
    sizes=p.locator('.r16-primary>.r16-card').evaluate_all("nodes=>nodes.map(n=>Math.round(n.getBoundingClientRect().width))")
    assert max(sizes)-min(sizes)<=2
   assert p.locator('.r16-secondary>.r16-card').count()==2
   assert 'NaN' not in p.locator('.r16-board').inner_text()
   p.screenshot(path=str(qa/f'{office}-{area.replace("/","-")}-{w}.png'))
   if area=='直隶':
    p.locator('.r16-status [data-role-scroll=r16-counties]').click()
    cards=p.locator('[data-province-county]');n=cards.count()
    q=p.locator('[data-r16-county-search]');q.fill('京兆')
    assert p.locator('[data-province-county]:visible').count()==1
    q.fill('');assert p.locator('[data-province-county]:visible').count()==n
    p.locator('.r16-counties').scroll_into_view_if_needed()
    p.screenshot(path=str(qa/f'counties-{office}-{w}.png'))
   details=p.locator('.r16-budget-detail')
   details.locator('summary').click();assert details.evaluate("(e)=>e.open")
   assert '预计收入' in details.inner_text() and '预计支出' in details.inner_text()
   details.locator('summary').click()
   p.locator('.r16-fiscal .r102-link').click()
   p.wait_for_selector('.v03-admin')
   assert panel.bounding_box()==rect and p.locator('.r103-area-heading').bounding_box()==heading
   assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
  p.click('#officeRegistryButton');p.wait_for_selector('.r14-registry');assert panel.bounding_box()['width']>=w-40
  p.locator('#info [data-close]').click();assert panel.is_hidden() and p.locator('#zoom').is_visible()
  assert not errors,errors
  print(w,'PASS',flush=True);p.close()
 b.close()
print(qa)
