from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='msedge')
    p=b.new_page(viewport={'width':1440,'height':900});errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto((root/'ui/map.html').as_uri());p.wait_for_selector('#r11-career')
    assert p.evaluate("roleCurrent().office==='皇帝'")
    g=p.evaluate("A.provinces['豫州'].州牧.actor")
    before=p.evaluate("id=>ledger.career.power(id)",g)
    p.locator('[data-role-career]').first.click()
    form=p.locator('form[data-r11-form="noble"]')
    form.wait_for()
    assert '王爵' in form.locator('select[name=level] option[value="6"]').inner_text()
    assert '8,000' in form.locator('select[name=level] option[value="6"]').inner_text()
    assert '+200' in form.locator('select[name=level] option[value="6"]').inner_text()
    form.locator('select[name=candidate]').select_option(g)
    form.locator('select[name=level]').select_option('6')
    form.locator('button[type=submit]').click()
    assert p.evaluate("id=>BY[id].nobleLevel===6",g)
    assert p.evaluate("id=>ledger.career.power(id)",g)-before==200
    assert p.evaluate("id=>ledger.officialStyle(id).noble==='王爵' && ledger.compensation(id).lines.some(r=>r.kind==='noble'&&r.nobleName==='王爵'&&r.annual===8000&&r.payer==='豫州')",g)
    p.evaluate("id=>roleShowPerson(id)",g)
    assert '王爵' in p.locator('#r11-career').inner_text()
    pay=p.locator('#r11-career [data-v021-tip-title="个人预估岁俸"]')
    assert pay.count() and '王爵' in pay.get_attribute('data-v021-tip') and '8,000' in pay.get_attribute('data-v021-tip')
    assert p.evaluate("()=>{const d=ledger.saveState();return ledger.loadState(d)}")
    assert p.evaluate("id=>ledger.career.profile(id).titleBonus===200&&BY[id].nobleLevel===6",g)
    p.click('#playerButton');p.click(f'[data-role-choose="{g}"]')
    p.locator('[data-role-career]').first.click()
    assert p.locator('form[data-r11-form="noble"]').count()==0
    assert not errors,errors
    b.close()
print('V0.23 Edge real imperial 王爵 grant, exact prestige, actual salary breakdown, saved roundtrip, local role permission PASS')
