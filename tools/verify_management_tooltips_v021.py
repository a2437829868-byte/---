from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
r=Path(__file__).resolve().parents[1]; qa=Path(tempfile.gettempdir())/'dynasty-management-v021';qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(channel='msedge')
 for w,h in [(1440,900),(1920,1080),(390,844)]:
  p=browser.new_page(viewport={'width':w,'height':h},has_touch=w<400);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto((r/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
  for office,area in [('皇帝','帝国'),('州牧','直隶'),('太守','直隶/1')]:
   actor=p.evaluate("([o,a])=>o==='皇帝'?A.court.find(x=>x.office===o).actor:o==='州牧'?A.provinces[a].州牧.actor:A.commanderies[a].actor",[office,area])
   p.click('#playerButton');p.locator(f'[data-role-choose="{actor}"]').first.click()
   p.evaluate("(a)=>roleArea(a,'summary')",area)
   board=p.locator('[data-empire-dashboard],[data-province-dashboard],[data-county-dashboard]')
   board.wait_for();assert board.locator('[data-v021-tip]').count()>=12
   p.screenshot(path=str(qa/f'{office}-{w}.png'))
   trigger=board.locator('[data-v021-tip]').first
   message=trigger.get_attribute('data-v021-tip');assert message
   if w<400:trigger.tap()
   else:trigger.hover()
   tip=p.locator('#v021-detail-tooltip');tip.wait_for();assert message[:12] in tip.inner_text()
   bb=tip.bounding_box();assert bb['x']>=0 and bb['x']+bb['width']<=w+1 and bb['y']>=0 and bb['y']+bb['height']<=h+1
   p.screenshot(path=str(qa/f'{office}-tip-{w}.png'));p.keyboard.press('Escape');assert tip.count()==0
   detail=board.locator('.r16-budget-detail').first
   detail.locator('summary').click();assert detail.evaluate("(e)=>e.open")
   detail.locator('summary').click();assert not detail.evaluate("(e)=>e.open")
   for tab in ['fiscal','land','military']:
    btn=p.locator(f'.r103-tabs [data-role-tab={tab}], .gov-tabs [data-tab={tab}]').first;btn.click()
    v03=p.locator('.v03').first;v03.wait_for()
    assert v03.locator('[data-v021-tip]').count()>=3
    trig=v03.locator('[data-v021-tip]').first
    if w<400:trig.tap()
    else:trig.hover()
    tip.wait_for();assert trig.get_attribute('data-v021-tip')[:8] in tip.inner_text()
    p.screenshot(path=str(qa/f'{office}-{tab}-{w}.png'));p.keyboard.press('Escape')
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
   assert not errors,errors
  print(w,'PASS',flush=True);p.close()
 browser.close()
print(qa)
