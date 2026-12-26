"""Check the actual offline route planner with Chrome and Playwright."""
from pathlib import Path

from playwright.sync_api import sync_playwright


def verify():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome")
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.goto((Path(__file__).resolve().parents[1] / "ui/map.html").as_uri())
        page.locator("#btnRoads").click()
        page.evaluate("""() => {
          const check=(ok,msg)=>{if(!ok)throw Error(msg)};
          check(Object.keys(regions).length===13 && points.length===143,'政区数量');
          check(sites.length===162 && window.ROUTES.posts.length===8 && window.ROUTES.posts.every(p=>p[4]==='渡'),'仅十关八渡');
          check(![...$('posts').options].some(o=>o.textContent.includes('桥')),'不显示桥梁驻防');
          check(D.catalog.find(o=>o.name==='太守').grade==='正五品' && D.catalog.find(o=>o.name==='郡丞').grade==='从六品','品级目录');
          for(const {key,x,y} of points){
            check(provinces[key.split('/')[0]].isPointInFill(new DOMPoint(x,y)),key);
          }
          for(const [dest,via] of [
            ['蜀郡',['大散关','汉中郡','剑门关']],
            ['襄阳郡',['武关','南阳郡']],
            ['敦煌郡',['萧关','武威郡','张掖郡','酒泉郡']],
            ['陈留郡',['潼关']],['云中郡',['雁门关']],['井陉郡',['井陉关']]
          ]){
            const path=shortest(143,sites.findIndex(s=>s[0]===dest)).map(i=>sites[i][0]);
            check(path.filter(n=>via.includes(n)).join()===via.join(),dest+' '+path);
          }
          for(const p of W.provinces){
            const totals=ledger.total(p.name);
            check(totals.pop===p.population && totals.rows.length===p.commanderies,p.name);
            for(const r of totals.rows){
              check(Number.isFinite(r.cash+r.grain) && r.cash===r.revenue-r.expense,r.key);
              check(r.grain===r.food+r.farm-r.use,r.key);
            }
          }
          for(let i=144;i<sites.length;i++){
            showPost(i);
            check($('detail').textContent.includes(A.posts[sites[i][0]].name),sites[i][0]);
            $('controlPost').click();
            check(!shortest(143,i).length,'封锁 '+i);
            if(sites[i][4]==='渡'){
              check(['大河','大江'].includes(sites[i][3]),'非干流渡口');
              for(const n of ferryBanks(i))check(ledger.forecast(points[n].key).tradeLoss>0,'封渡钱税');
            }
            $('controlPost').click();
            check(shortest(143,i).length,'恢复 '+i);
          }
          openPanel(null);
          toggleGate(145);
          check($('itinerary').textContent.includes('绕行'),'大散关绕行');
          for(const i of [144,146,147])toggleGate(i);
          check($('itinerary').textContent.includes('无法抵达'),'四关封锁');
        }""")
        page.reload()
        page.locator('[data-open="directory"]').click()
        page.locator('[data-name="直隶"] button').first.click()
        page.locator('[data-roster] [data-local="直隶/1"][data-view="summary"]').click()
        assert '正五品' in page.locator('#detail').inner_text() and '从六品' in page.locator('#detail').inner_text()
        # Exercise actual county tab, tax proposal, province approval, imperial approval and common year.
        page.locator('.local-tabs [data-tab="ai"]').click()
        page.locator('.local-sub [data-tab="orders"]').click()
        page.evaluate('ledger.setAutonomy(false)')
        page.locator('[data-tax="2"]').click()
        assert page.evaluate("ledger.books['直隶/1'].tax===1")
        page.evaluate("ledger.advanceQuarter();showProvince('直隶','papers')")
        page.locator('[data-agency="州牧"][data-review]').click()
        page.evaluate("ledger.advanceQuarter();showEmpire('papers')")
        page.locator('[data-v05-group="ministries"]').click()
        page.locator('[data-agency="户部"][data-review]').click()
        assert page.evaluate("ledger.books['直隶/1'].tax===1")
        page.evaluate("showProvince('直隶','orders')")
        page.locator('#audit').select_option('州府')
        assert page.evaluate("ledger.provinceForecast('直隶').savings>0")
        page.locator('#audit').select_option('直隶/1')
        assert page.evaluate("ledger.forecast('直隶/1').relief>0")
        page.locator('#settle').click()
        page.locator('#settle').click()
        assert page.evaluate("ledger.plans.直隶.year===2 && ledger.plans.益州.year===2 && ledger.books['直隶/1'].tax===2")
        assert page.evaluate("ledger.lastSettlement.moneyResidual===0 && ledger.lastSettlement.grainResidual===0")
        browser.close()
        assert not errors, errors
        print("Map geometry, routes, garrisons and closures OK")


if __name__ == "__main__":
    verify()
