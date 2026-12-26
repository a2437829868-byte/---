from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(tempfile.gettempdir())/'dynasty-tactics-v030';OUT.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 for w,h in [(1440,900),(390,844)]:
  p=b.new_page(viewport={'width':w,'height':h},has_touch=w<400);errors=[];p.on('pageerror',lambda e:errors.append(e.stack));p.goto((ROOT/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
  assert p.evaluate("()=>typeof v030PersonTactics==='function'&&typeof v030BattleReport==='function'&&typeof ledger.commandProgression==='function'")
  p.evaluate("()=>{openPanel(null);v029OpenArmy('帝国')}")
  d=p.locator('#v029-army-record');d.wait_for();assert d.locator('.v030-commander').count()==1
  p.screenshot(path=str(OUT/f'{w}-dossier.png'));d.locator('[data-v029-close]').first.click()
  assert p.evaluate("()=>{const html=v029TypeInputs({militia:100});const e=document.createElement('div');e.innerHTML=html;return e.querySelectorAll('.v030-class').length===3&&e.querySelectorAll('[data-v029-type]').length===10}")
  # Real world state with actual independent county and funded legal formation.
  report=p.evaluate("""()=>{const E='帝国',A0='豫州',K='豫州/1',D0='豫州/2';ledger.setAutonomy(false);const st=ledger.saveState();for(const area of [A0,E,K,D0]){st.books[area].money+=2000000;st.books[area].grain+=2000000;st.current[area].money.opening=st.books[area].money;st.current[area].grain.opening=st.books[area].grain;}st.books[D0].status='独立';if(!ledger.loadState(st))throw Error('fixture invalid');const lord=A.provinces[A0].都督.actor;ledger.selectPlayerActor(lord);const gen=ledger.armyCommanderCandidates(A0)[0],src=ledger.armyFormationSources(A0).find(r=>r.troops>=2000);const drain=r=>{for(let i=0;i<16&&r.status==='待审核';i++){if(ledger.caseTiming(r).ready){const agency=r.chain[r.step];const actor=ledger.actorFor(r.area,agency);ledger.selectPlayerActor(actor);const x=ledger.review(r.id,agency,true,actor);if(!x.ok)throw Error(JSON.stringify(x));}else ledger.advanceQuarter();}};const formation=ledger.requestArmyFormation(A0,{name:'战报验收军',commander:gen.id,sources:[{unit:src.unit,troops:500}],recruits:4000,recruitArea:K},lord);if(!formation.ok)throw Error(JSON.stringify(formation));const f=ledger.requests.at(-1);drain(f);const unit=f.data.unit;ledger.selectPlayerActor(gen.id);const x=ledger.requestArmyBattle(unit,D0,gen.id);if(!x.ok)throw Error(JSON.stringify(x));const b=ledger.requests.at(-1);drain(b);ledger.advanceQuarter();ledger.selectPlayerActor(A.court.find(o=>o.office==='皇帝').actor);roleHeader();const r=ledger.armyBattleReports().find(y=>y.id===b.id);if(!r)throw Error('missing actual combat report');return {id:r.id,rounds:r.rounds.length,actor:gen.id,xp:ledger.commandProgression(gen.id).xp};}""")
  assert report['xp']>0 and 1<=report['rounds']<=8
  p.evaluate("()=>{v029State('豫州').mode='reports';roleArea('豫州','military')}")
  r=p.locator('.v030-report').first;r.wait_for();r.locator(':scope > summary').click()
  assert r.locator('.v030-round').count()>=report['rounds']
  assert r.locator('.v030-side').count()==2
  r.locator('.v030-round > summary').last.click()
  p.screenshot(path=str(OUT/f'{w}-report.png'))
  p.evaluate("id=>{ledger.selectPlayerActor(id);roleHeader();roleHome()}",report['actor'])
  person=p.locator('#v030-person-tactics');person.wait_for();assert person.locator('.v030-aptitude').count()==3 and person.locator('.v030-slots > *').count()==3
  person.scroll_into_view_if_needed();p.screenshot(path=str(OUT/f'{w}-person.png'))
  p.evaluate("()=>{ledger.selectPlayerActor(A.staff['豫州/1'].郡丞.actor);roleHeader();openPanel(null)}");assert not p.evaluate("()=>v029OpenArmy('帝国')")
  assert not errors,errors
  p.close()
 b.close()
print('V030 tactics UI entry, dossier, grouping desktop/mobile PASS')
