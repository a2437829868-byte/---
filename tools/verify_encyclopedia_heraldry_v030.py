from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
root=Path(__file__).resolve().parents[1]
qa=Path(tempfile.gettempdir())/'dynasty-encyclopedia-heraldry-v030';qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 for w,h in [(1440,900),(390,844)]:
  p=b.new_page(viewport={'width':w,'height':h},has_touch=w<400)
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto((root/'ui/map.html').as_uri());p.wait_for_selector('.r10-profile')
  p.locator('#r282-encyclopedia-open').click();modal=p.locator('#r282-encyclopedia');modal.wait_for()
  q=modal.locator('input[type=search]');article=modal.locator('.r282-article')
  def open_entry(term,eid):
   q.fill(term);modal.locator(f'[data-r282-entry="{eid}"]').click()
  checked=[('中华帝国','empire','帝国','[data-r281-heraldry="empire"]'),('直隶','province-直隶','直隶','[data-r281-heraldry="province"]'),('豫州','province-豫州','豫州','[data-r281-heraldry="province"]'),('冀州','province-冀州','冀州','[data-r281-heraldry="province"]'),('京兆郡','county-直隶/1','京兆','[data-r272-region-kind="seal"]'),('长陵郡','county-直隶/2','长陵','[data-r272-region-kind="seal"]'),('萧关','gate-萧关','萧关','[data-r272-region-kind="gate"]'),('蒲津渡','post-蒲津渡','蒲津渡','[data-r272-region-kind="ferry"]')]
  icons=[]
  for name,eid,short,selector in checked:
   open_entry(name,eid);header=article.locator('.r282-regionhero');svg=header.locator('svg'+selector)
   assert svg.count()==1,(eid,'official region emblem missing')
   assert short in svg.text_content() or short in svg.locator('title').text_content()
   if eid.startswith('county'):assert svg.locator('.r272-seal-char').text_content()==short
   if eid.startswith('province'):icons.append(svg.evaluate('e=>e.innerHTML'))
   p.screenshot(path=str(qa/f'{eid.replace("/","-")}-{w}.png'))
  assert len(set(icons))==3
  open_entry('中华帝国','empire')
  reg=article.locator('[data-r282-link="province-直隶"]')
  assert reg.locator('svg[data-r281-heraldry="province"]').count()==1
  if w<400:article.locator('[data-r282-peek="province-直隶"]').tap()
  else:reg.hover()
  tip=modal.locator('.r282-preview');tip.wait_for();assert tip.locator('svg[data-r281-heraldry="province"]').count()==1
  p.screenshot(path=str(qa/f'preview-{w}.png'))
  p.keyboard.press('Escape');assert modal.is_visible()
  p.keyboard.press('Escape');assert not modal.is_visible()
  # Confirm identical formal UI primitives are rendered in the normal authorized screen.
  p.evaluate("()=>roleArea('直隶','summary')")
  p.wait_for_selector('.r16-kpi');assert p.locator('.r27-region-jump').count()>0
  p.screenshot(path=str(qa/f'formal-management-{w}.png'))
  assert not errors,errors
  p.close()
 b.close()
 print('formal imperial/province/county/gate/ferry heraldry in encyclopedia and hover+touch PASS')
