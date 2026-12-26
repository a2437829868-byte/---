from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
root=Path(__file__).resolve().parents[1]
qa=Path(tempfile.gettempdir())/'dynasty-encyclopedia-v0282';qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 for w,h in [(1440,900),(390,844)]:
  p=b.new_page(viewport={'width':w,'height':h},has_touch=w<400)
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto((root/'ui/map.html').as_uri())
  p.wait_for_selector('.r10-profile')
  assert p.locator('#r282-encyclopedia-open').count()==1,'encyclopedia top entry missing'
  state=p.evaluate('()=>JSON.stringify(ledger.saveState())')
  p.locator('#r282-encyclopedia-open').click()
  modal=p.locator('#r282-encyclopedia');modal.wait_for()
  q=modal.locator('input[type=search]')
  article=modal.locator('.r282-article')
  q.fill('税收效率');modal.locator('.r282-result').filter(has_text='税收效率').first.click()
  assert '50%' in article.inner_text() and '0.3个百分点' in article.inner_text() and '80.91%' in article.inner_text()
  assert 'clamp(' not in article.inner_text()
  article.locator('.r282-math summary').first.click()
  assert '0.50' in article.inner_text() and '0.30' in article.inner_text()
  p.screenshot(path=str(qa/f'formula-{w}.png'))
  q.fill('army_bows');modal.locator('.r282-result').filter(has_text='弓弩').first.click()
  assert '弓弩' in article.inner_text() and '3' in article.inner_text()
  q.fill('忠信');modal.locator('.r282-result').filter(has_text='忠信').first.click()
  assert '+6' in article.inner_text()
  q.fill('皇帝');modal.locator('.r282-result').filter(has_text='皇帝').first.click()
  assert '1000' in article.inner_text() or '1,000' in article.inner_text()
  q.fill('的卢');modal.locator('.r282-result').filter(has_text='的卢').first.click()
  assert '刘备' in article.inner_text() and '初始历史档案' in article.inner_text()
  assert article.locator('.r282-heirloom-icon svg').count()==1
  q.fill('方天画戟');modal.locator('.r282-result').filter(has_text='方天画戟').first.click()
  assert '吕布' in article.inner_text() and article.locator('.r282-heirloom-icon svg').count()==1
  q.fill('');modal.locator('[data-r282-cat=heirloom]').click()
  assert modal.locator('.r282-result').count()==p.evaluate('EQUIPMENT_V027.history.length')
  q.fill('不存在的条目 xyz');assert modal.locator('.r282-list').inner_text().find('没有匹配')>=0
  q.fill('');modal.locator('[data-r282-cat=build]').click()
  assert modal.locator('.r282-result').count()==p.evaluate('BUILDINGS.length')
  p.screenshot(path=str(qa/f'catalog-{w}.png'))
  assert modal.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2')
  assert article.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2')
  p.keyboard.press('Escape');assert not modal.is_visible()
  assert p.evaluate('()=>JSON.stringify(ledger.saveState())')==state
  # Real role switch: encyclopedia contains identical static definitions, no actor-specific data.
  catalog=p.evaluate('()=>JSON.stringify(ENCYCLOPEDIA_V0282.entries())')
  p.locator('#playerButton').click()
  cid=p.evaluate("()=>A.staff['直隶/1'].郡丞.actor")
  p.locator(f'[data-role-choose="{cid}"]').click()
  assert p.evaluate('ledger.playerActor')==cid
  prior=p.evaluate('()=>[roleScreen,rolePersonId,roleSelectedArea,roleSelectedTab]')
  state2=p.evaluate('()=>JSON.stringify(ledger.saveState())')
  p.locator('#r282-encyclopedia-open').click()
  assert p.evaluate('()=>JSON.stringify(ENCYCLOPEDIA_V0282.entries())')==catalog
  q.fill('税收效率');modal.locator('.r282-result').filter(has_text='税收效率').first.click()
  article.locator('[data-r282-link=admin]').click()
  assert article.locator('h2').inner_text()=='行政效率'
  q.fill('京兆郡');modal.locator('.r282-result').filter(has_text='京兆郡').first.click()
  assert '初始肥力' in article.inner_text() and '非实时' in article.inner_text()
  q.fill('萧关');modal.locator('[data-r282-entry="gate-萧关" ]').click()
  assert '关中四塞' in article.inner_text()
  modal.locator('[data-r282-close]').click()
  assert not modal.is_visible()
  assert p.evaluate('()=>[roleScreen,rolePersonId,roleSelectedArea,roleSelectedTab]')==prior
  assert p.evaluate('()=>JSON.stringify(ledger.saveState())')==state2
  assert not errors,errors
  p.close()
 b.close()
 print('encyclopedia desktop + narrow PASS')
