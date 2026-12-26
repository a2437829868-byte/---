from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
def verify():
 with sync_playwright() as pw:
  browser=pw.chromium.launch(channel="msedge")
  errors=[]
  def new():
   p=browser.new_page(viewport={'width':1440,'height':900})
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.goto((root/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
   return p
  def choose(p,actor):
   p.click('[data-role-picker]')
   p.locator(f'[data-role-choose="{actor}"]').click()
   assert p.evaluate("ledger.playerActor")==actor
  p=new()
  p.click('[data-role-scroll="r10-imperial-appoint"]')
  form=p.locator('[data-role-command="imperialAppointment"]')
  form.locator('select[name="target"]').select_option('直隶')
  form.locator('button').click()
  assert p.evaluate("ledger.requests.some(r=>r.kind==='appointment'&&r.data.role==='州牧'&&r.actor===ledger.playerActor)")
  assert p.evaluate("!ledger.request('appointment','直隶/1',{role:'太守',candidate:A.unassigned[1]},ledger.playerActor).ok")
  for _ in range(3):p.click('#topAdvance')
  p.click('#emperorInbox')
  req=p.evaluate("ledger.requests.find(r=>r.kind==='appointment'&&r.data.role==='州牧').id")
  assert p.locator(f'[data-role-read="{req}"][data-case-type="request"]').count()==1
  p.locator(f'[data-role-read="{req}"][data-case-type="request"]').click()
  p.wait_for_selector('#r10PetitionDialog[open]')
  assert 'null' not in p.locator('#r10PetitionTitle').inner_text().lower()
  assert p.locator('.r10-petition-scroll').inner_text().strip()
  assert p.locator(f'[data-role-review="{req}"]').count()==1
  p.locator(f'[data-role-review="{req}"]').click()
  if p.evaluate(f"ledger.requests.find(r=>r.id==={req}).status==='待审核'"):
   p.locator(f'[data-role-read="{req}"][data-case-type="request"]').click()
   p.locator(f'[data-role-review="{req}"]').click()
  assert p.evaluate(f"ledger.requests.find(r=>r.id==={req}).status==='已完成'")
  print('imperial legal state-chief nomination and final approval PASS')
  p.close()
  p=new()
  choose(p,p.evaluate("A.court.find(r=>r.office==='户部尚书').actor"))
  p.click('[data-role-area="帝国"][data-role-tab="orders"]')
  p.click('[data-role-tab="remit"]')
  p.wait_for_selector('[data-v06-submit-rates]')
  p.locator('[data-v06-use-recommended]').click()
  if not p.locator('[data-v06-submit-rates]').is_enabled():
   raise AssertionError('remit recommendations not actionable')
  p.locator('[data-v06-submit-rates]').click()
  assert p.evaluate("ledger.requests.some(r=>r.kind==='remit'&&r.actor===ledger.playerActor)")
  assert p.evaluate("!roleAccess.canRead('帝国','military')")
  print('finance minister real remittance proposal PASS')
  p.close()
  p=new()
  choose(p,p.evaluate("A.provinces['直隶'].都督.actor"))
  p.click('[data-role-area="直隶"][data-role-tab="orders"]')
  assert p.locator('[data-role-command="army"]').count()==1
  assert p.locator('[data-role-command="budget"]').count()==0
  p.locator('.r10-area-tabs [data-role-tab="build"]').click()
  assert p.evaluate("Array.from(document.querySelectorAll('[data-role-command=build]')).every(e=>BUILDING_BY[e.dataset.building].category==='军事')")
  assert p.locator('[data-role-command="build"]').count()>0
  p.locator('.r10-area-tabs [data-role-tab="military"]').click()
  assert p.locator('[data-v03-army]').count()>0
  p.close()
  p=new()
  choose(p,p.evaluate("A.posts['萧关'].actor"))
  p.evaluate("showPost(sites.findIndex(x=>x[0]==='萧关'))")
  assert p.locator('#controlPost').is_visible()
  p.click('#controlPost')
  assert p.evaluate("blocked.has(sites.findIndex(x=>x[0]==='萧关'))")
  p.evaluate("showPost(sites.findIndex(x=>x[0]==='大散关'))")
  assert not p.locator('#controlPost').is_visible()
  assert not errors,errors
  browser.close()
  print('military staff civil separation, post controls, no browser error PASS')
if __name__=='__main__':verify()
