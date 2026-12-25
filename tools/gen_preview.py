# -*- coding: utf-8 -*-
"""从 ui/atlas.js + ui/map-data.js 生成静态预览 SVG（与 map.html 同一套渲染口径）。

用法：
    py -3 tools/gen_preview.py
输出：
    ui/atlas-preview.svg / ui/atlas-preview.html
"""
import json
import math
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UI = os.path.join(ROOT, "ui")

LNG0, LAT0 = 94.6, 44.4
KX, KY = 38.0, 42.0
VB_W, VB_H = 1160, 880

PROV_COLORS = {
    "直隶": "#d8a94e", "豫州": "#c9b06a", "兖州": "#b8c47e", "雍州": "#c9a06a",
    "凉州": "#d0b878", "冀州": "#a8c0a0", "青州": "#98b8b0", "徐州": "#c0b088",
    "并州": "#c4a888", "幽州": "#90b0a8", "荆州": "#b0c898", "扬州": "#a8c0c0", "益州": "#c8b890",
}


def load_js_json(path, var):
    s = open(path, encoding="utf-8").read()
    m = re.search(re.escape(var) + r"\s*=\s*(\{.*\})\s*;?\s*$", s, re.S)
    return json.loads(m.group(1))


def px(lng, lat):
    return (lng - LNG0) * KX, (LAT0 - lat) * KY


def fmt_path(pts, close=True):
    out = []
    for i, (lng, lat) in enumerate(pts):
        x, y = px(lng, lat)
        out.append(("L" if i else "M") + f"{x:.1f} {y:.1f}")
    if close:
        out.append("Z")
    return " ".join(out)


def esc(s):
    return str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


def main():
    T = load_js_json(os.path.join(UI, "atlas.js"), "window.ATLAS")
    D = load_js_json(os.path.join(UI, "map-data.js"), "window.LITE_DATA")
    CM = D["commanderies"]

    parts = []
    a = parts.append

    a(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {VB_W} {VB_H}" width="{VB_W}" height="{VB_H}">')
    a("""<defs>
<filter id="rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="3"/></filter>
<pattern id="waves" width="46" height="28" patternUnits="userSpaceOnUse"><path d="M0 14 Q11 6 23 14 T46 14" fill="none" stroke="#8aa8a0" stroke-width="1.4" opacity=".5"/><path d="M0 22 Q11 14 23 22 T46 22" fill="none" stroke="#8aa8a0" stroke-width="1.1" opacity=".35"/></pattern>
<radialGradient id="vignette" cx="50%" cy="46%" r="72%"><stop offset="0%" stop-color="#f2e4c4"/><stop offset="72%" stop-color="#e8d3a8"/><stop offset="100%" stop-color="#c9a874"/></radialGradient>
<linearGradient id="landFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#efe0bd"/><stop offset="100%" stop-color="#e2cda0"/></linearGradient>
</defs>""")
    a(f'<rect x="0" y="0" width="{VB_W}" height="{VB_H}" fill="url(#vignette)"/>')
    a(f'<rect x="0" y="0" width="{VB_W}" height="{VB_H}" fill="url(#waves)"/>')

    # 陆地
    a(f'<path d="{fmt_path(T["land"], True)}" fill="url(#landFill)" stroke="#6b4a28" stroke-width="2.6" stroke-linejoin="round" filter="url(#rough)"/>')

    # 州域（无缝拼合后的 territory）
    a("<g>")
    for name, pdata in T["provinces"].items():
        color = PROV_COLORS.get(name, "#d8c090")
        ring = pdata.get("territory") or pdata["ring"]
        a(f'<path d="{fmt_path(ring, True)}" fill="{color}" fill-opacity="0.22" stroke="#5c4630" stroke-width="1.5" stroke-dasharray="7 3 2 3" stroke-linejoin="round"/>')
    a("</g>")

    placed = []

    def reserve(x0, y0, x1, y1):
        placed.append([x0, y0, x1, y1])

    def reserve_text(x, y, w, size, anchor="start"):
        # 框公式与 place_label 完全一致
        x0 = x - w / 2 if anchor == "middle" else x
        h = size + 5
        reserve(x0 - 2, y - h + 2, x0 + w, y + 4)

    def overlap_area(box):
        total = 0.0
        for o in placed:
            w = min(box[2], o[2]) - max(box[0], o[0])
            h = min(box[3], o[3]) - max(box[1], o[1])
            if w > 0 and h > 0:
                total += w * h
        return total

    # 山脉（锯齿笔触）
    mtn_labels = []
    a('<g opacity="0.85">')
    for m in T["mountains"]:
        pts = m["pts"]
        for i in range(len(pts) - 1):
            x1, y1 = px(pts[i][0], pts[i][1])
            x2, y2 = px(pts[i + 1][0], pts[i + 1][1])
            seg = math.hypot(x2 - x1, y2 - y1)
            n = max(2, round(seg / 26))
            for j in range(n):
                t, t2 = j / n, (j + 1) / n
                ax, ay = x1 + (x2 - x1) * t, y1 + (y2 - y1) * t
                bx, by = x1 + (x2 - x1) * t2, y1 + (y2 - y1) * t2
                mx, my = (ax + bx) / 2, (ay + by) / 2
                dx, dy = bx - ax, by - ay
                L = math.hypot(dx, dy) or 1
                nx, ny = -dy / L, dx / L
                h = 11 + (j % 3) * 3.5
                a(f'<path d="M{ax:.1f} {ay:.1f} L{mx + nx * h:.1f} {my + ny * h:.1f} L{bx:.1f} {by:.1f}" fill="none" stroke="#6b4a28" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>')
                a(f'<path d="M{ax:.1f} {ay:.1f} L{mx + nx * h * 0.55:.1f} {my + ny * h * 0.55:.1f}" fill="none" stroke="#8a6a3a" stroke-width="1.0" opacity="0.7"/>')
        lx, ly = px(*pts[len(pts) // 2])
        mtn_labels.append({"text": m["name"] + "（山）", "x": lx + 8, "y": ly - 12, "fill": "#6b4a28", "size": 11, "opacity": 0.8})
    a("</g>")

    # 水系
    river_labels = []
    a("<g>")
    for r in T["rivers"]:
        segs = []
        for i, (lng, lat) in enumerate(r["pts"]):
            x, y = px(lng, lat)
            if i == 0:
                segs.append(f"M{x:.1f} {y:.1f}")
            else:
                x0, y0 = px(r["pts"][i - 1][0], r["pts"][i - 1][1])
                cx = (x0 + x) / 2 + (14 if i % 2 else -14)
                cy = (y0 + y) / 2 + (-10 if i % 2 else 10)
                segs.append(f"Q{cx:.1f} {cy:.1f} {x:.1f} {y:.1f}")
        d = " ".join(segs)
        w = r["w"]
        a(f'<path d="{d}" fill="none" stroke="#4a7a96" stroke-width="{w}" stroke-linecap="round" opacity="0.8"/>')
        a(f'<path d="{d}" fill="none" stroke="#7aacbe" stroke-width="{w * 0.45:.2f}" stroke-linecap="round" opacity="0.7"/>')
        mid = r["pts"][len(r["pts"]) // 2]
        tx, ty = px(mid[0], mid[1])
        river_labels.append({"text": r["name"], "x": tx + 6, "y": ty - 6, "fill": "#3a6a86", "size": 11, "italic": True})
    a("</g>")

    # 都城（星标+题字整体占位）
    cx, cy = px(T["capital"][0], T["capital"][1])
    star_pts = []
    for i in range(10):
        ang = -math.pi / 2 + i * math.pi / 5
        rad = 11 if i % 2 == 0 else 5
        star_pts.append(f"{cx + rad * math.cos(ang):.1f} {cy + rad * math.sin(ang):.1f}")
    a(f'<path d="M{" L".join(star_pts)} Z" fill="#9c2b1e" stroke="#5c140c" stroke-width="1.2"/>')
    a(f'<text x="{cx + 14:.1f}" y="{cy + 5:.1f}" font-size="15" fill="#9c2b1e" font-family="STKaiti,KaiTi,serif" font-weight="bold">都城 · 长安</text>')
    cap_text = "都城 · 长安"
    cap_w = len(cap_text) * 15 * 1.0 + 8
    reserve(cx - 13, cy - 13, cx + 14 + cap_w, cy + 12)  # 星标 + 题字整体避让（与文本框公式一致）

    # 郡治点
    cmd_points = []
    for pname, pdata in T["provinces"].items():
        for idx, pt in enumerate(pdata["commanderies"]):
            key = f"{pname}/{idx + 1}"
            rec = CM.get(key)
            if not rec:
                continue
            x, y = px(pt[0], pt[1])
            cmd_points.append({"key": key, "name": rec["name"], "x": x, "y": y})

    a("<g>")
    for c in cmd_points:
        a(f'<circle cx="{c["x"]:.1f}" cy="{c["y"]:.1f}" r="3.6" fill="#3a2c1a" stroke="#f0e2c4" stroke-width="1.3"/>')
    a("</g>")

    # 固定装饰占位：罗盘 / 题记 / 图例 / 比例尺
    reserve(1039, 42, 1113, 128)
    reserve(376, 18, 724, 88)
    reserve(26, 764, 240, 886)
    reserve(908, 810, 1052, 848)

    def place_label(x, y, text, size, style=""):
        w = len(text) * size * 1.0 + 8
        h = size + 5

        def mk_box(lx, ly):
            return [lx - 2, ly - h + 2, lx + w, ly + 4]

        def in_vb(box):
            return box[0] >= 4 and box[2] <= VB_W - 4 and box[1] >= 4 and box[3] <= VB_H - 4

        # 一级：8 方向 × 8 档偏移
        cands = []
        for off in (8, 13, 19, 26, 34, 44, 56, 70):
            cands += [
                (x + off, y + 4), (x - off - w, y + 4),
                (x + off, y - h + 4), (x - off - w, y - h + 4),
                (x + off, y - h / 2 + 4), (x - off - w, y - h / 2 + 4),
                (x - w / 2, y - h + 1), (x - w / 2, y + h - 2),
            ]
        for lx, ly in cands:
            box = mk_box(lx, ly)
            if not in_vb(box):
                continue
            if overlap_area(box) == 0:
                placed.append(box)
                return lx, ly, w, "clean"
        # 二级：极坐标网格搜索
        for r in range(8, 113, 8):
            for ang in range(0, 360, 15):
                rad = math.radians(ang)
                lx = x + r * math.cos(rad) - w / 2
                ly = y + r * math.sin(rad) + size / 2
                box = mk_box(lx, ly)
                if not in_vb(box):
                    continue
                if overlap_area(box) == 0:
                    placed.append(box)
                    return lx, ly, w, "clean"
        # 三级：兜底取最小重叠
        best, best_a = None, float("inf")
        for lx, ly in cands:
            box = mk_box(lx, ly)
            if not in_vb(box):
                continue
            oa = overlap_area(box)
            if oa < best_a:
                best_a = oa
                best = (lx, ly)
        lx, ly = best if best else (x + 6, y + 3)
        placed.append(mk_box(lx, ly))
        return lx, ly, w, f"fallback({best_a:.0f})"

    # 州名大字先占位，再放山/河题字与郡名，最后画州名
    prov_label_pos = {}
    for pname, pdata in T["provinces"].items():
        cx2, cy2 = px(pdata["centroid"][0], pdata["centroid"][1])
        if pname == "直隶":
            cy2 -= 42  # 避开长安星标
        prov_label_pos[pname] = (cx2, cy2)
        reserve_text(cx2, cy2, len(pname) * 26 * 1.0 + 8, 26, "middle")

    n_fb = 0

    def emit_label(x, y, text, size, style):
        nonlocal n_fb
        lx, ly, w, status = place_label(x, y, text, size, style)
        if status != "clean":
            n_fb += 1
        # 位移大的标签画引线
        dist = math.hypot(lx - x, ly - y)
        if dist > 22:
            h = size + 5
            b = [lx - 2, ly - h + 2, lx + w, ly + 4]
            tx2 = max(b[0], min(x, b[2]))
            ty2 = max(b[1], min(y, b[3]))
            a(f'<line x1="{x:.1f}" y1="{y:.1f}" x2="{tx2:.1f}" y2="{ty2:.1f}" stroke="#8a6a3a" stroke-width="0.7" opacity="0.5" stroke-dasharray="2 2"/>')
        extra = f' {style}' if style else ""
        a(f'<text x="{lx:.1f}" y="{ly:.1f}" font-size="{size}"{extra} font-family="STKaiti,KaiTi,serif">{esc(text)}</text>')

    a("<g>")
    for m in mtn_labels:
        emit_label(m["x"], m["y"], m["text"], m["size"], f'fill="{m["fill"]}" opacity="{m["opacity"]}"')
    for r in river_labels:
        emit_label(r["x"], r["y"], r["text"], r["size"], f'fill="{r["fill"]}" font-style="italic"')
    cmd_points.sort(key=lambda c: (c["y"], c["x"]))
    for c in cmd_points:
        emit_label(c["x"], c["y"], c["name"], 10.5, 'fill="#2c2012"')
    for pname, (cx2, cy2) in prov_label_pos.items():
        a(f'<text x="{cx2:.1f}" y="{cy2:.1f}" text-anchor="middle" font-size="26" fill="#3a2c1a" stroke="#f0e2c4" stroke-width="3.5" paint-order="stroke" font-family="STKaiti,KaiTi,serif" font-weight="bold">{esc(pname)}</text>')
    a("</g>")

    # 装饰：罗盘 / 图例 / 比例尺 / 题记
    a('<g>')
    rcx, rcy = 1075, 88
    a(f'<circle cx="{rcx}" cy="{rcy}" r="34" fill="#f0e2c4" stroke="#6b4a28" stroke-width="1.6" opacity="0.92"/>')
    a(f'<circle cx="{rcx}" cy="{rcy}" r="27" fill="none" stroke="#8a6a3a" stroke-width="0.8"/>')
    for i in range(8):
        ang = i * math.pi / 4
        r1 = 26 if i % 2 == 0 else 16
        a(f'<path d="M{rcx} {rcy} L{rcx + r1 * math.sin(ang):.1f} {rcy - r1 * math.cos(ang):.1f}" stroke="#6b4a28" stroke-width="{1.6 if i % 2 == 0 else 0.9}"/>')
    a(f'<path d="M{rcx} {rcy - 26} L{rcx - 5} {rcy - 4} L{rcx} {rcy - 9} L{rcx + 5} {rcy - 4} Z" fill="#9c2b1e"/>')
    a(f'<text x="{rcx}" y="{rcy - 32}" text-anchor="middle" font-size="12" fill="#6b2016" font-family="STKaiti,KaiTi,serif">北</text>')

    lx0, ly0 = 40, 800
    a(f'<rect x="{lx0 - 12}" y="{ly0 - 34}" width="210" height="118" fill="#f0e2c4" stroke="#8a6a3a" stroke-width="1.2" opacity="0.92"/>')
    a(f'<text x="{lx0}" y="{ly0 - 12}" font-size="13" fill="#3a2c1a" font-family="STKaiti,KaiTi,serif" font-weight="bold">图例</text>')
    a(f'<path d="M{lx0} {ly0 + 8} l7 -11 l7 11 z" fill="#9c2b1e"/>')
    a(f'<text x="{lx0 + 22}" y="{ly0 + 12}" font-size="11" fill="#5c4630" font-family="Microsoft YaHei,sans-serif">都城长安</text>')
    a(f'<circle cx="{lx0 + 7}" cy="{ly0 + 32}" r="3.6" fill="#3a2c1a"/>')
    a(f'<text x="{lx0 + 22}" y="{ly0 + 36}" font-size="11" fill="#5c4630" font-family="Microsoft YaHei,sans-serif">郡治（143）</text>')
    a(f'<path d="M{lx0} {ly0 + 52} h14" stroke="#4a7a96" stroke-width="2.4"/>')
    a(f'<text x="{lx0 + 22}" y="{ly0 + 56}" font-size="11" fill="#5c4630" font-family="Microsoft YaHei,sans-serif">江河水系</text>')
    a(f'<path d="M{lx0} {ly0 + 72} l5 -8 l5 8 l5 -8 l5 8" fill="none" stroke="#6b4a28" stroke-width="1.4"/>')
    a(f'<text x="{lx0 + 42}" y="{ly0 + 76}" font-size="11" fill="#5c4630" font-family="Microsoft YaHei,sans-serif">山脉</text>')

    sx, sy = 920, 830
    a(f'<path d="M{sx} {sy} h120" stroke="#3a2c1a" stroke-width="2"/>')
    a(f'<path d="M{sx} {sy - 5} v10 M{sx + 60} {sy - 4} v8 M{sx + 120} {sy - 5} v10" stroke="#3a2c1a" stroke-width="1.6"/>')
    a(f'<text x="{sx + 60}" y="{sy - 10}" text-anchor="middle" font-size="11" fill="#5c4630" font-family="Microsoft YaHei,sans-serif">约五百里</text>')

    a('<rect x="380" y="22" width="340" height="62" fill="#f0e2c4" stroke="#6b2016" stroke-width="2" opacity="0.92"/>')
    a('<rect x="386" y="28" width="328" height="50" fill="none" stroke="#9c2b1e" stroke-width="0.8"/>')
    a('<text x="550" y="56" text-anchor="middle" font-size="26" fill="#6b2016" font-family="STKaiti,KaiTi,serif" letter-spacing="6">中华帝国全图</text>')
    a('<text x="550" y="76" text-anchor="middle" font-size="11" fill="#7a6448">周氏承天 · 十三州一百四十三郡 · 开局一百五十万口</text>')
    a('</g>')

    a("</svg>")

    svg = "\n".join(parts)
    with open(os.path.join(UI, "atlas-preview.svg"), "w", encoding="utf-8") as f:
        f.write(svg)
    html = (
        '<!DOCTYPE html><html><head><meta charset="utf-8">'
        "<style>body{margin:0;background:#2b2118}svg{display:block;width:100%;height:auto}</style>"
        "</head><body>" + svg + "</body></html>"
    )
    with open(os.path.join(UI, "atlas-preview.html"), "w", encoding="utf-8") as f:
        f.write(html)

    # 简单自检
    names = [c["name"] for c in cmd_points]
    print(f"cmd points: {len(cmd_points)} unique names: {len(set(names))}")
    print(f"provinces: {len(T['provinces'])} land pts: {len(T['land'])}")
    print(f"label fallback placements: {n_fb} / {len(mtn_labels) + len(river_labels) + len(cmd_points)}")
    print("written: ui/atlas-preview.svg / ui/atlas-preview.html")


if __name__ == "__main__":
    main()
