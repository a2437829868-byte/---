"""V0.27.1: every catalog building carries a structured card, plus actual Edge tooltip interactions."""
from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
QA=Path(tempfile.gettempdir())/'dynasty-building-v0271';QA.mkdir(exist_ok=True)
def show(p,a,tab='build'):
    p.evaluate("([a,t])=>roleArea(a,t)",[a,tab])
def tip_for(p,id,touch,w,shot=True):
    box=p.locator(f'[data-v025-id="{id}"]')
    if box.locator('xpath=ancestor::details[not(@open)]').count():box.locator('xpath=ancestor::details[not(@open)]/summary').click()
    detail=box.locator('[data-v025-building-detail]');detail.scroll_into_view_if_needed();p.mouse.move(0,0);p.wait_for_timeout(220)
    before=detail.bounding_box()
    if touch:detail.tap()
    else:detail.hover()
    tip=p.locator('#v021-detail-tooltip');tip.wait_for()
    assert tip.locator('.v027-rich-head .building-icon-v025').count()==1,id
    assert tip.locator('.v027-rich-badge').count()==1,id
    assert tip.evaluate("e=>{const r=e.getBoundingClientRect();return r.left>=14&&r.top>=14&&r.right<=innerWidth-13&&r.bottom<=innerHeight-13}"),id
    assert before==detail.bounding_box(),id
    assert tip.bounding_box()['height']<min(722,844-28),id
    text=tip.inner_text()
    assert '当前' in text and '最高' in text,id
    if shot:p.screenshot(path=str(QA/f'{w}-{id}.png'))
    p.keyboard.press('Escape');assert tip.count()==0
    return text
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge')
    for w,h,touch in [(1440,900,False),(390,844,True)]:
        p=browser.new_page(viewport={'width':w,'height':h},has_touch=touch);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto((ROOT/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
        if w==1440:
            result=p.evaluate("""()=>{
              const by=new Map(),bad=[];
              for(const b of BUILDINGS){
                const a=b.areas?.[0]||(b.scope==='帝国'?'帝国':b.scope==='州'?'豫州':'豫州/1');
                const html=r25BuildingCard(a,b,roleCurrent(),null,null,null);const root=document.createElement('div');root.innerHTML=html;
                const el=root.querySelector('[data-v025-building-detail]'),m=JSON.parse(el.dataset.v027Card||'null');
                if(!m||!(m.kind==='building'||m.kind==='wonder')||m.icon!==b.id||!m.badge.includes(String(b.maxLevel))||!m.sections.length)bad.push(b.id);
                by.set(b.id,m?.kind);
              }
              return {size:by.size,total:BUILDINGS.length,bad};
            }""")
            assert result['size']==result['total']>=70 and not result['bad'],result
        show(p,'帝国')
        for id in ['imperial_seeds','imperial_workshop','imperial_granary','imperial_camp','imperial_horses']:
            txt=tip_for(p,id,touch,w)
            if id=='imperial_horses':assert '尚未启用' in txt and '待军马库存' in txt
            else:assert all(x in txt for x in ('造价','工期','维护','下阶收益','非本职呈案权限')),(id,txt)
        show(p,'豫州')
        assert '肥力' in tip_for(p,'province_water',touch,w)
        show(p,'豫州/1')
        assert '仓容' in tip_for(p,'county_granary',touch,w)
        p.evaluate("()=>{ledger.buildings['帝国'].imperial_office={level:4,condition:100,operating:1,edges:[]};ledger.buildings['帝国'].imperial_seeds={level:10,condition:30,operating:1,edges:[]};roleArea('帝国','build');}")
        txt=tip_for(p,'imperial_seeds',touch,w,False);assert '停运' in txt and '耐久' in txt and '当前维护' in txt and '已达最高等级' in txt
        show(p,'帝国','buffs');source=p.locator('.v025-buff-source[data-v027-card]').filter(has_text='百官台省').first
        source.scroll_into_view_if_needed();p.mouse.move(0,0);p.wait_for_timeout(220)
        if touch:source.tap()
        else:source.hover()
        tip=p.locator('#v021-detail-tooltip');tip.wait_for();assert tip.locator('.v027-rich-head').count()==1
        assert '俸粮开支' in tip.inner_text();p.screenshot(path=str(QA/f'{w}-buff-source.png'))
        assert not errors,errors;p.close()
    browser.close()
print('V0.27.1 all catalogue cards + actual Edge desktop/touch ordinary/locked/military/warehouse/water/workshop and source PASS')
print(QA)
