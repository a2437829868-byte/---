from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile

root=Path(__file__).resolve().parents[1]
qa=Path(tempfile.gettempdir())/'dynasty-person-preview-v023';qa.mkdir(exist_ok=True)

def bounds(p,el):
    r=el.bounding_box()
    assert r and r['x']>=0 and r['y']>=0 and r['x']+r['width']<=p.viewport_size['width']+1 and r['y']+r['height']<=p.viewport_size['height']+1,r

def preview(p,trigger,keyboard=False):
    # Reveal details using the actual disclosure UI before interaction.
    while trigger.evaluate("e=>!!e.closest('details:not([open])')"):
        disclosure=trigger.locator("xpath=ancestor::details[not(@open)][last()]/summary")
        if keyboard:disclosure.press("Enter")
        else:disclosure.click()
    trigger.scroll_into_view_if_needed()
    p.mouse.move(2,2);p.wait_for_timeout(350)
    if keyboard:trigger.focus()
    else:
        avatar=trigger.locator('.r13-portrait-mini img').first
        if avatar.count() and avatar.is_visible():avatar.hover()
        else:trigger.hover()
    aid=trigger.get_attribute('data-person')
    tip=p.locator('#v023-person-preview')
    tip.wait_for(timeout=3500)
    assert tip.get_attribute('data-actor')==aid
    expected=p.evaluate("""id=>({name:BY[id].name,age:BY[id].age,profile:ledger.developmentProfile?.(id)})""",aid)
    assert expected['name'] in tip.inner_text()
    assert str(expected['age']) in tip.inner_text()
    assert tip.locator('.v023-preview-stat').count()==6
    # Six values must match the actual full dossier's effective-stat calculation.
    actual=p.evaluate("""id=>{const p=BY[id],d=ledger.developmentProfile?.(id),mods=d?.modifiers||{};return PEOPLE_V04.effectiveStats(p,mods)}""",aid)
    for stat in tip.locator('.v023-preview-stat').all():
        assert float(stat.locator('b').inner_text())==actual[stat.locator('small').inner_text()]
    traits=(expected['profile'] or {}).get('traits',[])
    for trait in traits[:4]:
        assert trait['name'] in tip.locator('.v023-preview-traits').inner_text()
    src=p.evaluate('id=>portraitV013(BY[id])',aid)
    if src:
        assert tip.locator('.v023-preview-portrait img').get_attribute('src')==src
        tip.locator('.v023-preview-portrait img').evaluate("(e)=>e.decode()")
    else:
        assert tip.locator('.v023-preview-portrait img').count()==0
        assert tip.locator('.v023-preview-monogram').inner_text()==expected['name'][0]
    assert not any(s in tip.inner_text() for s in ['个人金库','实领','欠俸','私库'])
    assert trigger.get_attribute('aria-describedby') and 'v023-person-preview' in trigger.get_attribute('aria-describedby')
    bounds(p,tip)
    return tip,aid

with sync_playwright() as pw:
    b=pw.chromium.launch(channel='msedge')
    for w,h in [(1440,900),(390,844)]:
        p=b.new_page(viewport={'width':w,'height':h})
        errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto((root/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
        node=p.locator('.r102-hierarchy-person[data-person]').first
        tip,aid=preview(p,node,keyboard=w<400)
        p.screenshot(path=str(qa/f'hierarchy-{w}.png'))
        p.keyboard.press('Escape');assert tip.count()==0
        tip,aid=preview(p,node,keyboard=False)
        summary=tip.locator('.v023-preview-stat b').all_inner_texts()
        node.click()
        p.wait_for_selector('.r10-profile h2')
        assert p.locator('.r10-profile h2').inner_text()==p.evaluate('id=>BY[id].name',aid)
        assert tip.count()==0
        assert p.locator('.r10-six .r10-stat b').all_inner_texts()==summary
        # Moving onto a normal detail tooltip must not leave a stale person preview.
        ability=p.locator('.r10-six [data-v021-tip]').first
        ability.hover();p.locator('#v021-detail-tooltip').wait_for()
        assert tip.count()==0
        p.keyboard.press('Escape')
        p.click('#masthead [data-open="roster"]')
        target=p.locator('.r23-person-card[data-person]').filter(has_text='张居正').first
        tip,aid=preview(p,target)
        assert tip.locator('.v023-preview-portrait img').count()==1
        p.screenshot(path=str(qa/f'directory-{w}.png'))
        target.click()
        assert p.locator('.r10-profile h2').inner_text()==p.evaluate('id=>BY[id].name',aid)
        assert tip.count()==0
        # Open a contact, verify its actual avatar is also the dossier trigger.
        contact=p.evaluate("A.court.find(x=>x.office==='中书令').actor")
        p.evaluate("(id)=>roleInteractionDesk(id)",contact)
        avatar=p.locator('.r18-target-card .r102-preview-avatar-button')
        tip,aid=preview(p,avatar)
        assert aid==contact
        avatar.click()
        assert p.locator('.r10-profile h2').inner_text()==p.evaluate('id=>BY[id].name',aid)
        assert tip.count()==0
        p.evaluate("()=>roleArea('帝国','summary')")
        officer=p.locator('.r102-office-list [data-person]').first
        tip,aid=preview(p,officer)
        p.screenshot(path=str(qa/f'empire-{w}.png'))
        p.keyboard.press('Escape')
        p.evaluate("()=>roleArea('直隶','summary')")
        officer=p.locator('.r16-officer-list [data-person]').first
        tip,aid=preview(p,officer)
        p.screenshot(path=str(qa/f'province-{w}.png'))
        p.keyboard.press('Escape')
        p.evaluate("()=>roleArea('直隶/1','summary')")
        officer=p.locator('.r16-officer-list [data-person]').first
        tip,aid=preview(p,officer)
        p.screenshot(path=str(qa/f'county-{w}.png'))
        p.keyboard.press('Escape');assert tip.count()==0
        p.click('#masthead [data-open="roster"]')
        fallback=p.evaluate("""()=>D.people.find(x=>roleAccess.canSeePerson(x.id)&&!portraitV013(x))?.name""")
        assert fallback
        p.fill('#q',fallback);p.wait_for_selector('.r23-person-card')
        trigger=p.locator('.r23-person-card').filter(has_text=fallback).first
        tip,aid=preview(p,trigger)
        assert tip.locator('.v023-preview-monogram').is_visible()
        p.keyboard.press('Escape')
        p.click('#officeRegistryButton');p.fill('#r14RegistrySearch','州牧')
        row=p.locator('.r14-office-row').filter(has=p.locator('h4',has_text='州牧')).first
        holder=row.locator('.r14-holder').first
        if not holder.is_visible():row.locator('.r14-office-head').click()
        tip,aid=preview(p,holder)
        p.screenshot(path=str(qa/f'registry-{w}.png'))
        p.keyboard.press('Escape')
        holder.click();assert p.locator('.r10-profile h2').inner_text()==p.evaluate('id=>BY[id].name',aid)
        # Negative: forged DOM target cannot bypass real role access.
        county=p.evaluate("A.commanderies['豫州/1'].actor")
        p.click('#playerButton');p.locator(f'[data-role-choose="{county}"]').first.click()
        # Isolated browser-only fixture: county subordinate concurrently holds an out-of-scope prefecture.
        partial=p.evaluate("""()=>{const id=A.staff['豫州/1'].郡丞.actor;A.provinces['直隶'].州牧.actor=id;return {id,all:ledger.officeSeats(id).length,visible:r11VisibleSeats(id,false).length,allowed:roleAccess.canSeePerson(id)}}""")
        assert partial=={'id':partial['id'],'all':2,'visible':1,'allowed':True},partial
        p.evaluate("()=>roleArea('豫州/1','summary')")
        item=p.locator('.r16-officer-list [data-person="'+partial['id']+'"]')
        tip,id=preview(p,item)
        assert '郡丞' in tip.locator('.v023-preview-office').inner_text()
        assert '州牧' not in tip.inner_text() and '累积权势' not in tip.inner_text()
        p.keyboard.press('Escape')
        bad=p.evaluate("""()=>{const id=A.court.find(x=>x.office==='皇帝').actor;return [id,roleAccess.canSeePerson(id)]}""")
        assert bad[1] is False
        p.evaluate("""id=>{const e=document.createElement('button');e.id='forged-person-preview';e.dataset.person=id;e.style.cssText='position:fixed;top:5px;left:5px;z-index:20000';e.textContent='private';document.body.append(e)}""",bad[0])
        p.locator('#forged-person-preview').hover();p.wait_for_timeout(350);assert tip.count()==0
        assert not errors,errors
        p.close()
    # Touch tap remains direct navigation, not a two-step interaction.
    p=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    p.goto((root/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
    node=p.locator('.r102-hierarchy-person[data-person]').first;aid=node.get_attribute('data-person')
    while node.evaluate("e=>!!e.closest('details:not([open])')"):
        node.locator("xpath=ancestor::details[not(@open)][last()]/summary").tap()
    node.tap();assert p.locator('.r10-profile h2').inner_text()==p.evaluate('id=>BY[id].name',aid)
    assert p.locator('#v023-person-preview').count()==0
    p.close();b.close()
print('V0.23 person previews: hierarchy, registry, empire/province/county, narrow keyboard, touch direct click, role scope PASS')
print(qa)
