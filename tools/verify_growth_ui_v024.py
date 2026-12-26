from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile

root=Path(__file__).resolve().parents[1]
qa=Path(tempfile.gettempdir())/'dynasty-growth-ui-v024';qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge')
    for width,height,touch in [(1440,900,False),(390,844,True)]:
        page=browser.new_page(viewport={'width':width,'height':height},has_touch=touch)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto((root/'ui/map.html').as_uri());page.wait_for_selector('.r10-profile')
        fixture=page.evaluate("""()=>{const id=A.court.find(o=>o.office==='中书令').actor,p=BY[id];
        p.stats={军事:127,行政:156,野心:118,廉洁:133,悟性:182,外交:145};
        const mods=ledger.developmentProfile(id).modifiers||{},keys={军事:'military',行政:'administration',廉洁:'integrity',外交:'diplomacy'};
        return {id,base:p.stats,actual:Object.fromEntries(Object.entries(p.stats).map(([k,v])=>[k,Math.max(0,v+(mods[keys[k]]||0))]))}}""")
        aid=fixture['id'];actual=fixture['actual']
        page.evaluate("id=>roleShowPerson(id)",aid)
        assert page.locator('.r10-six .r10-stat b').all_inner_texts()==[str(v) for v in actual.values()],(width,actual,page.locator('.r10-six .r10-stat b').all_inner_texts())
        assert '无上限' in page.locator('.r17-section-heading').first.inner_text()
        assert page.locator('.r10-six .r10-stat.r24-stat-over').count()==6
        assert page.locator('.r10-six .r10-stat em').evaluate_all('(a)=>a.every(e=>e.style.width==="100%")')
        field=page.locator('.r10-six .r10-stat').first
        field.scroll_into_view_if_needed();page.wait_for_timeout(150)
        if touch:field.tap()
        else:field.hover()
        tip=page.locator('#v021-detail-tooltip');tip.wait_for()
        assert '基础值：127' in tip.inner_text() and str(actual['军事']) in tip.inner_text()
        assert '0–100范围' not in tip.inner_text()
        page.screenshot(path=str(qa/f'profile-{width}.png'))
        page.keyboard.press('Escape')
        page.click('#masthead [data-open="roster"]')
        page.fill('#q',aid)
        card=page.locator('.r23-person-card[data-person="'+aid+'"]')
        assert card.count()==1
        if not touch:
            card.hover();tip=page.locator('#v023-person-preview');tip.wait_for(timeout=3500)
            assert tip.locator('.v023-preview-stat b').all_inner_texts()==[str(v) for v in actual.values()]
            assert tip.locator('.v023-preview-stat.r24-stat-over').count()==6
            assert tip.locator('.v023-preview-bar').evaluate_all('(a)=>a.every(e=>e.style.getPropertyValue("--v023-progress")==="100%")')
            page.screenshot(path=str(qa/f'preview-{width}.png'))
        card.click()
        assert page.locator('.r10-six .r10-stat b').all_inner_texts()==[str(v) for v in actual.values()]
        assert page.evaluate("""id=>{const s=ledger.saveState();return ledger.loadState(s)&&Object.values(BY[id].stats).every(v=>v>100)}""",aid)
        page.evaluate("id=>roleShowPerson(id)",aid)
        assert page.locator('.r10-six .r10-stat b').all_inner_texts()==[str(v) for v in actual.values()]
        # Actual local fiscal and military screens: high input, bounded outcome.
        derived=page.evaluate('''()=>{const a='豫州/1',o=A.staff[a].都尉.actor,c=A.commanderies[a].actor,clerk=A.staff[a].郡丞.actor;
          BY[o].stats.军事=181;BY[o].stats.廉洁=176;BY[c].stats.行政=201;BY[clerk].stats.行政=155;
          const m=ledger.militaryInfo(a),admin=ledger.administration(a),land=ledger.land(a),eff=PEOPLE_V04.effectiveStats(BY[o]);
          return {m:m.militaryQuality,inc:eff.廉洁,pay:m.fullPayRate,chief:admin.chief,admin:admin.value,growth:land.growthCivilQuality,growthRate:land.growthRate}}''')
        assert derived['m']>100 and derived['inc']>100 and derived['pay']==100
        assert derived['chief']>100 and derived['admin']==100 and derived['growth']>100 and derived['growthRate']<=0.02
        page.evaluate("()=>roleArea('豫州/1','military')")
        pay=page.locator('[data-v021-tip-title="满饷率 · 军事主官"]').first
        assert pay.count()==1
        desc=pay.get_attribute('data-v021-tip')
        assert '有效军事：'+str(derived['m']) in desc and '有效廉洁：'+str(derived['inc']) in desc and '取整结果：100%' in desc
        assert '0–100%' in desc
        page.evaluate("()=>roleArea('豫州/1','fiscal')")
        admin=page.locator('[data-v021-tip-title="行政效率"]').first
        desc=admin.get_attribute('data-v021-tip')
        assert str(derived['chief'])+' × 50%' in desc and '基础行政效率（取整，0–100%）：100%' in desc
        assert not errors,errors
        page.close()
    browser.close()
print('V0.24 Edge high-stat profile, hover, bounded bars, touch direct roster entry and save roundtrip PASS')
print(qa)
