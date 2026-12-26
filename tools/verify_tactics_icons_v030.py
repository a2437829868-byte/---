from pathlib import Path
from tempfile import gettempdir
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]; ui=root/'ui'; out=Path(gettempdir())/'dynasty-tactics-icons-v030';out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge')
    for w,h in [(1440,1000),(390,844)]:
        page=browser.new_page(viewport={'width':w,'height':h}); errors=[]; requests=[]
        page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:requests.append(r.url))
        page.set_content('<html lang="zh-CN"><meta charset="utf-8"><style>body{margin:0;font:14px Microsoft YaHei,sans-serif;background:#f4ebd8;color:#2b5149}h1{margin:8px;font-size:20px}section{display:flex;flex-wrap:wrap;gap:8px;padding:10px}.dark{background:#163c36;color:#f0d8a1}.tile{display:flex;align-items:center;gap:5px;width:128px;min-height:42px;box-sizing:border-box}.three{display:grid;grid-template-columns:repeat(3,1fr)}.cap{min-width:0}.tile small{display:block;font-size:10px;opacity:.8} @media(max-width:450px){.tile{width:116px;gap:2px}}</style><body><h1>原创战法纹章 · 雕金纹样</h1><main id="board"></main></body></html>')
        for x in ['map-data.js','people-v04.js','historical-traits-v020.js','battle-v029.js','tactics-v030.js','tactics-icons-v030.js']:page.add_script_tag(path=str(ui/x))
        page.add_style_tag(path=str(ui/'tactics-icons-v030.css'))
        result=page.evaluate('''()=>{PEOPLE_V04.apply(LITE_DATA);const C=TACTICS_V030.buildCatalog(LITE_DATA.people,HISTORICAL_TRAITS_V020);const items=Object.values(C.tactics), $=document.getElementById('board');
          let representative=[];const seen=new Set();for(const x of items){const html=tacticsIconV030(x),key=html.match(/data-t30-motif="([^"]+)"/)[1];if(!seen.has(key)){seen.add(key);representative.push(x);}}
          const row=(list,size,dark=false)=>{const e=document.createElement('section');e.className=dark?'dark':'';for(const x of list){let t=document.createElement('div');t.className='tile';t.innerHTML=tacticsIconV030(x,{size})+'<span class="cap"></span>';t.querySelector('.cap').textContent=x.name||x.id;e.append(t);}$.append(e);};
          const cls=document.createElement('section');cls.className='three';for(const [k,v] of Object.entries(TACTICS_V030.classes)){const t=document.createElement('div');t.innerHTML=tacticsClassIconV030(k,{size:40})+'<span></span>';t.querySelector('span:last-child').textContent=v.name;cls.append(t);}$.append(cls);
          row(representative,40);row(representative,24,true);row(items,32);return {count:items.length,main:C.count,study:C.studyIds.length,xun:C.mainByActor.P0186?.person==='荀彧'&&C.mainByActor.P0186?.name==='计守三城'&&tacticsIconV030(C.mainByActor.P0186).includes('data-t30-motif="threecities"'),motifs:seen.size,svgs:$.querySelectorAll('svg').length};}''')
        assert result['count']==229 and result['main']==213 and result['study']==16 and result['count']==result['main']+result['study'] and result['motifs']>=24 and result['xun'],result
        assert result['svgs']==result['count']+2*result['motifs']+3,result
        assert page.evaluate('()=>document.documentElement.scrollWidth<=innerWidth+1')
        assert page.evaluate('''()=>[...document.querySelectorAll('.t30-badge')].every(e=>{const r=e.getBoundingClientRect();return r.width>=24&&r.height===r.width&&e.querySelector('svg').getBoundingClientRect().width===r.width})''')
        assert not errors and not [x for x in requests if x.startswith(('http:','https:'))],(errors,requests)
        page.screenshot(path=str(out/f'contact-{w}.png'));page.close()
    browser.close()
print('tactics icons real Edge 1440/390: 229 entries, 38 motif silhouettes, 3 class emblems, 24/32/40px, dark/light, no requests/overflow PASS',out)
