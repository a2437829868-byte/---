"""基线数据加载、校验与查询。只读，不写开局数据。"""

import csv
import json
from pathlib import Path

from . import rules

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"


class Store:
    def __init__(self, data_dir=DATA):
        data_dir = Path(data_dir)
        self.world = json.loads((data_dir / "zhonghua.json").read_text(encoding="utf-8"))
        self.people = json.loads((data_dir / "people.json").read_text(encoding="utf-8"))
        self.appointments = json.loads((data_dir / "appointments.json").read_text(encoding="utf-8"))
        with (data_dir / "commanderies.csv").open(encoding="utf-8-sig", newline="") as stream:
            self.commanderies = {r["id"]: r for r in csv.DictReader(stream)}
        self.by_id = {p["id"]: p for p in self.people}
        self.by_name = {p["name"]: p for p in self.people}
        self.catalog = rules.office_catalog()
        self.validate()

    def validate(self):
        provinces = self.world["provinces"]
        if self.world["levels"] != ["州", "郡"] or len(provinces) != 13:
            raise ValueError("政区口径不符：应为十三州、州郡两级")
        expected = {f"{p['name']}/{i}" for p in provinces
                    for i in range(1, p["commanderies"] + 1)}
        if set(self.commanderies) != expected or len(self.commanderies) != 143:
            raise ValueError("郡编号与州辖郡数不符，应为 143 郡")
        if sum(p["population"] for p in provinces) != 150_000_000:
            raise ValueError("开局总人口应为一亿五千万")
        for p in provinces:
            total = sum(int(r["population"]) for k, r in self.commanderies.items()
                        if k.startswith(p["name"] + "/"))
            if total != p["population"]:
                raise ValueError(f"{p['name']}郡人口合计不符")
        if len(self.people) != 260 or len(self.by_name) != 260:
            raise ValueError("初始人物应为 260 人且姓名唯一")
        for p in self.people:
            if set(p["dims"]) != set(rules.SIX_DIMS):
                raise ValueError(f"{p['id']} 六维属性不符")
            if any(not isinstance(v, int) or not 0 <= v <= 100 for v in p["dims"].values()):
                raise ValueError(f"{p['id']} 属性越界")
            if p["admin"] != rules.admin_ability(p["dims"]):
                raise ValueError(f"{p['id']} 行政能力与公式不符")
            if p["life_expectancy"] != rules.life_expectancy(p["dims"]):
                raise ValueError(f"{p['id']} 预期寿命与公式不符")
        assigned = [x["actor"] for x in self.appointments["court"]]
        assigned += [v["州牧"]["actor"] for v in self.appointments["provinces"].values()]
        assigned += [v["actor"] for v in self.appointments["commanderies"].values()]
        if len(assigned) != 178 or len(set(assigned)) != 178:
            raise ValueError("实任席位数或唯一性不符")
        if set(assigned) & set(self.appointments["unassigned"]):
            raise ValueError("实任与未任名单重叠")
        if len(assigned) + len(self.appointments["unassigned"]) != 260:
            raise ValueError("人物分配总数不符")
        if any(o["level"] in ("县", "乡") for o in self.catalog):
            raise ValueError("官制目录不得含县乡层级")

    def person(self, key):
        if key in self.by_id:
            return self.by_id[key]
        if key in self.by_name:
            return self.by_name[key]
        raise KeyError(key)

    def area(self, key):
        if key in self.commanderies:
            return {"id": key, "level": "郡", **self.commanderies[key]}
        for p in self.world["provinces"]:
            if key == p["name"]:
                return {"id": p["name"], "level": "州", "name": p["name"],
                        "population": p["population"], "geography": p["region"]}
        by_name = {r["name"]: k for k, r in self.commanderies.items()}
        if key in by_name:
            return self.area(by_name[key])
        raise KeyError(key)
