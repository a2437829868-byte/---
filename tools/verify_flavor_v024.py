from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile

root=Path(__file__).resolve().parents[1]
qa=Path(tempfile.gettempdir())/'dynasty-flavor-v024';qa.mkdir(exist_ok=True)

with sync_playwright() as w:
    b=w.chromium.launch(channel='msedge')
    for width,height in [(1440,900),(390,844)]:
        p=b.new_page(viewport={'width':width,'height':height});errs=[]
        p.on('pageerror',lambda e:errs.append(str(e)))
        p.goto((root/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
        assert p.locator('#imperialGov').inner_text()=='皇宫'
        assert '皇宫与辖区' in p.locator('.r10-topnav').inner_text()
        p.evaluate("()=>roleArea('帝国','fiscal')")
        expected=p.evaluate("()=>ledger.fiscal('帝国').forecast.money.expense['皇帝署']")
        assert isinstance(expected,(int,float))
        body=p.locator('#detail')
        assert '皇宫 · 岁给' in body.inner_text()
        assert '中书省 · 岁给' in body.inner_text()
        assert '皇帝署' not in body.inner_text()
        p.locator('td',has_text='皇宫 · 岁给').first.scroll_into_view_if_needed()
        p.screenshot(path=str(qa/f'palace-{width}.png'))
        # No mutation to the underlying expense keys, current accounting values or archive.
        assert p.evaluate("()=>ledger.fiscal('帝国').forecast.money.expense['皇帝署']")==expected
        p.click('#officeRegistryButton')
        row=p.locator('.r14-office-row').filter(has=p.locator('h4',has_text='皇帝')).first
        assert '皇宫' in row.inner_text()
        assert '皇宫年拨' in row.locator('.r15-pay-cell').get_attribute('data-v021-tip')
        p.evaluate("()=>roleArea('豫州','fiscal')")
        assert '州牧府 · 岁给' in body.inner_text()
        assert '别驾厅 · 岁给' in body.inner_text()
        assert '都督府 · 岁给' in body.inner_text()
        assert '刺史台 · 岁给' in body.inner_text()
        p.evaluate("()=>roleArea('豫州/1','fiscal')")
        assert '太守府 · 岁给' in body.inner_text()
        assert '郡丞厅 · 岁给' in body.inner_text()
        assert '都尉府 · 岁给' in body.inner_text()
        p.locator('td',has_text='太守府 · 岁给').first.scroll_into_view_if_needed()
        p.screenshot(path=str(qa/f'county-{width}.png'))
        p.evaluate("()=>{ledger.selectPlayerActor(A.commanderies['豫州/1'].actor);refreshAfterStateChange();roleHome()}")
        assert p.locator('#imperialGov').inner_text()=='太守府'
        assert '太守府与辖区' in p.locator('.r10-topnav').inner_text()
        if width==1440:
            saved=p.evaluate("()=>{ledger.selectPlayerActor(A.court.find(o=>o.office==='皇帝').actor);ledger.settle();const z=ledger.saveState();return {z,raw:ledger.fiscal('帝国').last.money.expense['皇帝署经费']}}")
            assert isinstance(saved['raw'],(int,float)) and saved['raw']>0
            assert p.evaluate("(z)=>ledger.loadState(z)",saved['z'])
            assert p.evaluate("()=>ledger.fiscal('帝国').last.money.expense['皇帝署经费']")==saved['raw']
            p.evaluate("()=>roleArea('帝国','fiscal')")
            assert '皇宫 · 经费' in p.locator('#detail').text_content()
            assert '皇帝署经费' not in p.locator('#detail').text_content()
        assert not errs,errs
        p.close()
    b.close()
print("V0.24 Edge palace, fiscal original keys, court register, provincial/commandery venue, role header desktop/mobile PASS")
print(qa)
