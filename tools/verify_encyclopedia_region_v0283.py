from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
root=Path(__file__).resolve().parents[1]
qa=Path(tempfile.gettempdir())/'dynasty-encyclopedia-region-v0283';qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 for w,h in [(1440,900),(390,844)]:
  p=b.new_page(viewport={'width':w,'height':h},has_touch=w<400)
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto((root/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
  p.locator('#r282-encyclopedia-open').click();modal=p.locator('#r282-encyclopedia');modal.wait_for()
  q=modal.locator('input[type=search]');article=modal.locator('.r282-article')
  q.fill('中华帝国');modal.locator('[data-r282-entry=empire]').click()
  card=article.locator('[data-r282-metric=population]').first
  assert card.count(),'missing dedicated region statistic'
  card.scroll_into_view_if_needed()
  if w<400:card.tap()
  else: card.hover()
  tip=modal.locator('.r282-preview');tip.wait_for()
  assert '初始' in tip.inner_text() and '人口' in tip.inner_text()
  bb=tip.bounding_box();assert bb['x']>=0 and bb['y']>=0 and bb['x']+bb['width']<=w+1 and bb['y']+bb['height']<=h+1,bb
  p.keyboard.press('Escape');assert modal.is_visible() and not tip.is_visible()
  p.screenshot(path=str(qa/f'empire-{w}.png'))
  reg=article.locator('[data-r282-link="province-直隶"]')
  if w<400:
   article.locator('[data-r282-peek="province-直隶"]').tap()
  else:reg.hover()
  tip.wait_for();assert all(x in tip.inner_text() for x in ['直隶','初始','郡','人口'])
  p.screenshot(path=str(qa/f'province-tip-{w}.png'))
  if w>=400:
   p.wait_for_timeout(700)
   assert tip.evaluate("e=>e.classList.contains('v029-card-locked')")
   inner=tip.locator('[data-v021-tip-title="初始户籍人口"]')
   inner.hover();deep=modal.locator('[data-v029-level="2"]');deep.wait_for()
   assert '历史户口' in deep.inner_text() and tip.is_visible()
   p.screenshot(path=str(qa/f'nested-{w}.png'))
  p.keyboard.press('Escape');reg.click()
  assert article.locator('h2').inner_text()=='直隶'
  assert article.locator('[data-r282-metric=horses]').count()
  p.screenshot(path=str(qa/f'province-{w}.png'))
  c=article.locator('[data-r282-link="county-直隶/1"]')
  if w<400:article.locator('[data-r282-peek="county-直隶/1"]').tap()
  else:c.hover()
  tip.wait_for();assert all(x in tip.inner_text() for x in ['京兆郡','初始','肥力'])
  p.keyboard.press('Escape');c.click()
  assert article.locator('h2').inner_text()=='京兆郡'
  assert not p.evaluate("()=>JSON.stringify(ENCYCLOPEDIA_V0282.entries().find(e=>e.id==='county-直隶/1')).includes('P0274')")
  p.keyboard.press('Escape');assert not modal.is_visible()
  assert not errors,errors
  p.close()
 b.close()
 print('encyclopedia region premium layout + metric & geography hover/touch desktop+narrow PASS')
