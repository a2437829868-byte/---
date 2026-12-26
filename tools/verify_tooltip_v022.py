from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge')
    for width,height,touch in [(1440,900,False),(390,844,True)]:
        pg=b.new_page(viewport={'width':width,'height':height},has_touch=touch)
        errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.goto((root/'ui/map.html').as_uri())
        pg.wait_for_selector('#r11-career')
        pg.evaluate(r"""()=>{let d=document.createElement('button');d.id='v022-qa-trigger';d.style.cssText='position:fixed;left:5px;bottom:8px;z-index:9999';d.textContent='Test';d.dataset.v021TipTitle='Detail';d.dataset.v021Tip='Office: 12,000\nRank: 2,500\nTotal: 14,500\n<script>bad</script>';document.body.append(d)}""")
        trigger=pg.locator('#v022-qa-trigger')
        if touch: trigger.tap()
        else: trigger.hover()
        tip=pg.locator('#v021-detail-tooltip');tip.wait_for()
        assert tip.locator('.v021-detail-line').count()==4
        assert tip.locator('.v021-detail-line').nth(2).inner_text()=='Total: 14,500'
        assert tip.locator('script').count()==0
        assert '<script>bad</script>' in tip.inner_text()
        assert pg.evaluate("()=>{let r=document.querySelector('#v021-detail-tooltip').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight}")
        pg.keyboard.press('Escape');assert tip.count()==0
        trigger.evaluate('(e)=>{e.blur();e.focus()}')
        tip.wait_for(timeout=3000)
        trigger.evaluate('(e)=>e.remove()');tip.wait_for(state='detached')
        assert not errors,errors
        pg.close()
    b.close()
print('V0.22 structured tooltip, literal text, viewport, keyboard/touch, removal PASS')
