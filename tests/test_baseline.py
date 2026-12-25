"""简化版基线验收测试：py -3 -m unittest discover -s tests -v"""

import unittest

from core import rules
from core.store import Store


class BaselineTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.store = Store()

    def test_map_scale(self):
        s = self.store
        self.assertEqual(len(s.world["provinces"]), 13)
        self.assertEqual(len(s.commanderies), 143)
        self.assertEqual(s.world["levels"], ["州", "郡"])
        self.assertEqual(sum(p["population"] for p in s.world["provinces"]), 150_000_000)

    def test_people_and_six_dims(self):
        s = self.store
        self.assertEqual(len(s.people), 260)
        self.assertEqual(len(s.by_name), 260)
        for p in s.people:
            self.assertEqual(set(p["dims"]), set(rules.SIX_DIMS))
            self.assertEqual(p["admin"], rules.admin_ability(p["dims"]))
            self.assertEqual(p["life_expectancy"], rules.life_expectancy(p["dims"]))
            self.assertEqual(p["remaining_years"], rules.remaining_years(p["dims"], p["age"]))

    def test_appointments(self):
        s = self.store
        a = s.appointments
        self.assertEqual(len(a["court"]), 22)
        self.assertEqual(len(a["provinces"]), 13)
        self.assertEqual(len(a["commanderies"]), 143)
        self.assertEqual(len(a["unassigned"]), 82)
        self.assertEqual(a["court"][0]["actor"], "P0001")
        self.assertEqual(a["court"][0]["name"], "周承钧")
        self.assertEqual(next(x for x in a["court"] if x["office"] == "户部尚书")["actor"], "P0002")
        assigned = [x["actor"] for x in a["court"]]
        assigned += [v["州牧"]["actor"] for v in a["provinces"].values()]
        assigned += [v["actor"] for v in a["commanderies"].values()]
        self.assertEqual(len(set(assigned)), 178)
        self.assertFalse(set(assigned) & set(a["unassigned"]))
        for p in s.people:
            self.assertEqual(bool(p["office"]), p["id"] in set(assigned))

    def test_office_catalog(self):
        catalog = self.store.catalog
        self.assertFalse([o for o in catalog if o["level"] in ("县", "乡")])
        names = {o["name"] for o in catalog}
        for required in ("中书令", "侍中", "尚书令", "吏部尚书", "户部尚书", "礼部尚书",
                         "兵部尚书", "刑部尚书", "工部尚书", "州牧", "郡守"):
            self.assertIn(required, names)

    def test_area_and_person_lookup(self):
        s = self.store
        self.assertEqual(s.person("P0001")["name"], "周承钧")
        self.assertEqual(s.person("周承钧")["id"], "P0001")
        self.assertEqual(s.area("京兆郡")["id"], "直隶/1")
        self.assertEqual(s.area("直隶")["level"], "州")
        for key in s.commanderies:
            self.assertIn(key, s.appointments["commanderies"])


if __name__ == "__main__":
    unittest.main()
