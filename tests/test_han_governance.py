import unittest
from core.store import Store
from core import rules
class HanGovernanceTest(unittest.TestCase):
    def test_four_offices_and_candidates(self):
        s=Store(); a=s.appointments
        self.assertEqual([x[0] for x in rules.PROVINCE_OFFICES],['州牧','州别驾','护州中郎将','刺史'])
        self.assertEqual([x[0] for x in rules.COMMANDERY_OFFICES],['太守','都尉','郡丞'])
        self.assertEqual(len(s.people),534)
        self.assertEqual(len(a['unassigned']),13)
        self.assertEqual(sum(bool(p['office']) for p in s.people),521)
        self.assertTrue(all(s.by_id[i]['office'] is None for i in a['unassigned']))
        for prov in a['provinces'].values():
            self.assertEqual({k for k,v in prov.items() if isinstance(v,dict)}, {'州牧','州别驾','护州中郎将','刺史'})
        self.assertTrue(all(set(v)=={'郡丞','都尉'} for v in a['staff'].values()))
    def test_han_rank_and_independence(self):
        o={r['name']:r for r in rules.office_catalog()}
        self.assertEqual(o['刺史']['grade'],'正四品')
        self.assertEqual(o['护州中郎将']['grade'],'从四品')
        self.assertIn('独立呈报中央',o['刺史']['rights'])
        self.assertNotIn('直接任免',o['州牧']['rights'])
