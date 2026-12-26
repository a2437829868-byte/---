from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="msedge")
    for w,h in [(1440,900),(390,844)]:
        page=browser.new_page(viewport={"width":w,"height":h});errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto((root/"ui/map.html").as_uri())
        page.wait_for_selector("#r18-development")
        assert page.locator("[data-r18-study]").count()==1
        assert page.locator("#r18-development").inner_text()
        assert page.locator("#r18-development").evaluate("(e)=>e.scrollWidth<=e.clientWidth+2")
        page.locator("form[data-r18-study] select").select_option("军事")
        page.locator("form[data-r18-study] button[type=submit]").click()
        assert page.evaluate("ledger.developmentProfile(ledger.playerActor).path==='军事'")
        page.locator("[data-role-scroll='r18-development']").first.click()
        page.screenshot(path=str(root/"tools"/f"development-v018-{w}.png"))
        page.locator("[data-r18-open-interaction]").first.click()
        page.wait_for_selector("#r18-interaction")
        target=page.evaluate("ledger.interactionContacts().find(c=>roleAccess.canSeePerson(c.id))?.id")
        assert target
        picker=page.locator("#r18-target")
        picker.select_option(target)
        assert page.locator("form[data-r18-interact]").count()>=1
        assert page.locator('.r18-favor').count()==1
        page.screenshot(path=str(root/"tools"/f"interaction-v018-{w}.png"))
        form=page.locator('form[data-r18-interact]')
        form.locator('select[name=kind]').select_option('sway')
        form.locator('button[type=submit]').click()
        assert page.evaluate('(id)=>ledger.interactionProfile().sway?.target===id',target)
        assert page.locator('select[name=kind] option[value=sway]').get_attribute('disabled') is not None
        page.locator('[data-r18-stop-sway]').click()
        assert page.evaluate('ledger.interactionProfile().sway===null')
        if w==1440:
            page.evaluate('()=>{for(let i=0;i<4;i++)ledger.advanceQuarter();roleInteractionDesk()}')
            before=page.evaluate('ledger.personalTreasury(ledger.playerActor).balance')
            assert before>0
            page.locator('#r18-target').select_option(target)
            form=page.locator('form[data-r18-interact]')
            form.locator('select[name=kind]').select_option('gift')
            form.locator('input[name=amount]').fill('1')
            form.locator('button[type=submit]').click()
            assert page.evaluate('ledger.personalTreasury(ledger.playerActor).balance')==before-1
            page.evaluate('roleHome()')
            row=page.locator('#r16-personal-treasury .r11-payline').first
            assert 'null' not in row.text_content() and page.evaluate("id=>BY[id].name",target) in row.text_content()
        page.evaluate("(id)=>roleShowPerson(id)",target)
        assert page.locator("form[data-r18-study]").count()==0
        assert page.locator("#r16-personal-treasury").count()==0
        assert not errors,errors
        page.close()
    page=browser.new_page(viewport={'width':1440,'height':900})
    page.goto((root/'ui/map.html').as_uri());page.wait_for_selector('#r18-development')
    page.evaluate("ledger.setAutonomy(false)")
    g=page.evaluate("A.provinces['豫州'].州牧.actor")
    c=page.evaluate("A.commanderies['豫州/1'].actor")
    minister=page.evaluate("A.court.find(s=>s.office==='吏部尚书').actor")
    def switch(actor):
        page.click('#playerButton')
        page.locator(f'[data-role-choose="{actor}"]').first.click()
    switch(c)
    page.locator("[data-r18-open-interaction]").first.click()
    page.locator("#r18-target").select_option(g)
    form=page.locator('form[data-r18-interact]')
    form.locator('select[name=kind]').select_option('slander')
    form.locator('button[type=submit]').click()
    assert page.evaluate("ledger.interactionProfile().logs.some(x=>x.kind==='slander')")
    switch(g)
    page.locator("[data-r18-open-interaction]").first.click()
    page.locator("#r18-target").select_option(c)
    form=page.locator('form[data-r18-interact]')
    form.locator('select[name=kind]').select_option('impeach')
    form.locator('textarea[name=reason]').fill('具名诋毁，有往来记录')
    form.locator('button[type=submit]').click()
    case_id=page.evaluate("ledger.interactionProfile().cases.find(x=>x.status==='待审').id")
    switch(minister)
    assert page.evaluate("roleCurrent().office==='吏部尚书'")
    page.click('#emperorInbox')
    assert '吏部弹劾案卷' in page.locator('#detail').inner_text()
    button=page.locator(f'[data-r18-review="{case_id}"][data-r18-approve=yes]')
    assert button.is_disabled()
    page.evaluate("ledger.advanceQuarter();roleHeader();roleInbox()")
    assert page.locator("#emperorInboxCount").inner_text()=="1"
    assert button.is_enabled()
    page.screenshot(path=str(root/'tools'/'minister-v018-1440.png'))
    button.click()
    assert page.evaluate("id=>ledger.interactionProfile().cases.some(x=>x.id===id&&x.status==='成立')",case_id)
    page.screenshot(path=str(root/'tools'/'minister-v018-approved.png'))
    page.close();browser.close()
print("V0.18: desktop/mobile, study choice, contact and favor, private cash, sway, real minister case review and privacy PASS")
