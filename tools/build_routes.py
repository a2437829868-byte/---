"""Bake the displayed terrain into a routable map. Run from project root with Chrome, Playwright, numpy, OpenCV and Shapely."""
import heapq
import json
import math
from pathlib import Path
import cv2
import numpy as np
from playwright.sync_api import sync_playwright
from shapely.geometry import Polygon, Point, LineString
from shapely.ops import unary_union, substring

ROOT = Path(__file__).resolve().parents[1]
with sync_playwright() as browser:
    chrome = browser.chromium.launch(channel='chrome')
    page = chrome.new_page()
    page.goto((ROOT/'ui/map.html').as_uri())
    model = page.evaluate("""()=>{
      function sample(el){
        const matrix=svg.getCTM().inverse().multiply(el.getCTM());
        const len=el.getTotalLength(), n=Math.ceil(len*2);
        return Array.from({length:n+1},(_,i)=>{
          const p=el.getPointAtLength(i*len/n).matrixTransform(matrix);
          return [+p.x.toFixed(3),+p.y.toFixed(3)]})
      }
      return {realm,regions,keys:points.map(p=>p.key),sites:sites.slice(0,154),trunks,branches,
        peaks:[...terrain.querySelectorAll('.summit')].map(g=>sample(g.firstChild)),
        rivers:[...terrain.querySelectorAll('.watercourse')].map(el=>el.getAttribute('d').split('M').slice(1).map(s=>s.split('L').map(pt=>pt.split(',').map(Number)))),
        lakes:[...terrain.querySelectorAll('.lake')].map(sample)}
    }""")
    chrome.close()
realm=Polygon(model['realm'])
regions={k:Polygon(v) for k,v in model['regions'].items()}
from shapely.validation import explain_validity
print(explain_validity(realm),explain_validity(regions['青州']))
assert realm.is_valid and all(p.is_valid for p in regions.values()), [n for n,p in regions.items() if not p.is_valid]
assert abs(sum(p.area for p in regions.values())-realm.area)<.01
assert realm.symmetric_difference(unary_union(list(regions.values()))).area<.01
capital=regions['直隶']
sites=model['sites']
xy=[tuple(p[1:3]) for p in sites]
for key,pt in zip(model['keys'],xy):
    assert regions[key.split('/')[0]].covers(Point(pt)), key
water_names=['大河']*5+['渭水','汾水']+['大江']*5+['汉水','大江','淮水','济水']
tributaries={6:['泾水','汾水'],13:['岷水','嘉陵水','湘水','赣水'],15:['泗水','济水']}
rivers=[(tributaries[i][j] if i in tributaries else water_names[i],LineString(pts))
        for i,parts in enumerate(model['rivers']) for j,pts in enumerate(parts)]
water=unary_union([r for _,r in rivers])
peaks=[Polygon(p).buffer(0) for p in model['peaks']]
lakes=unary_union([Polygon(p).buffer(0) for p in model['lakes']])
print('Water, peaks, sites',len(rivers),len(peaks),len(sites))
exclude=[i for i,p in enumerate(peaks) if any(p.distance(Point(c))<(12 if j in range(144,154) else 4) for j,c in enumerate(xy)) or p.intersects(water)]
# Low saddles at the Qinling, Yanshan and Qilian approaches.
for a,b in [(30,34),(52,34),(26,44),(14,108),(4,0),(5,6),(9,11),(113,105),(116,101),(98,128),(120,121),(133,132),(135,142)]:
    saddle=LineString([xy[a],xy[b]])
    exclude.extend(i for i,p in enumerate(peaks) if i not in exclude and p.distance(saddle)<2.5)
mountains=unary_union([p for i,p in enumerate(peaks) if i not in exclude])
print('Pass or valley gaps',len(exclude),'land conflicts',[(i,s[0]) for i,s in enumerate(sites) if not realm.covers(Point(xy[i])) or lakes.contains(Point(xy[i]))])
for i,c in enumerate(xy):
    assert realm.covers(Point(c)) and not lakes.contains(Point(c)), sites[i][0]
    assert water.distance(Point(c))>=2, sites[i][0]
# Terrain costs on the same projected grid as the SVG. No roads through summits,
# lakes or the imperial boundary. Restrict the capital basin to the four passes.
def raster(shape):
    a=np.zeros((1100,1400),np.uint8)
    def paint(g):
        if hasattr(g,'geoms'):
            for sub in g.geoms: paint(sub)
        elif not g.is_empty:
            if g.geom_type=='Polygon':
                cv2.fillPoly(a,[np.rint(np.array(g.exterior.coords)+120).astype(np.int32)],1)
            else:
                cv2.polylines(a,[np.rint(np.array(g.coords)+120).astype(np.int32)],False,1,1)
    paint(shape)
    return a
def distance(mask):
    return cv2.distanceTransform(1-mask,cv2.DIST_L2,5)
high=raster(mountains)
river=raster(water)
dr=distance(river)
dh=distance(high)
terrain=1.6+np.minimum(dr/34,1.1)-.6*np.exp(-((dr-7)/6)**2)+4*np.exp(-dh/6)
terrain+=cv2.resize(np.random.default_rng(31).random((102,128)).astype('float32'),(1400,1100),interpolation=cv2.INTER_CUBIC)*1.4
terrain+=river*19+np.maximum(0,3-dr)*2
forbidden=(raster(realm.buffer(-1))==0)|(dh<=1.65)|(raster(lakes.buffer(2))>0)
inner=raster(capital.buffer(-1.5))
outer=raster(capital.buffer(1.5))
def grid(pt):
    return tuple(round(v)+120 for v in pt)
moves=[(a,b,math.hypot(a,b)) for a in [-1,0,1] for b in [-1,0,1] if a or b]
used=np.zeros_like(terrain)
def solve(a,b):
    def approach(i,j):
        if i not in range(144,148):return xy[i]
        ray=LineString([xy[i],xy[j]])
        target=ray.interpolate(6)
        options=[]
        for dx in range(-9,10):
            for dy in range(-9,10):
                pt=(xy[i][0]+dx,xy[i][1]+dy)
                candidate=LineString([xy[i],pt])
                inside=17<=j<=24
                if (candidate.difference(capital) if inside else candidate.intersection(capital)).length>.001:continue
                if capital.boundary.distance(Point(pt))>4:options.append(pt)
        return min(options,key=lambda q:target.distance(Point(q)))
    start,end=map(grid,(approach(a,b),approach(b,a)))
    inside=a in range(17,25) or b in range(17,25) or 143 in (a,b)
    x0,y0=start
    tx,ty=end
    fringe=[(0,0,start)]
    parent={start:None}
    cost={start:0}
    while fringe:
        _,g,pos=heapq.heappop(fringe)
        if cost[pos]!=g:continue
        x,y=pos
        if pos==end:break
        for dx,dy,w in moves:
            u,v=x+dx,y+dy
            dest=(u,v)
            if forbidden[v,u]:continue
            if (not inner[v,u] if inside else outer[v,u]) and dest!=end:continue
            total=g+w*float(terrain[v,u]+used[v,u])
            if total<cost.get(dest,math.inf):
                parent[dest]=pos
                cost[dest]=total
                heapq.heappush(fringe,(total+1.8*math.hypot(tx-u,ty-v),total,dest))
    else: raise ValueError(('no corridor',a,b))
    pts=[]
    while pos:
        pts.append((pos[0]-120,pos[1]-120))
        pos=parent[pos]
    pts.reverse()
    pts=[xy[a]]+pts[1:-1]+[xy[b]] if not {a,b}&set(range(144,148)) else [xy[a]]+pts+[xy[b]]
    original=LineString(pts)
    for tol in (1.6,.8,.3,0):
        path=original.simplify(tol)
        coords=list(path.coords)
        for _ in range(2):
            smooth=[coords[0]]
            for x,y in zip(coords,coords[1:]):
                smooth.extend(tuple(round(u*(1-f)+v*f,3) for u,v in zip(x,y)) for f in (.22,.78))
            coords=smooth+[coords[-1]]
        path=LineString(coords).simplify(.12)
        if not realm.covers(path) or path.intersects(mountains) or path.intersects(lakes):continue
        if (path.difference(capital) if inside else path.intersection(capital)).length>.001:continue
        break
    else: raise ValueError(('geography',a,b,path.intersects(mountains),path.intersection(capital).length,path.length))
    cv2.polylines(used,[np.rint(np.array(path.coords)+120).astype(np.int32)],False,2,4)
    return path

# Only these strategic crossings have ferry garrisons. Minor crossings
# remain part of the road and cannot be individually closed.
ferries = {
    (28,31): ('大河','蒲津渡'), (147,95): ('大河','风陵渡'),
    (74,100): ('大河','孟津渡'), (91,74): ('大河','白马津'),
    (117,120): ('大江','沙市渡'), (128,118): ('大江','城陵矶渡'),
    (132,131): ('大江','采石渡'), (140,131): ('大江','瓜洲渡')
}
result={'exclude':exclude,'paths':[],'posts':[]}
for group in ['trunks','branches']:
    for chain in model[group]:
        for a,b in zip(chain,chain[1:]):
            path=solve(a,b)
            cuts=[]
            for rivername,stream in rivers:
                meet=path.intersection(stream)
                if meet.is_empty:continue
                for pt in getattr(meet,'geoms',[meet]):
                    assert pt.geom_type=='Point'
                    if rivername in ('泾水','汾水','渭水','济水','泗水') or ferries.get((a,b),(None,))[0]==rivername:
                        cuts.append((path.project(pt),rivername,pt))
            if path.length>math.dist(xy[a],xy[b])*2:print("detour",a,b,round(path.length))
            prev=a
            last=0
            for stop,name,pt in sorted(cuts,key=lambda c:c[0])+[(path.length,None,None)]:
                nxt=b
                if pt:
                    kind='渡' if name in ('大河','大江','淮水','汉水','岷水','嘉陵水','湘水','赣水') else '桥'
                    label=sites[a][0].removesuffix('郡')+name+kind
                    if any(site[0]==label for site in result['posts']):label=sites[b][0].removesuffix('郡')+name+kind
                    if any(site[0]==label for site in result['posts']):
                        label=sites[a][0].removesuffix('郡')+'至'+sites[b][0].removesuffix('郡')+kind
                    if kind=='渡':
                        label=ferries[a,b][1]
                    nxt=len(sites)+len(result['posts'])
                    result['posts'].append([label,pt.x,pt.y,name,kind,a,b])
                piece=substring(path,last,stop)
                result['paths'].append([prev,nxt,group=='trunks',[[round(x,4),round(y,4)] for x,y in piece.coords]])
                last,prev=stop,nxt
for a,b,_,line in result['paths']:
    path=LineString(line)
    assert not path.intersects(mountains) and not path.intersects(lakes)
    assert path.difference(realm).length<.002
assert {p[0] for p in result['posts'] if p[4]=='渡'}=={v[1] for v in ferries.values()}
for label,x,y,rivername,*_ in result['posts']:
    assert any(n==rivername and stream.distance(Point(x,y))<.01 for n,stream in rivers),label
print(len(result['paths']),'segments',len(result['posts']),'crossings')
assert len(set(p[0] for p in result['posts']))==len(result['posts'])
for i,site in enumerate(result['posts']):
    for j,other in enumerate(result['posts'][:i]):
        if math.dist(site[1:3],other[1:3])<5:print('near',site[0],other[0])
(ROOT/'ui/routes.js').write_text('window.ROUTES = '+json.dumps(result,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
