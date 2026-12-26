"""Smoke test the browser build. Run with Playwright and Chromium (or CHROMIUM_PATH)."""
import json
import os
import shlex
from pathlib import Path

from playwright.sync_api import sync_playwright


def verify():
    root = Path(__file__).resolve().parents[1]
    html = Path(os.getenv("GAME_HTML", root / "ui/map.html")).resolve()
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                               args=shlex.split(os.getenv("CHROMIUM_ARGS", "")))
        page = b.new_page(viewport={"width": 1440, "height": 900})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(6000)
        page.goto(html.as_uri(), timeout=45000)
        run, click = page.evaluate, page.click
        assert not errors, errors
        run("""() => {
          ledger.setAutonomy(false);
          window.begin=ledger.saveState();
          window.resetTest=()=>{if(!ledger.loadState(begin))throw Error('reload failed')};
        }""")
        assert run("A.court.length===10&&A.unassigned.length===25")
        if os.getenv("LEGACY_SAVE"):
            old = json.loads(Path(os.environ["LEGACY_SAVE"]).read_text(encoding="utf8"))
            assert len(old["seats"]["court"]) == 22
            assert run("""s => ledger.loadState(s)&&ledger.quarter===s.quarter&&
               A.court.length===10&&A.unassigned.length===25&&
               s.seats.court.every(o=>A.court.some(x=>x.actor===o.actor)||
                  A.unassigned.includes(o.actor)&&!BY[o.actor].office)&&
               ledger.loadState(ledger.saveState())""", old)
            run("resetTest()")
            print("V0.6 save migrated, including 12 deputies")

        click("#imperialGov")
        click('.gov-tabs [data-tab="fiscal"]')
        assert "御批线 10%" in page.inner_text(".v08-grid")
        assert "季度调剂" in page.inner_text(".gov-content")
        click('.gov-tabs [data-tab="orders"]')
        assert "户部 15%" in page.inner_text(".v08-grid")
        assert "工部 12%" in page.inner_text(".v08-grid")
        page.select_option("[data-v07-tax]", "1")
        click("[data-v07-cap]")
        click("[data-v07-rite]")
        ids = run("ledger.requests.filter(r=>['taxCap','rite'].includes(r.kind)).map(r=>r.id)")
        assert len(ids) == 2, ids
        click("#settle")
        click("[data-v07-desk=ministries]")
        for num in ids:
            click(f'[data-review="{num}"][data-agency="中书令"]')
        assert run("""ledger.taxCap===1&&ledger.requests.some(r=>r.kind==='rite'&&r.status==='已完成')""")
        print("Council and ministry routing OK")

        run("""() => {
          resetTest();
          const s=ledger.saveState();
          for(const res of ['money','grain']){
            s.current['帝国'][res].opening+=2000000;
            s.books['帝国'][res]+=2000000;
          }
          if(!ledger.loadState(s))throw Error('funds');
          showEmpire('military');
        }""")
        run("showPost(sites.findIndex(x=>x[0]==='潼关'))")
        click("#raisePost")
        assert page.input_value("[data-v07-base]") == "潼关"
        click("[data-v07-mode=roster]")
        click("[data-v07-mode=recruit]")
        page.select_option("[data-v07-base]", "直隶")
        page.fill("[data-v07-size]", "499")
        assert page.is_disabled("[data-v07-raise]")
        page.fill("[data-v07-size]", "1000")
        click("[data-v07-raise]")
        assert run("ledger.mobileArmies().length===2")
        assert page.is_enabled("[data-v03-move]"), page.inner_text("[data-v07-route]")
        dest = page.input_value("[data-v03-destination]")
        assert dest.startswith("直隶/") and dest != run("ledger.plans['直隶'].keys[0]")
        click("[data-v03-move]")
        assert run("""() => {
          const s=ledger.saveState(), k=v07View.army;
          if(!s.military.units[k].pending||!ledger.loadState(s))return false;
          const r=ledger.settle(), u=ledger.mobileArmies().find(x=>x.area===k);
          return !r.moneyResidual&&!r.grainResidual&&u.hasSettlement&&u.expectedPay===17350&&
            ledger.saveState().military.units['直隶'].troops===begin.military.units['直隶'].troops;
        }""")
        assert run("ledger.mobileArmies().find(x=>x.area===v07View.army).location") == dest
        print("Recruitment, payroll, garrison, save and winter march OK")

        run("""() => {
          resetTest();
          const P='直隶';
          window.adviser=A.court.find(x=>x.office==='侍中').actor;
          Object.assign(BY[adviser].stats,{廉洁:99,悟性:99});
          ledger.books[P].risk=60;
          const x=ledger.requestAid(P,'money',ledger.threshold('户部','money'),'军饷',
                    ledger.proposalActor('aid',P,{}),'military');
          if(!x.ok)throw Error(x.message);
          window.petition=ledger.requests.find(r=>r.id===x.id);
          ledger.advanceQuarter();
          for(const office of ['兵部','户部','中书令','尚书令']){
            const r=ledger.review(x.id,office,true,ledger.actorFor(P,office));
            if(!r.ok)throw Error(office+r.message);
          }
          ledger.advanceQuarter();
          openEmperorDesk();
        }""")
        open_review = '[data-v05-review-open="%s"]' % run("petition.id")
        click(open_review)
        assert "封驳" in page.inner_text(".v05-veto-warning")
        page.keyboard.press("Escape")
        page.wait_for_selector("dialog.v05-imperial-modal", state="detached")
        assert run("!petition.vetoes&&petition.status==='待审核'")
        click(open_review)
        click("[data-v05-review-approve]")
        assert run("petition.vetoes===1&&petition.status==='待审核'")
        before = run("ledger.relationships.courtLoyalty(adviser)")
        page.set_viewport_size({"width": 390, "height": 844})
        click(open_review)
        assert "各减 3" in page.inner_text(".v05-veto-warning")
        assert run("""() => {
          const d=document.querySelector('dialog[open]'), box=d.getBoundingClientRect();
          return box.left>=0&&box.right<=innerWidth&&box.bottom<=innerHeight&&d.scrollWidth<=d.clientWidth+1;
        }""")
        click("[data-v05-review-approve]")
        assert run("ledger.relationships.courtLoyalty(adviser)") == before - 3
        assert run("petition.status!=='待审核'&&petition.reviews.filter(x=>x.agency==='门下省').length===1")
        print("Veto, cancel, override and mobile dialog OK")

        run("""() => {
          resetTest();
          const s=ledger.saveState(),P='直隶',who=A.provinces[P].州牧;
          s.aiState.memoranda=Array.from({length:23},(_,i)=>({
           id:'M'+(i+1),status:'new',actor:who.actor,name:who.name,area:P,tick:0,
           detail:'军粮告急 '+i,suggest:{kind:'aid',area:P,data:{amount:500,resource:'grain',purpose:'赈济'}}
          }));
          if(!ledger.loadState(s))throw Error('memos');
          showEmpire('ai');
        }""")
        for _ in range(4):
            click("[data-memo-page] >> text=下一页")
        click('[data-v04-memo-dismiss="M23"]')
        click('[data-v04-memo-convert="M22"]')
        assert run("""ledger.requests.some(x=>x.source==='奏议转呈')&&
                     !ledger.convertMemoranda('M22').ok&&pendingMemos('帝国').length===21""")
        run("showCommandery('直隶/1')")
        assert not run("!!govNotice")
        assert run("document.querySelector('.gov').scrollWidth<=innerWidth")
        run("showProvince('直隶','fiscal')")
        assert "其中待州审" in page.inner_text(".v08-grid")
        assert "到账待转辖郡" in page.inner_text(".v08-grid")
        assert run("document.querySelector('.gov-content').scrollWidth<=innerWidth")
        for area in ['帝国','直隶','直隶/1']:
            run("a=>renderGov(a,'summary')",area)
            click('.gov-tabs [data-tab="buffs"]')
            assert page.locator('.v09-buffs article').count()==['帝国','直隶','直隶/1'].index(area)+1
            assert run("document.querySelector('.gov-content').scrollWidth<=innerWidth")
            page.locator('[data-v09-build]').last.click()
            assert page.locator('[data-build$="_academy"]').count()==1
        run("renderGov('直隶','fiscal')")
        click('[data-v06-finance-view="aid"]')
        page.fill('[data-v06-aid-amount]',str(run("ledger.threshold('户部','money')")))
        for cat,office in [('works','工部'),('military','兵部'),('relief','户部')]:
            page.select_option('[data-v09-category]',cat)
            path=page.inner_text('[data-v06-aid-preview]')
            assert office in path and ('皇帝' in path)==(cat!='relief'), path
        print("Mobile bonus tabs, construction and aid routing OK")
        assert not errors, errors
        b.close()
        print("Memorial pagination, conversion and local desk OK")


if __name__ == "__main__":
    verify()
