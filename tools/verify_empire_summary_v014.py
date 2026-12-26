from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
r=Path(__file__).resolve().parents[1];qa=Path(tempfile.gettempdir())/'dynasty-empire-summary-v014';qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 for office,w in [('中书令',1440),('中书令',390),('皇帝',1440),('皇帝',390),('户部尚书',1440),('兵部尚书',390)]:
  p=b.new_page(viewport={'width':w,'height':900 if w>400 else 844});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto((r/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
  actor=p.evaluate("(office)=>A.court.find(o=>o.office===office).actor",office)
  p.click('[data-role-picker]');p.locator(f'[data-role-choose="{actor}"]').first.click()
  p.evaluate("roleArea('帝国','summary')")
  p.wait_for_selector('[data-empire-dashboard]',timeout=5000)
  assert p.locator('[data-empire-dashboard]').count()==1
  assert p.locator('[data-empire-office]').count()>0
  expected=p.evaluate("W.provinces.map(p=>p.name).filter(k=>ledger.realm(k)==='帝国'&&ledger.parent(k)==='帝国')")
  assert p.locator('[data-empire-province]').evaluate_all("nodes=>nodes.map(n=>n.dataset.empireProvince)")==expected
  txt=p.locator('[data-empire-dashboard]').inner_text()
  if office in ['中书令','皇帝','户部尚书']:assert '朝廷实辖合并收支' in txt and '预计全年粮产' in txt
  else:assert '国库存钱' not in txt and '预计全年粮产' not in txt
  if office in ['中书令','皇帝','兵部尚书']:assert '中央机动军' in txt
  else:assert '中央机动军' not in txt
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
  p.screenshot(path=str(qa/f'{office}-{w}.png'))
  if office in ['中书令','皇帝']:
   p.locator('[data-empire-province]').first.scroll_into_view_if_needed();p.screenshot(path=str(qa/f'{office}-states-{w}.png'))
   state=expected[0]
   p.locator(f'[data-empire-province="{state}"] button[data-role-tab="fiscal"]').click()
   p.wait_for_selector('.v03-admin');assert p.locator('[data-fixed-area-title]').get_attribute('data-fixed-area-title')==state
   p.evaluate("roleArea('帝国','summary')")
   p.locator('[data-empire-office="中书令"]').first.click();assert '中书令' in p.locator('#detail').inner_text()
   p.evaluate("(k)=>{ledger.books[k].status='独立';roleArea('帝国','summary')}",state)
   assert p.locator(f'[data-empire-province="{state}"]').count()==0
  assert not errors,errors
  print(office,w,'PASS',flush=True);p.close()

 # In a fresh browser context, advance one full game year and confirm actual data, then exclude an independent county.
 p=b.new_page(viewport={'width':1440,'height':900});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto((r/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
 p.evaluate("(()=>{for(let i=0;i<4;i++)ledger.advanceQuarter();roleArea('帝国','summary')})()")
 p.wait_for_selector('[data-empire-dashboard]')
 totals=p.evaluate("ledger.fiscal('帝国').consolidated.last")
 assert totals and totals['money']['totalIncome']>=0
 assert p.locator('[data-empire-dashboard]').get_by_text('上一年实际收入',exact=True).count()==4
 assert '尚未结算' not in p.locator('[data-empire-dashboard] .r102-budget-grid').last.inner_text()
 k=p.evaluate("ledger.subordinates('直隶')[0]")
 before=p.evaluate("Object.keys(CM).filter(k=>ledger.realm(k)==='帝国').length")
 p.evaluate("(k)=>{ledger.books[k].status='独立';roleArea('帝国','summary')}",k)
 assert p.evaluate("Object.keys(CM).filter(k=>ledger.realm(k)==='帝国').length")==before-1
 assert str(before-1)+' 郡' in p.locator('.r102-quickstrip').inner_text()
 assert not errors,errors
 p.close()
 print('年度实绩与独立郡汇总排除 PASS',flush=True)
 b.close()
print(qa)
