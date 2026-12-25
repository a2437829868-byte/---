# -*- coding: utf-8 -*-
"""生成 ui/atlas.js —— 手绘架空舆图地理骨架（汉代十三州州界版）。

州界依据谭其骧《中国历史地图集·东汉图组》（osgeo.cn 配准瓦片 mp0334）目视勾绘：
  - 我方 13 州与东汉十三部州基本对应：直隶≈司隶(三辅)、雍州≈凉州东部(陇右)、
    凉州≈河西四郡+河湟，其余州同名同域。
  - 界线沿山川走（秦岭、太行、黄河、长江、淮水……），用 Catmull-Rom 平滑，
    摒弃生硬多边形折线。
输出 window.ATLAS；坐标系为虚构中华帝国，形似东亚，州郡名沿用游戏世界观。
"""
import json
import math
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# ---------------- 汉代十三州州界（经纬度环，目视勾绘） ----------------
# 依据谭其骧《中国历史地图集·东汉图组》（mp0334 配准瓦片）重描：
# 界线沿山川走——祁连、龙首、太行、秦岭、大河、大江、淮水；控制点加密到 ~0.5-1.5° 一档。
PROVINCES = {
    # 河西四郡+河湟：沿祁连山的狭长走廊，不是圆瓣
    "凉州": [(94.5, 40.2), (95.6, 41.0), (97.0, 41.8), (98.8, 42.3), (100.5, 42.3),
             (101.8, 41.5), (102.6, 40.5), (103.2, 39.5), (103.5, 38.6), (103.1, 37.6),
             (102.3, 36.8), (101.3, 36.1), (100.3, 35.5), (99.2, 35.7), (98.0, 36.5),
             (96.7, 37.7), (95.5, 38.9), (94.6, 39.7)],
    # 陇右+陇东（原凉州东部）
    "雍州": [(103.5, 38.6), (104.6, 39.2), (105.8, 39.2), (106.8, 38.7), (107.6, 37.8),
             (108.1, 36.8), (107.8, 35.8), (107.0, 35.0), (106.0, 34.5), (104.9, 34.3),
             (103.9, 34.7), (103.2, 35.5), (102.8, 36.4), (103.1, 37.5)],
    # 司隶三辅+弘农河内
    "直隶": [(106.0, 34.5), (107.0, 35.0), (108.2, 35.5), (109.4, 35.5), (110.4, 35.1),
             (110.7, 34.3), (110.2, 33.6), (109.2, 33.3), (108.1, 33.3), (107.1, 33.7),
             (106.3, 34.1)],
    # 太原上党+西河上郡+五原云中朔方（含河套）
    "并州": [(106.6, 39.5), (107.5, 40.3), (109.0, 40.7), (110.5, 40.3), (111.8, 40.9),
             (113.0, 41.3), (114.3, 40.6), (113.9, 39.3), (113.5, 38.1), (113.0, 36.9),
             (112.2, 35.8), (111.0, 35.1), (109.7, 35.4), (108.5, 35.4), (107.5, 35.0),
             (106.6, 35.6), (107.2, 36.5), (107.8, 37.4), (107.3, 38.4)],
    # 蓟北+辽西辽东：环渤海湾北岸，辽东半岛入海
    "幽州": [(112.8, 41.2), (114.2, 42.1), (116.0, 42.6), (118.0, 42.7), (119.8, 42.3),
             (121.5, 41.3), (122.6, 40.3), (123.2, 39.5), (122.6, 38.95), (121.8, 39.3),
             (121.0, 39.8), (120.0, 40.0), (119.0, 39.8), (118.2, 39.3), (117.0, 39.1),
             (115.6, 39.4), (114.3, 39.9)],
    # 太行以东、大河以西、渤海西岸
    "冀州": [(112.2, 35.8), (113.0, 36.9), (113.5, 38.1), (113.9, 39.3), (114.3, 39.9),
             (115.6, 39.4), (117.0, 39.1), (118.2, 39.3), (118.0, 38.2), (117.5, 37.0),
             (116.5, 36.0), (115.2, 35.4), (113.8, 35.3)],
    # 济水以南、渤海与黄海之间（含山东半岛）
    "青州": [(116.3, 35.9), (117.2, 36.8), (118.2, 37.6), (119.3, 37.7), (120.5, 37.9),
             (121.6, 38.2), (122.5, 37.5), (122.0, 36.2), (120.8, 35.2), (119.5, 34.8),
             (118.3, 34.8), (117.2, 35.1), (116.5, 35.5)],
    # 济水南北、大河以南
    "兖州": [(113.8, 35.3), (115.2, 35.45), (116.5, 35.55), (117.3, 35.1), (117.5, 34.5),
             (117.4, 34.4), (116.2, 33.8), (115.3, 33.6), (114.2, 33.8), (113.6, 34.0)],
    # 淮水下游、黄海之滨
    "徐州": [(115.3, 33.6), (116.2, 33.8), (117.4, 34.4), (118.3, 35.1), (120.2, 35.2),
             (121.3, 34.2), (121.2, 33.2), (119.5, 32.5), (117.6, 32.4), (116.0, 32.9)],
    # 嵩洛以南、淮源一带
    "豫州": [(110.4, 34.3), (111.5, 34.8), (112.8, 34.5), (113.6, 34.0), (115.3, 33.6),
             (115.2, 32.3), (114.2, 31.5), (112.8, 31.2), (111.3, 31.5), (110.2, 32.3),
             (109.7, 33.2)],
    # 蜀郡巴郡+汉中+南中（云贵高原）
    "益州": [(104.8, 34.2), (106.0, 34.5), (107.1, 33.7), (108.1, 33.3), (108.6, 32.2),
             (108.3, 31.0), (107.3, 29.8), (106.2, 28.6), (105.2, 27.4), (103.8, 26.6),
             (102.2, 26.2), (100.5, 26.8), (99.2, 28.0), (98.5, 29.5), (97.8, 31.0),
             (98.2, 32.4), (99.5, 33.5), (101.5, 34.0), (103.2, 34.3)],
    # 南阳+江夏+南郡+长沙武陵零陵桂阳
    "荆州": [(108.3, 31.0), (109.3, 32.3), (110.2, 32.5), (111.3, 31.5), (112.8, 31.2),
             (114.2, 31.5), (115.2, 32.3), (115.7, 30.8), (115.0, 29.2), (113.8, 27.8),
             (112.2, 26.3), (110.3, 25.8), (108.8, 26.8), (107.8, 28.5), (107.3, 29.8)],
    # 丹阳会稽+吴郡豫章（东南沿海）
    "扬州": [(115.2, 32.3), (116.0, 32.9), (117.6, 32.4), (119.5, 32.5), (121.0, 32.9),
             (122.2, 31.5), (121.8, 30.2), (121.0, 28.8), (120.0, 27.5), (118.5, 26.4),
             (117.0, 25.9), (115.5, 26.2), (114.2, 27.6), (113.8, 27.8), (115.0, 29.2),
             (115.7, 30.8)],
}

# 陆地轮廓（含东海岸线，逆时针；西界/东界包住州环，北疆不作规则起伏）
LAND = [
    (94.2, 41.6), (94.6, 39.8), (93.9, 38.2), (94.8, 36.6), (95.8, 35.4),
    (96.6, 34.2), (97.6, 32.6), (98.6, 30.6), (98.2, 28.8), (99.6, 27.2),
    (101.8, 26.2), (104.2, 25.9), (107.5, 25.7), (110.5, 25.2), (113.5, 25.4),
    (116.5, 26.1), (119.5, 27.1), (121.3, 28.3), (122.4, 29.4), (121.6, 30.3),
    (122.3, 31.2), (121.5, 32.1), (120.2, 33.7), (119.2, 34.5), (120.2, 35.3),
    (121.8, 35.9), (122.75, 37.55), (121.35, 38.08), (119.5, 37.82), (118.5, 38.12),
    (118.05, 38.55), (117.9, 39.05), (118.35, 39.55), (119.3, 40.02), (120.35, 40.32),
    (121.35, 40.58), (122.05, 40.35), (121.7, 39.85), (121.35, 39.35), (121.75, 38.95),
    (122.75, 39.2), (123.3, 39.8), (123.9, 40.5), (123.2, 41.3), (121.6, 42.0),
    (120.2, 42.5), (118.0, 42.9), (115.0, 43.2), (112.0, 43.0),
    (108.5, 43.3), (105.5, 43.1), (102.5, 42.6), (99.5, 42.0), (96.5, 41.4),
]

RIVERS = [
    {"name": "大河", "pts": [(103.15, 36.35), (104.5, 37.4), (106.9, 38.85), (109.5, 40.2),
                            (110.6, 39.2), (110.5, 37.2), (110.4, 35.2), (112.3, 34.8),
                            (114.6, 35.4), (116.5, 36.3), (118.3, 37.2)], "w": 3.2},
    {"name": "大江", "pts": [(103.5, 29.2), (105.8, 30.2), (107.6, 30.8), (110.2, 30.9),
                            (112.4, 30.3), (114.6, 30.6), (117.0, 30.9), (119.2, 32.0),
                            (121.4, 31.7)], "w": 3.6},
    {"name": "淮水", "pts": [(112.6, 32.4), (114.4, 32.6), (116.2, 32.7), (118.4, 32.9),
                            (119.8, 33.1)], "w": 2.0},
    {"name": "渭水", "pts": [(104.2, 34.6), (106.0, 34.4), (107.8, 34.3), (109.6, 34.6),
                            (110.5, 34.8)], "w": 1.6},
    {"name": "汾水", "pts": [(111.0, 39.6), (111.4, 38.2), (111.9, 36.8), (112.2, 35.6),
                            (112.3, 34.9)], "w": 1.5},
    {"name": "汉水", "pts": [(106.8, 33.2), (108.8, 32.6), (110.8, 31.9), (112.6, 31.1),
                            (114.3, 30.5)], "w": 1.5},
    {"name": "济水", "pts": [(113.8, 35.6), (115.4, 35.7), (116.9, 36.1), (118.3, 36.8)], "w": 1.3},
]

MOUNTAINS = [
    {"name": "太行", "pts": [(113.2, 39.6), (113.4, 38.4), (113.3, 37.2), (113.2, 36.2), (113.0, 35.4)]},
    {"name": "秦岭", "pts": [(105.0, 33.9), (106.6, 33.8), (108.2, 33.9), (109.8, 34.0), (110.6, 34.2)]},
    {"name": "燕山", "pts": [(113.6, 40.6), (115.2, 40.9), (116.8, 41.0), (118.4, 40.9), (119.8, 40.6)]},
    {"name": "陇山", "pts": [(106.0, 36.8), (106.3, 35.8), (106.4, 34.9), (106.2, 34.2)]},
    {"name": "祁连", "pts": [(98.2, 38.2), (99.8, 38.6), (101.4, 38.5), (102.8, 38.0)]},
    {"name": "大巴", "pts": [(106.8, 32.2), (108.2, 32.1), (109.6, 32.0), (110.6, 31.8)]},
    {"name": "沂蒙", "pts": [(117.8, 36.4), (118.6, 36.1), (119.2, 35.7)]},
    {"name": "巫山", "pts": [(108.8, 31.2), (109.6, 30.8), (110.2, 30.4)]},
    {"name": "会稽", "pts": [(118.4, 30.2), (119.4, 30.0), (120.3, 29.7)]},
    {"name": "中条", "pts": [(110.4, 35.2), (111.4, 35.1), (112.2, 35.0)]},
]

ANCHORS = {
    "直隶": {"lat": 34.34, "lng": 108.94, "n": 8},
    "豫州": {"lat": 33.70, "lng": 113.60, "n": 15},
    "兖州": {"lat": 35.50, "lng": 116.20, "n": 12},
    "雍州": {"lat": 35.50, "lng": 106.30, "n": 9},
    "凉州": {"lat": 37.90, "lng": 102.20, "n": 8},
    "冀州": {"lat": 38.20, "lng": 115.20, "n": 14},
    "青州": {"lat": 36.70, "lng": 118.40, "n": 11},
    "徐州": {"lat": 34.10, "lng": 117.30, "n": 10},
    "并州": {"lat": 37.80, "lng": 112.40, "n": 8},
    "幽州": {"lat": 40.10, "lng": 116.40, "n": 9},
    "荆州": {"lat": 30.60, "lng": 112.20, "n": 13},
    "扬州": {"lat": 31.80, "lng": 119.40, "n": 14},
    "益州": {"lat": 30.60, "lng": 104.20, "n": 12},
}
CAPITAL = {"name": "长安", "lat": 34.34, "lng": 108.94}


# ---------------- 几何工具 ----------------
def densify(pts, step=0.30, jitter=0.05, seed=0, closed=True):
    """沿折线加密控制点并加微抖动：细节多了，Catmull-Rom 就不会把环吹成气泡。"""
    rng = random.Random(seed)
    out = []
    n = len(pts)
    m = n if closed else n - 1
    for i in range(m):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % n]
        seg = math.hypot(x2 - x1, y2 - y1)
        k = max(1, int(round(seg / step)))
        for j in range(k):
            t = j / k
            out.append((
                x1 + (x2 - x1) * t + rng.uniform(-jitter, jitter),
                y1 + (y2 - y1) * t + rng.uniform(-jitter, jitter),
            ))
    if not closed:
        out.append(pts[-1])
    return out


def catmull_rom_closed(pts, samples_per_seg=6):
    """闭合 Catmull-Rom 样条细分，把折线环变成柔和曲线环。"""
    n = len(pts)
    out = []
    for i in range(n):
        p0 = pts[(i - 1) % n]
        p1 = pts[i]
        p2 = pts[(i + 1) % n]
        p3 = pts[(i + 2) % n]
        for s in range(samples_per_seg):
            t = s / samples_per_seg
            t2, t3 = t * t, t * t * t
            x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t +
                       (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
                       (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3)
            y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t +
                       (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
                       (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
            out.append([round(x, 3), round(y, 3)])
    return out


def catmull_rom_open(pts, samples_per_seg=5):
    n = len(pts)
    if n < 3:
        return [list(p) for p in pts]
    ext = [pts[0], *pts, pts[-1]]
    out = []
    for i in range(1, n):
        p0, p1, p2, p3 = ext[i - 1], ext[i], ext[i + 1], ext[i + 2]
        for s in range(samples_per_seg):
            t = s / samples_per_seg
            t2, t3 = t * t, t * t * t
            x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t +
                       (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
                       (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3)
            y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t +
                       (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
                       (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
            out.append([round(x, 3), round(y, 3)])
    out.append(list(pts[-1]))
    return out


def point_in_poly(x, y, poly):
    inside = False
    n = len(poly)
    j = n - 1
    for i in range(n):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / (yj - yi + 1e-12) + xi):
            inside = not inside
        j = i
    return inside


def poly_centroid(pts):
    return (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))


def scatter_in_poly(poly, n, seed):
    """在多边形内确定性撒 n 个点（拒绝采样 + 越界回拉）。"""
    rng = random.Random(seed)
    xs = [p[0] for p in poly]
    ys = [p[1] for p in poly]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    pts = []
    tries = 0
    while len(pts) < n and tries < 30000:
        tries += 1
        x = rng.uniform(x0, x1)
        y = rng.uniform(y0, y1)
        if not point_in_poly(x, y, poly):
            continue
        if any((x - px) ** 2 + (y - py) ** 2 < 0.09 ** 2 for px, py in pts):
            continue
        xr, yr = round(x, 3), round(y, 3)
        if not point_in_poly(xr, yr, poly):
            ccx, ccy = poly_centroid(poly)
            fx, fy = xr, yr
            for _ in range(30):
                fx = ccx + (fx - ccx) * 0.9
                fy = ccy + (fy - ccy) * 0.9
                if point_in_poly(round(fx, 3), round(fy, 3), poly):
                    break
            xr, yr = round(fx, 3), round(fy, 3)
        pts.append([xr, yr])
    cx, cy = poly_centroid(poly)
    while len(pts) < n:
        ang = rng.uniform(0, math.tau)
        rad = rng.uniform(0.05, 0.9)
        x, y = cx + rad * math.cos(ang), cy + rad * math.sin(ang)
        for _ in range(40):
            if point_in_poly(x, y, poly):
                break
            x = cx + (x - cx) * 0.8
            y = cy + (y - cy) * 0.8
        if not point_in_poly(x, y, poly):
            x, y = cx, cy
        pts.append([round(x, 3), round(y, 3)])
    return pts


def build_land(provinces, fallback):
    """陆地轮廓 = 州环并集外扩 0.05°（保证州环/水系一律落界），失败则用手绘环。"""
    try:
        from shapely.geometry import Polygon
        from shapely.ops import unary_union
        u = unary_union([Polygon(p["ring"]) for p in provinces.values()])
        u = u.buffer(0.07, resolution=5)
        if u.geom_type == "MultiPolygon":
            u = max(u.geoms, key=lambda g: g.area)
        ext = [(x, y) for x, y in list(u.exterior.coords)[:-1]]
        if u.exterior.is_ccw is False:  # 统一为逆时针
            ext = ext[::-1]
        ext = [(round(x, 3), round(y, 3)) for x, y in ext]
        if len(ext) > 300:  # 轻微抽稀，保留手绘感
            from shapely.geometry import LineString
            simp = LineString(ext + [ext[0]]).simplify(0.015)
            ext = [(round(x, 3), round(y, 3)) for x, y in list(simp.coords)[:-1]]
        return ext
    except Exception as e:  # noqa: BLE001
        print("shapely build_land failed, fallback:", e)
        return [[x, y] for x, y in fallback]


def build_territories(provinces):
    """州域无缝拼合：闭运算(0.12°)填掉州间缝隙条，每条缝隙并入共享边界最长的邻州。

    返回 name -> 外环坐标。相邻州的 territory 共享同一条边界坐标，视觉上无缝、单线。
    """
    from shapely.geometry import Polygon
    from shapely.ops import unary_union
    polys = {}
    for name, p in provinces.items():
        poly = Polygon(p["ring"])
        if not poly.is_valid:
            poly = poly.buffer(0)
        polys[name] = poly
    u = unary_union(list(polys.values()))
    closed = u.buffer(0.12, resolution=6).buffer(-0.12, resolution=6)
    gaps = closed.difference(u)
    pieces = []
    if gaps.geom_type == "Polygon" and not gaps.is_empty:
        pieces = [gaps]
    elif gaps.geom_type == "MultiPolygon":
        pieces = list(gaps.geoms)
    extra = {name: [] for name in polys}
    for g in pieces:
        if g.area < 1e-9:
            continue
        best, best_len = None, -1.0
        for name, poly in polys.items():
            L = g.boundary.intersection(poly.boundary).length
            if L > best_len:
                best, best_len = name, L
        if best is not None:
            extra[best].append(g)
    out = {}
    for name, poly in polys.items():
        terr = poly
        for g in extra[name]:
            terr = terr.union(g)
        if terr.geom_type == "MultiPolygon":
            terr = max(terr.geoms, key=lambda gg: gg.area)
        out[name] = [(round(x, 3), round(y, 3)) for x, y in list(terr.exterior.coords)[:-1]]
    return out


def repair_outside(pts, land):
    """把越出陆地轮廓的点朝前一个内点收缩，直到落界。"""
    out = [list(p) for p in pts]
    for i, (x, y) in enumerate(out):
        if point_in_poly(x, y, land):
            continue
        tx, ty = out[i - 1] if i > 0 else (out[i + 1] if i + 1 < len(out) else (x, y))
        if not point_in_poly(tx, ty, land):
            ins = [p for p in out if point_in_poly(p[0], p[1], land)]
            if not ins:
                continue
            tx, ty = min(ins, key=lambda p: (p[0] - x) ** 2 + (p[1] - y) ** 2)
        fx, fy = x, y
        for _ in range(40):
            fx = tx + (fx - tx) * 0.82
            fy = ty + (fy - ty) * 0.82
            if point_in_poly(round(fx, 3), round(fy, 3), land):
                break
        out[i] = [round(fx, 3), round(fy, 3)]
    return out


def main():
    provinces = {}
    for i, (name, ring) in enumerate(PROVINCES.items()):
        dense = densify(ring, step=0.30, jitter=0.05, seed=400 + i)
        smooth = catmull_rom_closed(dense, samples_per_seg=2)
        anchor = ANCHORS[name]
        # 用平滑后的环撒点（真实落界校验以平滑环为准）
        pts = scatter_in_poly(smooth, anchor["n"], seed=900 + i)
        provinces[name] = {
            "ring": smooth,
            "ring_ctrl": [[x, y] for x, y in ring],
            "centroid": list(poly_centroid(smooth)),
            "commanderies": pts,
            "anchor": [anchor["lng"], anchor["lat"]],
        }

    # 州域无缝拼合：缝隙条并入邻州（渲染用 territory，撒点/校验仍用 ring）
    territories = build_territories(provinces)
    for name in provinces:
        provinces[name]["territory"] = territories[name]

    land_ctrl = build_land(provinces, LAND)
    # 并集外轮廓本身已平滑，不再二次样条（防过冲内收）
    land_smooth = [[x, y] for x, y in land_ctrl]
    rivers = []
    for r in RIVERS:
        pts = repair_outside(
            catmull_rom_open([[x, y] for x, y in r["pts"]], samples_per_seg=5), land_smooth)
        rivers.append({"name": r["name"], "pts": pts, "w": r["w"]})
    mountains = [{"name": m["name"],
                  "pts": repair_outside([[x, y] for x, y in m["pts"]], land_smooth)}
                 for m in MOUNTAINS]
    atlas = {
        "land": land_smooth,
        "rivers": rivers,
        "mountains": mountains,
        "provinces": provinces,
        "capital": [CAPITAL["lng"], CAPITAL["lat"]],
        "capitalName": CAPITAL["name"],
    }

    out = ROOT / "ui" / "atlas.js"
    out.write_text(
        "window.ATLAS = " + json.dumps(atlas, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )
    print(f"written {out}")
    total = 0
    for name, d in provinces.items():
        total += len(d["commanderies"])
        print(f"  {name}: {len(d['commanderies'])} 郡, ring {len(d['ring'])} 点(平滑)")
    print(f"total commanderies: {total}")


if __name__ == "__main__":
    main()
