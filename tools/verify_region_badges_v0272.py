"""Actual Edge badge verification, never writes user saves."""
from pathlib import Path
from tempfile import gettempdir
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
QA=Path(gettempdir())/'dynasty-region-badges-v0272';QA.mkdir(exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='msedge',headless=True)
    for width,height,touch in [(1440,900,False),(390,844,True)]:
        page=b.new_page(viewport={'width':width,'height':height},has_touch=touch)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto((ROOT/'ui/map.html').as_uri());page.wait_for_selector('.r10-profile')
        # All emblems render correctly through game helper with actual data.
        page.evaluate("""()=>{
          const html=W.provinces.map(p=>regionBadgeV0272(p.name,{size:32})).join('')+regionBadgeV0272('帝国',{size:60})+
          Object.keys(CM).map(k=>regionBadgeV0272(k,{size:40})).join('');
          const temp=document.createElement('div');temp.id='badge-qa';temp.style='position:fixed;left:-10000px;top:0';temp.innerHTML=html;document.body.append(temp);
        }""")
        assert page.locator('#badge-qa svg').count()==157
        assert page.locator('#badge-qa svg').evaluate_all("""icons=>icons.every(e=>e.getBBox().height>=40&&e.getBBox().width>40&&e.getBoundingClientRect().width===+e.getAttribute('width'))""")
        assert page.locator('#badge-qa [data-r272-region-kind="seal"] .r272-seal-char').evaluate_all("""nodes=>nodes.every(e=>getComputedStyle(e).fontFamily.includes('FZShuTi')&&getComputedStyle(e).stroke==='none'&&getComputedStyle(e).fill==='rgb(255, 230, 181)'&&e.getBBox().width>0)""")
        page.evaluate("()=>document.getElementById('badge-qa').remove()")
        # Actual province / county headings and actual seals in the role interface.
        for key,kind,title in [('帝国','province','帝国 · '),('益州','province','益州 · '),('益州/1','seal','蜀郡')]:
            page.evaluate('a=>roleArea(a,"summary")',key)
            badge=page.locator('.r103-area-heading .r272-region-badge')
            assert badge.count()==1
            assert badge.get_attribute('data-r272-region-kind')==kind
            assert badge.locator('title').text_content().startswith(title)
            assert badge.evaluate("""e=>{const r=e.getBoundingClientRect();return r.width>=32&&r.height>=32&&r.left>=0&&r.right<=innerWidth}""")
            if kind=='seal':
                content=''.join(badge.locator('.r272-seal-char').all_text_contents())
                assert content=='蜀',content
            page.screenshot(path=str(QA/f'{width}-{key.replace("/","-")}.png'))
        assert not errors,errors
        page.close()
    b.close()
print('V0.27.2 real Edge: 157 SVGs, all actual seal fonts, empire/province/county headers, 1440/390 layouts PASS')
print(QA)
