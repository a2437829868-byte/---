"""V0.26 wonder discovery: real Edge, readable scope, exact links and autonomy."""
from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
QA=Path(tempfile.gettempdir())/'dynasty-wonder-v026'
QA.mkdir(exist_ok=True)

def navigate(page,area,office='皇帝',tab='summary'):
    page.evaluate("""({area,office,tab})=>{
      let s=office==='皇帝'||office==='工部尚书'||office==='兵部尚书'?A.court.find(x=>x.office===office):
        office==='州牧'||office==='州别驾'||office==='都督'?A.provinces[area][office]:
        office==='太守'?A.commanderies[area]:A.staff[area][office];
      const r=ledger.selectPlayerActor(s.actor);if(!r.ok)throw Error(r.message);
      roleNotice=govNotice='';roleHeader();roleArea(area,tab);
    }""",{'area':area,'office':office,'tab':tab})

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge')
    for w,h,touch in [(1440,900,False),(390,844,True)]:
        page=browser.new_page(viewport={'width':w,'height':h},has_touch=touch)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto((ROOT/'ui/map.html').as_uri());page.wait_for_selector('.r10-profile')
        navigate(page,'益州')
        overview=page.locator('[data-r26-wonder-overview]')
        assert overview.count()==1,'province overview lacks wonder discovery'
        assert overview.locator('[data-r26-wonder-id="specialty_dujiangyan"]').count()==1
        item=overview.locator('[data-r26-wonder-id="specialty_dujiangyan"]')
        page.screenshot(path=str(QA/f'{w}-province.png'))
        item.locator('button[data-r26-wonder-jump]').click()
        card=page.locator('.v025-building[data-v025-id="specialty_dujiangyan"]')
        card.wait_for();assert card.count()==1
        target=card.locator('[data-v025-building-detail]')
        target.scroll_into_view_if_needed()
        body=target.get_attribute('data-v021-tip')
        assert all(x in body for x in ('落址','受益范围','营造经费','岁修','下阶','辖域')),body
        page.mouse.move(0,0);page.wait_for_timeout(200)
        target.evaluate("e=>V021DetailTooltip.show(e)")
        assert target.evaluate("e=>{const a=e.getBoundingClientRect(),b=document.getElementById('v021-detail-tooltip').getBoundingClientRect();return a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top}"),'long tooltip overlaps its own hover target'
        page.evaluate('()=>V021DetailTooltip.hide()')
        if touch:target.tap()
        else:target.hover()
        tip=page.locator('#v021-detail-tooltip');tip.wait_for()
        assert tip.evaluate('e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1}')
        page.screenshot(path=str(QA/f'{w}-dujiangyan.png'))
        if tip.evaluate('e=>e.scrollHeight>e.clientHeight+2'):
            if not touch:
                target.focus();page.keyboard.press('PageDown');assert tip.evaluate('e=>e.scrollTop')>0
            else:
                tip.evaluate('e=>e.scrollTop=e.scrollHeight');assert tip.evaluate('e=>e.scrollTop')>0
        page.evaluate('()=>V021DetailTooltip.hide()')
        # At first phase only host and first-stage neighboring counties may be active.
        page.evaluate("""()=>{ledger.buildings['益州/1'].specialty_dujiangyan={level:1,condition:100,operating:1,edges:[]};roleArea('益州/1','build');}""")
        phase=page.locator('[data-v025-id="specialty_dujiangyan"] [data-v025-building-detail]').get_attribute('data-v021-tip')
        assert '第 3 期起' in phase and '50%' in phase and '地理权重' in phase,phase
        active=next(x for x in phase.splitlines() if x.startswith('当前投运受益'))
        expected=page.evaluate("()=>Object.entries(BUILDING_BY.specialty_dujiangyan.benefitRules).filter(([k,v])=>v.phase===1).map(([k])=>nameOf(k))")
        later=page.evaluate("()=>Object.entries(BUILDING_BY.specialty_dujiangyan.benefitRules).filter(([k,v])=>v.phase>1).map(([k])=>nameOf(k))")
        assert all(x in active for x in expected) and not any(x in active for x in later),active
        navigate(page,'益州/2','太守')
        row=overview.locator('[data-r26-wonder-id="specialty_dujiangyan"]')
        assert row.count()==1
        assert row.locator('button[data-r26-wonder-jump]').count()==0
        untrusted=row.locator('[data-v021-tip]').get_attribute('data-v021-tip')
        assert '当前投运受益' not in untrusted and '工程等级、账目与奏案不在权限范围' in untrusted
        page.evaluate("()=>roleArea('益州/2','buffs')")
        peer=page.locator('.v025-buff-source').filter(has_text='都江堰').first
        assert peer.count()==1
        benefit=peer.get_attribute('data-v021-tip')
        assert '本地折算' in benefit and '土地肥力 +9%' in benefit
        assert '第 1 阶' not in benefit and '运转 100%' not in benefit,benefit
        assert page.locator('[data-v09-build="益州/1"]').count()==0
        peer.scroll_into_view_if_needed()
        if touch:peer.tap()
        else:peer.hover()
        tip.wait_for()
        old_tip=tip.element_handle();old_trigger=peer.element_handle()
        navigate(page,'益州/1','太守')
        page.wait_for_timeout(250)
        assert old_tip.evaluate('e=>!e.isConnected') and old_trigger.evaluate('e=>!e.isConnected')
        # A stationary mouse may legitimately reveal a newly rendered control; the old tip must be gone.
        assert page.evaluate("""()=>{const t=document.getElementById('v021-detail-tooltip'),e=document.querySelector('[aria-describedby="v021-detail-tooltip"]');return !t||e?.isConnected&&t.querySelector('h4').textContent===e.dataset.v021TipTitle}""")
        page.mouse.move(0,0)
        page.wait_for_timeout(200)
        assert not page.locator('#v021-detail-tooltip').count()
        assert overview.locator('[data-r26-wonder-id="specialty_dujiangyan"]').count()==1
        # Upper-level construction can be discoverable, not inspectable, by local officers.
        for row in overview.locator('[data-r26-wonder-id]').all():
            assert not row.locator('button[data-r26-wonder-jump][data-role-area="帝国"]').count()
        navigate(page,'益州/1','都尉')
        assert not overview.locator('[data-r26-wonder-id="specialty_dujiangyan"]').count()
        navigate(page,'益州/1','郡丞','build')
        quote=page.evaluate("()=>ledger.quote('益州/1','specialty_dujiangyan')")
        info=page.locator('[data-v025-id="specialty_dujiangyan"] [data-v025-building-detail]').get_attribute('data-v021-tip')
        assert '拟筹资（尚未批准）' in info
        assert all(format(x['amount'],',') in info for x in quote['funding']['sources']),info
        old=page.evaluate("()=>['益州/1','益州','帝国'].map(a=>[a,ledger.books[a].money])")
        page.evaluate("()=>{for(const a of ['益州/1','益州','帝国'])ledger.books[a].money=0;roleArea('益州/1','build')}")
        assert page.locator('[data-v025-upgrade="specialty_dujiangyan"]').is_disabled()
        assert '缺额' in page.locator('[data-v025-id="specialty_dujiangyan"] [data-v025-building-detail]').get_attribute('data-v021-tip')
        page.evaluate("old=>{for(const [a,v] of old)ledger.books[a].money=v}",old)
        navigate(page,'帝国','皇帝','build')
        assert page.locator('[data-v025-id="specialty_greatwall"]').count()==1
        text=page.locator('[data-v025-id="specialty_greatwall"] [data-v025-building-detail]').get_attribute('data-v021-tip')
        assert '中央专办' in text and '国库' in text,text
        # Fixture: autonomous source uses same actual request shape; no additional private case data.
        page.evaluate("""()=>{const id='specialty_greatwall',a='帝国';ledger.requests.push({id:99001,kind:'build',area:a,data:{building:id},status:'待审核',source:'官员自主',chain:['皇帝'],step:0});roleArea(a,'build');}""")
        text=page.locator('[data-v025-id="specialty_greatwall"] [data-v025-building-detail]').get_attribute('data-v021-tip')
        assert '官员自主' in text and '待审核' in text,text
        # For every province, at least one local catalog entry is discoverable with authorized links.
        provinces=page.evaluate('()=>W.provinces.map(p=>p.name)')
        for a in provinces:
            navigate(page,a)
            assert overview.locator('[data-r26-wonder-id]').count()>=1,a
        assert not errors,errors
        page.close()
    browser.close()
print('V0.26 real Edge regional wonder discovery, actual navigation, tooltip authority and scope, autonomous source and mobile PASS')
print(QA)
