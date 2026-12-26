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
        self.assertEqual(sum(p["population"] for p in s.world["provinces"]), 60_000_000)

    def test_people_and_six_dims(self):
        s = self.store
        self.assertEqual(len(s.people), 10 + 13*4 + 143*3 + len(s.appointments["posts"]) + len(s.appointments["unassigned"]))
        self.assertEqual(len(s.by_name), len(s.people))
        for p in s.people:
            self.assertEqual(set(p["dims"]), set(rules.SIX_DIMS))
            self.assertEqual(p["admin"], rules.admin_ability(p["dims"]))
            self.assertEqual(p["life_expectancy"], rules.life_expectancy(p["dims"]))
            self.assertEqual(p["remaining_years"], rules.remaining_years(p["dims"], p["age"]))

    def test_appointments(self):
        s = self.store
        a = s.appointments
        self.assertEqual(len(a["court"]), 10)
        self.assertEqual(len(a["provinces"]), 13)
        self.assertEqual(len(a["commanderies"]), 143)
        self.assertEqual(len(a["unassigned"]), 25)
        self.assertEqual(a["court"][0]["actor"], "P0001")
        self.assertEqual(a["court"][0]["name"], "周承钧")
        self.assertEqual(next(x for x in a["court"] if x["office"] == "户部尚书")["actor"], "P0002")
        assigned = [x["actor"] for x in a["court"]]
        assigned += [v["州牧"]["actor"] for v in a["provinces"].values()]
        assigned += [v["actor"] for v in a["commanderies"].values()]
        self.assertEqual(len(set(assigned)), 166)
        for name,prov in a["provinces"].items():
            assigned.extend(prov[n]["actor"] for n,*_ in rules.PROVINCE_OFFICES[1:])
            self.assertGreater(prov["都督"]["troops"],0)
        for key in s.commanderies:
            assigned.extend(a["staff"][key][n]["actor"] for n,*_ in rules.COMMANDERY_OFFICES[1:])
            self.assertGreater(a["staff"][key]["都尉"]["troops"],0)
        assigned.extend(post["actor"] for post in a["posts"].values())
        self.assertEqual(len(assigned),len(set(assigned)))
        self.assertEqual(set(assigned)|set(a["unassigned"]),set(s.by_id))
        self.assertFalse(set(assigned) & set(a["unassigned"]))
        for p in s.people:
            self.assertEqual(bool(p["office"]), p["id"] in set(assigned))

    def test_roads_and_garrisons(self):
        import json
        from core.store import ROOT
        from core.staff import GATES
        def payload(file):
            return json.loads((ROOT/'ui'/file).read_text(encoding='utf8').split(' = ',1)[1].strip().rstrip(';'))
        net=payload('routes.js')
        self.assertEqual(payload('map-data.js')['appointments'],self.store.appointments)
        posts=GATES+[p[0] for p in net['posts']]
        self.assertEqual(set(posts),set(self.store.appointments['posts']))
        edges={i:set() for i in range(144+len(posts))}
        for a,b,major,line in net['paths']:
            self.assertGreater(len(line),1)
            edges[a].add(b)
            edges[b].add(a)
        for i in range(154,len(edges)):
            self.assertEqual(len(edges[i]),2)
        for mask in range(16):
            forbidden={144+i for i in range(4) if mask & (1<<i)}
            reached={143}
            queue=[143]
            while queue:
                x=queue.pop()
                for y in edges[x]-forbidden-reached:
                    reached.add(y)
                    queue.append(y)
            self.assertEqual(reached & set(range(143)),set(range(17,25)) if mask==15 else set(range(143)))

    def test_local_offices(self):
        from core.staff import FERRY_COMMANDERS
        a=self.store.appointments
        grades={o['name']:o['grade'] for o in self.store.catalog}
        self.assertEqual(grades['关将'],grades['渡将'])
        self.assertEqual({k:v['name'] for k,v in a['posts'].items() if v['office']=='渡将'}, FERRY_COMMANDERS)
        self.assertTrue(all('刺史' in p for p in a['provinces'].values()))
        self.assertTrue(all(set(s)=={'郡丞','都尉'} for s in a['staff'].values()))

    def test_only_passes_and_named_ferries(self):
        import json
        from core.store import ROOT
        from core.staff import GATES, FERRY_COMMANDERS
        data = json.loads((ROOT/'ui/routes.js').read_text(encoding='utf8').split(' = ',1)[1].strip().rstrip(';'))
        self.assertEqual(set(p[0] for p in data['posts']), set(FERRY_COMMANDERS))
        self.assertTrue(all(p[4]=='渡' for p in data['posts']))
        self.assertEqual(set(self.store.appointments['posts']), set(GATES) | set(FERRY_COMMANDERS))
        self.assertEqual(len(self.store.people), 534)
        self.assertFalse(any(p['office']=='桥尉' for p in self.store.people))
        self.assertNotIn('桥尉', {o['name'] for o in self.store.catalog})
        client = json.loads((ROOT/'ui/map-data.js').read_text(encoding='utf8').split(' = ',1)[1].strip().rstrip(';'))
        self.assertEqual(client['catalog'], self.store.catalog)
        self.assertEqual(client['people'], self.store.people)

    def test_named_ferry_commanders_keep_their_profiles(self):
        expected = {'城陵矶渡': ('P0529', '鲁肃', 1500, 432, 30), '采石渡': ('P0530', '虞允文', 2400, 498, 48), '风陵渡': ('P0531', '徐晃', 2900, 588, 39), '白马津': ('P0532', '关羽', 2200, 343, 42), '瓜洲渡': ('P0533', '韩世忠', 2500, 443, 55), '沙市渡': ('P0534', '周瑜', 3400, 783, 41), '蒲津渡': ('P0535', '韩信', 2200, 547, 48), '孟津渡': ('P0540', '岳飞', 1600, 125, 44)}
        self.assertEqual({p['area']:(p['id'],p['name'],p['troops'],p['horses'],p['age']) for p in self.store.people if p['office']=='渡将'}, expected)

    def test_office_rank_hierarchy(self):
        grades = {o['name']:o['grade'] for o in self.store.catalog}
        self.assertEqual(grades['皇帝'], '不入品')
        self.assertEqual(grades['中书令'], '正二品')
        self.assertEqual(grades['户部尚书'], '正三品')
        self.assertEqual(grades['州牧'], '从三品')
        self.assertEqual(grades['太守'], '正五品')
        self.assertEqual(grades['郡丞'], '从六品')
        self.assertEqual(grades['都尉'], '正六品')
        self.assertEqual(grades['关将'], '正七品')
        rank = self.store.world['grades']
        for high, low in [('中书令','吏部尚书'),('尚书令','户部尚书'),('吏部尚书','太守'),
                          ('州牧','州别驾'),('州牧','都督'),('州牧','刺史'),
                          ('州牧','太守'),('太守','郡丞'),
                          ('太守','都尉'),('都尉','关将'),('都尉','渡将')]:
            self.assertLess(rank.index(grades[high]), rank.index(grades[low]), (high,low))

    def test_office_catalog(self):
        catalog = self.store.catalog
        self.assertFalse([o for o in catalog if o["level"] in ("县", "乡")])
        names = {o["name"] for o in catalog}
        for required in ("中书令", "侍中", "尚书令", "吏部尚书", "户部尚书", "礼部尚书",
                         "兵部尚书", "刑部尚书", "工部尚书", "州牧", "太守"):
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
