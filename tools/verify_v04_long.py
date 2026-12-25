from pathlib import Path
from playwright.sync_api import sync_playwright

def verify():
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="msedge")
        page=browser.new_page(viewport={"width":1440,"height":960})
        errs=[]
        page.on("pageerror",lambda e:errs.append(str(e)))
        page.goto(Path("ui/map.html").resolve().as_uri())
        result=page.evaluate("""() => {
          const check=(x,m)=>{if(!x)throw Error(m)};
          check(ledger.autonomyEnabled(),'AI on');
          let executed=0,advice=0,types=new Set(),started=performance.now();
          for(let i=0;i<30;i++){
            const result=ledger.settle();
            check(!result.moneyResidual&&!result.grainResidual,'annual conservation '+i);
            check(Object.values(ledger.books).every(b=>b.money>=0&&b.grain>=0),'nonnegative accounts');
            const log=ledger.aiHistory().filter(d=>d.year===result.year);
            for(const d of log){if(d.advisory)advice++;else if(d.ok){executed++;types.add(d.kind)}}
            check(ledger.requests.every(r=>r.reviews.every(x=>x.source!=='官员自主'||x.agency!=='皇帝')),'manual emperor');
          }
          check(executed>0&&advice>0,'real and advisory work both represented');
          check(ledger.militaryInfo('帝国').experience===0&&ledger.militaryInfo('帝国').location===W.capital_commandery,'no fabricated war');
          const s=ledger.saveState(),population=s.populations,rel=JSON.stringify(s.relationships);
          check(ledger.loadState(s)&&JSON.stringify(ledger.saveState().relationships)===rel,'relationship persistence');
          check(Object.keys(population).length===143&&s.archives['直隶/1'].length===30,'archives');
          return {executed,advice,types:[...types],year:ledger.year,money:ledger.balanceTotal('money'),grain:ledger.balanceTotal('grain'),independent:Object.values(ledger.books).filter(b=>b.status==='独立').length,milliseconds:Math.round(performance.now()-started)};
        }""")
        print("Autonomous 30-year results:",result)
        old=Path.home()/"Desktop"/"庙堂与江湖"/"简化版-V0.3.1"/"ui"/"map.html"
        if old.exists():
            prev=browser.new_page()
            prev.goto(old.as_uri())
            snapshot=prev.evaluate("ledger.saveState()")
            assert snapshot["version"]==3
            assert page.evaluate("(s)=>ledger.loadState(s)",snapshot)
            assert page.evaluate("D.people[0].name")==snapshot["people"][0]["name"]
            assert page.evaluate("D.people.every(p=>Object.keys(p.stats).length===6)")
            assert page.evaluate("ledger.aiHistory().length")==0
            assert page.evaluate("ledger.balanceTotal('money')")==sum(x["money"] for x in snapshot["books"].values())+sum(x["remaining"] for x in snapshot["orders"] if x["status"]=="施工中")
            print("V0.3.1 actual legacy import preserved identity, offices, opening money and clean AI state")
        assert not errs,errs
        browser.close()
if __name__=="__main__":verify()
