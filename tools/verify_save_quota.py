
from pathlib import Path
from playwright.sync_api import sync_playwright
def verify():
 with sync_playwright() as pw:
  b=pw.chromium.launch(channel="msedge")
  p=b.new_page()
  p.goto(Path("ui/map.html").resolve().as_uri()+"?demo=state")
  p.evaluate("ledger.settle();refreshAfterStateChange()")
  before=p.evaluate("ledger.land('直隶/1').population")
  # Simulate the real localStorage failure on every slot, without touching user browser data.
  p.evaluate("""() => {const orig=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.startsWith('dynasty-'))throw new DOMException('test full quota','QuotaExceededError');return orig.call(this,k,v);}}""")
  p.on("dialog",lambda d:d.accept())
  p.locator("#settingsButton").click()
  p.locator('[data-settings-act="save"]').click()
  p.wait_for_function("document.querySelector('#settings-feedback')?.textContent.includes('已保存')",timeout=10000)
  p.locator('[data-settings-act="restart"]').click()
  p.wait_for_function("ledger.year===1",timeout=10000)
  p.locator('[data-settings-act="backup"]').click()
  p.wait_for_function("ledger.year===2",timeout=10000)
  assert p.evaluate("ledger.land('直隶/1').population")==before
  p.locator('[data-settings-act="restart"]').click()
  p.wait_for_function("ledger.year===1",timeout=10000)
  p.locator('[data-settings-act="load"]').click()
  p.wait_for_function("ledger.year===2",timeout=10000)
  p.evaluate("async()=>{ledger.settle();refreshAfterStateChange();await autoSaveQueue}")
  after=p.evaluate("ledger.land('直隶/1').population")
  assert p.evaluate("ledger.year")==3 and after>before
  # Prove that even if the old localStorage slot is stale, reload restores the newer database archive.
  dbYear=p.evaluate("async()=>JSON.parse(await GAME_SAVE_STORE.readDb(SAVE_KEY)).year")
  assert dbYear==3
  p.reload();p.wait_for_function("ledger.year===3",timeout=10000)
  assert p.evaluate("ledger.land('直隶/1').population")==after
  # Real prolonged game snapshot, large enough for duplicated storage to be costly.
  p.evaluate("async()=>{for(let i=0;i<25;i++)ledger.settle();saveGame();await autoSaveQueue}")
  longyear=p.evaluate("ledger.year")
  p.evaluate("""() => {const orig=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.startsWith('dynasty-'))throw new DOMException('test full quota','QuotaExceededError');return orig.call(this,k,v);}}""")
  p.locator("#settingsButton").click()
  p.locator('[data-settings-act="save"]').click()
  p.wait_for_function("document.querySelector('#settings-feedback')?.textContent.includes('已保存')",timeout=10000)
  p.locator('[data-settings-act="restart"]').click()
  p.wait_for_function("ledger.year===1",timeout=10000)
  p.locator('[data-settings-act="backup"]').click()
  p.wait_for_function("ledger.year==="+str(longyear),timeout=10000)
  b.close()
  print("Full localStorage: durable manual, backup, restart, restore and reload OK")
if __name__=="__main__":verify()
