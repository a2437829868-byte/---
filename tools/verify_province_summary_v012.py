from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile

root = Path(__file__).resolve().parents[1]
qa = Path(tempfile.gettempdir()) / 'dynasty-province-qa-v012'
qa.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='msedge')
    for w, h in [(1440, 900), (390, 844)]:
        page = browser.new_page(viewport={'width': w, 'height': h})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((root/'ui/map.html').as_uri())
        page.wait_for_selector('.r10-profile')
        page.click('[data-role-picker]')
        actor = page.evaluate("A.provinces['直隶'].州牧.actor")
        page.locator(f'[data-role-choose="{actor}"]').click()
        page.evaluate("roleArea('直隶','summary')")
        page.wait_for_selector('[data-province-dashboard]')
        keys = page.evaluate("ledger.subordinates('直隶').filter(k=>roleAccess.canRead(k,'fiscal'))")
        cards = page.locator('[data-province-county]')
        assert cards.evaluate_all("nodes=>nodes.map(n=>n.dataset.provinceCounty)") == keys
        assert page.locator('.r103-tabs button').count() == 7
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.screenshot(path=str(qa/f'overview-{w}.png'))
        cards.first.scroll_into_view_if_needed()
        page.screenshot(path=str(qa/f'county-{w}.png'))
        bbox = page.locator('.r103-area-heading').bounding_box()
        for tab, selector in [('fiscal','.v03-admin'), ('land','.v03-register'), ('military','.v03-pay'), ('orders','[data-role-command]')]:
            page.locator(f'.r112-province-dashboard button[data-role-tab="{tab}"][data-role-area="直隶"]').first.click()
            page.wait_for_selector(selector)
            after = page.locator('.r103-area-heading').bounding_box()
            assert abs(after['y'] - bbox['y']) < 1, (tab, bbox, after)
            page.locator('.r103-tabs [data-role-tab="summary"]').click()
            page.wait_for_selector('[data-province-dashboard]')
        first = keys[0]
        for tab in ['summary','fiscal','land','military']:
            if tab != 'summary':
                fold=page.locator(f'[data-province-county="{first}"] details[data-r27-fold]')
                if fold.count() and fold.get_attribute('open') is None: fold.locator(':scope > summary').click()
            page.locator(f'[data-province-county="{first}"] button[data-role-tab="{tab}"]').click()
            assert page.locator('.r103-tabs .on').get_attribute('data-role-tab') == tab
            assert page.locator('[data-fixed-area-title]').get_attribute('data-fixed-area-title') == first
            page.evaluate("roleArea('直隶','summary')")
        # Change only the isolated test context: independent counties exit summary data and links.
        page.evaluate("(k)=>{ledger.books[k].status='独立';roleArea('直隶','summary')}", first)
        assert page.locator(f'[data-province-county="{first}"]').count() == 0
        assert cards.count() == len(keys) - 1
        assert page.evaluate("!roleAccess.canRead('豫州','fiscal')")
        assert not errors, errors
        page.close()
    browser.close()
print('Province summary: desktop/mobile, permitted county coverage, fixed heading, summary links, independent county exclusion PASS')
