from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
root=Path(__file__).resolve().parents[1]
qa=Path(tempfile.gettempdir())/'dynasty-encyclopedia-v029';qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 for w,h in [(1440,900),(390,844)]:
  p=b.new_page(viewport={'width':w,'height':h},has_touch=w<400)
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto((root/'ui/map.html').as_uri())
  p.wait_for_selector('.r10-profile')
  p.locator('#r282-encyclopedia-open').click()
  modal=p.locator('#r282-encyclopedia');modal.wait_for()
  q=modal.locator('input[type=search]')
  article=modal.locator('.r282-article')
  def open_entry(term,eid):
   q.fill(term);modal.locator(f'[data-r282-entry="{eid}"]').click()
   return article.inner_text()
  ids=p.evaluate('()=>ENCYCLOPEDIA_V0282.entries().map(e=>e.id)')
  assert all(x in ids for x in ['army-formation','army-command','army-battle','command-power','political-rebellion']),'new military handbook missing'
  text=open_entry('兵种','army-formation')
  names=p.evaluate('()=>Object.values(BATTLE_V029.types).map(t=>t.name)')
  assert all(n in text for n in names),text
  p.screenshot(path=str(qa/f'formation-{w}.png'))
  text=open_entry('统帅','army-command')
  assert '8季' in text or '8 季' in text
  assert '30%' in text and ('10,000' in text or '10000' in text) and ('30,000' in text or '30000' in text)
  assert '三省' in text and '兵部' in text
  p.screenshot(path=str(qa/f'command-{w}.png'))
  text=open_entry('战报','army-battle')
  assert '经验' in text and '战报' in text
  text=open_entry('统兵权势','command-power')
  scale=p.evaluate('()=>COMMAND_PRESTIGE_V029.unitScale')
  assert str(scale) in text and '权势' in text
  text=open_entry('政治叛乱','political-rebellion')
  limits=p.evaluate('()=>COMMAND_PRESTIGE_V029.limits')
  assert str(limits['ambition']) in text and str(limits['loyalty']) in text
  assert '财政危机' in text
  text=open_entry('随军粮','army-supply')
  assert all(x in text for x in ['每名实兵8石','每名实兵4石','每名实兵2石','兵部调动许可'])
  text=open_entry('军务自治','army-ai')
  assert '四宗' in text and '四季' in text and '不由AI代办' in text
  assert not p.evaluate("()=>ENCYCLOPEDIA_V0282.entries().find(e=>e.id==='army').body.includes('现版本未实装战斗')")
  assert modal.evaluate('(e)=>e.scrollWidth <= e.clientWidth+2')
  static=p.evaluate('()=>JSON.stringify(ENCYCLOPEDIA_V0282.entries())')
  p.keyboard.press('Escape')
  p.locator('#playerButton').click()
  cid=p.evaluate("()=>A.staff['直隶/1'].郡丞.actor")
  p.locator(f'[data-role-choose="{cid}"]').click()
  save=p.evaluate('()=>JSON.stringify(ledger.saveState())')
  p.locator('#r282-encyclopedia-open').click()
  assert p.evaluate('()=>JSON.stringify(ENCYCLOPEDIA_V0282.entries())')==static
  p.keyboard.press('Escape')
  assert p.evaluate('()=>JSON.stringify(ledger.saveState())')==save and not errors,errors
  p.close()
 b.close()
 print('V0.29 encyclopedia: dynamic catalogs, command rules, politics, privacy and desktop+narrow PASS')
