from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile

r=Path(__file__).resolve().parents[1]
qa=Path(tempfile.gettempdir())/'dynasty-management-v022'
qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(channel='msedge')
 for w,h in [(1440,900),(390,844)]:
  p=browser.new_page(viewport={'width':w,'height':h},has_touch=w<400)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto((r/'ui/map.html').as_uri())
  p.wait_for_selector('.r10-profile')
  def inspect(trigger,fragment):
   trigger=trigger.first
   assert trigger.count(),fragment
   message=trigger.get_attribute('data-v021-tip')
   assert fragment in message,(fragment,message)
   p.mouse.move(1,1)
   trigger.scroll_into_view_if_needed()
   p.wait_for_timeout(150)
   if w<400:trigger.tap()
   else:trigger.hover()
   print(w,office,trigger.get_attribute('data-v021-tip-title'),flush=True)
   tip=p.locator('#v021-detail-tooltip');tip.wait_for()
   assert fragment in tip.inner_text(),tip.inner_text()
   bb=tip.bounding_box()
   assert bb['x']>=0 and bb['x']+bb['width']<=w+1 and bb['y']>=0 and bb['y']+bb['height']<=h+1,bb
   p.keyboard.press('Escape')
   assert tip.count()==0
  for office,area in [('皇帝','帝国'),('州牧','直隶'),('太守','直隶/1')]:
   actor=p.evaluate("([o,a])=>o==='皇帝'?A.court.find(x=>x.office===o).actor:o==='州牧'?A.provinces[a].州牧.actor:A.commanderies[a].actor",[office,area])
   p.click('#playerButton');p.locator(f'[data-role-choose="{actor}"]').first.click()
   p.evaluate("(a)=>roleArea(a,'summary')",area)
   board=p.locator('[data-empire-dashboard],[data-province-dashboard],[data-county-dashboard]')
   board.wait_for()
   trigger=board.locator('[data-v021-tip-title*="岁计构成"]')
   inspect(trigger,'预计收入：')
   assert '预计支出：' in trigger.first.get_attribute('data-v021-tip')
   assert '预计净额：' in trigger.first.get_attribute('data-v021-tip')
   inspect(board.locator('[data-v021-tip-title="行政效率"],[data-v021-tip-title="州府行政效率"],[data-v021-tip-title="中央行政效率"]'),'主官素质：')
   assert board.locator('[data-v021-tip-title="运行平稳"],[data-v021-tip-title="地方秩序"],[data-v021-tip-title="战斗经验"]').count()==0
   detail=board.locator('.r16-budget-detail').first
   detail.locator('summary').click();assert detail.evaluate("(e)=>e.open")
   detail.locator('summary').click();assert not detail.evaluate("(e)=>e.open")
   p.screenshot(path=str(qa/f'{office}-{w}.png'))
   for tab in ['fiscal','land','military']:
    btn=p.locator(f'.r103-tabs [data-role-tab={tab}], .gov-tabs [data-tab={tab}]').first
    btn.click()
    v03=p.locator('.v273-military' if tab=='military' else '.v03').first;v03.wait_for()
    if tab=='military':
     fold=v03.locator('details[data-v273-fold*="pay|"]').first
     if not fold.evaluate('(e)=>e.open'):fold.locator(':scope > summary').click()
    if tab=='fiscal':
     inspect(v03.locator('[data-v021-tip-title="行政效率"]'),'主官素质：')
     assert v03.locator('.v03-book [data-v021-tip-title="预计岁计"]').count()==0
     if office=='太守':
      inspect(v03.locator('[data-v021-tip-title="折钱田赋及人头税实收率"]'),'田赋折钱应征：')
      assert '人头税预计实征：' in v03.locator('[data-v021-tip-title="折钱田赋及人头税实收率"]').get_attribute('data-v021-tip')
    elif tab=='land':
     if office=='太守':
      inspect(v03.locator('[data-v021-tip-title="人口年增长率"]'),'有效民政官素质：')
      inspect(v03.locator('[data-v021-tip-title="全年总产估计"]'),'单位产量：')
     else:inspect(v03.locator('[data-v021-tip-title="区域开垦率"]'),'分子：')
     assert v03.locator('[data-v021-tip-title="辖境面积"]').count()==0
    else:
     inspect(v03.locator('[data-v021-tip-title="实战战斗力"]'),'操练系数：')
     inspect(v03.locator('[data-v021-tip-title="应发军饷"]'),'士兵年饷：')
     assert v03.locator('[data-v021-tip-title="兵员"],[data-v021-tip-title="军马"]').count()==0
    p.screenshot(path=str(qa/f'{office}-{tab}-{w}.png'))
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
   assert not errors,errors
  print(w,'PASS',flush=True);p.close()
 browser.close()
print(qa)
