"""简化版命令行查询入口：py -3 -m ui.cli <命令> [参数]"""

import argparse
import json

from core.store import Store


def fmt(n):
    return f"{n:,}"


def overview(store):
    a = store.appointments
    aides = sum(len(s) for s in a['staff'].values()) + sum(
        1 for prov in a['provinces'].values() for v in prov.values()
        if isinstance(v,dict) and 'actor' in v and v['office']!='州牧')
    print(f"{store.world['name']} · 都{store.world['capital']} · 天子姓{store.world['imperial_surname']}")
    print(f"政区：{len(store.world['provinces'])} 州 / {len(store.commanderies)} 郡 / 人口 {fmt(sum(p['population'] for p in store.world['provinces']))}")
    print(f"人物：{len(store.people)} 人 / 实任 {len(store.people) - len(a['unassigned'])} 席 / 未任 {len(a['unassigned'])} 人")
    print(f"官制：中央三省六部 {len(store.appointments['court'])} 席，州牧 13 席，郡守 143 席；州郡属官 {aides} 席，驻防将领 {len(a['posts'])} 席")
    print("六维：" + "、".join(store.people[0]["dims"]) + "；行政能力=前五维加权，预期寿命由体质决定")


def provinces(store):
    for p in store.world["provinces"]:
        name = p["name"]
        seat = store.appointments["provinces"][name]["州牧"]
        print(f"{name}\t{p['commanderies']}郡\t{fmt(p['population'])}人\t州牧 {seat['name']}（{seat['actor']}，行政 {seat['admin']}）\t州司马 {store.appointments['provinces'][name]['州司马']['name']}\t州监察使 {store.appointments['provinces'][name]['州监察使']['name']}")


def commanderies(store, province=None):
    for key, r in store.commanderies.items():
        if province and not key.startswith(province + "/"):
            continue
        holder = store.appointments["commanderies"][key]
        print(f"{key}\t{r['name']}\t{fmt(int(r['population']))}人\t{r['geography']}\t郡守 {holder['name']}（{holder['actor']}，行政 {holder['admin']}）\t郡丞 {store.appointments['staff'][key]['郡丞']['name']}\t郡尉 {store.appointments['staff'][key]['郡尉']['name']} 驻军 {store.appointments['staff'][key]['郡尉']['troops']}")


def person(store, key):
    p = store.person(key)
    print(f"{p['id']} {p['name']}（{p['sex']}，{p['age']}岁，{p['home']}，{p['kind']}）")
    print("六维：" + "  ".join(f"{k} {v}" for k, v in p["dims"].items()))
    print(f"行政能力 {p['admin']} / 100   预期寿命 {p['life_expectancy']} 岁   余寿约 {p['remaining_years']} 岁")
    print(f"任职：{p['office'] or '未任'}   辖区：{p['area'] or '—'}")


def offices(store):
    for o in store.catalog:
        print(f"{o['level']}\t{o['org']}\t{o['name']}\t{o['grade']}\t{'主官' if o['primary'] else '属官'}\t{'|'.join(o['rights'])}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["overview", "provinces", "commanderies", "person", "offices"])
    parser.add_argument("arg", nargs="?", help="州名或人物编号/姓名")
    args = parser.parse_args()
    store = Store()
    if args.command == "overview":
        overview(store)
    elif args.command == "provinces":
        provinces(store)
    elif args.command == "commanderies":
        commanderies(store, args.arg)
    elif args.command == "person":
        if not args.arg:
            parser.error("person 需要人物编号或姓名")
        person(store, args.arg)
    elif args.command == "offices":
        offices(store)


if __name__ == "__main__":
    main()
