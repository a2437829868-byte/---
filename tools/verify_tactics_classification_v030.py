from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
root=Path(__file__).resolve().parents[1]
qa=Path(tempfile.gettempdir())/'dynasty-tactics-classification-v030';qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 for w,h in [(1440,900),(390,844)]:
  p=b.new_page(viewport={'width':w,'height':h},has_touch=w<400)
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto((root/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
  p.locator('#r282-encyclopedia-open').click();m=p.locator('#r282-encyclopedia');m.wait_for()
  q=m.locator('input[type=search]');a=m.locator('.r282-article')
  tc=p.evaluate('ledger.tacticsCatalog')
  phases=set(v['phase'] for v in tc['tactics'].values())
  for phase in phases:
   q.fill('战法分类');m.locator(f'[data-r282-entry="tactics-phase-{phase}"]').click()
   expected=sum(v['phase']==phase for v in tc['tactics'].values())
   assert a.locator('.r282-tactic-row').count()==expected,(phase,expected)
   assert a.locator('.r282-tactic-row svg').count()==expected
  q.fill('主动战法');m.locator('[data-r282-entry="tactics-phase-active"]').click()
  row=a.locator('[data-r282-link="tactic-main:P0532"]').first
  row.scroll_into_view_if_needed()
  if w<400: row.tap()
  else:row.hover()
  tip=m.locator('[data-v029-level="1"]');tip.wait_for()
  guan=tc['tactics']['main:P0532']
  assert all(s in tip.inner_text() for s in ['关羽','义旌昭志',str(guan['chance'])+'%',str(next(v['value'] for v in guan['effects'] if v['op']=='pressure')),'阵势','昂扬']),[s.encode('unicode_escape') for s in ['关羽','义旌昭志',str(guan['chance'])+'%',str(next(v['value'] for v in guan['effects'] if v['op']=='pressure')),'阵势','昂扬'] if s not in tip.inner_text()]
  p.screenshot(path=str(qa/f'list-tooltip-{w}.png'))
  if w>=400:p.wait_for_timeout(700)
  status=tip.locator('[data-r282-link="tactics-status-power_up"]').first
  if w>=400:status.hover()
  else:status.tap()
  deep=m.locator('[data-v029-level="2"]');deep.wait_for();assert '昂扬' in deep.inner_text() and '同名' in deep.inner_text()
  p.screenshot(path=str(qa/f'nested-status-{w}.png'))
  p.keyboard.press('Escape');assert m.is_visible()
  row.click();assert '义旌昭志' in a.locator('h2').inner_text()
  q.fill('战法状态');m.locator('[data-r282-entry="tactics-statuses"]').click()
  assert a.locator('[data-r282-link^="tactics-status-"]').count()==p.evaluate('Object.keys(TACTICS_V030.STATUS).length')
  a.locator('[data-r282-link="tactics-status-active_lock"]').click()
  if w<400 and not '暂歇' in a.locator('h2').inner_text():a.locator('[data-r282-link="tactics-status-active_lock"]').click()
  assert '暂歇' in a.locator('h2').inner_text() and '主动' in a.inner_text()
  assert '昏迷' not in a.inner_text()
  p.screenshot(path=str(qa/f'status-{w}.png'))
  assert not errors,errors
  p.close()
 b.close()
 print('V0.30 tactics exact classifications, list icons, skill and nested actual status hover/touch PASS')
