from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile

root=Path(__file__).resolve().parents[1]
qa=Path(tempfile.gettempdir())/'dynasty-equipment-v027';qa.mkdir(exist_ok=True)
K='豫州/1'

def open_detail(p,section,title):
    outer=section.locator('details[data-r27-fold=equipment]').first
    if outer.count() and not outer.evaluate('(e)=>e.open'):
        outer.locator(':scope > summary').click()
    armor=section.locator('details[data-v273-fold]').first
    if armor.count() and not armor.evaluate('(e)=>e.open'):
        armor.locator(':scope > summary').click()
    details=section.locator('details.r27-disclosure').filter(has_text=title).first
    if not details.evaluate('(e)=>e.open'):
        details.locator('summary').click()
    return details

def no_overflow(p,selector):
    node=p.locator(selector)
    assert node.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2'),selector

def inspect(p,node,known,w,h):
    node.scroll_into_view_if_needed();p.wait_for_timeout(120)
    if w<400:node.tap()
    else:node.hover()
    popup=p.locator('#v021-detail-tooltip')
    popup.wait_for(timeout=3000)
    assert known in popup.inner_text(),popup.inner_text()
    bb=popup.bounding_box()
    assert bb and bb['x']>=0 and bb['y']>=0 and bb['x']+bb['width']<=w+2 and bb['y']+bb['height']<=h+2,bb
    p.mouse.move(0,0);p.keyboard.press('Escape')

with sync_playwright() as pw:
    b=pw.chromium.launch(channel='msedge')
    for w,h in [(1440,900),(390,844)]:
        p=b.new_page(viewport={'width':w,'height':h},has_touch=w<400)
        errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto((root/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
        # Check the actual expanded catalogue before the longer end-to-end workflow.
        icon_check=p.evaluate("""()=>{const catalogue=Object.values(EQUIPMENT_V027.catalog), expected=['army_shields','army_crossbows','army_chariots','army_imperial'];
          const shapes=catalogue.map(x=>[x.id,r27EquipmentIcon(x)]); const n=new Set(shapes.map(x=>x[1])).size;
          const duplicates=shapes.filter((x,i)=>shapes.findIndex(y=>y[1]===x[1])!==i).map(x=>x[0]);
          return {count:catalogue.length,unique:n,duplicates,missing:expected.filter(id=>!EQUIPMENT_V027.catalog[id]),qualities:expected.every(id=>EQUIPMENT_V027.qualities.every(q=>r27EquipmentIcon({...EQUIPMENT_V027.catalog[id],quality:q.id}).includes('data-r27-icon-quality="'+q.id+'"')))};}""")
        assert icon_check=={'count':24,'unique':24,'duplicates':[],'missing':[],'qualities':True},icon_check
        # Historical named item, visible slot, private inventory hidden from other observers.
        actor=p.evaluate("()=>{roleShowPerson('P0532');return 'P0532'}")
        gear=p.locator('#r27-person-equipment');gear.wait_for()
        legend=gear.locator('[data-r27-slot]').filter(has_text='青龙偃月刀').first
        assert legend.count(),gear.inner_text()
        assert gear.locator('[data-r27-equip],[data-r27-gift],[data-r27-forge]').count()==0
        legend.scroll_into_view_if_needed()
        inspect(p,legend,'演义',w,h)
        no_overflow(p,'#r27-person-equipment')
        p.screenshot(path=str(qa/f'named-equipment-{w}.png'))
        # Select the actual county military seat, old-save fixture with no equipment
        # field; make a completed workshop available without skipping engine order.
        actor=p.evaluate("""k=>{ledger.setAutonomy(false);const s=ledger.saveState();delete s.equipment;for(const x of s.people)delete x.equipmentModifiers;
          s.buildings[k].county_workshop={level:8,condition:100,operating:1,missed:0,edges:[]};
          s.books[k].money+=500000;s.current[k].money.opening=s.books[k].money;
          if(!ledger.loadState(s))throw Error('old save rejected');const id=A.staff[k].都尉.actor;
          if(!ledger.selectPlayerActor(id).ok)throw Error('actor inaccessible');roleHome();return id;}""",K)
        p.evaluate("(k)=>roleArea(k,'build')",K)
        workshop=p.locator('#r27-workshop');workshop.wait_for()
        form=open_detail(p,workshop,'公库军备打造').locator('form[data-r27-forge="army"]')
        workshop_icons=[]
        for template in ['army_shields','army_crossbows','army_chariots','army_imperial']:
            form.locator('[name=template]').select_option(template)
            icon=form.locator('.r27-forge-icon-row .r27-icon')
            assert icon.count()==1,template
            assert icon.inner_html()==p.evaluate("id=>{const e=document.createElement('div');e.innerHTML=r27EquipmentIcon(EQUIPMENT_V027.catalog[id]);return e.firstElementChild.innerHTML;}",template),template
            workshop_icons.append(icon.inner_html())
        assert len(set(workshop_icons))==4
        p.screenshot(path=str(qa/f'workshop-new-icon-{w}.png'))
        form.locator('[name=template]').select_option('army_blades');form.locator('[name=quantity]').fill('100')
        form.locator('[name=investment]').select_option('standard')
        quote=p.evaluate("k=>ledger.equipmentQuote(k,'army_blades',{quantity:100,investment:'standard',purpose:'army'})",K)
        assert quote['ok'],quote
        assert form.locator('.r27-quote').inner_text()
        assert form.locator('button[type=submit]').is_enabled()
        p.screenshot(path=str(qa/f'workshop-{w}.png'))
        before=p.evaluate("k=>ledger.books[k].money",K);form.locator('button[type=submit]').click()
        assert p.evaluate("k=>ledger.books[k].money",K)==before-quote['cost'],(before,quote,p.evaluate("k=>ledger.books[k].money",K),p.locator('.r10-notice').all_inner_texts(),p.evaluate("k=>ledger.equipmentArsenal(k).orders",K))
        assert p.evaluate("k=>ledger.equipmentArsenal(k).orders.some(x=>x.status==='打造中')",K)
        p.evaluate("(n)=>{for(let i=0;i<n;i++)ledger.advanceQuarter()}",quote['quarters'])
        p.evaluate("(k)=>roleArea(k,'military')",K)
        armory=p.locator('#r27-armory');armory.wait_for()
        stock=p.evaluate("k=>ledger.equipmentArsenal(k).stock",K)
        assert sum(x['quantity'] for x in stock)==100
        stock_detail=open_detail(p,armory,'武库待发明细');assert stock_detail.locator('.r27-line').count()>0
        item=stock_detail.locator('.r27-line').first
        inspect(p,item,'品质',w,h)
        transfer=open_detail(p,armory,'军备调拨').locator('form[data-r27-transfer="issue"]')
        t,q=stock[0]['templateId'],stock[0]['quality'];transfer.locator('[name=item]').select_option(t+'|'+q)
        transfer.locator('[name=quantity]').fill(str(stock[0]['quantity']))
        old=p.evaluate("k=>ledger.militaryInfo(k).equipmentBonus",K)
        transfer.locator('button[type=submit]').click()
        assert p.evaluate("k=>ledger.militaryInfo(k).equipmentBonus",K)>old,(old,p.evaluate("k=>ledger.militaryInfo(k)",K),p.evaluate("k=>ledger.equipmentArsenal(k)",K),p.locator('.r10-notice').all_inner_texts())
        no_overflow(p,'#r27-armory')
        p.screenshot(path=str(qa/f'armory-{w}.png'))
        # A different actor may see permissible equipped pieces, not private stash/orders.
        p.evaluate("()=>roleHome()")
        gear=p.locator('#r27-person-equipment');gear.wait_for()
        assert gear.locator('[data-r27-slot]').count()==4
        assert gear.locator('form[data-r27-forge="personal"]').count()==1
        # Earn lawful private salary from settlement, then manufacture and wear an item.
        p.evaluate("()=>{ledger.settle();roleHome()}")
        gear=p.locator('#r27-person-equipment');gear.wait_for()
        private=open_detail(p,gear,'委托工匠打造').locator('form[data-r27-forge="personal"]')
        private.locator('[name=template]').select_option('p_sword')
        private.locator('[name=investment]').select_option('frugal')
        ownquote=p.evaluate("k=>ledger.equipmentQuote(k,'p_sword',{quantity:1,investment:'frugal',purpose:'personal'})",K)
        assert ownquote['ok'],ownquote
        wallet=p.evaluate("id=>ledger.personalTreasury(id).balance",actor)
        public=p.evaluate("k=>ledger.books[k].money",K)
        private.locator('button[type=submit]').click()
        assert p.evaluate("id=>ledger.personalTreasury(id).balance",actor)==wallet-ownquote['cost']
        assert p.evaluate("k=>ledger.books[k].money",K)==public
        p.evaluate("(n)=>{for(let i=0;i<n;i++)ledger.advanceQuarter();roleHome()}",ownquote['quarters'])
        gear=p.locator('#r27-person-equipment');gear.wait_for()
        item=p.evaluate("id=>ledger.equipmentProfile(id).inventory.find(x=>x.templateId==='p_sword'&&!x.equipped)",actor)
        assert item
        before=p.evaluate("id=>PEOPLE_V04.effectiveStats(BY[id]).军事",actor)
        open_detail(p,gear,'个人藏品').locator(f'[data-r27-equip="{item["id"]}"]').click()
        assert p.evaluate("id=>ledger.equipmentProfile(id).slots.some(s=>s.item?.templateId==='p_sword')",actor)
        assert p.evaluate("id=>PEOPLE_V04.effectiveStats(BY[id]).军事",actor)>before
        no_overflow(p,'#r27-person-equipment')
        p.screenshot(path=str(qa/f'person-{w}.png'))
        open_detail(p,gear,'个人藏品').locator('[data-r27-unequip="weapon"]').click()
        assert p.evaluate("id=>!ledger.equipmentProfile(id).slots.find(s=>s.key==='weapon').item",actor)
        # Distinct named silhouettes + all four qualities and every dynamic catalog item.
        distinct=p.evaluate("""()=>{const pick=['青龙偃月刀','方天画戟','丈八蛇矛','倚天剑','青釭剑','赤兔','的卢'];const named=pick.map(name=>EQUIPMENT_V027.history.find(h=>h.name===name));
          const items=named.map(h=>({...h,templateId:h.templateId}));const q=EQUIPMENT_V027.qualities.map(x=>({...EQUIPMENT_V027.catalog.p_sword,quality:x.id}));
          const icons=a=>a.map(r27EquipmentIcon);const unique=a=>new Set(icons(a)).size===a.length;
          if(!unique(items)||!unique(q))return false;
          const catalogue=Object.values(EQUIPMENT_V027.catalog);if(catalogue.length!==24||!unique(catalogue))return false;
          const sheet=document.createElement('div');sheet.id='qa-equipment-icon-sheet';sheet.style.cssText='position:fixed;inset:12px;z-index:100000;overflow:auto;background:#f3ead2;padding:16px;display:grid;align-content:start;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px;';
          for(const item of [...items,...q,...catalogue]){const e=document.createElement('div');e.style.cssText='padding:8px;border:1px solid #b39c72;display:flex;align-items:center;gap:6px;color:#31564d;font-size:13px;';e.innerHTML=r27EquipmentIcon(item)+'<span>'+esc(item.name)+(item.quality?' · '+r27QualityText(item.quality):'')+'</span>';sheet.append(e);}
          document.body.append(sheet);return true;}""")
        assert distinct
        if w>1000:p.screenshot(path=str(qa/'icon-sheet.png'))
        assert not errors,errors
        p.close()
    b.close()
print('V0.27 equipment UI: historical item, privacy, old save, public workshop quote and budgeted order, delivery, issue, real bonus, responsive hover and own equipment PASS')
print(qa)
