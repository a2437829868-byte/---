from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
ROOT=Path(__file__).resolve().parents[1];OUT=Path(tempfile.gettempdir())/'dynasty-tactics-v030';OUT.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 for w,h in [(1440,900),(390,844)]:
  p=b.new_page(viewport={'width':w,'height':h},has_touch=w<400);errors=[];p.on('pageerror',lambda e:errors.append(e.stack));p.goto((ROOT/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
  assert p.evaluate("()=>typeof v030MovementCard==='function'&&typeof v030CampaignPanel==='function'")
  p.evaluate("""()=>{ledger.setAutonomy(false);const areas=['帝国','直隶/1','直隶/2','直隶/3'],s=ledger.saveState();for(const a of areas){s.books[a].money+=2000000;s.books[a].grain+=2000000;s.current[a].money.opening=s.books[a].money;s.current[a].grain.opening=s.books[a].grain;}if(!ledger.loadState(s))throw Error('save');const nodes=areas.slice(1);ledger.setGeography({nodeFor:a=>nodes.indexOf(a),nodeArea:i=>nodes[i],route:(a,b)=>{const i=nodes.indexOf(a),j=nodes.indexOf(b);return i<0||j<0?[]:Array.from({length:Math.abs(i-j)+1},(_,n)=>i+(j>=i?n:-n));},routeCost:r=>(r.length-1)*60});const royal=A.court.find(x=>x.office==='皇帝').actor;ledger.selectPlayerActor(royal);if(!ledger.requestArmyMarch('帝国','直隶/3',royal).ok)throw Error('order');ledger.advanceQuarter();if(ledger.militaryInfo('帝国').location!=='直隶/2')throw Error('in transit');v029OpenArmy('帝国')}""")
  d=p.locator('#v029-army-record');d.wait_for();assert d.locator('.v030-movement').count()==1 and d.locator('.v030-travel-progress').count()==1
  assert d.locator('.v030-commander [data-t30-motif]').count()>=4
  p.screenshot(path=str(OUT/f'{w}-in-transit.png'));d.locator('[data-v029-close]').first.click()
  p.evaluate("()=>{ledger.advanceQuarter();if(ledger.militaryInfo('帝国').location!=='直隶/3')throw Error('arrival');v029OpenArmy('帝国')}")
  assert p.locator('#v029-army-record .v030-travel-progress').count()==0
  assert not errors,errors;p.close()
  p=b.new_page(viewport={'width':w,'height':h},has_touch=w<400);p.on('pageerror',lambda e:errors.append(e.stack));p.goto((ROOT/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
  r=p.evaluate("""()=>{const E='帝国',A0='豫州',K='豫州/1',D='豫州/2',M='豫州/3';ledger.setAutonomy(false);const st=ledger.saveState();for(const a of [E,A0,K,D,M]){st.books[a].money+=2000000;st.books[a].grain+=2000000;st.current[a].money.opening=st.books[a].money;st.current[a].grain.opening=st.books[a].grain;}st.books[D].status='独立';if(!ledger.loadState(st))throw Error('fixture');const g=[K,M,D];ledger.setGeography({nodeArea:i=>g[i],route:(a,b)=>{const i=g.indexOf(a),j=g.indexOf(b);return i<0||j<0?[]:Array.from({length:Math.abs(i-j)+1},(_,n)=>i+(j>=i?n:-n));},routeCost:p=>(p.length-1)*60});const lord=A.provinces[A0].都督.actor;ledger.selectPlayerActor(lord);const cs=ledger.armyCommanderCandidates(A0),src=ledger.armyFormationSources(A0).find(r=>r.available>=500);const drain=r=>{for(let j=0;j<16&&r.status==='待审核';j++){if(ledger.caseTiming(r).ready){const a=r.chain[r.step],actor=ledger.actorFor(r.area,a);ledger.selectPlayerActor(actor);const x=ledger.review(r.id,a,true,actor);if(!x.ok)throw Error(JSON.stringify(x));}else ledger.advanceQuarter();}};for(let i=0;i<2;i++){ledger.selectPlayerActor(lord);const f=ledger.requestArmyFormation(A0,{name:'联合验收'+i,commander:cs[i].id,sources:[{unit:src.unit,troops:500}],recruits:2000,recruitArea:K,home:K},lord);if(!f.ok)throw Error(JSON.stringify(f));drain(ledger.requests.at(-1));}ledger.selectPlayerActor(lord);const q=ledger.armyCampaignPlan(D,lord);if(!q.ok||q.members.length!==2)throw Error(JSON.stringify(q));roleArea(A0,'military');return {lord,target:D}}""")
  form=p.locator('[data-v030-campaign]');form.wait_for();form.locator('select').select_option(r['target']);form.locator('button').click()
  p.evaluate("""()=>{const caseRow=ledger.requests.at(-1);for(let j=0;j<16&&caseRow.status==='待审核';j++){if(ledger.caseTiming(caseRow).ready){const a=caseRow.chain[caseRow.step],actor=ledger.actorFor(caseRow.area,a);ledger.selectPlayerActor(actor);const x=ledger.review(caseRow.id,a,true,actor);if(!x.ok)throw Error(JSON.stringify(x));}else ledger.advanceQuarter();}ledger.advanceQuarter();ledger.selectPlayerActor(A.provinces['豫州'].都督.actor);roleArea('豫州','military');if(caseRow.status!=='待生效')throw Error('not in transit');}""")
  camp=p.locator('.v030-campaign .v030-round').first;camp.wait_for();camp.locator(':scope > summary').click();assert camp.locator('.v030-campaign-members > div').count()==2
  p.screenshot(path=str(OUT/f'{w}-campaign.png'))
  p.evaluate("""()=>{const c=ledger.requests.at(-1);ledger.advanceQuarter();if(c.status!=='已完成')throw Error('not complete');ledger.selectPlayerActor(A.provinces['豫州'].都督.actor);v029State('豫州').mode='reports';roleArea('豫州','military')}""")
  report=p.locator('.v030-report').first;report.wait_for();report.locator(':scope > summary').click();assert report.locator('.v030-member-results > div').count()>=2
  assert report.locator('[data-v030-battle-location]').count()==1
  p.screenshot(path=str(OUT/f'{w}-campaign-report.png'))
  p.evaluate("()=>{ledger.selectPlayerActor(A.staff['豫州/1'].郡丞.actor);roleHeader();openPanel(null)}");assert p.evaluate("()=>v030CampaignPanel('豫州')")=='';assert not errors,errors;p.close()
 b.close()
print('Real Edge V030 quarter arrival, in-transit UI, dedicated icons desktop/mobile PASS')
