"""V0.3 geographical endowment invariants for the 143-game-county scenario."""
from collections import Counter
from pathlib import Path
import csv
import json
import unittest

ROOT = Path(__file__).resolve().parents[1]

class LandTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with (ROOT / 'data/commanderies.csv').open(encoding='utf-8-sig') as handle:
            cls.counties = {r['id']: r for r in csv.DictReader(handle)}
        cls.land = json.loads((ROOT / 'data/land-endowments.json').read_text(encoding='utf-8'))

    def test_all_counties_and_population(self):
        self.assertEqual(len(self.land), 143)
        self.assertEqual(set(self.land), set(self.counties))
        self.assertEqual(sum(r['population'] for r in self.land.values()), 60_000_000)
        self.assertTrue(all(type(r['population']) is int and r['population'] > 0 for r in self.land.values()))

    def test_territory_and_land_caps(self):
        for key,r in self.land.items():
            with self.subTest(key=key):
                self.assertGreater(r['areaKm2'],100)
                self.assertTrue(0 < r['arableCap'] <= r['areaKm2']*1500)
                self.assertTrue(0 < r['cultivated'] <= min(r['arableCap'],r['population']*6))
                self.assertTrue(.45 <= r['fertility'] <= 1.4)
                self.assertTrue(r['source'] and r['terrain'] and r['reference'])
        from tools.build_land import map_areas
        totals=Counter()
        for k,r in self.land.items():totals[k.split('/')[0]]+=r['areaKm2']
        _,provinces=map_areas()
        self.assertEqual(dict(totals),provinces)

    def test_historical_and_geographical_variation(self):
        r=self.land
        self.assertGreater(r['益州/1']['population'],10*r['凉州/4']['population'])
        self.assertGreater(r['益州/1']['fertility'],r['凉州/4']['fertility'])
        self.assertGreater(r['益州/1']['population'],r['益州/10']['population'])
        self.assertGreater(r['豫州/1']['population'],r['凉州/1']['population'])
        self.assertLess(r['凉州/4']['arableCap']/r['凉州/4']['areaKm2'],r['直隶/1']['arableCap']/r['直隶/1']['areaKm2'])
        self.assertLess(sum(x['population'] for k,x in r.items() if k.startswith('凉州/')),2_000_000)
        self.assertGreater(len({x['fertility'] for x in r.values()}),15)

    def test_browser_data_matches(self):
        body=(ROOT/'ui/land-data.js').read_text(encoding='utf-8')
        self.assertTrue(body.startswith('window.LAND_DATA = '))
        self.assertEqual(json.loads(body.split('=',1)[1].strip().rstrip(';')), self.land)
