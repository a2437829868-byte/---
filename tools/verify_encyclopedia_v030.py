from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
root=Path(__file__).resolve().parents[1]
qa=Path(tempfile.gettempdir())/'dynasty-encyclopedia-v030';qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 for w,h in [(1440,900),(390,844)]:
  p=b.new_page(viewport={'width':w,'height':h},has_touch=w<400)
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto((root/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
  p.locator('#r282-encyclopedia-open').click();modal=p.locator('#r282-encyclopedia');modal.wait_for()
  q=modal.locator('input[type=search]');article=modal.locator('.r282-article')
  def open_entry(term,eid):
   q.fill(term);modal.locator(f'[data-r282-entry="{eid}"]').click()
   return article.inner_text()
  ids=p.evaluate('()=>ENCYCLOPEDIA_V0282.entries().map(e=>e.id)')
  assert all(x in ids for x in ['tactics-rules','tactics-learning','tactics-classes','tactic-main:P0532']),'V0.30 handbook missing'
  tc=p.evaluate('()=>ledger.tacticsCatalog')
  text=open_entry('关羽','tactic-main:P0532');defn=tc['mainByActor']['P0532'];assert all(x in text for x in [defn['name'],'关羽','适性',str(defn['chance'])+'%']),text
  p.screenshot(path=str(qa/f'general-{w}.png'))
  text=open_entry(defn['name'],'tactic-main:P0532');assert defn['name'] in text
  text=open_entry('研习','tactics-learning')
  assert all(x in text for x in ['765','32','25','18','5级','10级','悟性','80%']),text
  assert 'clamp(' not in text
  text=open_entry('兵种','tactics-classes')
  assert all(x in text for x in ['步兵','弓兵','骑兵','12%','0.85','1.15']),text
  p.screenshot(path=str(qa/f'classes-{w}.png'))
  text=open_entry('八回合','tactics-rules')
  assert all(x in text for x in ['整备','被动','指挥','主动','追击','8回合']),text
  text=open_entry('速度','tactics-speed')
  sample=p.evaluate('TACTICS_V030.speedSummary({commander:{military:80,administration:60},composition:{militia:100}})')
  assert all(x in text for x in ['70%','30%','0.7','1.4',f"{sample['quarterMiles']:,}"])
  xun=next((v for v in tc['mainByActor'].values() if v.get('person')=='荀彧'),None)
  if xun:
   text=open_entry('荀彧','tactic-'+xun['id']);assert '荀彧' in text and xun['name'] in text
  q.fill('');modal.locator('[data-r282-cat=tactics]').click()
  assert modal.locator('.r282-result').count()==len(tc['tactics'])+5+len(set(v['phase'] for v in tc['tactics'].values()))+p.evaluate('Object.keys(TACTICS_V030.STATUS).length')
  assert modal.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2')
  static=p.evaluate('()=>JSON.stringify(ENCYCLOPEDIA_V0282.entries())')
  p.keyboard.press('Escape')
  p.locator('#playerButton').click();cid=p.evaluate("()=>A.staff['直隶/1'].郡丞.actor");p.locator(f'[data-role-choose="{cid}"]').click()
  save=p.evaluate('()=>JSON.stringify(ledger.saveState())')
  p.locator('#r282-encyclopedia-open').click();assert p.evaluate('()=>JSON.stringify(ENCYCLOPEDIA_V0282.entries())')==static
  p.keyboard.press('Escape');assert p.evaluate('()=>JSON.stringify(ledger.saveState())')==save and not errors,errors
  p.close()
 b.close()
 print('V0.30 encyclopedia: static historical tactics, classes, XP, privacy, desktop+narrow PASS')
