"""Real Edge tests for the fictional V0.29 army dossier and map-order interaction."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile

ROOT=Path(__file__).resolve().parents[1]
QA=Path(tempfile.gettempdir())/'dynasty-army-map-v029'
QA.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge')
    for width,height,touch in [(1440,900,False),(390,844,True)]:
        p=browser.new_page(viewport={'width':width,'height':height},has_touch=touch)
        errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto((ROOT/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
        # Independent headless test only; fund pre-existing fictional treasury.
        p.evaluate("""()=>{ledger.setAutonomy(false);const s=ledger.saveState();s.books['帝国'].money+=1000000;s.books['帝国'].grain+=1000000;s.current['帝国'].money.opening=s.books['帝国'].money;s.current['帝国'].grain.opening=s.books['帝国'].grain;if(!ledger.loadState(s))throw Error('test save');const emperor=A.court.find(x=>x.office==='皇帝').actor;if(!ledger.selectPlayerActor(emperor).ok)throw Error('test role');refreshAfterStateChange();openPanel(null)}""")
        flag=p.locator('#atlas [data-v027-unit="帝国"]').first
        flag.wait_for()
        if touch:flag.tap()
        else:flag.click()
        assert not p.locator('#r27-flag-dialog[open]').count(), 'map standard should open dossier, not raw flag editor'
        assert p.locator('#v029-army-record[open]').is_visible() and p.locator('#v029-army-record .v029-desk').count()
        assert p.evaluate('()=>typeof v029StartMapOrder==="function"')
        p.screenshot(path=str(QA/f'dossier-{width}.png'))
        if not touch:
            p.locator('#v029-army-record [data-v029-close]').first.click();flag.focus();p.keyboard.press('Enter');assert p.locator('#v029-army-record[open]').is_visible();assert not p.locator('#r27-flag-dialog[open]').count()
        # Direct map mode can be started from a visible emperor-only command.
        command=p.locator('#v029-army-record [data-v029-map-order="帝国"]').first
        if command.count():command.click()
        else:assert p.evaluate('()=>v029StartMapOrder("帝国")===true')
        bar=p.locator('#v029-army-map-order');bar.wait_for()
        assert p.locator('#info').is_hidden()
        assert bar.evaluate('e=>e.scrollWidth<=e.clientWidth+2')
        # Cancel command then re-open; cancellation cannot file an order.
        before_cancel=p.evaluate('()=>ledger.requests.length');p.keyboard.press('Escape');assert bar.is_hidden();assert p.evaluate('()=>ledger.requests.length')==before_cancel
        assert p.evaluate('()=>v029StartMapOrder("帝国")===true');bar.wait_for()
        p.screenshot(path=str(QA/f'selection-{width}.png'))
        # Ordinary drag/pan does not consume the order or reopen a drawer.
        if not touch:
            p.mouse.move(width//2,height//2);p.mouse.down();p.mouse.move(width//2+20,height//2+30,steps=4);p.mouse.up()
            assert bar.is_visible()
        # Real click a visible eligible county node, not a fabricated region.
        target=p.evaluate("""()=>{for(const e of document.querySelectorAll('#atlas [data-cmd]')){const r=e.getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2;if(x<0||y<0||x>=innerWidth||y>=innerHeight||document.elementFromPoint(x,y)!==e)continue;const dest=e.dataset.cmd,q=ledger.armyMarchPlan('帝国',dest,ledger.playerActor);if(q?.ok)return {dest,x,y};}return null}""")
        assert target, 'there must be a legitimate visible map destination'
        before=p.evaluate("()=>ledger.requests.filter(r=>r.kind==='armyMarch').length")
        if touch:p.touchscreen.tap(target['x'],target['y'])
        else:p.mouse.click(target['x'],target['y'])
        assert p.locator('#v029-army-map-order').is_hidden()
        assert p.evaluate("()=>ledger.requests.filter(r=>r.kind==='armyMarch').length")==before+1
        assert p.evaluate("d=>ledger.requests.some(r=>r.kind==='armyMarch'&&r.data.unit==='帝国'&&r.data.destination===d)",target['dest'])
        assert p.evaluate("d=>ledger.saveState().requests.some(r=>r.kind==='armyMarch'&&r.data.unit==='帝国'&&r.data.destination===d)",target['dest'])
        case=p.evaluate("()=>ledger.requests.filter(r=>r.kind==='armyMarch').at(-1)")
        assert case['status']=='待生效',case
        p.evaluate("()=>{ledger.advanceQuarter();refreshAfterStateChange()}")
        assert p.evaluate("()=>ledger.militaryInfo('帝国').location")==target['dest']
        # No unauthorized direct orders under provincial/local roles.
        p.evaluate("""()=>{const actor=A.staff['豫州/1'].郡丞.actor;if(!ledger.selectPlayerActor(actor).ok)throw Error('role change');roleHeader();openPanel(null);render()}""")
        assert p.evaluate('()=>v029StartMapOrder("帝国")===false')
        assert p.locator('#v029-army-map-order').is_hidden()
        assert not p.locator('#v021-detail-tooltip,#v023-person-preview').count()
        assert not errors,errors
        p.close()
    browser.close()
print('V0.29 real Edge army map dossier, emperor-only selection, map click and persisted order PASS')
