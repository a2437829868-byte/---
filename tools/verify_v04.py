from pathlib import Path
from playwright.sync_api import sync_playwright

def verify():
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="msedge")
        page=browser.new_page(viewport={"width":1440,"height":960})
        errs=[]
        page.on("pageerror",lambda e:errs.append(str(e)))
        page.goto(Path("ui/map.html").resolve().as_uri())
        page.evaluate("""() => {
          const check=(ok,m)=>{if(!ok)throw Error(m)};
          check(typeof ledger.setAutonomy==='function','autonomous engine not connected');
          check(ledger.autonomyEnabled(),'new game autonomy default');
          check(D.people.length===534&&new Set(D.people.map(p=>p.name)).size===534,'historical roster count');
          check(D.people.every(p=>p.stats&&Object.keys(p.stats).sort().join()===['军事','行政','野心','廉洁','悟性','外交'].sort().join()),'six dimensions');
          const first=ledger.saveState(), c='益州/1', a=A.staff[c].都尉.actor, b=A.commanderies[c].actor;
          check(first.version===6,'save version');
          const r=ledger.relationships;
          const ab=r.favor(a,b),ba=r.favor(b,a);
          r.adjustFavor(a,b,ab>90?-10:10);const changed=r.favor(a,b);
          check(changed!==ab&&r.favor(b,a)===ba,'directed favor mutable without changing reverse');
          const back=ledger.saveState();check(ledger.loadState(first)&&r.favor(a,b)===ab,'reload initial');
          check(ledger.loadState(back)&&r.favor(a,b)===changed&&r.favor(b,a)===ba,'reload affinity');
          const result=ledger.settle();
          check(result.moneyResidual===0&&result.grainResidual===0,'fiscal conservation');
          check(ledger.aiHistory().some(x=>x.ok&&!x.advisory&&['review','tax','build','army','grant','audit','appointment'].includes(x.kind)),'actual decision history');
          check(ledger.militaryInfo(c).experience===0&&!ledger.militaryInfo(c).mobile,'no war XP or garrison movement');
          check(ledger.requests.every(x=>!x.reviews.some(r=>r.source==='官员自主'&&r.agency==='皇帝')),'no autonomous emperor review');
          check(ledger.aiHistory().every(x=>x.actor!==A.court.find(s=>s.office==='皇帝').actor),'no emperor auto play');
          check(ledger.saveState().version===6,'v6 save');
          const after=ledger.saveState();check(ledger.loadState(after),'v6 restore');
          check(ledger.aiHistory().length>0,'history persisted');
          check(ledger.loadState(first),'initial restore');
          ledger.setAutonomy(false);ledger.settle();
          check(ledger.aiHistory().length===0,'disabled means no decisions');
          check(ledger.loadState(first),'restart state');
          const actual=ledger.saveState();actual.books[c].status='独立';
          check(ledger.loadState(actual),'independent fixture');
          const q=ledger.request('tax',c,{value:0},A.staff[c].郡丞.actor);
          check(q.ok&&ledger.requests.find(r=>r.id===q.id).chain.join('/')==='太守','independent local approvals');
          ledger.setArmy(c,0,A.staff[c].都尉.actor);
          ledger.settle();
          check(ledger.books[c].army===0,'manual priority');
          check(!ledger.journal.some(j=>j.type==='调拨'&&(j.from===c||j.to===c)),'independent county not transferring');
          check(ledger.loadState(first),'final reset');
          const initial=ledger.saveState();
          function step(){const out=[];for(let i=0;i<5;i++){const x=ledger.settle();check(!x.moneyResidual&&!x.grainResidual,'5yr conservation');out.push([x.aiDecisions,x.moneyResidual,x.grainResidual,ledger.balanceTotal('money'),ledger.balanceTotal('grain')]);}return out;}
          const hist=step();check(ledger.loadState(initial),'deterministic reset');check(JSON.stringify(hist)===JSON.stringify(step()),'replay determinism');
          check(ledger.loadState(first),'ui reset');
        }""")
        page.evaluate("showPerson(D.people[0].id)")
        assert page.get_by_text("六维",exact=False).count()
        assert page.get_by_text("双向好感",exact=False).count()
        page.evaluate("showEmpire('ai')")
        assert page.locator("#detail").get_by_text("自主政务",exact=False).count()
        assert not errs,errs
        print("V0.4 roster, autonomy, UI, save and fiscal conservation passed")
        browser.close()
if __name__=="__main__":verify()
