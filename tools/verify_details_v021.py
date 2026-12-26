from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for w,h,touch in [(1440,900,False),(390,844,True)]:
  page=b.new_page(viewport={'width':w,'height':h},has_touch=touch)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto((root/'ui/map.html').as_uri());page.wait_for_selector('#r11-career')
  assert page.locator('.r10-six [data-v021-tip]').count()==6
  ability=page.locator('.r10-six [data-v021-tip]').first
  if touch:ability.tap()
  else:ability.hover()
  page.wait_for_selector('#v021-detail-tooltip')
  tip=page.locator('#v021-detail-tooltip')
  assert '军事' in tip.inner_text()
  assert page.evaluate("()=>{const r=document.querySelector('#v021-detail-tooltip').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight}")
  page.screenshot(path=str(root/'tools'/f'detail-v021-ability-{w}.png'))
  if touch:page.locator('.r17-section-heading').tap()
  else:page.keyboard.press('Escape')
  assert tip.count()==0
  assert page.locator('#r11-career .r11-metrics [data-v021-tip]').count()==3
  assert page.locator('#r16-personal-treasury [data-v021-tip]').count()==3
  page.locator("[data-role-scroll='r11-career']").first.click()
  metric=page.locator('#r11-career .r11-metrics [data-v021-tip]').first
  if touch:metric.tap()
  else:metric.focus()
  page.wait_for_selector('#v021-detail-tooltip')
  page.screenshot(path=str(root/'tools'/f'detail-v021-career-{w}.png'))
  page.keyboard.press('Escape')
  assert tip.count()==0
  gid=page.evaluate("A.provinces['豫州'].州牧.actor")
  page.evaluate("(id)=>roleShowPerson(id)",gid)
  assert page.locator('#r16-personal-treasury').count()==0
  assert not errors,errors
  page.close()
 b.close()
print('V0.21 detail tooltips, six stats, power/finances, keyboard/touch, and privacy passed')
