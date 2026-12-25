"""Historical V0.4 roster contracts."""
import json
import unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
class PeopleV04Tests(unittest.TestCase):
    def test_all_historical_identities(self):
        old=json.loads((ROOT/'data/people.json').read_text(encoding='utf-8-sig'))
        new=json.loads((ROOT/'data/historical-people-v04.json').read_text(encoding='utf-8'))
        self.assertEqual(set(new),{p['id'] for p in old})
        self.assertEqual(len(new),534)
        self.assertEqual(len({p['name'] for p in new.values()}),534)
        for p in new.values():
            self.assertEqual(set(p['stats']),{'军事','行政','野心','廉洁','悟性','外交'})
            self.assertTrue(all(0<=v<=100 and type(v) is int for v in p['stats'].values()))
            self.assertIn(p['identity'],{'历史人物','演义人物'})
            self.assertTrue(p['era'] and p['reference'] and p['profile'])
    def test_regeneration(self):
        from tools.build_people_v04 import build
        new=json.loads((ROOT/'data/historical-people-v04.json').read_text(encoding='utf-8'))
        self.assertEqual(new,build())
