"""V0.28.1 actual Edge: new Han badges, imperial prominence, role/nav hover, old local badges."""
from pathlib import Path
from tempfile import gettempdir
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
QA=Path(gettempdir())/'dynasty-heraldry-v0281';QA.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True)
 for w,h,touch in [(1440,900,False),(390,844,True)]:
    page=b.new_page(viewport={'width':w,'height':h},has_touch=touch)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((ROOT/'ui/map.html').as_uri());page.wait_for_selector('.r10-profile')
    brand=page.locator('#masthead .r281-brand-mark')
    assert brand.count()==1 and brand.locator('svg[data-r281-heraldry="empire"]').count()==1
    assert brand.is_visible()==(w>850)
    if w>850:assert brand.bounding_box()['width']==40
    assert page.locator('#masthead').evaluate('e=>e.scrollWidth<=innerWidth+1')
    heights={}
    for key,level in [('帝国','empire'),('益州','province')]:
        page.evaluate("a=>roleArea(a,'summary')",key)
        badge=page.locator('.r103-area-heading .r272-region-badge')
        assert badge.count()==1 and badge.get_attribute('data-r281-heraldry')==level
        r=badge.bounding_box();heights[level]=r['height']
        assert page.locator('.r103-area-heading').evaluate("""e=>{const badge=e.querySelector('.r272-region-badge').getBoundingClientRect(),title=e.querySelector('h2').getBoundingClientRect();return badge.right<=title.left&&badge.left>=0&&badge.right<=innerWidth&&title.right<=innerWidth}""")
        page.screenshot(path=str(QA/f'{w}-{level}.png'))
    assert heights['empire']>heights['province'],heights
    page.evaluate("()=>roleDirectory()")
    rows=page.locator('#roleDirRows button[data-role-area]')
    assert rows.count()==175
    art=page.locator('#roleDirRows svg[data-r281-heraldry="province"]')
    assert art.count()==13
    assert page.locator('#roleDirRows svg[data-r281-heraldry="empire"]').count()==1
    assert page.locator('#roleDirRows svg[data-r272-region-kind="seal"]').count()==143
    assert page.locator('#roleDirRows svg[data-r272-region-kind="gate"]').count()==10
    assert page.locator('#roleDirRows svg[data-r272-region-kind="ferry"]').count()==8
    assert art.evaluate_all("""els=>new Set(els.map(e=>e.innerHTML.replace(/<title>[^<]*<\\/title>/,''))).size===13""")
    page.screenshot(path=str(QA/f'{w}-directory.png'))
    target=page.locator('#roleDirRows button[data-role-area="益州"]')
    target.scroll_into_view_if_needed()
    base=target.bounding_box()
    if touch:target.focus()
    else:target.hover()
    tip=page.locator('#v021-detail-tooltip');tip.wait_for()
    assert tip.locator('svg[data-r281-heraldry="province"]').count()==1
    assert tip.locator('title').first.text_content().startswith('益州')
    assert target.bounding_box()==base,'hover must not change card box'
    page.screenshot(path=str(QA/f'{w}-tooltip.png'))
    page.evaluate("()=>V021DetailTooltip.hide()")
    assert not errors,errors
    page.close()
 b.close()
print('V0.28.1 real Edge: court brand, imperial larger than province, all 175 directory areas, 13 distinct art, unchanged county/post type, desktop/mobile, hover stable PASS')
print(QA)
