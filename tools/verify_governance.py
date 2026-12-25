"""V0.2 browser acceptance; run from repository root."""
from pathlib import Path
from playwright.sync_api import sync_playwright
def verify():
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel="chrome")
        page=b.new_page(viewport={"width":1440,"height":960})
        errors=[];page.on("pageerror", lambda e:errors.append(str(e)))
        page.goto((Path(__file__).resolve().parents[1]/"ui/map.html").as_uri())
        page.evaluate("""() => {
          const check=(x,m)=>{if(!x)throw Error(m)};
          check(BUILDINGS.length===29 && BUILDINGS.filter(x=>x.enabled).length===15,'catalog');
          check(ledger.year===1 && ledger.balanceTotal('money')===8250000,'opening conservation');
          const county='直隶/1', prov='直隶';
          const tax=ledger.request('tax',county,{value:2},A.staff[county].郡丞.actor);
          check(ledger.books[county].tax===1,'tax proposal did not change policy');
          check(!ledger.review(tax.id,'户部',true,A.court.find(x=>x.office==='户部尚书').actor).ok,'wrong approval order');
          check(ledger.review(tax.id,'州牧',true,A.provinces[prov].州牧.actor).ok,'governor review');
          check(ledger.review(tax.id,'户部',true,A.court.find(x=>x.office==='户部尚书').actor).ok,'ministry review');
          check(ledger.books[county].tax===1,'next year effect');
          const before=ledger.balanceTotal('money');
          const project=ledger.request('build',county,{building:'county_market'},A.staff[county].郡丞.actor);
          check(project.ok && ledger.getBuilding(county,'county_market').level===0,'project request');
          check(ledger.review(project.id,'州牧',true,A.provinces[prov].州牧.actor).ok,'construction approval');
          check(ledger.balanceTotal('money')===before,'reservation is not a second expense');
          check(ledger.getBuilding(county,'county_market').level===0,'not yet built');
          ledger.settle();
          check(ledger.year===2 && W.provinces.every(p=>ledger.plans[p.name].year===2),'one world year');
          check(ledger.books[county].tax===2,'approved tax activated');
          check(ledger.getBuilding(county,'county_market').level===1,'construction completed');
          check(ledger.forecast(county).buildingRevenue>0,'actual building revenue');
          check(ledger.lastSettlement.moneyResidual===0 && ledger.lastSettlement.grainResidual===0,'balanced year');
        }""")
        page.evaluate("showProvince('直隶')")
        assert page.get_by_text('护州中郎将',exact=True).count()>0
        page.screenshot(path=str(Path(__file__).resolve().parents[1]/'tools'/'province_qa.png'))
        page.evaluate("showCommandery('直隶/1','build')")
        assert page.get_by_text('诸市大廛',exact=True).count()>0
        page.screenshot(path=str(Path(__file__).resolve().parents[1]/'tools'/'county_qa.png'))
        # Verify the state/county panes remain a stable size at a narrow viewport.
        page.set_viewport_size({"width":768,"height":800})
        page.evaluate("showProvince('直隶')")
        dims_before=page.locator('#info').bounding_box()
        page.locator('[data-tab="build"]').click()
        dims_after=page.locator('#info').bounding_box()
        assert dims_before==dims_after,(dims_before,dims_after)
        assert page.evaluate("document.querySelector('.gov-content').scrollWidth<=document.querySelector('.gov-content').clientWidth+2")
        page.set_viewport_size({"width":1440,"height":960})
        # Fresh game: real UI interactions for funded construction, review, troop/appointment permission.
        page.evaluate("""() => {localStorage.removeItem('dynasty-lite-han-v02');}""")
        page.reload()
        page.evaluate("showCommandery('直隶/1','build')")
        page.locator('[data-build="county_market"]').click()
        assert page.evaluate("ledger.requests.at(-1).status==='待审核'")
        page.evaluate("showProvince('直隶','papers')")
        page.locator('[data-agency="州牧"][data-review]').click()
        page.evaluate("""() => {
          const check=(x,m)=>{if(!x)throw Error(m)};
          const k='直隶/1',p='直隶';
          const snap=ledger.saveState(),q=ledger.request('appointment',p,{role:'州别驾',candidate:A.unassigned[0]},A.provinces[p].州牧.actor);
          check(q.ok,'nomination');
          const off=A.provinces[p].州别驾.actor;
          check(ledger.review(q.id,'吏部',true,A.court.find(x=>x.office==='吏部尚书').actor).ok,'appointments ministry');
          check(A.provinces[p].州别驾.actor===off,'fourth rank waits sovereign');
          check(ledger.review(q.id,'皇帝',true,A.court[0].actor).ok,'sovereign approval');
          check(A.provinces[p].州别驾.actor!==off && A.unassigned.includes(off),'replace, not duplicate');
          check(!ledger.setArmy(p,2,A.provinces[p].州牧.actor).ok,'governor cannot directly train');
          check(ledger.setArmy(p,2,A.provinces[p].护州中郎将.actor).ok,'army post');
          const imp=ledger.request('build','帝国',{building:'imperial_granary'},ledger.proposalActor('build','帝国',{building:'imperial_granary'}));
          check(imp.ok,'imperial proposal');
          const start=ledger.balanceTotal('money');
          check(ledger.review(imp.id,'工部',true,ledger.actorFor('帝国','工部')).ok && ledger.reserved('帝国')===180000,'central project');
          check(!ledger.review(imp.id,'工部',true,ledger.actorFor('帝国','工部')).ok,'no duplicate approval');
          check(ledger.balanceTotal('money')===start,'central reservation conservation');
          check(ledger.cancel(imp.id,ledger.requests.find(r=>r.id===imp.id).actor).ok,'cancel');
          check(ledger.balanceTotal('money')===start && !ledger.reserved('帝国'),'cancel releases escrow');
          // Force a deliberately low district balance to exercise a real central appropriation.
          check(ledger.loadState(snap),'restore');
          const target='凉州/1';ledger.books[target].money=1000;
          const total=ledger.balanceTotal('money'),fund=ledger.request('build',target,{building:'county_granary'},A.staff[target].郡丞.actor);
          check(fund.ok,'grant request');
          for(const agency of ['州牧','工部','户部']) check(ledger.review(fund.id,agency,true,ledger.actorFor(target,agency)).ok,'grant '+agency);
          check(ledger.reserved(target)===9000&&ledger.books[target].money===0&&ledger.balanceTotal('money')===total,'actual funding conserved');
          // Route upgrade affects actual shortest-route edge cost after completion.
          const idx=points.findIndex(p=>p.key!==target&&!ledger.orders.some(o=>o.area===p.key&&o.status==='施工中'));
          const edge=segments.find(x=>x.a===idx||x.b===idx),edgeId=[edge.a,edge.b].sort((a,b)=>a-b).join('/');
          const k2=points[idx].key,road=ledger.request('build',k2,{building:'county_road',edges:[edgeId]},A.staff[k2].郡丞.actor);
          check(road.ok,'road request '+road.message);
          for(const ag of ledger.requests.find(r=>r.id===road.id).chain.slice())check(ledger.review(road.id,ag,true,ledger.actorFor(k2,ag)).ok,'road approval');
          check(ledger.roadDiscount(edge.a,edge.b)===0,'before completion');
          ledger.settle();check(ledger.roadDiscount(edge.a,edge.b)>0,'route discount after completion');
          check(ledger.lastSettlement.moneyResidual===0&&ledger.lastSettlement.grainResidual===0,'grant and construction balance');
          const after=ledger.saveState();ledger.settle();check(ledger.loadState(after)&&ledger.year===after.year,'save restore');
        }""")
        results=page.evaluate("""() => {
          const pristine=ledger.saveState(),results=[];
          for(const strategy of ['重农','经商','守边']){
            ledger.loadState(pristine);
            const chosen=strategy==='重农'?'county_farm':strategy==='经商'?'county_market':'county_drill';
            let completed=0;
            for(let t=0;t<30;t++){
              if(t<7)for(const k of ['直隶/1','益州/1','凉州/1']){
                const q=ledger.quote(k,chosen);
                if(q&&ledger.books[k].money>=q.cost&&!ledger.eligible(k,chosen,[])){
                  const req=ledger.request('build',k,{building:chosen},ledger.proposalActor('build',k,{building:chosen}));
                  if(req.ok){for(const ag of ledger.requests.find(r=>r.id===req.id).chain.slice())ledger.review(req.id,ag,true,ledger.actorFor(k,ag));}
                }
                ledger.setArmy(k,strategy==='守边'?2:1,A.staff[k].都尉.actor);
              }
              const r=ledger.settle();
              if(r.moneyResidual||r.grainResidual||Object.values(ledger.books).some(b=>b.money<0||b.grain<0))throw Error('30年守恒 '+strategy);
            }
            completed=ledger.orders.filter(o=>o.status==='已完成').length;
            results.push({strategy,year:ledger.year,wholeMoney:ledger.balanceTotal('money'),grain:ledger.balanceTotal('grain'),completed,readiness:['直隶/1','益州/1','凉州/1'].map(k=>ledger.books[k].readiness)});
          }
          ledger.loadState(pristine);
          return results;
        }""")
        print("30-year scenarios:",results)
        assert len({x['wholeMoney'] for x in results})>1
        assert not errors,errors
        b.close()
        print("V0.2 permissions, finances, projects and panels OK")
if __name__=="__main__": verify()
