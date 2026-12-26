from pathlib import Path
from playwright.sync_api import sync_playwright

def verify():
    root=Path(__file__).resolve().parents[1]
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='msedge')
        p=b.new_page(viewport={'width':1440,'height':960})
        errs=[]
        p.on('pageerror',lambda e:errs.append(str(e)))
        p.goto((root/'ui/map.html').as_uri()+'?demo=state')
        result=p.evaluate('''() => {
          const ck=(v,m)=>{if(!v)throw Error(m)};
          const E='帝国',P='直隶',C='直隶/1',D2='直隶/2',Q='豫州';
          ck(typeof ledger.remittancePlan==='function'&&typeof ledger.requestRemit==='function'&&typeof ledger.requestAid==='function','fiscal V0.6 API required');
          ledger.setAutonomy(false); const start=ledger.saveState();
          ck(start.version===6,'new save version');
          const source=ledger.actorFor(E,'户部'), emperor=ledger.actorFor(E,'皇帝'), governor=A.provinces[P].州牧.actor;
          const records=area=>ledger.remittancePlan(area);
          const plan=records(E);
          ck(plan.children.length===13,'13 province rates');
          for(const res of ['money','grain']){
            const x=plan.resources[res];ck(x.required>=0&&x.unfunded>=0,'nonnegative demand');
            ck(plan.children.every(c=>c.proposed[res]>=0&&c.proposed[res]<=.8&&Math.abs(c.proposed[res]-c.current[res])<=.150001),'bounded proposals');
            ck(plan.children.every(c=>c.expectedProposed[res]<=c.surplus[res]+.001),'cannot remit more than eligible surplus');
          }
          ck(records(P).children.length>1,'county rates');
          const rows=plan.children.map(x=>({area:x.area,money:x.current.money,grain:x.current.grain})); rows.find(x=>x.area===P).money=.5;rows.find(x=>x.area===Q).money=.3;
          ck(!ledger.requestRemit(E,rows,emperor).ok,'only household ministry proposes central rates');
          const req=ledger.requestRemit(E,rows,source);ck(req.ok,'central remittance batch: '+req.message);
          const r=()=>ledger.requests.find(x=>x.id===req.id);
          ck(r().chain.join()==='皇帝','imperial authority');
          ck(ledger.fiscal(P).rate.money===.4&&ledger.fiscal(Q).rate.money===.4,'no instant rate change');
          ck(!ledger.review(req.id,'皇帝',true,emperor).ok,'wait a quarter');
          const local=records(P).children.map(x=>({area:x.area,money:x.current.money,grain:x.current.grain}));
          local.find(x=>x.area===C).money=.4;local.find(x=>x.area===D2).money=.2;
          const county=ledger.requestRemit(P,local,governor);ck(county.ok,'state batch: '+county.message);
          ck(ledger.requests.find(x=>x.id===county.id).chain.join()==='户部,中书令','state petition ministry and council approval');
          ledger.advanceQuarter();
          ck(ledger.review(req.id,'皇帝',true,emperor).ok,'imperial review');
          ck(ledger.review(county.id,'户部',true,ledger.actorFor(P,'户部')).ok,'ministry review');
          ck(ledger.review(county.id,'中书令',true,ledger.actorFor(P,'中书令')).ok,'council review');
          ck(ledger.fiscal(P).rate.money===.4&&ledger.fiscal(P).pendingRate.money===.5,'rate deferred');
          const snap=ledger.saveState();
          ck(ledger.loadState(snap)&&ledger.fiscal(P).pendingRate.money===.5,'approved pending schedule persists');
          const result=ledger.settle();ck(!result.moneyResidual&&!result.grainResidual,'annual conservation');
          ck(ledger.fiscal(P).rate.money===.5&&ledger.fiscal(Q).rate.money===.3,'different province rates activated');
          ck(ledger.fiscal(C).rate.money===.4&&ledger.fiscal(D2).rate.money===.2,'different county rates activated');
          ck(ledger.loadState(start),'reset');
          const funded=ledger.saveState(),delta=50000000-funded.books[E].money;
          funded.books[E].money+=delta;funded.current[E].money.opening+=delta;
          ck(ledger.loadState(funded),'funded fixture');
          const amount=2345,pre=ledger.balanceTotal('money'),courtBefore=ledger.books[E].money,provinceBefore=ledger.books[P].money,countyBefore=ledger.books[C].money;
          ck(!ledger.requestAid(C,'money',amount,'修缮仓廪',source).ok,'court cannot forge county request');
          const aid=ledger.requestAid(C,'money',amount,'修缮仓廪',A.commanderies[C].actor);ck(aid.ok,'county discretionary aid: '+aid.message);
          const ar=()=>ledger.requests.find(x=>x.id===aid.id);
          ck(ar().chain.join('/')==='州牧/户部','county aid via state then ministry');
          ck(!ledger.review(aid.id,'户部',true,ledger.actorFor(C,'户部')).ok,'no bypass');
          ledger.advanceQuarter();ck(ledger.review(aid.id,'州牧',true,governor).ok,'state forwards aid');
          ck(!ledger.review(aid.id,'户部',true,ledger.actorFor(C,'户部')).ok,'one quarter per level');
          ledger.advanceQuarter();ck(ledger.review(aid.id,'户部',true,ledger.actorFor(C,'户部')).ok,'ministry aid decision');
          ck(ar().status==='已完成','funds paid');
          ck(ledger.books[E].money===courtBefore-amount&&ledger.books[P].money===provinceBefore&&ledger.books[C].money===countyBefore+amount&&ledger.balanceTotal('money')===pre,'atomic real court-state-county transfer');
          ck(ledger.loadState(start),'reset');
          const independent=ledger.saveState();independent.books[P].status='独立';ck(ledger.loadState(independent),'independent state fixture');
          ck(!records(E).children.some(x=>x.area===P),'no imperial levy of independent polity');
          ck(!ledger.requestAid(P,'money',1,'军费',governor).ok,'independent state cannot apply to court');
          ck(ledger.loadState(start),'reset before AI');
          ledger.setAutonomy(true);const rng=ledger.saveState();
          const play=()=>{for(let i=0;i<40;i++){let x=ledger.advanceQuarter();if(x.annual)ck(!ledger.lastSettlement.moneyResidual&&!ledger.lastSettlement.grainResidual,'10-year conservation');}return ledger.saveState()};
          const one=play();ck(one.requests.some(x=>x.kind==='remit'&&x.source==='官员自主'),'automatic fiscal proposals');
          ck(one.requests.every(x=>x.reviews.every(y=>y.agency!=='皇帝'||y.source!=='官员自主')),'no automated imperial approval');
          ck(ledger.loadState(rng),'restore deterministic');
          ck(JSON.stringify(one)===JSON.stringify(play()),'quarter replay');
          return {changes:one.requests.filter(x=>x.kind==='remit').length,year:one.year}
        }''')
        print('V0.6 fiscal plan, authority, deferment, aid, 10-year conservation/replay:',result)
        old=Path.home()/'Desktop'/'庙堂与江湖'/'简化版-V0.5'/'ui'/'map.html'
        if old.exists():
            prev=b.new_page();prev.goto(old.as_uri())
            state=prev.evaluate("ledger.setAutonomy(false);ledger.setRemit('直隶',.45,.35,A.provinces['直隶'].州牧.actor);ledger.advanceQuarter();ledger.saveState()")
            assert state['version']==5 and state['quarter']==2
            assert p.evaluate('(s)=>ledger.loadState(s)',state)
            assert p.evaluate('ledger.quarter')==2
            assert p.evaluate("ledger.fiscal('直隶').rate.money")==state['rates']['帝国']['money']
            assert p.evaluate("ledger.fiscal('直隶/1').rate.money")==state['rates']['直隶']['money']
            assert p.evaluate("ledger.fiscal('直隶/1').pendingRate.money")==state['pendingRates']['直隶']['money']
            print('Actual V0.5 migration preserved midyear and original uniform rates')
        assert not errs,errs
        b.close()
if __name__=='__main__':verify()
