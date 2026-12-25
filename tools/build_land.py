# -*- coding: utf-8 -*-
"""Build the V0.3 land endowment from the actual game map and Han census anchors.

The 143 commanderies are a fictional cross-period scenario, not the 103 Han
commanderies/kingdoms of AD 2. Use the census records from Hanshu Geography
(https://zh.wikisource.org/zh-hant/漢書/卷028) as population *weights*. A
historical unit may be apportioned among several game units, but it is never
counted twice. The final 60 million is a rounded scenario calibration, not a
claim that the game map has the same coverage as the Han census.

Territorial area is derived from the *rendered* province borders and county
seat coordinates in ui/map.html (not the older seeded scatter in atlas.js).
Convert the map coordinate basis into a Lambert cylindrical equal-area plane;
clip a nearest-seat partition to each province. This is an approximate game
territorial allocation, not reconstructed historical county boundaries. Terrain
classes are a county-by-county editorial assessment of the existing gazetteer,
not measured GIS land cover. A modern game mu (1/1500 km²) is used consistently.

Requirements: Python 3.10+, existing repo dependency Shapely, Node.js.
Run from the repo: python tools/build_land.py
"""
from collections import defaultdict
from pathlib import Path
import csv
import json
import math
import subprocess

ROOT = Path(__file__).resolve().parents[1]
REFERENCE = "https://zh.wikisource.org/zh-hant/漢書/卷028"
NATION = 60_000_000

# Each entry: Han census record name, AD 2 registered population, game county
# indices with relative split weights. Multiple historic units may be combined
# before distributing across a game region; such combining is explicitly named.
# Numbers are census anchors, not final game values.
ANCHORS = {
    "直隶": [
        ("京兆尹与弘农郡",682468+475954,[(1,60),(5,21),(8,19)]),
        ("左冯翊",917822,[(2,30),(4,43),(7,27)]),
        ("右扶风",836070,[(3,68),(6,32)]),
    ],
    "豫州": [
        ("颍川郡与河南郡",2210973+1740279,[(1,47),(8,21),(12,32)]),
        ("汝南郡与六安国",2596148+178616,[(2,30),(9,18),(10,8),(11,10),(13,19),(15,15)]),
        ("陈留郡",1509050,[(3,1)]),
        ("梁国与沛郡",106752+2030480,[(4,28),(5,43),(6,29)]),
        ("淮阳国",981423,[(7,58),(14,42)]),
    ],
    "兖州": [
        ("东郡",1659028,[(1,58),(8,42)]),
        ("山阳郡与鲁国",801288+607381,[(2,32),(7,29),(10,21),(11,18)]),
        ("济阴郡",1386278,[(3,49),(9,26),(12,25)]),
        ("东平国",607976,[(4,49),(6,51)]),
        ("泰山郡",726604,[(5,1)]),
    ],
    "雍州": [
        ("天水郡",261348,[(1,67),(8,33)]),
        ("陇西郡",236824,[(2,1)]),
        ("安定郡",143294,[(3,73),(9,27)]),
        ("北地郡与上郡",210688+606658,[(4,31),(5,35),(6,34)]),
        ("武都郡",235560,[(7,1)]),
    ],
    "凉州": [
        ("武威郡",76419,[(1,1)]),
        ("张掖郡",88731,[(2,86),(7,14)]),
        ("酒泉郡",76726,[(3,1)]),
        ("敦煌郡",38335,[(4,1)]),
        ("金城郡",149648,[(5,56),(6,29),(8,15)]),
    ],
    "冀州": [
        ("魏郡、广平国与河内郡",909655+198558+1067097,[(1,68),(10,32)]),
        ("巨鹿郡",827177,[(2,1)]),
        ("常山郡与真定国",677956+178616,[(3,49),(11,37),(14,14)]),
        ("中山国",668080,[(4,62),(12,38)]),
        ("信都国",304384,[(5,1)]),
        ("河间国",187662,[(6,1)]),
        ("清河郡",875422,[(7,1)]),
        ("赵国",349952,[(8,1)]),
        ("勃海郡",905119,[(9,1)]),
        ("平原郡",664543,[(13,1)]),
    ],
    "青州": [
        ("齐郡与甾川国",554444+227031,[(1,1)]),
        ("北海郡",593159,[(2,1)]),
        ("东莱郡",502693,[(3,65),(11,35)]),
        ("胶东国与高密国",323331+192536,[(4,62),(5,38)]),
        ("济南郡",642884,[(6,1)]),
        ("千乘郡",490720,[(7,51),(8,49)]),
        ("城阳国",205784,[(9,1)]),
        ("琅邪郡",1079100,[(10,1)]),
    ],
    "徐州": [
        ("楚国",497804,[(1,1)]),
        ("东海郡",1559357,[(2,37),(3,38),(10,25)]),
        ("广陵国",140722,[(4,1)]),
        ("临淮郡",1237764,[(5,35),(7,29),(8,13),(9,23)]),
        ("泗水国",119114,[(6,1)]),
    ],
    "并州": [
        ("太原郡",680488,[(1,1)]),
        ("上党郡",337766,[(2,1)]),
        ("雁门郡",293454,[(3,1)]),
        ("西河郡",698836,[(4,1)]),
        ("云中郡与五原郡",173270+231328,[(5,1)]),
        ("定襄郡与朔方郡",163144+136628,[(6,1)]),
        ("河东郡",962912,[(7,66),(8,34)]),
    ],
    "幽州": [
        ("广阳国",70658,[(1,1)]),
        ("涿郡",782764,[(2,1)]),
        ("上谷郡与代郡",117762+278754,[(3,1)]),
        ("渔阳郡",264116,[(4,1)]),
        ("右北平郡",320780,[(5,1)]),
        ("辽西郡",352325,[(6,69),(9,31)]),
        ("辽东郡",272539,[(7,64),(8,36)]),
    ],
    "荆州": [
        ("南阳郡",1942051,[(1,63),(8,24),(9,13)]),
        ("南郡",718540,[(2,78),(12,22)]),
        ("江夏郡",219218,[(3,70),(13,30)]),
        ("长沙国",235825,[(4,58),(10,23),(11,19)]),
        ("武陵郡",185758,[(5,1)]),
        ("零陵郡",139378,[(6,1)]),
        ("桂阳郡",156488,[(7,1)]),
    ],
    "扬州": [
        ("会稽郡",1032604,[(1,28),(2,22),(11,15),(12,17),(13,9),(14,9)]),
        ("丹阳郡",405171,[(3,77),(9,23)]),
        ("九江郡",780525,[(4,1)]),
        ("庐江郡",457333,[(5,1)]),
        ("豫章郡",351965,[(6,46),(7,18),(8,21),(10,15)]),
    ],
    "益州": [
        ("蜀郡",1245929,[(1,76),(10,8),(12,16)]),
        ("广汉郡",662249,[(2,70),(6,30)]),
        ("犍为郡",489486,[(3,69),(9,31)]),
        ("巴郡",708148,[(4,60),(7,25),(8,15)]),
        ("汉中郡",300614,[(5,1)]),
        ("越嶲郡",408405,[(11,1)]),
    ],
}

# Terrain category per game county ID in order (see data/commanderies.csv).
# name, potential arable share, fertility, development share, initial labor
# utilization (as fraction of the maximum 6 mu per registered person).
TERRAIN = {
    "C": ("京畿城郊",.27,1.13,.73,.53),
    "W": ("沃野灌渠",.48,1.22,.77,.84),
    "P": ("平原旱田",.47,1.05,.72,.79),
    "R": ("河湖圩田",.34,1.17,.65,.81),
    "H": ("山前台塬",.24,.88,.60,.69),
    "B": ("盆地河谷",.27,1.02,.66,.79),
    "L": ("丘陵溪谷",.14,.85,.52,.67),
    "M": ("山峡林地",.07,.67,.48,.57),
    "S": ("滨海盐碱",.14,.68,.54,.63),
    "G": ("草原牧地",.045,.65,.60,.63),
    "O": ("灌溉绿洲",.045,.90,.70,.79),
    "D": ("高寒荒漠",.013,.51,.45,.56),
    "I": ("蜀中沃土",.45,1.32,.74,.85),
    "Y": ("江南稻作",.33,1.23,.66,.83),
}
CODES = {
    "直隶": "C H W W B H W L",
    "豫州": "W R W P R W R H P L R W H P R",
    "兖州": "P R P R L R W P R W P W",
    "雍州": "B M H H G H M B G",
    "凉州": "O O O O B M D D",
    "冀州": "W R H W P R W B S W P R P M",
    "青州": "P P S B S W S S L L M",
    "徐州": "B P R R R L R S L P",
    "并州": "B B G H G G B B",
    "幽州": "W P G B L M B L S",
    "荆州": "B Y R Y M B M B M R L M R",
    "扬州": "Y Y L P R Y L R M B Y Y S B",
    "益州": "I B L L B L L M B M M M",
}


def distribute(total, weights):
    """Largest-remainder integer apportionment, stable ties by county ID."""
    total_weight = sum(weights)
    raw = [total*w/total_weight for w in weights]
    base = [math.floor(x) for x in raw]
    missing = total - sum(base)
    for i in sorted(range(len(raw)), key=lambda i: (-(raw[i]-base[i]),i))[:missing]:
        base[i] += 1
    assert sum(base) == total
    return base


def map_geometry():
    """Evaluate only the pure boundary / seat JavaScript data expressions."""
    html = (ROOT/"ui/map.html").read_text(encoding="utf-8")
    coast = (ROOT/"ui/coast.js").read_text(encoding="utf-8")
    boundary = html[html.index("const nodes={"):html.index("const outline=pts")]
    start = html.index("const seats={",html.index("// In commandery ID order."))
    seats = html[start:html.index("const provinces={},points=[]",start)]
    source = coast + "\n" + boundary + "\n" + seats + "\nconsole.log(JSON.stringify({regions,seats}));"
    raw = subprocess.run(["node","-"],input=source,text=True,encoding="utf-8",
                         capture_output=True,check=True)
    return json.loads(raw.stdout)


def equal_area(x, y):
    """Game map px inverse followed by cylindrical equal-area projection."""
    lon, lat = 94+x/38, 43-y/42
    r=6371.0088
    c=math.cos(math.radians(35))
    return (r*math.radians(lon-108)*c,
            r*(math.sin(math.radians(lat))-math.sin(math.radians(35)))/c)


def map_areas():
    from shapely.geometry import Polygon, Point
    from shapely.ops import nearest_points
    g=map_geometry()
    county, provincial={},{}
    for prov,path in g["regions"].items():
        poly=Polygon([equal_area(*pt) for pt in path])
        if not poly.is_valid: poly=poly.buffer(0)
        assert poly.area>0,prov
        points=[]
        center=poly.representative_point()
        for pt in g["seats"][prov]:
            p=Point(*equal_area(*pt))
            if not poly.covers(p):
                # A handful of cartographic labels touch/outside the line.
                # Snap the computational seed just inside; never change the map.
                q=nearest_points(poly,p)[0]
                p=Point(q.x+(center.x-q.x)*1e-7,q.y+(center.y-q.y)*1e-7)
            points.append((p.x,p.y))
        minx,miny,maxx,maxy=poly.bounds
        reach=10*math.hypot(maxx-minx,maxy-miny)+1000
        areas=[]
        for i,(px,py) in enumerate(points):
            cell=poly
            for j,(qx,qy) in enumerate(points):
                if i==j:continue
                dx,dy=qx-px,qy-py
                d=math.hypot(dx,dy)
                if d<1e-7:
                    raise ValueError(f"duplicate seed {prov}: {i,j}")
                nx,ny=dx/d,dy/d
                tx,ty=-ny,nx
                mx,my=(px+qx)/2,(py+qy)/2
                # Half plane closer to p than q (polygon larger than state)
                hp=Polygon([(mx+tx*reach,my+ty*reach),
                            (mx-tx*reach,my-ty*reach),
                            (mx-tx*reach-nx*reach,my-ty*reach-ny*reach),
                            (mx+tx*reach-nx*reach,my+ty*reach-ny*reach)])
                cell=cell.intersection(hp)
            if cell.area<=0:raise ValueError(f"empty cell {prov}/{i+1}")
            areas.append(cell.area)
        if abs(sum(areas)-poly.area)>max(.01,poly.area*1e-8):
            raise ValueError(f"county partition leak: {prov}, {sum(areas)}, {poly.area}")
        provincial[prov]=round(poly.area)
        county.update({f"{prov}/{i+1}":v for i,v in enumerate(distribute(provincial[prov],areas))})
    return county,provincial


def population_anchors(rows):
    by_id={}
    for prov,groups in ANCHORS.items():
        for name,count,parts in groups:
            total=sum(w for _,w in parts)
            for idx,w in parts:
                key=f"{prov}/{idx}"
                if key in by_id:raise ValueError(f"duplicate population {key}")
                by_id[key]=(name,count,w/total,count*w/total)
    if set(by_id)!=set(rows):
        raise ValueError(f"unmapped census anchors {set(rows)^set(by_id)}")
    ids=list(rows)
    # A thousand-person granularity avoids inventing modern census precision.
    pops=distribute(NATION//1000,[by_id[key][3] for key in ids])
    scale=NATION/sum(val[3] for val in by_id.values())
    return {key:(1000*pop,by_id[key],scale) for key,pop in zip(ids,pops)}


def generate():
    with (ROOT/"data/commanderies.csv").open(encoding="utf-8-sig") as f:
        rows={r["id"]:r for r in csv.DictReader(f)}
    areas, provinces=map_areas()
    anchors=population_anchors(rows)
    codes={f"{p}/{i+1}":c for p,s in CODES.items() for i,c in enumerate(s.split())}
    if set(codes)!=set(rows) or set(areas)!=set(rows):
        raise ValueError(f"all 143 IDs must have terrain and area: {set(codes)^set(rows)} / {set(areas)^set(rows)}")
    out={}
    for key,r in rows.items():
        pop,(name,count,share,weight),scale=anchors[key]
        area=areas[key]
        terrain,ratio,fertility,dev,labor=TERRAIN[codes[key]]
        # Small, transparent modifiers from geography, never random.
        desc=r["geography"]
        if any(x in desc for x in ("冲积","灌","沃","深土","井田","渠田")):
            fertility+=.035
        if any(x in desc for x in ("洼","易涝","湿地","盐碱","沙碛","高寒","沙地")):
            fertility-=.045
        if "高山" in desc or "陡坡" in desc:
            fertility-=.035
        fertility=round(min(1.4,max(.45,fertility)),2)
        cap=math.floor(area*1500*ratio)
        # Neither the map's available land nor registered labor is unlimited.
        cultivated=max(1,min(math.floor(cap*dev),math.floor(pop*6*labor),cap,pop*6))
        out[key]={
            "population":pop,"areaKm2":area,"arableCap":cap,"cultivated":cultivated,
            "fertility":fertility,"terrain":terrain+"（"+desc+"）",
            "source":f"《汉书·地理志》元始户口参照：{name} {count:,}口，本郡按{share:.1%}分配；全图统一校准至6000万人（×{scale:.3f}，取千人）。州界与治所按游戏现舆图等面积划分，非历史郡界复原；可垦比例{ratio:.1%}、肥力与开发率依据舆图地理描述估算。",
            "reference":REFERENCE,
        }
    return out,provinces


def main():
    out,provinces=generate()
    body=json.dumps(out,ensure_ascii=False,indent=2)
    (ROOT/"data/land-endowments.json").write_text(body+"\n",encoding="utf-8")
    (ROOT/"ui/land-data.js").write_text("window.LAND_DATA = "+body+";\n",encoding="utf-8")
    print(f"{len(out)}郡，人口{sum(r['population'] for r in out.values()):,}，辖境{sum(provinces.values()):,}平方公里")
    for p,area in provinces.items():
        rows=[r for k,r in out.items() if k.startswith(p+"/")]
        print(p, f"面积{area:,} km² 户口{sum(x['population'] for x in rows):,} 已垦{sum(x['cultivated'] for x in rows):,}亩")
    for k in ("直隶/1","豫州/1","益州/1","凉州/4"):
        print(k,{f:out[k][f] for f in ("population","areaKm2","arableCap","cultivated","fertility")})


if __name__=="__main__":
    main()
