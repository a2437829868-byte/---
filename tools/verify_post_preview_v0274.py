"""V0.27.4 actual Edge post previews, role boundaries, map no-hover, control paths."""
from pathlib import Path
from tempfile import gettempdir
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
QA=Path(gettempdir())/'dynasty-posts-v0274';QA.mkdir(exist_ok=True)
def role(page,office,area=None):
    result=page.evaluate("""({office,area})=>{
      const seat=area?(A.posts[area]||A.commanderies[area]||A.provinces[area]?.[office]):A.court.find(x=>x.office===office);
      const r=ledger.selectPlayerActor(seat.actor);if(!r.ok)return r;
      roleEnsure();roleHeader();roleDirectory();return {ok:true,office:roleCurrent().office};
    }""",{'office':office,'area':area})
    assert result['ok'] and result['office']==office,result
def row(page,name):return page.locator('#roleDirRows button[data-role-area="'+name+'"]')
def tip(page,target,touch):
    target.scroll_into_view_if_needed()
    if touch:target.focus()
    else:target.hover()
    t=page.locator('#v021-detail-tooltip');t.wait_for()
    assert t.locator('.v027-rich-head .r272-region-badge').count()==1
    assert t.evaluate("e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1}")
    return t
def close_tip(page):page.evaluate("()=>V021DetailTooltip.hide()");page.mouse.move(0,0)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True)
 for w,h,touch in [(1440,900,False),(390,844,True)]:
    page=b.new_page(viewport={'width':w,'height':h},has_touch=touch)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((ROOT/'ui/map.html').as_uri());page.wait_for_selector('.r10-profile')
    role(page,'皇帝')
    cards=page.evaluate("""()=>Object.entries(A.posts).map(([name,p])=>({name,kind:p.office==='关将'?'gate':'ferry',troops:fmt(p.troops)+' 人',horses:fmt(p.horses)+' 匹',guard:BY[p.actor]?.name||p.name,card:postCardV0274(name)}))""")
    assert len(cards)==18
    for x in cards:
        badge=row(page,x['name']).locator('.r272-region-badge')
        assert badge.count()==1 and badge.get_attribute('data-r272-region-kind')==x['kind'],x['name']
        fields=[i['value'] for s in x['card']['sections'] for i in s.get('items',[])]
        assert x['troops'] in fields and x['horses'] in fields and any(x['guard'] in i for i in fields),x
        assert '商贸' not in ''.join(fields) and x['card']['badge']=='准许通行'
    for name,kind in [('萧关','gate'),('瓜洲渡','ferry')]:
        target=row(page,name);t=tip(page,target,touch)
        text=t.inner_text()
        x=next(c for c in cards if c['name']==name)
        assert all(a in text for a in (name,x['troops'],x['guard'],'准许通行')),text
        assert t.locator('.r272-region-badge').get_attribute('data-r272-region-kind')==kind
        page.screenshot(path=str(QA/f'{w}-{name}-tip.png'))
        close_tip(page)
        if touch:target.tap()
        else:target.click()
        heading=page.locator('.v274-post-heading');heading.wait_for()
        assert heading.locator('h3').inner_text()==name and heading.locator('.r272-region-badge').get_attribute('data-r272-region-kind')==kind
        assert page.locator('#controlPost').is_hidden()
        assert page.locator('.garrison').count()==1
        assert heading.evaluate("e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth}")
        page.screenshot(path=str(QA/f'{w}-{name}-detail.png'))
        role(page,'皇帝')
    # Civilian central officer sees only authorized public passage state, never military internals.
    role(page,'户部尚书')
    target=row(page,'萧关');t=tip(page,target,touch);text=t.inner_text()
    assert '限阅' in text and '准许通行' in text and '3,400 人' not in text and cards[0]['guard'] not in text and '驻防主将' not in text,text
    close_tip(page);target.click()
    assert page.locator('.v274-post-heading').count()==1 and page.locator('.garrison').count()==0
    assert '无权查看驻防内部情报' in page.locator('#detail').inner_text()
    # Local unrelated magistrate: no foreign live-status or guard in the metadata or directory DOM.
    role(page,'太守','益州/1')
    assert row(page,'萧关').count()==0
    limited=page.evaluate("()=>postCardV0274('萧关')")
    assert limited['badge']=='权限外' and limited['metrics']==[] and limited['sections']==[]
    # The actual post officer retains legal close/reopen control; hover reflects the new state.
    role(page,'关将','萧关')
    row(page,'萧关').click()
    assert page.locator('#controlPost').is_visible()
    page.locator('#controlPost').click()
    assert page.locator('.v274-post-status').inner_text()=='已封锁'
    assert page.evaluate("()=>postCardV0274('萧关').badge")=='已封锁'
    page.locator('#controlPost').click()
    assert page.locator('.v274-post-status').inner_text()=='准许通行'
    # Map markers are unchanged: no hover popup, even when viewed by Emperor.
    role(page,'皇帝')
    page.evaluate("()=>{openPanel(null);toggleRoads(true);render()}")
    marker=page.locator('#atlas [data-gate="144"]')
    assert marker.count()==1 and marker.locator('title').count()==0
    if not touch:marker.hover();page.wait_for_timeout(250);assert page.locator('#v021-detail-tooltip,#v023-person-preview').count()==0
    assert not errors,errors
    page.close()
 b.close()
print('V0.27.4 real Edge: 18 actual management badges, rich gate/ferry tips, details, role visibility, own control, map no hover PASS')
print(QA)
