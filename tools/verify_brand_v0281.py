"""Actual Edge game brand and exact calligraphic wordmark QA."""
from pathlib import Path
from tempfile import gettempdir
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
QA=Path(gettempdir())/'dynasty-brand-refined-v0281';QA.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True)
 for w,h,touch in [(1440,900,False),(1280,720,False),(390,844,True),(320,780,True)]:
    page=b.new_page(viewport={'width':w,'height':h},has_touch=touch)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((ROOT/'ui/map.html').as_uri());page.wait_for_selector('.r10-profile')
    title=page.locator('#masthead .r281-wordmark');title.wait_for()
    assert title.text_content()=='奄有天下' and title.get_attribute('aria-label')=='奄有天下'
    assert '奄有天下' in page.title()
    assert title.locator('.r281-wordmark-glyph').all_text_contents()==list('奄有天下')
    # Chromium reports actual font, not merely the configured fallback string.
    cdp=page.context.new_cdp_session(page);cdp.send('DOM.enable');cdp.send('CSS.enable')
    doc=cdp.send('DOM.getDocument')['root']['nodeId']
    nodes=cdp.send('DOM.querySelectorAll',{'nodeId':doc,'selector':'.r281-wordmark-glyph'})['nodeIds']
    assert len(nodes)==4
    for node in nodes:
        fonts=cdp.send('CSS.getPlatformFontsForNode',{'nodeId':node})['fonts']
        assert any(f['familyName']=='STXingkai' and f['glyphCount']>0 and not f['isCustomFont'] for f in fonts),fonts
    assert title.evaluate("""el=>{
      const r=el.getBoundingClientRect(),player=document.querySelector('#playerButton').getBoundingClientRect(),header=document.querySelector('#masthead');
      return r.left>=0&&r.right<=innerWidth&&r.right<=player.left+1&&header.scrollWidth<=innerWidth+1&&[...el.children].every(n=>n.getBoundingClientRect().width>0)
    }"""),(w,title.bounding_box())
    for control in ('#playerButton','#topAdvance','#settingsButton'):
        assert page.locator(control).evaluate("""e=>{const r=e.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth+1}"""),(w,control)
    page.keyboard.press('Escape')
    page.screenshot(path=str(QA/f'{w}-brand.png'))
    page.locator('#masthead').screenshot(path=str(QA/f'{w}-header.png'))
    page.evaluate("()=>roleArea('帝国','summary')")
    assert page.locator('.r103-area-heading h2').inner_text()=='中华帝国'
    assert page.locator('.r103-area-heading svg[data-r281-heraldry="empire"]').count()==1
    assert page.evaluate("()=>SAVE_KEY")== 'dynasty-lite-han-v010-role'
    assert not errors,errors
    page.close()
 b.close()
print('Actual Edge branding PASS: 奄有天下 glyphs all use installed STXingkai, 1440/1280/390/320 no header overlap, original empire name & save key preserved')
print(QA)
