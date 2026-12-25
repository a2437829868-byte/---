"""从原《庙堂与江湖》开局库抽取简化版基线数据。

用法：py -3 tools/build_data.py <原项目根目录>
输出：data/zhonghua.json、data/commanderies.csv、data/people.json、
      data/appointments.json、ui/map-data.js
只读原项目，不修改源文件。
"""

import csv
import json
import shutil
import sqlite3
import sys
from contextlib import closing
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from core import rules  # noqa: E402


def load_source(source):
    source = Path(source)
    zhonghua = json.loads((source / "data" / "zhonghua.json").read_text(encoding="utf-8"))
    with (source / "data" / "commanderies.csv").open(encoding="utf-8-sig", newline="") as stream:
        commanderies = {r["id"]: r for r in csv.DictReader(stream)}
    with closing(sqlite3.connect(source / "data" / "characters.db")) as db:
        rows = db.execute(
            "SELECT id, name, sex, birth_day, home, kind, alive, status, location "
            "FROM character ORDER BY id"
        ).fetchall()
        aptitudes = {}
        for actor, name, value in db.execute("SELECT actor, name, value FROM character_aptitude"):
            aptitudes.setdefault(actor, {})[name] = value
    return zhonghua, commanderies, rows, aptitudes


def build_people(rows, aptitudes):
    people = {}
    for cid, name, sex, birth_day, home, kind, alive, status, location in rows:
        if alive != 1:
            continue
        dims = {d: aptitudes[cid][d] for d in rules.SIX_DIMS}
        age = -birth_day // 365
        people[cid] = {
            "id": cid,
            "name": name,
            "sex": sex,
            "birth_day": birth_day,
            "age": age,
            "home": home,
            "kind": kind,
            "origin_location": location,
            "dims": dims,
            "admin": rules.admin_ability(dims),
            "life_expectancy": rules.life_expectancy(dims),
            "remaining_years": rules.remaining_years(dims, age),
            "office": None,
            "area": None,
        }
    return people


def assign_offices(people, zhonghua):
    """固定皇帝与户部尚书，其余中枢、州牧、太守按行政能力降序择优，可复现。"""
    fixed = {"P0001": "朝廷/皇帝", "P0002": "户部/户部尚书"}
    pool = sorted(
        (p for cid, p in people.items() if cid not in fixed),
        key=lambda p: (-p["admin"], p["id"]),
    )
    cursor = 0

    def take():
        nonlocal cursor
        p = pool[cursor]
        cursor += 1
        return p

    def put(person, office, area, level):
        person["office"] = office
        person["area"] = area
        return {
            "office": office,
            "level": level,
            "area": area,
            "actor": person["id"],
            "name": person["name"],
            "admin": person["admin"],
        }

    appointments = {
        "court": [],
        "provinces": {},
        "commanderies": {},
        "unassigned": [],
    }
    for office_id, name, org, grade, rights in rules.COURT_OFFICES:
        if office_id == "朝廷/皇帝":
            person = people["P0001"]
        elif office_id == "户部/户部尚书":
            person = people["P0002"]
        else:
            person = take()
        appointments["court"].append(put(person, name, "全国", "中央"))

    provinces = zhonghua["provinces"]
    for p in provinces:
        province = p["name"]
        governor = take()
        appointments["provinces"][province] = {
            "population": p["population"],
            "commanderies": p["commanderies"],
            "region": p["region"],
            "resources": p["resources"],
            "州牧": put(governor, "州牧", province, "州"),
        }
        for i in range(1, p["commanderies"] + 1):
            key = f"{province}/{i}"
            holder = take()
            appointments["commanderies"][key] = put(holder, "太守", key, "郡")
    appointments["unassigned"] = [p["id"] for p in pool[cursor:]]
    return appointments


def main():
    if len(sys.argv) != 2:
        raise SystemExit("用法：py -3 tools/build_data.py <原项目根目录>")
    zhonghua, commanderies, rows, aptitudes = load_source(sys.argv[1])
    people = build_people(rows, aptitudes)
    assert len(people) == 260, f"初始人物应为 260 人，实得 {len(people)}"
    assert len(commanderies) == 143, f"郡数应为 143，实得 {len(commanderies)}"
    assert len(zhonghua["provinces"]) == 13, "州数应为 13"

    simplified = {
        "name": zhonghua["name"],
        "capital": zhonghua["capital"],
        "capital_province": zhonghua["capital_province"],
        "imperial_surname": zhonghua["imperial_surname"],
        "levels": ["州", "郡"],
        "grades": zhonghua["grades"],
        "peerages": zhonghua["peerages"],
        "capital_commandery": zhonghua["capital_commandery"],
        "provinces": [
            {k: p[k] for k in ("name", "region", "population", "commanderies", "resources")}
            for p in zhonghua["provinces"]
        ],
    }
    appointments = assign_offices(people, zhonghua)

    from core.staff import fill
    fill(people,appointments,commanderies)
    data = ROOT / "data"
    land = json.loads((data / "land-endowments.json").read_text(encoding="utf8"))
    for k, row in commanderies.items(): row["population"] = str(land[k]["population"])
    for p in simplified["provinces"]:
        p["population"] = sum(x["population"] for k, x in land.items() if k.startswith(p["name"]+"/"))
        appointments["provinces"][p["name"]]["population"] = p["population"]
    (data / "zhonghua.json").write_text(
        json.dumps(simplified, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    with (data / "commanderies.csv").open("w", encoding="utf8", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=list(next(iter(commanderies.values()))))
        writer.writeheader(); writer.writerows(commanderies.values())
    (data / "people.json").write_text(
        json.dumps(list(people.values()), ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    (data / "appointments.json").write_text(
        json.dumps(appointments, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    map_data = {
        "world": simplified,
        "commanderies": commanderies,
        "people": list(people.values()),
        "appointments": appointments,
        "catalog": rules.office_catalog(),
        "rules": {
            "six_dims": list(rules.SIX_DIMS),
            "admin_weights": rules.ADMIN_WEIGHTS,
            "base_lifespan": rules.BASE_LIFESPAN,
            "constitution_mid": rules.CONSTITUTION_MID,
            "constitution_gain": rules.CONSTITUTION_GAIN,
            "constitution_loss": rules.CONSTITUTION_LOSS,
        },
    }
    (ROOT / "ui" / "map-data.js").write_text(
        "window.LITE_DATA = " + json.dumps(map_data, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )
    filled = sum(1 for p in people.values() if p["office"])
    print(f"生成完成：13 州 / {len(commanderies)} 郡 / {len(people)} 人 / 实任 {filled} 席 / 未任 {len(appointments['unassigned'])} 人")


if __name__ == "__main__":
    main()
