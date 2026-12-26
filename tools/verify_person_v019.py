from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge')
    for w,h,mobile in [(1440,900,False),(390,844,True)]:
        page=b.new_page(viewport={'width':w,'height':h},has_touch=mobile)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto((root/'ui/map.html').as_uri());page.wait_for_selector('#r18-development')
        profile=page.evaluate('ledger.developmentProfile(ledger.playerActor)')
        used=profile.get('slotsUsed',len(profile['traits']))
        assert used<=12 and profile.get('slotsMax',12)==12
        hero=page.locator('.r18-trait-chips')
        assert hero.locator('[data-r19-trait]').count()==used
        assert '12' in hero.inner_text()
        first=hero.locator('[data-r19-trait]').first
        if mobile:first.tap()
        else:first.hover()
        page.wait_for_selector('#r19-trait-tooltip')
        assert profile['traits'][0]['name'] in page.locator('#r19-trait-tooltip').inner_text()
        assert profile['traits'][0]['description'] in page.locator('#r19-trait-tooltip').inner_text()
        if profile['traits'][0].get('origin')=='history' and profile.get('historicalBasis'):
            basis=profile['historicalBasis']
            tip=page.locator('#r19-trait-tooltip')
            assert tip.locator('.r20-trait-basis').count()==1
            assert basis['note'] in tip.inner_text()
            assert basis['basis'] in tip.inner_text()
            if basis.get('source'):
                assert basis['source'] in tip.inner_text()
                assert tip.locator('a').count()==0
        else:
            assert page.locator('#r19-trait-tooltip .r20-trait-basis').count()==0
        assert page.evaluate("()=>{const r=document.querySelector('#r19-trait-tooltip').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight}")
        page.screenshot(path=str(root/'tools'/f'trait-v019-tooltip-{w}.png'))
        if mobile:page.locator('.r10-profile-text h2').tap()
        else:page.keyboard.press('Escape')
        assert page.locator('#r19-trait-tooltip').count()==0
        page.locator("[data-role-scroll='r18-development']").first.click()
        slots=page.locator('#r18-development .r19-trait-slots')
        assert slots.locator('[data-r19-trait]').count()==used
        assert slots.locator('.r19-empty-slot').count()==12-used
        assert slots.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2')
        assert page.locator('#r18-development .r18-trait-card').count()==0
        page.screenshot(path=str(root/'tools'/f'trait-v019-study-{w}.png'))
        if not mobile:
            slots.locator('[data-r19-trait]').first.focus()
            page.wait_for_selector('#r19-trait-tooltip')
            page.keyboard.press('Escape')
            assert page.locator('#r19-trait-tooltip').count()==0
        gid=page.evaluate("A.provinces['豫州'].州牧.actor")
        page.evaluate("(id)=>roleShowPerson(id)",gid)
        assert page.evaluate("id=>ledger.developmentProfile(id).path",gid)=='行政'
        assert '行政' in page.locator('#r18-development').inner_text()
        assert page.locator('form[data-r18-study]').count()==0
        assert page.evaluate("id=>Boolean(ledger.developmentProfile(id).reason)",gid)
        page.locator("[data-role-scroll='r18-development']").first.click()
        page.screenshot(path=str(root/'tools'/f'trait-v019-npc-{w}.png'))
        assert not errors,errors
        page.close()
    b.close()
print('V0.19 trait slot cap, compact icons, tooltips, keyboard and mobile taps passed')
