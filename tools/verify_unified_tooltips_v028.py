"""Actual Edge: common visual surface for all tooltip domains, no data loss or map popups."""
from pathlib import Path
import tempfile,re
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];QA=Path(tempfile.gettempdir())/'dynasty-tooltips-v028';QA.mkdir(exist_ok=True)
def show(p,target,w,touch,label,expected=None):
    target.scroll_into_view_if_needed();p.mouse.move(0,0);p.wait_for_timeout(170)
    if touch:
        # Actions navigate on tap; keyboard focus remains the non-mutating preview path.
        if target.evaluate("e=>e.matches('button')&&Object.keys(e.dataset).some(k=>!k.startsWith('v021Tip'))"):target.focus()
        else:target.tap()
    else:target.hover()
    tip=p.locator('#v021-detail-tooltip');tip.wait_for();assert 'v027-rich-tooltip' in tip.get_attribute('class'),label
    assert tip.locator('.v027-rich-head').count()==1,label
    assert tip.evaluate("e=>{const r=e.getBoundingClientRect();return r.left>=14&&r.top>=14&&r.right<=innerWidth-13&&r.bottom<=innerHeight-13}"),label
    txt=tip.inner_text();raw=target.get_attribute('data-v021-tip');
    if 'v028-detail-tooltip' in tip.get_attribute('class'):
        for line in raw.splitlines():
            # Rich layout may introduce line breaks but must not remove any characters.
            if line.strip():assert re.sub(r'\s','',line) in re.sub(r'\s','',txt),(label,line,txt)
    if expected:assert all(x in txt for x in expected),(label,txt)
    p.screenshot(path=str(QA/f'{w}-{label}.png'));p.keyboard.press('Escape');assert tip.count()==0
    return txt
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge')
    for w,h,touch in [(1440,900,False),(390,844,True)]:
        p=browser.new_page(viewport={'width':w,'height':h},has_touch=touch);errors=[];p.on('pageerror',lambda e:errors.append(e.stack));p.goto((ROOT/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
        for selector,label,expected in [('.r10-six [data-v021-tip]','ability',['基础值','有效值']),('.r17-power-chip','power',['从官年资','合计']),('.r16-private-chip','vault',['金库']),('#topAdvance','native-action',['推进一季度'])]:
            show(p,p.locator(selector).first,w,touch,label,expected)
        p.locator('[data-role-scroll="r11-career"]').first.click();show(p,p.locator('[data-v021-tip-title="个人预估岁俸"]').first,w,touch,'salary',['合计','职俸'])
        p.evaluate('()=>roleHome()');trait=p.locator('.r19-compact-slots .r19-trait-tile').first;trait.scroll_into_view_if_needed()
        if touch:trait.tap()
        else:trait.hover()
        tr=p.locator('#r19-trait-tooltip');tr.wait_for();assert tr.locator('header b').count()==1;p.screenshot(path=str(QA/f'{w}-trait.png'));p.keyboard.press('Escape')
        p.click('#officeRegistryButton');pay=p.locator('.r15-pay-cell[data-v021-tip]').first;show(p,pay,w,touch,'office',['俸'])
        p.evaluate("()=>roleShowPerson('P0532')");gear=p.locator('#r27-person-equipment [data-r27-slot]').filter(has_text='青龙偃月刀').first;show(p,gear,w,touch,'equipment',['品质'])
        p.evaluate("()=>roleArea('帝国','military')");show(p,p.locator('[data-v021-tip-title="实战战斗力"]').first,w,touch,'military',['操练系数','兵员'])
        p.evaluate("()=>roleArea('帝国','fiscal')");show(p,p.locator('[data-v021-tip-title="行政效率"]').first,w,touch,'fiscal-admin',['主官素质','有效行政效率'])
        # Exact user case: administrative efficiency on the real central, state, and county overview.
        for area,label,title in [('帝国','central-admin','中央行政效率'),('直隶','state-admin','州府行政效率'),('直隶/1','county-admin','行政效率')]:
            p.evaluate("a=>roleArea(a,'summary')",area)
            target=p.locator(f'[data-v021-tip-title="{title}"]').first
            model=p.evaluate("a=>{const x=ledger.administration(a);return {chief:x.chief,finance:x.finance,military:x.military,value:x.value,detail:v22AdminDetail(x)}}",area)
            assert target.get_attribute('data-v021-tip')==model['detail']
            target.scroll_into_view_if_needed();p.mouse.move(0,0);p.wait_for_timeout(150)
            if touch:target.tap()
            else:target.hover()
            t=p.locator('#v021-detail-tooltip');t.wait_for();assert t.locator('.v028-hero').inner_text().endswith(str(model['value'])+'%')
            rows=t.locator('.v028-three .v028-detail-cell');assert rows.count()==3
            for i,(k,weight) in enumerate([('chief','50%'),('finance','25%'),('military','25%')]):
                actual=rows.nth(i).inner_text();expected=model['detail'].splitlines()[i];assert re.sub(r'\s','',expected)==re.sub(r'\s','',actual),(area,expected,actual)
                assert str(model[k]) in actual and weight in actual
            assert '有效营造等加成' in t.inner_text() and '基础行政效率' in t.inner_text()
            p.screenshot(path=str(QA/f'{w}-{label}.png'));p.keyboard.press('Escape')
        p.evaluate("()=>roleArea('帝国','summary')")
        target=p.locator('[data-v021-tip-title*="岁计构成"]').first;show(p,target,w,touch,'budget',['收入明细','支出明细','预计净额'])
        p.evaluate("()=>roleArea('豫州/1','land')");show(p,p.locator('[data-v021-tip-title="全年总产估计"]').first,w,touch,'land',['有效肥力','单位产量'])
        show(p,p.locator('[data-v021-tip-title="人口年增长率"]').first,w,touch,'population',['现有人口','预计新增'])
        p.evaluate("()=>roleArea('帝国','build')");show(p,p.locator('[data-v025-id="imperial_seeds"] [data-v025-building-detail]'),w,touch,'building',['最高','维护'])
        p.evaluate("()=>roleArea('帝国','summary')");region=p.locator('[data-empire-province] .r27-region-jump').first;show(p,region,w,touch,'province',['辖郡人口','钱库实存'])
        p.evaluate("()=>openPanel(null)");assert p.locator('#atlas title,#atlas [title]').count()==0
        if not touch:
            p.locator('#atlas [data-cmd]').first.hover(force=True);p.wait_for_timeout(350);assert p.locator('#v021-detail-tooltip,#v023-person-preview,#r19-trait-tooltip').count()==0
        assert not errors,errors;p.close()
    browser.close()
print('Unified tooltips: six dimensions/power/vault/office/salary/trait/equipment/army/fiscal/land/population/building/province/native, desktop+touch PASS')
print(QA)
