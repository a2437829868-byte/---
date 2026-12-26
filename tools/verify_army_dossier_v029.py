"""Real Edge map-army dossier, emperor-only persistent toggle, actual world grain supply, no map-hover."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
ROOT=Path(__file__).resolve().parents[1];QA=Path(tempfile.gettempdir())/'dynasty-army-v029';QA.mkdir(exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='msedge')
    for w,h in [(1440,900),(390,844)]:
        p=b.new_page(viewport={'width':w,'height':h},has_touch=w<400);errors=[];p.on('pageerror',lambda e:errors.append(e.stack));p.goto((ROOT/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
        assert p.evaluate("()=>v029Ready()&&typeof ledger.canSetMinistryMobilization==='function'&&typeof ledger.armySupplyPlan==='function'"), 'core supply & mobilization not yet integrated'
        p.evaluate("()=>openPanel(null)")
        flag=p.locator('#atlas [data-v027-unit="帝国"]');flag.click(force=True)
        d=p.locator('#v029-army-record');d.wait_for();assert p.locator('#r27-flag-dialog').count()==0
        assert d.locator('#v029-record-title').inner_text()=='长安羽林卫'
        toggle=d.locator('[data-v029-mobilization]');assert toggle.count()==1
        old=p.evaluate("()=>ledger.militaryInfo('帝国').ministryMobilizationAllowed");toggle.click();d.wait_for();assert p.evaluate("()=>ledger.militaryInfo('帝国').ministryMobilizationAllowed") is (not old)
        assert p.evaluate("()=>{const s=ledger.saveState();return s.military.units['帝国'].ministryMobilizationAllowed}") is (not old)
        p.screenshot(path=str(QA/f'{w}-dossier-emperor.png'));d.locator('[data-v029-close]').first.click()
        # A separate disposable browser fixture has lawful warehouse stock and an empty cargo hold.
        p.evaluate("()=>{const save=ledger.saveState();save.military.units['帝国'].grainCargo=0;const a=save.military.units['帝国'].location;const home=save.books[a]?a:'直隶/1';save.books[home].grain+=50000;save.current[home].grain.opening=save.books[home].grain;if(!ledger.loadState(save))throw Error('cargo fixture');roleHeader();openPanel(null)}")
        assert p.evaluate("()=>v029OpenArmy('帝国')");d.wait_for()
        fold=d.locator('details[data-v273-fold*="supply|"]').first;fold.locator(':scope > summary').click();form=d.locator('[data-v029-action="supply"]');assert form.count()==1 and form.is_visible()
        plan=p.evaluate("()=>ledger.armySupplyPlan('帝国',100,ledger.playerActor)");assert plan['ok'],plan
        form.locator('input[name=amount]').fill('100');assert form.locator('button[type=submit]').is_enabled()
        cargo=p.evaluate("()=>ledger.militaryInfo('帝国').grainCargo");source=plan.get('source') or plan.get('area');before=p.evaluate("a=>ledger.books[a]?.grain",source) if source else None
        form.locator('button[type=submit]').click();d.wait_for();assert p.evaluate("()=>ledger.militaryInfo('帝国').grainCargo")==cargo+100
        if before is not None:assert p.evaluate("a=>ledger.books[a].grain",source)==before-100
        p.screenshot(path=str(QA/f'{w}-dossier-supply.png'))
        d.locator('[data-v027-open]').first.click();p.locator('#r27-flag-dialog').wait_for();p.locator('#r27-flag-dialog [data-r27-close]').first.click();d.locator('[data-v029-close]').first.click()
        p.close();p=b.new_page(viewport={'width':w,'height':h},has_touch=w<400);p.on('pageerror',lambda e:errors.append(e.stack));p.goto((ROOT/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
        p.evaluate("()=>{ledger.selectPlayerActor(A.court.find(o=>o.office==='兵部尚书').actor);roleHeader();openPanel(null)}");assert p.evaluate("()=>v029OpenArmy('帝国')");assert p.locator('#v029-army-record [data-v029-mobilization]').count()==0;p.locator('#v029-army-record [data-v029-close]').first.click()
        p.evaluate("()=>{ledger.selectPlayerActor(A.staff['豫州/1'].郡丞.actor);roleHeader();openPanel(null)}");assert not p.evaluate("()=>v029OpenArmy('帝国')")
        assert p.locator('#atlas title,#atlas [title]').count()==0
        if w>=1000:p.locator('#atlas [data-cmd]').first.hover(force=True);p.wait_for_timeout(300);assert p.locator('#v021-detail-tooltip,#v023-person-preview').count()==0
        assert not errors,errors;p.close()
    b.close()
print('V0.29 map dossier, toggle persistence, exact supply ledger, emperor-only rights, flag explicit, desktop/mobile PASS')
print(QA)
