
from pathlib import Path
from playwright.sync_api import sync_playwright
def verify():
 with sync_playwright() as pw:
  b=pw.chromium.launch(channel="chrome")
  p=b.new_page(viewport={"width":1440,"height":960})
  errs=[];p.on("pageerror",lambda e:errs.append(str(e)))
  p.goto(Path("ui/map.html").resolve().as_uri())
  p.evaluate("""() => {
    const check=(x,m)=>{if(!x)throw Error(m)};
    const ready=id=>{for(let i=0;i<4&&!ledger.caseTiming(ledger.requests.find(r=>r.id===id)).ready;i++)ledger.advanceQuarter();};
    ledger.setAutonomy(false);const c='益州/1',z='豫州',k='豫州/1',init=ledger.saveState();
    check(ledger.realm(c)==='帝国','initial realm');
    check(ledger.land(c).population===LAND_DATA[c].population,'start population');
    check(ledger.land(c).growthRate>=0.004,'growth data');
    const original=ledger.land(c).population,projected=ledger.land(c).annualGrowth;
    ledger.settle();check(ledger.land(c).population===original+projected,'actual growth');
    check(Number(W.provinces.find(x=>x.name==='益州').population)===Object.keys(CM).filter(x=>x.startsWith('益州/')).reduce((n,k)=>n+ledger.land(k).population,0),'province population sum');
    const saved=ledger.saveState();check(ledger.loadState(init)&&ledger.land(c).population===original,'new game population');check(ledger.loadState(saved)&&ledger.land(c).population===original+projected,'population save');
    check(ledger.loadState(init),'reset');
    const f=ledger.saveState();f.books[c].status='独立';f.books[z].status='独立';
    check(ledger.loadState(f),'independence fixture');
    check(ledger.realm(c)===c&&ledger.realm(z)===z&&ledger.realm(k)===z,'local jurisdiction');
    check(ledger.fiscal(c).rate===null&&ledger.fiscal(z).rate===null,'no tribute from independent government');
    const tax=ledger.request('tax',c,{value:2},A.staff[c].郡丞.actor);check(tax.ok,'independent county tax');
    check(ledger.requests.find(r=>r.id===tax.id).chain.join('/')==='太守','local tax approval');
    ready(tax.id);check(ledger.review(tax.id,'太守',true,A.commanderies[c].actor).ok,'approve local tax');
    check(!ledger.request('grain','帝国',{to:z,amount:1},ledger.proposalActor('grain','帝国',{})).ok,'court cannot transfer to independent state');
    check(!ledger.request('appointment',c,{role:'郡丞',candidate:A.unassigned[0]},A.provinces.益州.州牧.actor).ok,'outside governor no rights');
    const local=ledger.request('appointment',c,{role:'郡丞',candidate:A.unassigned[0]},A.commanderies[c].actor);
    check(local.ok,'independent county appoints');
    const lr=ledger.requests.find(x=>x.id===local.id);
    check(lr.chain.length===1&&lr.chain[0]==='太守','county appoint local only');
    check(!ledger.review(lr.id,'吏部',true,A.court.find(x=>x.office==='吏部尚书').actor).ok,'no court override');
    ready(lr.id);check(ledger.review(lr.id,'太守',true,A.commanderies[c].actor).ok,'county approval');
    const state=ledger.request('appointment',z,{role:'州别驾',candidate:A.unassigned[0]},A.provinces[z].州牧.actor);
    check(state.ok&&ledger.requests.find(x=>x.id===state.id).chain.join('/')==='州牧','state appoint local only');
    ready(state.id);check(ledger.review(state.id,'州牧',true,A.provinces[z].州牧.actor).ok,'governor appointment');
    check(!ledger.budget('益州',c,1,A.provinces.益州.州牧.actor).ok,'no imperial/local transfer to separate county');
    const change=ledger.setRemit(z,.45,.45,A.provinces[z].州牧.actor);check(change.ok,'independent government manages own subordinate remits');ready(change.id);check(ledger.review(change.id,'州牧',true,A.provinces[z].州牧.actor).ok,'independent rate approved locally');
    const r=ledger.settle();
    check(!ledger.journal.some(j=>j.year===r.year&&j.detail==='盈余上解'&&(j.from===c||j.from===z)),'separate polity no external remits');
    check(r.moneyResidual===0&&r.grainResidual===0,'all polities account conservation');
    check(ledger.land(c).lastGrowth>0,'independent county also grows');check(ledger.books[c].tax===2,'local tax implemented');
  }""")
  # Live UI actions: local approval must be visible only in the local government.
  p.evaluate("showCommandery('益州/1','orders')")
  assert p.get_by_text('自治郡府任用',exact=True).count()
  p.locator('#appointRole').select_option('益州/1|都尉')
  p.locator('[data-appoint]').click()
  rid=p.evaluate("ledger.requests.at(-1).id")
  p.evaluate("showEmpire('papers')")
  assert p.locator(f'[data-review="{rid}"]').count()==0
  p.evaluate("ledger.advanceQuarter();showCommandery('益州/1','papers')")
  assert p.locator(f'[data-review="{rid}"][data-agency="太守"]').count()==1
  p.locator(f'[data-review="{rid}"]').click()
  assert p.evaluate(f"ledger.requests.find(r=>r.id==={rid}).status")=='已完成'
  p.evaluate("showCommandery('益州/1','fiscal')")
  assert '本府不受原上级征解' in p.locator('#detail').inner_text()
  assert p.evaluate("ledger.fiscal('益州/1').rate===null")
  p.evaluate("showProvince('豫州','fiscal')")
  assert '本府不受原上级征解' in p.locator('#detail').inner_text()
  assert p.evaluate("ledger.fiscal('豫州').rate===null")
  p.evaluate("showCommandery('益州/1','land')")
  p.screenshot(path="tools/v031-land-qa.png")
  # Settings are tested in this isolated browser profile, not in the user's actual game.
  p.on("dialog",lambda d:d.accept())
  previous_year=p.evaluate("ledger.year")
  previous_population=p.evaluate("ledger.land('益州/1').population")
  p.locator('#settingsButton').click()
  p.locator('[data-settings-act=save]').click()
  p.wait_for_function("document.querySelector('#settings-feedback')?.textContent.includes('已保存')")
  p.evaluate("ledger.settle();refreshAfterStateChange()")
  assert p.evaluate("ledger.year")==previous_year+1
  p.locator('#settingsButton').click()
  p.locator('[data-settings-act=load]').click()
  p.wait_for_function("!document.querySelector('#settings-feedback')?.textContent.includes('正在安全读写') && document.querySelector('#settings-feedback')?.textContent.includes('已')")
  assert p.evaluate("ledger.year")==previous_year
  assert p.evaluate("ledger.land('益州/1').population")==previous_population
  p.locator('[data-settings-act=restart]').click()
  p.wait_for_function("!document.querySelector('#settings-feedback')?.textContent.includes('正在安全读写') && document.querySelector('#settings-feedback')?.textContent.includes('已')")
  assert p.evaluate("ledger.year")==1
  assert p.evaluate("ledger.land('益州/1').population")==p.evaluate("LAND_DATA['益州/1'].population")
  assert p.evaluate("ledger.realm('益州/1')")== '帝国'
  p.locator('[data-settings-act=backup]').click()
  p.wait_for_function("!document.querySelector('#settings-feedback')?.textContent.includes('正在安全读写') && document.querySelector('#settings-feedback')?.textContent.includes('已')")
  assert p.evaluate("ledger.year")==previous_year
  assert p.evaluate("ledger.realm('益州/1')")=='益州/1'
  p.screenshot(path="tools/v031-settings-qa.png")
  p.set_viewport_size({"width":768,"height":800})
  p.locator('#settingsButton').click()
  assert p.evaluate("document.querySelector('.settings-body').scrollWidth <= document.querySelector('.settings-body').clientWidth+2")
  assert not errs,errs
  print("V0.3.1 polity, population, local appointment, settings save/load/restart and real UI OK")
  b.close()
if __name__=="__main__":verify()
