"""Deterministic appointments and local garrisons for the thirteen provinces."""
import json
import random
from pathlib import Path
from . import rules

ROOT = Path(__file__).resolve().parents[1]
GATES = ['萧关','大散关','武关','潼关','剑门关','井陉关','雁门关','玉门关','夔门','榆关']

# Cross-dynasty scenario appointments, not claims of historical postings.
FERRY_COMMANDERS = {
    '蒲津渡':'韩信', '风陵渡':'徐晃', '孟津渡':'岳飞', '白马津':'关羽',
    '沙市渡':'周瑜', '城陵矶渡':'鲁肃', '采石渡':'虞允文', '瓜洲渡':'韩世忠',
}

def fill(people, a, counties):
    rng = random.Random(806)
    pool = sorted((p for p in people.values() if not p['office']), key=lambda p:(p['admin'],p['id']))
    names = {p['name'] for p in people.values()}
    provinces = list(a['provinces'])
    names.update(FERRY_COMMANDERS.values())
    def recruit(role, area, level, troops=0):
        if pool and not troops:
            p = pool.pop()
        else:
            while True:
                name = (rng.choice('周吴郑王冯陈褚卫蒋沈韩杨朱秦尤许何吕施张孔曹严华金魏陶姜戚谢邹喻柏窦章苏潘葛范彭鲁韦马方任袁柳史唐薛雷贺倪顾孟黄杜陆程裴李崔卢萧高')
                        +rng.choice('子文伯景明世仲承思彦元绍知延云季弘怀长清守少建修怀敬允道德靖')
                        +rng.choice('远衡靖衡平信谦宁德安廉直诚方义和昭泽贤武肃朗穆义简忠达毅宣光礼然渊峻威之仁璋恭仪恪迁'))
                if name not in names:break
            names.add(name)
            age=rng.randint(24,56)
            dims={k:rng.randint(38,91) for k in rules.SIX_DIMS}
            if troops:
                for key in ['体质','意志']:dims[key]=rng.randint(63,95)
            home=rng.choice(provinces)
            pid=f'P{len(people)+1:04d}'
            p=people[pid]=dict(id=pid,name=name,sex='男',age=age,birth_day=-age*365-rng.randrange(365),
                home=home,origin_location=home,kind='武' if troops else '文',dims=dims,
                admin=rules.admin_ability(dims),life_expectancy=rules.life_expectancy(dims),
                remaining_years=rules.remaining_years(dims,age))
        p.update(office=role,area=area)
        seat=dict(office=role,level=level,area=area,actor=p['id'],name=p['name'],admin=p['admin'])
        if troops:
            horses=round(troops*rng.uniform(.06,.29))
            seat.update(troops=troops,horses=horses)
            p.update(troops=troops,horses=horses)
        return seat
    # Preserve the opening seed and all existing identities when reducing five seats to four.
    candidates=[]
    for name,prov in a['provinces'].items():
        for role in ('州别驾','护州中郎将','候任','刺史'):
            seat=recruit(role,name,'州',rng.randrange(35,85)*100 if role=='护州中郎将' else 0)
            if role=='候任':
                people[seat['actor']].update(office=None,area=None)
                candidates.append(seat['actor'])
            else:
                prov[role]=seat
    a['staff']={}
    for key,county in counties.items():
        n=round(int(county['population'])*rng.uniform(.001,.0025)/50)*50
        a['staff'][key]={role:recruit(role,key,'郡',max(n,300) if role=='都尉' else 0)
                         for role,*_ in rules.COMMANDERY_OFFICES[1:]}
    network=json.loads((ROOT/'ui/routes.js').read_text(encoding='utf8').split(' = ',1)[1].strip().rstrip(';'))
    assert all(post[4]=='渡' for post in network['posts'])
    a['posts']={}
    for name in GATES:
        a['posts'][name]=recruit('关将',name,'要津',rng.randrange(10,37)*100)
    # Fixed opening-scenario profiles retain IDs, attributes and troops across map changes.
    profiles=json.loads((ROOT/'data/ferry_profiles.json').read_text(encoding='utf8'))
    assert set(profiles)==set(FERRY_COMMANDERS)=={post[0] for post in network['posts']}
    for post in network['posts']:
        area=post[0]
        p=dict(profiles[area])
        pid=p['id']
        assert pid not in people and p['name']==FERRY_COMMANDERS[area]
        p.update(office='渡将',area=area,admin=rules.admin_ability(p['dims']),
                 life_expectancy=rules.life_expectancy(p['dims']),
                 remaining_years=rules.remaining_years(p['dims'],p['age']))
        people[pid]=p
        a['posts'][area]=dict(office='渡将',level='要津',area=area,actor=pid,name=p['name'],
                              admin=p['admin'],troops=p['troops'],horses=p['horses'])
    a['unassigned']=candidates
    assert not pool
