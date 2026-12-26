"""V0.27 army standards, verified on real Edge in isolated desktop and phone contexts."""
from pathlib import Path
from tempfile import gettempdir
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
QA=Path(gettempdir())/'dynasty-army-flags-v027'
QA.mkdir(exist_ok=True)
TARGET={'shape':'serrated','palette':'teal','motif':'stars'}
DEFAULT={'shape':'swallow','palette':'crimson','motif':'dragon'}
def role(page,office,area=None):
    res=page.evaluate("""({office,area})=>{
      const seat=area?(office==='太守'?A.commanderies[area]:A.staff[area][office]):A.court.find(x=>x.office===office);
      const r=ledger.selectPlayerActor(seat.actor);
      if(!r.ok)return r;
      roleEnsure();roleHeader();openPanel(null);render();return {ok:true,office:roleCurrent().office};
    }""",{'office':office,'area':area})
    assert res['ok'] and res['office']==office,res
def current_flag(page,key='帝国'):
    return page.evaluate('k=>ledger.mobileArmies().find(u=>u.area===k).flag',key)
def press(locator,touch):
    if touch:locator.tap()
    else:locator.click()
def open_marker(page,touch,key='帝国'):
    marker=page.locator('#atlas [data-v027-unit="'+key+'"]')
    assert marker.count()==1
    press(marker,touch)
    dialog=page.locator('#r27-flag-dialog')
    dialog.wait_for()
    return dialog
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge',headless=True)
    for width,height,touch in [(1440,900,False),(390,844,True)]:
        page=browser.new_page(viewport={'width':width,'height':height},has_touch=touch)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto((ROOT/'ui/map.html').as_uri());page.wait_for_selector('.r10-profile')
        page.evaluate('()=>ledger.setAutonomy(false)')
        page.keyboard.press('Escape')
        marker=page.locator('#atlas [data-v027-unit="帝国"]')
        assert marker.count()==1,'initial active player must immediately see the flag'
        assert page.locator('#atlas [data-v027-unit]').count()==1,'no fixed garrison markers'
        assert current_flag(page)==DEFAULT
        assert marker.evaluate("e=>{const r=e.getBoundingClientRect();return Math.abs(r.width-44)<3&&Math.abs(r.height-44)<3}")
        page.screenshot(path=str(QA/f'{width}-map.png'))
        dialog=open_marker(page,touch)
        assert dialog.locator('[data-r27-kind="shape"]').count()==5
        assert dialog.locator('[data-r27-kind="palette"]').count()==8
        assert dialog.locator('[data-r27-kind="motif"]').count()==12
        assert '480 种' in dialog.inner_text()
        for k,v in TARGET.items():press(dialog.locator(f'[data-r27-kind="{k}"][data-r27-value="{v}"]'),touch)
        assert current_flag(page)==DEFAULT,'draft must not mutate until adopted'
        assert all(dialog.locator(f'[data-r27-kind="{k}"][data-r27-value="{v}"]').get_attribute('aria-pressed')=='true' for k,v in TARGET.items())
        assert dialog.evaluate("""e=>{const a=e.getBoundingClientRect(),s=e.querySelector('.r27-dialog-scroll');return a.left>=0&&a.top>=0&&a.right<=innerWidth+1&&a.bottom<=innerHeight+1&&s.scrollWidth<=s.clientWidth+1}"""),'dialog fits viewport without x overflow'
        page.screenshot(path=str(QA/f'{width}-selector.png'))
        press(dialog.locator('[data-r27-apply]'),touch)
        dialog.wait_for(state='detached')
        assert current_flag(page)==TARGET
        assert marker.locator('.r27-flag-svg').evaluate('e=>e.outerHTML.includes("#417d80")')
        page.evaluate('()=>autoSaveQueue')
        page.reload();page.wait_for_selector('.r10-profile')
        assert current_flag(page)==TARGET,'actual durable autosave roundtrip'
        page.keyboard.press('Escape')
        if not touch:
            # A focused map standard can be opened via keyboard without a pointer.
            marker.focus();page.keyboard.press('Enter')
            page.locator('#r27-flag-dialog').wait_for()
            page.keyboard.press('Escape')
            page.locator('#r27-flag-dialog').wait_for(state='detached')
        # Ordinary ministries cannot even see the force; cannot mutate by forged direct call.
        role(page,'户部尚书')
        assert page.locator('#atlas [data-v027-unit]').count()==0
        assert page.evaluate('()=>!ledger.setArmyFlag("帝国",ARMY_FLAGS_V027.defaultFlag("帝国")).ok')
        assert current_flag(page)==TARGET
        # Local magistrate sees a force actually in their own area, but only reads its standard.
        role(page,'太守','直隶/1')
        dialog=open_marker(page,touch)
        assert dialog.locator('[data-r27-kind]').count()==0
        assert dialog.locator('[data-r27-apply]').count()==0
        assert dialog.locator('[data-r27-roster]').count()==0
        assert page.evaluate('()=>!ledger.canSetArmyFlag("帝国")')
        press(dialog.locator('[data-r27-close]').first,touch)
        dialog.wait_for(state='detached')
        role(page,'兵部尚书')
        assert page.evaluate('()=>ledger.canSetArmyFlag("帝国")')
        page.evaluate('()=>showEmpire("military")')
        panel=page.locator('[data-v273-unit="帝国"]')
        assert panel.count()==1
        assert '锯齿飞旌' in panel.locator('.v273-unit-art').get_attribute('data-v021-tip')
        press(panel.locator('[data-v027-open]'),touch)
        page.locator('#r27-flag-dialog').wait_for()
        assert page.locator('[data-r27-apply]').is_disabled()
        page.locator('#r27-flag-dialog [data-r27-close]').first.click()
        if not touch:
            # Real new unit recruitment and approved intra-province march, not a hand-edited location.
            res=page.evaluate("""()=>{
              const actor=ledger.playerActor,a='直隶/1';
              const r=ledger.request('recruit',a,{area:a,troops:500},actor);
              if(!r.ok)return r;
              const key=ledger.requests.find(q=>q.id===r.id).unitKey;
              const f={shape:'hanging',palette:'ivory',motif:'crane'};
              const changed=ledger.setArmyFlag(key,f);
              if(!changed.ok)return changed;
              openPanel(null);render();
              return {ok:true,key,f,origin:ledger.mobileArmies().find(x=>x.area===key).location};
            }""")
            assert res['ok'],res
            key=res['key'];assert page.locator('#atlas [data-v027-unit]').count()==2
            new=page.locator('#atlas [data-v027-unit="'+key+'"]');before=new.get_attribute('transform')
            plan=page.evaluate("""key=>{
              const dst='直隶/2',r=ledger.request('move','帝国',{unit:key,destination:dst},ledger.playerActor);
              if(!r.ok)return r;return {ok:true,request:ledger.requests.find(x=>x.id===r.id).status};
            }""",key)
            assert plan['ok'] and plan['request']=='待生效',plan
            result=page.evaluate("""key=>{
              for(let i=0;i<4;i++)ledger.advanceQuarter();
              render();const u=ledger.mobileArmies().find(x=>x.area===key);
              return {location:u.location,flag:u.flag};
            }""",key)
            assert result['location']=='直隶/2' and result['flag']==res['f'],result
            assert new.get_attribute('transform')!=before
            page.screenshot(path=str(QA/'1440-two-armies-after-march.png'))
            # Legacy save migration from a valid real ledger, no new flag keys.
            legacy=page.evaluate("""()=>{
               const original=ledger.saveState(),old=JSON.parse(JSON.stringify(original));
               for(const u of Object.values(old.military.units))delete u.flag;
               const ok=ledger.loadState(old);const migrated=ledger.mobileArmies().every(u=>ARMY_FLAGS_V027.valid(u.flag));
               const restored=ledger.loadState(original);return {ok,migrated,restored};
            }""")
            assert all(legacy.values()),legacy
            assert current_flag(page,key)==res['f']
        assert not errors,errors
        page.close()
    browser.close()
print('V0.27 Edge flags: first opening, 480 choices, pointer/touch/keyboard, autosave, authority, roster, real recruitment + march, legacy migration PASS')
print(QA)
