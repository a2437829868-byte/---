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
          for(let i=144;i<sites.length;i++){
            showPost(i);
            check($('detail').textContent.includes(A.posts[sites[i][0]].name),sites[i][0]);
            $('controlPost').click();
            check(!shortest(143,i).length,'封锁 '+i);
            $('controlPost').click();
            check(shortest(143,i).length,'恢复 '+i);
          }
          openPanel(null);
          toggleGate(145);
          check($('itinerary').textContent.includes('绕行'),'大散关绕行');
          for(const i of [144,146,147])toggleGate(i);
          check($('itinerary').textContent.includes('无法抵达'),'四关封锁');
        }""")
        browser.close()
        assert not errors, errors
        print("Map geometry, routes, garrisons and closures OK")


if __name__ == "__main__":
    verify()
