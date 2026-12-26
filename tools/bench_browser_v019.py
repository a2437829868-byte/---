# Isolated browser timing; no interaction with a user's actual saved game.
from pathlib import Path
from statistics import median
from playwright.sync_api import sync_playwright
import sys
roots=[Path(x).resolve() for x in sys.argv[1:]] or [Path(__file__).resolve().parents[1]]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge')
    for root in roots:
        page=browser.new_page(viewport={'width':1440,'height':900})
        page.goto((root/'ui/map.html').as_uri())
        page.wait_for_selector('#r18-development')
        result=page.evaluate('''()=>{function m(f,n){const t=[];for(let i=0;i<n;i++){const start=performance.now();f();t.push(performance.now()-start)}return t.map(x=>Math.round(x*10)/10)}return {contacts:m(()=>ledger.interactionContacts(),9),dossier:m(()=>roleHome(),4),studySelected:D.people.filter(p=>p.development?.path).length,firstQuarter:m(()=>ledger.advanceQuarter(),1)}}''')
        print(root, result, 'contact median',round(median(result['contacts']),1),'dossier median',round(median(result['dossier']),1),flush=True)
        page.close()
    browser.close()
