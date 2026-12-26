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
          const ck=(x,m)=>{if(!x)throw Error(m)};
          ck(typeof ledger.advanceQuarter==='function','quarter API required');
          ck(ledger.year===1&&ledger.quarter===1&&ledger.tick===0,'start spring');
          ledger.setAutonomy(false);const first=ledger.saveState();
          const k='直隶/1',z='直隶';
          const tax=ledger.request('tax',k,{value:2},A.staff[k].郡丞.actor);
          ck(tax.ok,'tax proposal');
          const req=()=>ledger.requests.find(x=>x.id===tax.id);
          const rev=(r,ag,yes=true)=>ledger.review(r.id,ag,yes,ledger.actorFor(r.area,ag));
          ck(!rev(req(),'州牧').ok,'cannot approve in submission quarter');
          ck(!rev(req(),'户部').ok,'cannot skip state');
          const pop=ledger.land(k).population;
          ledger.advanceQuarter();
          ck(ledger.year===1&&ledger.quarter===2&&ledger.tick===1,'one click one quarter');
          ck(ledger.caseTiming(req()).ready&&rev(req(),'州牧').ok,'local stage one quarter');
          ck(!rev(req(),'户部').ok,'no same-quarter cross-tier approval');
          const middle=ledger.saveState();
          ck(middle.version===6&&middle.quarter===2,'quarter persisted');
          ledger.advanceQuarter();
          ck(ledger.quarter===3&&ledger.caseTiming(req()).ready&&rev(req(),'户部').ok,'central stage two quarters');
          ck(req().status!=='待审核','tax decision final');
          ck(ledger.land(k).population===pop,'no repeated annual growth');
          ck(ledger.loadState(middle)&&ledger.quarter===2&&req().step===1&&!ledger.caseTiming(req()).ready,'mid-chain replay retains delay');
          ledger.advanceQuarter();ck(rev(req(),'户部').ok,'resumed review correct');
          ledger.advanceQuarter();ck(ledger.year===1&&ledger.quarter===4,'winter');
          const annual=ledger.advanceQuarter();
          ck(ledger.year===2&&ledger.quarter===1&&annual.annual,'four quarters equal one year');
          ck(!ledger.lastSettlement.moneyResidual&&!ledger.lastSettlement.grainResidual,'annual conservation');
          ck(ledger.land(k).population>pop,'annual population once');
          ck(ledger.books[k].tax===2,'approved policy executed');
          ck(ledger.loadState(first),'reset');
          const nom=ledger.request('appointment',z,{role:'州别驾',candidate:A.unassigned[0]},A.provinces[z].州牧.actor);
          ck(nom.ok,'provincial nomination');
          const nr=()=>ledger.requests.find(x=>x.id===nom.id);
          const old=A.provinces[z].州别驾.actor;
          ck(!rev(nr(),'皇帝').ok,'emperor cannot skip ministry');
          ledger.advanceQuarter();
          ck(rev(nr(),'吏部').ok,'central approval');
          ck(!rev(nr(),'皇帝').ok,'cannot skip council');
          ck(rev(nr(),'中书令').ok,'same-quarter council review');
          ck(!rev(nr(),'皇帝').ok,'emperor delayed');
          ledger.advanceQuarter();
          ck(A.provinces[z].州别驾.actor===old&&ledger.caseTiming(nr()).ready,'explicit imperial approval required');
          ck(rev(nr(),'皇帝').ok&&A.provinces[z].州别驾.actor!==old,'manual approval executes');
          ck(ledger.loadState(first),'reset for timeout');
          const exp=ledger.request('tax',k,{value:0},A.staff[k].郡丞.actor);
          ck(exp.ok,'expiring application');
          for(let i=0;i<4;i++)ledger.advanceQuarter();
          ck(ledger.requests.find(x=>x.id===exp.id).status!=='待审核','maximum three quarters; no endlessly pending request');
          ck(ledger.loadState(first),'reset for deterministic');
          ledger.setAutonomy(true);
          const start=ledger.saveState();
          const simulate=()=>{for(let i=0;i<40;i++){const a=ledger.advanceQuarter();if(a.annual)ck(!ledger.lastSettlement.moneyResidual&&!ledger.lastSettlement.grainResidual,'fiscal conservation');ck(Object.values(ledger.books).every(v=>v.money>=0&&v.grain>=0),'no negative treasury');}return ledger.saveState()};
          const a=simulate();ck(a.year===11&&a.quarter===1,'10 years simulated');ck(ledger.loadState(start),'reload');const c=simulate();
          ck(JSON.stringify(a)===JSON.stringify(c),'deterministic quarterly replay');
          ck(ledger.requests.every(r=>r.reviews.every(x=>x.agency!=='皇帝'||x.source!=='官员自主')),'no emperor AI');
          ck(ledger.loadState(first),'ready for UI');
          return {history:a.aiState.history.length,requests:a.requests.length,years:a.year-1}
        }''')
        print('Quarter, approval timing, timeout, annual accounts, 10-year replay:',result)
        old=Path.home()/'Desktop'/'庙堂与江湖'/'简化版-V0.4'/'ui'/'map.html'
        if old.exists():
            previous=b.new_page()
            previous.goto(old.as_uri())
            snap=previous.evaluate('ledger.setAutonomy(false);ledger.settle();ledger.saveState()')
            assert snap['version']==4
            assert p.evaluate('(s)=>ledger.loadState(s)',snap)
            assert p.evaluate('ledger.year')==snap['year']
            assert p.evaluate('ledger.quarter')==1
            assert p.evaluate("ledger.balanceTotal('money')")==sum(x['money'] for x in snap['books'].values())+sum(x['remaining'] for x in snap['orders'] if x['status']=='施工中')
            print('Actual V0.4 archive migration passed')
        assert not errs,errs
        b.close()

if __name__=='__main__':verify()
