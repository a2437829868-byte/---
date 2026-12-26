from pathlib import Path
from playwright.sync_api import sync_playwright
import os, tempfile, re
root=Path(__file__).resolve().parents[1]
qa=Path(tempfile.gettempdir())/'dynasty-person-v022-qa';qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 for w,h,touch in [(1440,900,False),(390,844,True)]:
  page=b.new_page(viewport={'width':w,'height':h},has_touch=touch)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto((root/'ui/map.html').as_uri());page.wait_for_selector('#r11-career')
  def show(selector):
   el=page.locator(selector).first
   el.scroll_into_view_if_needed();page.wait_for_timeout(300)
   if touch:el.tap()
   else:el.hover()
   tip=page.locator('#v021-detail-tooltip');tip.wait_for()
   assert page.evaluate("()=>{const r=document.querySelector('#v021-detail-tooltip').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight}")
   return tip.inner_text()
  def dismiss():
   page.keyboard.press('Escape')
   assert not page.locator('#v021-detail-tooltip').count()
  assert page.locator('.r10-six [data-v021-tip]').count()==6
  ability=show('.r10-six [data-v021-tip]')
  assert '基础值' in ability and '有效值' in ability
  dismiss()
  hero=page.locator('.r19-compact-slots .r19-trait-tile').first
  assert hero.count()
  assert hero.evaluate("e=>{const s=getComputedStyle(e);return s.backgroundColor==='rgba(0, 0, 0, 0)'&&s.borderTopWidth==='0px'&&s.boxShadow==='none'}")
  assert hero.locator('svg > g').count()==1
  assert hero.locator('svg > path').count()==0
  if touch:hero.tap()
  else:hero.hover()
  page.wait_for_selector('#r19-trait-tooltip')
  assert hero.evaluate("e=>{const s=getComputedStyle(e);return s.backgroundColor==='rgba(0, 0, 0, 0)'&&s.borderTopWidth==='0px'&&s.boxShadow==='none'}")
  assert page.locator('.r19-tooltip-glyph').evaluate("e=>getComputedStyle(e).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(e).borderTopWidth==='0px'")
  page.screenshot(path=str(qa/f'badge-{w}.png'))
  page.keyboard.press('Escape')
  assert page.locator('#r11-career .r11-metrics .r11-metric').count()==3
  data=page.evaluate("()=>ledger.compensation(ledger.playerActor)")
  expected=page.evaluate("()=>fmt(ledger.compensation(ledger.playerActor).annual)")
  pay=show('#r11-career [data-v021-tip-title="个人预估岁俸"]')
  assert expected in pay and '合计' in pay
  for line in data['lines']:
   if line.get('active',True):
    expected_line=page.evaluate('(v)=>fmt(v)',line['annual'])
    assert line['office'] in pay and expected_line in pay,(line,pay)
  page.screenshot(path=str(qa/f'pay-{w}.png'))
  dismiss()
  power=show('#r11-career .r11-power[data-v021-tip]')
  stats=page.evaluate('()=>ledger.career.profile(ledger.playerActor)')
  assert '年资' in power and '关系' in power and '散阶' in power and '爵位' in power and '考课' in power and '实职' in power and '合计' in power
  assert page.evaluate('(v)=>fmt(v)',stats['power']) in power
  page.screenshot(path=str(qa/f'power-{w}.png'))
  dismiss()
  assert page.locator('#r16-personal-treasury .r11-pay span').count()==3
  assert page.locator('[data-hierarchy][data-v021-tip]').count()==0
  minister=page.evaluate("A.court.find(x=>x.office==='中书令').actor")
  page.evaluate("(id)=>roleShowPerson(id)",minister)
  multi=page.evaluate("(id)=>ledger.compensation(id)",minister)
  assert len([l for l in multi['lines'] if l.get('active',True)])>=2
  multi_pay=show('#r11-career [data-v021-tip-title="个人预估岁俸"]')
  assert page.evaluate('(v)=>fmt(v)',multi['annual']) in multi_pay
  assert '散阶俸' in multi_pay and '中书令' in multi_pay
  assert sum(l['annual'] for l in multi['lines'])==multi['annual']
  for l in multi['lines']:
   if l.get('active',True):assert page.evaluate('(v)=>fmt(v)',l['annual']) in multi_pay
  page.screenshot(path=str(qa/f'multi-pay-{w}.png'))
  dismiss()
  person=page.evaluate("A.provinces['豫州'].州牧.actor")
  page.evaluate("(id)=>roleShowPerson(id)",person)
  assert page.locator('#r16-personal-treasury').count()==0
  assert not errors,errors
  page.close()
 b.close()
print('V0.22 badge transparency, compact metrics, computed salary/power breakdown, privacy, desktop/touch PASS')
