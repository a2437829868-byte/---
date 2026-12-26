"""V0.25 building workbench: real Edge desktop/mobile, role boundary, tooltip and submission."""
from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
QA=Path(tempfile.gettempdir())/'dynasty-building-v025'
QA.mkdir(exist_ok=True)

def snapshot(page):
    return page.evaluate("""()=>[...document.querySelectorAll('#info,.v025-buildings,.v025-building-grid,.v025-building')].map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height,e.scrollHeight]})""")

def navigate(page,area,office=None):
    page.evaluate("""({area,office})=>{
      let s=office==='皇帝'?A.court.find(x=>x.office===office):
        office==='工部尚书'||office==='兵部尚书'?A.court.find(x=>x.office===office):
        office==='州别驾'||office==='都督'?A.provinces[area][office]:office?A.staff[area][office]:null;
      if(s){let r=ledger.selectPlayerActor(s.actor);if(!r.ok)throw Error(r.message);}
      roleArea(area,'build');
    }""", {'area':area,'office':office})

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge')
    for w,h,touch in [(1440,900,False),(390,844,True)]:
        page=browser.new_page(viewport={'width':w,'height':h},has_touch=touch)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto((ROOT/'ui/map.html').as_uri())
        page.wait_for_selector('.r10-profile')
        navigate(page,'帝国','皇帝')
        board=page.locator('.v025-buildings')
        assert board.count()==1, 'new compact building workbench missing'
        cards=board.locator('.v025-building')
        assert cards.count()>=6
        assert board.locator('button[data-v025-upgrade]').count()==0,'emperor cannot bypass ministers'
        assert board.locator('.building-icon-v025').count()==cards.count()
        assert cards.first.bounding_box()['height']<=110,'building card is too large'
        assert board.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),'building panel overflow'
        assert board.locator('.v025-group-heading').first.bounding_box()['height']<40,'group headings are oversized'
        assert board.locator('.v025-build-header').evaluate('e=>e.scrollHeight<=e.clientHeight+1'),'construction header clipped'
        if w>=1250:
            pair=board.locator('.v025-build-pair').first
            gs=pair.locator('.v025-building-group')
            assert gs.count()==2 and abs(gs.nth(0).bounding_box()['y']-gs.nth(1).bounding_box()['y'])<1
            assert board.locator('h3').filter(has_text='武备营造').first.bounding_box()['y']<h
        assert page.evaluate("""()=>[...document.querySelectorAll('.v025-building[data-v025-id]')].every(e=>buildingAvailable(BUILDING_BY[e.dataset.v025Id],'帝国'))""")
        target=cards.first.locator('[data-v025-building-detail]')
        target.scroll_into_view_if_needed();page.mouse.move(0,0);page.wait_for_timeout(200)
        base=snapshot(page)
        if touch: target.tap()
        else: target.hover()
        tooltip=page.locator('#v021-detail-tooltip')
        tooltip.wait_for()
        assert all(x in tooltip.inner_text() for x in ('当前','最高','下阶','维护','工期')),tooltip.inner_text()
        assert snapshot(page)==base, 'tooltip changes card geometry'
        assert tooltip.evaluate('e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1}')
        page.screenshot(path=str(QA/f'{w}-detail.png'))
        if touch:
            target.tap();assert tooltip.count()==0
        else:
            page.mouse.move(0,0);page.wait_for_timeout(220);assert tooltip.count()==0
            target.focus();tooltip.wait_for();assert snapshot(page)==base
            page.keyboard.press('Escape');assert tooltip.count()==0
        page.screenshot(path=str(QA/f'{w}-imperial.png'))
        navigate(page,'帝国','工部尚书')
        assert board.locator('[data-v025-id]').count()>0
        assert page.evaluate("""()=>[...document.querySelectorAll('.v025-building[data-v025-id]')].every(e=>BUILDING_BY[e.dataset.v025Id].category!=='军事')""")
        page.screenshot(path=str(QA/f'{w}-ministry.png'))
        route=board.locator('[data-v025-id="imperial_road"] [data-v025-route]')
        if route.count():
            btn=board.locator('[data-v025-upgrade="imperial_road"]')
            for choice in ('0','104'):
                route.select_option(choice)
                assert btn.is_disabled()==page.evaluate("node=>!!ledger.eligible('帝国','imperial_road',roadPlan('帝国','imperial_road',ledger.quote('帝国','imperial_road').level,node))",choice)
        button=board.locator('button[data-v025-upgrade]:enabled').first
        assert button.count()==1, 'ministry can propose construction'
        expected=button.get_attribute('data-v025-upgrade')
        assert page.evaluate("id=>!!ledger.quote('帝国',id)",expected)
        before=page.evaluate("()=>ledger.requests.length")
        button.click()
        assert page.evaluate("({id,before})=>ledger.requests.length>before&&ledger.requests.some(r=>r.kind==='build'&&r.area==='帝国'&&r.data.building===id)",{'id':expected,'before':before}), 'real proposal not submitted'
        assert board.locator(f'.v025-building[data-v025-id="{expected}"]').get_attribute('data-v025-state') in ('pending','working','awaiting')
        navigate(page,'帝国','兵部尚书')
        assert page.evaluate("""()=>[...document.querySelectorAll('.v025-building[data-v025-id]')].every(e=>BUILDING_BY[e.dataset.v025Id].category==='军事')""")
        navigate(page,'益州','州别驾')
        assert board.locator('.v025-building[data-v025-id="province_academy"]').count()==1
        assert board.locator('.v025-building[data-v025-id="province_armory"]').count()==0
        navigate(page,'益州/1','郡丞')
        assert board.locator('.v025-building[data-v025-id="specialty_dujiangyan"]').count()==1
        assert board.locator('.v025-building[data-v025-id="specialty_zhengguo"]').count()==0
        assert board.locator('button[data-v025-upgrade="specialty_dujiangyan"]').count()==1
        page.screenshot(path=str(QA/f'{w}-dujiangyan.png'))
        # Emperor may read county projects; regional specials only at exact eligible location.
        navigate(page,'帝国','皇帝')
        specials=page.evaluate("""()=>BUILDINGS.filter(b=>b.special).map(b=>({id:b.id,areas:['帝国',...W.provinces.map(p=>p.name),...Object.keys(CM)].filter(a=>buildingAvailable(b,a))}))""")
        assert len(specials)>=4 and all(x['areas'] for x in specials), specials
        for s in specials:
            area=s['areas'][0];navigate(page,area)
            assert page.locator(f'.v025-building[data-v025-id="{s["id"]}"]').count()==1, (s,area)
        navigate(page,'帝国')
        # Explicit built-level fixture in disposable browser context, no actual save path.
        target=page.evaluate("""()=>{const b=BUILDINGS.find(b=>b.scope==='帝国'&&b.enabled&&b.maxLevel>=12);ledger.buildings['帝国'][b.id]={level:b.maxLevel-1,condition:100,operating:1,edges:[]};roleArea('帝国','build');return {id:b.id,max:b.maxLevel};}""")
        c=page.locator(f'.v025-building[data-v025-id="{target["id"]}"]')
        assert c.locator('.v025-level').inner_text().replace(' ','')==f'{target["max"]-1}/{target["max"]}'
        assert page.evaluate('id=>ledger.quote("帝国",id).level',target['id'])==target['max']
        assert '第 '+str(target['max'])+' 阶' in c.locator('[data-v025-building-detail]').get_attribute('data-v021-tip')
        page.evaluate("""id=>{ledger.buildings['帝国'][id].level=BUILDING_BY[id].maxLevel;ledger.buildings['帝国'][id].condition=30;roleArea('帝国','build');}""",target['id'])
        assert c.locator('.v025-level').inner_text().replace(' ','')==f'{target["max"]}/{target["max"]}'
        assert '停运待修' in c.inner_text()
        assert c.get_attribute('data-v025-state')=='complete'
        page.evaluate('''()=>{ledger.buildings['帝国']['imperial_office']={level:4,condition:100,operating:1,edges:[]};roleArea('帝国','buffs');}''')
        office=page.locator('.v025-buff-source').filter(has_text='百官台省').first
        assert office.count()==1
        assert '俸粮开支' in office.get_attribute('data-v021-tip')
        assert '钱粮税效' in office.get_attribute('data-v021-tip')
        office.scroll_into_view_if_needed()
        if touch: office.tap()
        else: office.hover()
        tooltip.wait_for()
        assert '俸粮开支' in tooltip.inner_text()
        assert not errors,errors
        page.close()
    browser.close()
print('V0.25 real Edge compact construction, tooltip geometry/keyboard/touch, role restrictions, actual submission, regional eligibility and max-level display PASS')
print(QA)
