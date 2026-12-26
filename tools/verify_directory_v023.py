"""Actual Edge: roster scope, filtering, portrait rendering and direct navigation."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile

root=Path(__file__).resolve().parents[1]
qa=Path(tempfile.gettempdir())/'dynasty-directory-v023';qa.mkdir(exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge')
    for width,height,touch in [(1440,900,False),(390,844,True)]:
        page=b.new_page(viewport={'width':width,'height':height},has_touch=touch)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto((root/'ui/map.html').as_uri());page.wait_for_selector('.r10-profile')
        assert page.locator('#masthead [data-open="central"]').count()==0
        page.click('#masthead [data-open="roster"]')
        assert page.locator('#roster').is_visible()
        assert page.locator('.r23-person-card').count()==60
        assert page.locator('.r23-roster-group').count()>=2
        assert page.locator('.r23-person-card img').count()>0
        assert page.locator('.r23-person-card.r23-self').count()==1
        assert page.evaluate("()=>[...document.querySelectorAll('.r23-person-card')].every(e=>roleAccess.canSeePerson(e.dataset.person))")
        assert page.evaluate("()=>{let r=document.querySelector('#roster');let t=document.querySelector('#roster .scroll');return r.scrollWidth<=r.clientWidth+2&&t.scrollWidth<=t.clientWidth+2}")
        group=page.locator('.r23-roster-group').first
        assert '中央' in group.inner_text()
        first=page.locator('.r23-person-card').first.get_attribute('data-person')
        page.click('#rosterNext');assert page.locator('.r23-person-card').first.get_attribute('data-person')!=first
        page.click('#rosterPrev');assert page.locator('.r23-person-card').first.get_attribute('data-person')==first
        page.select_option('#rosterLevel','郡')
        assert page.evaluate("()=>[...document.querySelectorAll('.r23-person-card')].every(e=>roleAccess.visibleSeat(e.dataset.person).level==='郡')")
        page.select_option('#rosterProvince','豫州')
        assert page.evaluate("()=>[...document.querySelectorAll('.r23-person-card')].every(e=>roleAccess.visibleSeat(e.dataset.person).area.startsWith('豫州/'))")
        page.click('#rosterReset');assert page.locator('.r23-person-card').count()==60
        page.screenshot(path=str(qa/f'roster-{width}.png'))
        person=page.evaluate("A.provinces['豫州'].州牧.actor")
        page.fill('#q',person)
        card=page.locator(f'.r23-person-card[data-person="{person}"]')
        assert page.locator('.r23-person-card').count()==1 and card.is_visible()
        assert card.locator('img').count()==1
        card.click();assert page.locator('#roster').is_hidden()
        assert page.evaluate("id=>document.querySelector('.r13-portrait')?.dataset.portraitId===id",person)
        county=page.evaluate("A.commanderies['豫州/1'].actor")
        page.click('#playerButton');page.click(f'[data-role-choose="{county}"]')
        page.click('#masthead [data-open="roster"]')
        page.click('#rosterReset')
        assert page.evaluate("()=>[...document.querySelectorAll('.r23-person-card')].every(e=>roleAccess.canSeePerson(e.dataset.person))")
        assert page.locator('.r23-person-card.r23-self').count()==1
        hidden=page.evaluate("A.provinces['直隶'].州牧.actor")
        page.fill('#q',hidden)
        assert page.locator('.r23-person-card').count()==0
        assert page.locator('.r23-roster-empty').is_visible()
        page.click('#rosterReset')
        page.screenshot(path=str(qa/f'county-{width}.png'))
        assert not errors,errors
        page.close()
    b.close()
print('V0.23 roster, actual visible seats, portrait navigation, pagination, filters, private scope, 1440/390 PASS')
print(qa)
