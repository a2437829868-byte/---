"""V0.29 real Edge troop ledger UI; uses only isolated browser saves and actual ledger APIs.
Run after the core and UI are integrated in map.html. No injected fake production API.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
ROOT=Path(__file__).resolve().parents[1];QA=Path(tempfile.gettempdir())/'dynasty-army-v029';QA.mkdir(exist_ok=True)
def role(p,a,office):
    p.evaluate("""([a,office])=>{const seat=a==='帝国'?A.court.find(o=>o.office===office):A.provinces[a]?.[office]||A.staff[a]?.[office]||A.commanderies[a];if(!seat||!ledger.selectPlayerActor(seat.actor).ok)throw Error('role selection');roleHeader();roleArea(a,'military')}""",[a,office])
def open_fold(p,needle):
    f=p.locator(f'details[data-v273-fold*="{needle}"]').first
    if not f.evaluate('e=>e.open'):f.locator(':scope > summary').click()
    return f
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge')
    for w,h,touch in [(1440,900,False),(390,844,True)]:
        p=browser.new_page(viewport={'width':w,'height':h},has_touch=touch);errors=[];p.on('pageerror',lambda e:errors.append(e.stack));p.goto((ROOT/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
        assert p.evaluate('()=>typeof v029Ready==="function"&&v029Ready()'), 'V0.29 core and UI must be integrated first'
        role(p,'帝国','兵部尚书');desk=p.locator('.v029-desk');desk.wait_for()
        assert desk.locator('.v029-unit-wrap').count()>=1
        assert desk.locator('.v273-overview').count()==1
        assert desk.evaluate('e=>e.scrollWidth<=e.clientWidth+2')
        p.screenshot(path=str(QA/f'{w}-central.png'))
        unit=desk.locator('.v029-unit-wrap').first;assert unit.bounding_box()['height']<(130 if w>1000 else 230)
        if unit.locator('[data-v027-open]').count():unit.locator('[data-v027-open]').click();p.locator('#r27-flag-dialog').wait_for();p.locator('#r27-flag-dialog [data-r27-close]').first.click()
        desk.locator('[data-v029-mode="formation"]').click();form=p.locator('[data-v029-formation]');form.wait_for()
        assert form.locator('[data-v029-type]').count()==p.evaluate('()=>Object.keys(BATTLE_V029.types).length')
        form.locator('[name=name]').fill('测试卫');select=form.locator('[name=commander]');candidate=select.locator('option').nth(1).get_attribute('value');select.select_option(candidate)
        form.locator('[name=recruits]').fill('500');form.locator('[name=recruitArea]').select_option('直隶/1');form.locator('[data-v029-fill]').click();p.wait_for_timeout(160)
        assert form.locator('[data-v029-formation-quote]').inner_text()
        spec=p.evaluate("()=>v029Draft(document.querySelector('[data-v029-formation]'),'帝国')")
        assert spec['recruits']==500 and sum(spec['composition'].values())==500
        plan=p.evaluate("d=>ledger.armyFormationPlan('帝国',d,ledger.playerActor)",spec)
        assert form.locator('button[type=submit]').is_enabled()==bool(plan['ok'])
        p.screenshot(path=str(QA/f'{w}-formation.png'))
        if plan['ok']:
            # Actual clicking must file the ledger docket; no direct UI-side unit creation.
            before=p.evaluate('()=>ledger.requests.length');form.locator('button[type=submit]').click();assert p.evaluate('()=>ledger.requests.length')>before
            assert p.evaluate("()=>ledger.requests.some(x=>x.kind==='armyFormation')")
        p.close()
        p=browser.new_page(viewport={'width':w,'height':h},has_touch=touch);p.on('pageerror',lambda e:errors.append(e.stack));p.goto((ROOT/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
        p.evaluate("()=>{ledger.setAutonomy(false);const save=ledger.saveState();for(const a of ['帝国','豫州','豫州/1','豫州/2']){save.books[a].money+=1000000;save.books[a].grain+=1000000;save.current[a].money.opening=save.books[a].money;save.current[a].grain.opening=save.books[a].grain;}if(!ledger.loadState(save))throw Error('isolated treasury fixture rejected');}")
        role(p,'豫州','都督');desk=p.locator('.v029-desk');desk.wait_for();assert desk.locator('.v029-unit-wrap').count()
        p.screenshot(path=str(QA/f'{w}-province.png'))
        desk.locator('[data-v029-mode="formation"]').click();form=p.locator('[data-v029-formation]');form.wait_for()
        form.locator('[name=name]').fill('试编军');source=p.evaluate("()=>ledger.armyFormationSources('豫州').find(x=>x.troops>=2000&&(x.available??x.maxAvailable??x.troops)>=500)");assert source, 'state has no valid source'
        source_id=source.get('unit') or source.get('id');source_input=form.locator(f'[data-v029-source="{source_id}"]');source_input.locator('xpath=ancestor::details/summary').click() if not source_input.is_visible() else None;source_input.fill('500')
        candidate=form.locator('[name=commander] option').nth(1).get_attribute('value');form.locator('[name=commander]').select_option(candidate);form.locator('[data-v029-fill]').click();p.wait_for_timeout(150)
        spec=p.evaluate("()=>v029Draft(document.querySelector('[data-v029-formation]'),'豫州')");plan=p.evaluate("d=>ledger.armyFormationPlan('豫州',d,ledger.playerActor)",spec);assert plan['ok'],plan
        assert form.locator('button[type=submit]').is_enabled();p.screenshot(path=str(QA/f'{w}-detachment.png'));before=p.evaluate('()=>ledger.requests.length');form.locator('button[type=submit]').click();assert p.evaluate('()=>ledger.requests.length')>before
        assert p.evaluate("()=>ledger.requests.some(r=>r.kind==='armyFormation'&&r.area==='豫州')")
        p.close();p=browser.new_page(viewport={'width':w,'height':h},has_touch=touch);p.on('pageerror',lambda e:errors.append(e.stack));p.goto((ROOT/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
        role(p,'豫州/1','都尉');desk=p.locator('.v029-desk');desk.wait_for();assert desk.locator('.v273-unit').count()>=1
        p.screenshot(path=str(QA/f'{w}-county.png'))
        f=open_fold(p,'composition|');assert '现役编制' in f.inner_text();p.screenshot(path=str(QA/f'{w}-composition.png'))
        role(p,'豫州/1','郡丞');assert p.locator('.v029-desk').count()==0 and p.locator('[data-v029-formation],[data-v029-action]').count()==0
        p.evaluate('()=>openPanel(null)');assert p.locator('#atlas title,#atlas [title]').count()==0
        if not touch:p.locator('#atlas [data-cmd]').first.hover(force=True);p.wait_for_timeout(300);assert p.locator('#v021-detail-tooltip,#v023-person-preview').count()==0
        assert not errors,errors;p.close()
    browser.close()
print('V0.29 army UI actual Edge roster/formation/type plan/filing/role boundaries, map silent, 1440/390 PASS')
print(QA)
