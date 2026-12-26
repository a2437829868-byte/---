
from pathlib import Path
from playwright.sync_api import sync_playwright

def verify():
 root=Path(__file__).resolve().parents[1]
 url=(root/"ui/map.html").as_uri()
 with sync_playwright() as pw:
  browser=pw.chromium.launch(channel="chrome")
  page=browser.new_page(viewport={"width":1440,"height":960})
  errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
  page.goto(url+"?demo=state")
  page.evaluate("""() => {
    const check=(x,m)=>{if(!x)throw Error(m)};
    const ready=id=>{for(let i=0;i<4&&!ledger.caseTiming(ledger.requests.find(x=>x.id===id)).ready;i++)ledger.advanceQuarter();};
    check(ledger.year===1,'new year');ledger.setAutonomy(false);
    check(ledger.balanceTotal('money')===8250000&&ledger.balanceTotal('grain')===6000000,'opening reserve');
    check(Object.values(LAND_DATA).reduce((n,r)=>n+r.population,0)===60000000,'population');
    const k='直隶/1', p='直隶', f=ledger.forecast(k),l=ledger.land(k);
    check(l.cultivated<=l.arableCap&&l.cultivated<=l.population*6,'land cap');
    check(f.tax.assessedGrain===Math.floor(l.cultivated*l.fertility*1.2*.04+1e-9),'tax grain formula');
    check(f.food+f.tax.grainLost===f.tax.assessedGrain,'tax loss not treasury stock');
    check(f.revenue+f.tax.moneyLost===f.tax.assessedCash+f.tax.assessedHead,'cash tax assessment');
    check(ledger.militaryInfo(k).experience===0&&!ledger.militaryInfo(k).mobile,'fixed garrison');
    check(ledger.militaryInfo('帝国').mobile&&ledger.militaryInfo('帝国').troops===3000,'guard');
    check(!ledger.request('move',p,{destination:'凉州/1'},A.provinces[p].州牧.actor).ok,'state garrison cannot move');
    check(!ledger.setRemit(p,.45,.45,A.provinces[p].州别驾.actor).ok,'rate authority');
    const rate=ledger.setRemit(p,.45,.45,A.provinces[p].州牧.actor);check(rate.ok,'governor rate proposal');
    check(ledger.fiscal(k).rate.money===.3,'next-year rate');
    const tax=ledger.request('tax',k,{value:2},A.staff[k].郡丞.actor);
    check(tax.ok&&!ledger.review(tax.id,'户部',true,ledger.actorFor(k,'户部')).ok,'tax approval order');

    const project=ledger.request('build',k,{building:'county_market'},A.staff[k].郡丞.actor);
    check(project.ok,'build request '+project.message);
    const pre=ledger.balanceTotal('money');
    for(let i=0;i<3;i++){
      ledger.advanceQuarter();
      for(const id of [tax.id,project.id,rate.id]){
        const q=ledger.requests.find(x=>x.id===id);
        while(q.status==='待审核'&&ledger.caseTiming(q).ready){const ag=q.chain[q.step];check(ledger.review(q.id,ag,true,ledger.actorFor(q.area,ag)).ok,'timed '+ag);}
      }
      if([tax.id,project.id,rate.id].every(id=>ledger.requests.find(x=>x.id===id).status!=='待审核'))break;
    }
    check([tax.id,project.id,rate.id].every(id=>ledger.requests.find(x=>x.id===id).status!=='待审核'),'both approved');
    check(pre===ledger.balanceTotal('money')+ledger.orders.reduce((n,o)=>n+o.cost-o.remaining,0),'reservation and quarterly expenditure conservation');
    check(ledger.getBuilding(k,'county_market').level===0,'no immediate building effects');
    check(ledger.setArmy(k,2,A.staff[k].都尉.actor).ok&&!ledger.setArmy(k,1,A.commanderies[k].actor).ok,'military authority');
    const m=ledger.militaryInfo(k);
    const r=ledger.settle();
    check(ledger.year===2&&r.moneyResidual===0&&r.grainResidual===0,'one year and national conservation');
    check(ledger.fiscal(k).rate.money===.45&&ledger.books[k].tax===2,'new rates activated');
    check(ledger.getBuilding(k,'county_market').level===0,'admin efficiency slows construction');
    const u=ledger.militaryInfo(k);
    check(u.hasSettlement&&u.experience===0&&u.receivedPay+u.leakage===u.paid,'military actual pay split');
    for(const a of Object.keys(ledger.books)){const h=ledger.fiscal(a).last;for(const res of ['money','grain']){const x=h[res];check(x.opening+x.totalIncome-x.totalExpense===x.closing,a+' ledger');}}
    const g=ledger.fiscal('帝国').consolidated.last;for(const res of ['money','grain'])check(g[res].opening+g[res].totalIncome-g[res].totalExpense===g[res].closing,'consolidated '+res);
    check(!ledger.journal.some(x=>x.detail==='盈余上解'&&x.from.includes('/')&&x.to==='帝国'),'no direct county court remit');
    ledger.settle();check(ledger.getBuilding(k,'county_market').level===1,'finished building');
    check(ledger.statementAt(k,1).year===1&&ledger.statementAt(k,2).year===2,'historical fiscal archives');
    const snap=ledger.saveState();check(snap.version===6&&ledger.loadState(snap),'V3 roundtrip');
    check(ledger.statementAt(k,1).money.closing===snap.archives[k][0].money.closing,'prior year immutable');
    const office=A.provinces[p].州别驾.actor,nom=ledger.request('appointment',p,{role:'州别驾',candidate:A.unassigned[0]},A.provinces[p].州牧.actor);
    check(nom.ok,'nomination');
    ready(nom.id);check(ledger.review(nom.id,'吏部',true,ledger.actorFor(p,'吏部')).ok&&A.provinces[p].州别驾.actor===office,'fourth rank awaits emperor');
    check(ledger.review(nom.id,'中书令',true,ledger.actorFor(p,'中书令')).ok,'appointment council review');
    ready(nom.id);check(ledger.review(nom.id,'皇帝',true,ledger.actorFor(p,'皇帝')).ok&&A.provinces[p].州别驾.actor!==office,'sovereign approval');
    check(ledger.loadState(snap),'reset after appointment');
    const idx=points.findIndex(x=>x.key===k),edge=segments.find(x=>x.a===idx||x.b===idx),id=[edge.a,edge.b].sort((x,y)=>x-y).join('/');
    const road=ledger.request('build',k,{building:'county_road',edges:[id]},A.staff[k].郡丞.actor);
    check(road.ok,'road request '+road.message);
    for(const ag of ledger.requests.find(x=>x.id===road.id).chain.slice()){ready(road.id);check(ledger.review(road.id,ag,true,ledger.actorFor(k,ag)).ok,'road approval');}
    check(ledger.roadDiscount(edge.a,edge.b)===0,'no road effect before construction');
    ledger.settle();ledger.settle();check(ledger.roadDiscount(edge.a,edge.b)>0,'completed road affects real map');
    check(ledger.loadState(snap),'reset after road');
  }""")
  page.evaluate("showProvince('直隶')")
  assert page.get_by_text("都督",exact=True).count()
  for tab in ["fiscal","land","military","build","ai","orders","papers"]:
   page.locator('[data-tab="'+tab+'"]').click()
   assert page.evaluate("document.querySelector('.gov-content').scrollWidth<=document.querySelector('.gov-content').clientWidth+2"),tab
  page.evaluate("showCommandery('凉州/4','fiscal')")
  page.screenshot(path=str(root/"tools/v03-fiscal-qa.png"))
  page.evaluate("showCommandery('益州/1','land')")
  page.screenshot(path=str(root/"tools/v03-land-qa.png"))
  page.evaluate("showEmpire('military')")
  page.screenshot(path=str(root/"tools/v03-military-qa.png"))
  # Preserve stable panels across primary tabs and subviews at a narrow viewport.
  page.set_viewport_size({"width":768,"height":800})
  page.evaluate("showProvince('直隶')")
  dims=page.locator("#info").bounding_box()
  for tab in ("fiscal","land","military","build","ai","orders","papers","summary"):
   page.locator('[data-tab="'+tab+'"]').first.click()
   assert page.locator("#info").bounding_box()==dims,tab
   assert page.evaluate("document.querySelector('.gov-content').scrollWidth<=document.querySelector('.gov-content').clientWidth+2"),tab
  page.set_viewport_size({"width":1440,"height":960})
  # Purpose-built fixture modifies only an isolated imported snapshot, never live user state.
  page.evaluate("""() => {
    const check=(x,m)=>{if(!x)throw Error(m)};
    const ready=id=>{for(let i=0;i<4&&!ledger.caseTiming(ledger.requests.find(x=>x.id===id)).ready;i++)ledger.advanceQuarter();};
    let s=ledger.saveState();
    const set=(snap,a,res,n)=>{snap.books[a][res]=n;const c=snap.current[a][res];c.opening=n+(res==='money'?ledger.reserved(a):0);c.income={};c.expense={};};
    const k='凉州/4',p='凉州';
    set(s,k,'money',0);set(s,k,'grain',0);set(s,p,'money',2000000);set(s,p,'grain',300000);
    set(s,'帝国','money',2000000);set(s,'帝国','grain',500000);
    check(ledger.loadState(s),'load stress scenario');
    ledger.settle();
    const petition=ledger.grants.find(g=>g.area===k&&g.resource==='money'&&['待审核','待款','部分拨付'].includes(g.status));
    check(petition&&petition.amount>petition.paid,'automatic county grant');
    const amount=Math.min(1000,petition.amount-petition.paid),pre=ledger.balanceTotal('money'),from=ledger.books[p].money,to=ledger.books[k].money;
    check(!ledger.decideGrant(petition.id,amount,A.staff[k].郡丞.actor).ok,'grant authority');
    if(!ledger.caseTiming(petition).ready)ledger.advanceQuarter();const aid=ledger.decideGrant(petition.id,amount,A.provinces[p].州牧.actor);check(aid.ok,'partial aid '+JSON.stringify({aid,petition,from,to,area:ledger.books[k].status,state:ledger.books[p].status}));
    check(ledger.books[p].money===from-amount&&ledger.books[k].money===to+amount&&ledger.balanceTotal('money')===pre,'actual aid transfer');
    const req=ledger.request('move','帝国',{destination:'豫州/1'},ledger.proposalActor('move','帝国',{}));
    check(req.ok,'guard move request '+req.message);
    for(const agency of ['尚书令','皇帝']){
      ready(req.id);check(ledger.review(req.id,agency,true,ledger.actorFor('帝国',agency)).ok,'guard approval '+agency);
    }
    const guard=ledger.militaryInfo('帝国');check(guard.pending==='豫州/1'&&guard.location!==guard.pending,'approval not movement');
    ledger.settle();check(ledger.militaryInfo('帝国').location==='豫州/1','approved guard arrives '+JSON.stringify({request:ledger.requests.find(x=>x.id===req.id),unit:ledger.militaryInfo('帝国'),central:ledger.books['帝国'],destination:ledger.books['豫州/1']}));
    check(ledger.militaryInfo(k).location===k,'county remains fixed');
    check(ledger.militaryInfo('帝国').experience===0,'movement no war XP');
    check(ledger.lastSettlement.moneyResidual===0&&ledger.lastSettlement.grainResidual===0,'guard transport accounting');
    for(let i=0;i<5;i++)ledger.settle();
    check(['叛乱','独立'].includes(ledger.books[k].status),'sustained fiscal crisis');
  }""")
  # Separate new context to exercise multiple strategies and exact conservation for 30 years.
  p=browser.new_page();p.goto(url)
  results=p.evaluate("""async() => {
    ledger.setAutonomy(false);const pristine=ledger.saveState(),results=[];
    for(const strategy of ['不干预','加强征收与救助','重农营造']){
      if(!ledger.loadState(pristine))throw Error('reset');
      for(let t=0;t<30;t++){
        if(t===0&&strategy!=='不干预'){
          const ids=W.provinces.map(a=>ledger.setRemit(a.name,.45,.45,A.provinces[a.name].州牧.actor)).concat(ledger.setRemit('帝国',.5,.5,ledger.actorFor('帝国','户部'))).filter(x=>x.ok).map(x=>x.id);
          if(strategy==='加强征收与救助'){
            ids.push(...Object.keys(CM).map(k=>ledger.request('tax',k,{value:2},A.staff[k].郡丞.actor)).filter(x=>x.ok).map(x=>x.id));
          }
          for(let q=0;q<2;q++){ledger.advanceQuarter();for(const id of ids){const x=ledger.requests.find(r=>r.id===id),ag=x.chain[x.step];if(x.status==='待审核'&&ledger.caseTiming(x).ready)ledger.review(id,ag,true,ledger.actorFor(x.area,ag));}}
        }
        if(strategy!=='不干预'){
          if(ledger.quarter===1)ledger.advanceQuarter();
          for(const grant of ledger.grants.filter(g=>['待审核','待款','部分拨付'].includes(g.status)).sort((a,b)=>Number(b.parent==='帝国')-Number(a.parent==='帝国'))){
            const m=Math.min(grant.amount-grant.paid,Math.max(0,ledger.books[grant.parent][grant.resource]-(grant.resource==='money'?2000:1000)),grant.resource==='grain'?Math.max(0,ledger.capacity(grant.area)-ledger.books[grant.area].grain):Infinity);
            if(m>0&&ledger.caseTiming(grant).ready)ledger.decideGrant(grant.id,m,grant.parent==='帝国'?ledger.actorFor('帝国','户部'):A.provinces[grant.parent].州牧.actor);
          }
        }
        if(strategy==='重农营造'&&t<6){const ids=[];for(const k of ['直隶/1','益州/1','豫州/1']){
          const q=ledger.quote(k,'county_farm');
          if(q&&!ledger.eligible(k,'county_farm',[])&&ledger.books[k].money>=q.cost){
           const r=ledger.request('build',k,{building:'county_farm',edges:[]},A.staff[k].郡丞.actor);
           if(r.ok)ids.push(r.id);
          }
        }
        ledger.advanceQuarter();for(const id of ids){const x=ledger.requests.find(r=>r.id===id);while(x.status==='待审核'&&ledger.caseTiming(x).ready){const ag=x.chain[x.step];if(!ledger.review(x.id,ag,true,ledger.actorFor(x.area,ag)).ok)break;}}
        }
        const r=ledger.settle();
        if(r.moneyResidual||r.grainResidual||Object.values(ledger.books).some(b=>b.money<0||b.grain<0))throw Error('national conservation '+strategy);
        if(ledger.militaryInfo('帝国').experience!==0)throw Error('peacetime XP');
      }
      results.push({strategy,year:ledger.year,money:ledger.balanceTotal('money'),grain:ledger.balanceTotal('grain'),independent:Object.values(ledger.books).filter(b=>b.status==='独立').length,projects:ledger.orders.filter(o=>o.status==='已完成').length});
    }
    saveGame();await autoSaveQueue;const raw=await GAME_SAVE_STORE.getItem(SAVE_KEY);if(!raw||unpackArchive(JSON.parse(raw)).archives['直隶/1'].length!==30)throw Error('30年压缩自动存档失败');
    return results;
  }""")
  print("30-year scenarios:",results)
  # Prior actual V0.2 checkout using an isolated browser context, no real save touched.
  old=Path.home()/"Desktop"/"庙堂与江湖"/"简化版-V0.2"/"ui"/"map.html"
  if old.exists():
   legacy=browser.new_page();legacy.goto(old.as_uri());s=legacy.evaluate("ledger.saveState()")
   assert s["version"]==2
   assert page.evaluate("(s)=>ledger.loadState(s)",s)
   assert page.evaluate("ledger.balanceTotal('money')")==sum(b["money"] for b in s["books"].values())+sum(x["remaining"] for x in s["orders"] if x["status"]=="施工中")
   assert page.evaluate("A.provinces['直隶'].都督.actor")==s["seats"]["provinces"]["直隶"]["护州中郎将"]["actor"]
   assert page.evaluate("ledger.settle().moneyResidual===0")
  assert not errors,errors
  browser.close()
  print("V0.3 real game fiscal, land, guard, remittance, grant, migration, UI and conservation OK")
if __name__=="__main__":verify()
