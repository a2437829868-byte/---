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

    # 州域
    a("<g>")
    for name, pdata in T["provinces"].items():
        color = PROV_COLORS.get(name, "#d8c090")
        a(f'<path d="{fmt_path(pdata["ring"], True)}" fill="{color}" fill-opacity="0.22" stroke="#5c4630" stroke-width="1.5" stroke-dasharray="7 3 2 3" stroke-linejoin="round"/>')
    a("</g>")

    # 山脉（锯齿笔触）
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
        a(f'<text x="{lx + 8:.1f}" y="{ly - 12:.1f}" font-size="11" fill="#6b4a28" opacity="0.8" font-family="STKaiti,KaiTi,serif">{esc(m["name"])}（山）</text>')
    a("</g>")

    # 水系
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
        a(f'<text x="{tx + 6:.1f}" y="{ty - 6:.1f}" font-size="11" fill="#3a6a86" font-style="italic" font-family="STKaiti,KaiTi,serif">{esc(r["name"])}</text>')
    a("</g>")

    # 都城
    cx, cy = px(T["capital"][0], T["capital"][1])
    star_pts = []
    for i in range(10):
        ang = -math.pi / 2 + i * math.pi / 5
        rad = 11 if i % 2 == 0 else 5
        star_pts.append(f"{cx + rad * math.cos(ang):.1f} {cy + rad * math.sin(ang):.1f}")
    a(f'<path d="M{" L".join(star_pts)} Z" fill="#9c2b1e" stroke="#5c140c" stroke-width="1.2"/>')
    a(f'<text x="{cx + 14:.1f}" y="{cy + 5:.1f}" font-size="15" fill="#9c2b1e" font-family="STKaiti,KaiTi,serif" font-weight="bold">都城 · 长安</text>')

    # 郡治点 + 郡名避让放置
    cmd_points = []
    for pname, pdata in T["provinces"].items():
        for idx, pt in enumerate(pdata["commanderies"]):
            key = f"{pname}/{idx + 1}"
            rec = CM.get(key)
            if not rec:
                continue
            x, y = px(pt[0], pt[1])
            cmd_points.append({"key": key, "name": rec["name"], "x": x, "y": y})

    placed = []

    def overlaps(box):
        return any(not (box[2] < b[0] or box[0] > b[2] or box[3] < b[1] or box[1] > b[3]) for b in placed)

    def place_label(x, y, text, size):
        w = len(text) * size * 0.95 + 6
        h = size + 4
        cands = [
            (x + 7, y + 4), (x - 7 - w, y + 4), (x + 7, y - h + 4), (x - 7 - w, y - h + 4),
            (x + 7, y - h / 2 + 4), (x - 7 - w, y - h / 2 + 4), (x - w / 2, y - h + 2), (x - w / 2, y + h),
        ]
        for lx, ly in cands:
            box = [lx - 2, ly - h + 2, lx + w, ly + 4]
            if box[0] < 4 or box[2] > VB_W - 4 or box[1] < 4 or box[3] > VB_H - 4:
                continue
            if overlaps(box):
                continue
            placed.append(box)
            return lx, ly, w
        placed.append([x + 4, y - 8, x + w, y + 6])
        return x + 6, y + 3, w

    a("<g>")
    for c in cmd_points:
        a(f'<circle cx="{c["x"]:.1f}" cy="{c["y"]:.1f}" r="3.6" fill="#3a2c1a" stroke="#f0e2c4" stroke-width="1.3"/>')
    a("</g>")

    a("<g>")
    cmd_points.sort(key=lambda c: (c["y"], c["x"]))
    for c in cmd_points:
        lx, ly, _ = place_label(c["x"], c["y"], c["name"], 10.5)
        a(f'<text x="{lx:.1f}" y="{ly:.1f}" font-size="10.5" fill="#2c2012" font-family="STKaiti,KaiTi,serif">{esc(c["name"])}</text>')
    # 州名
    for pname, pdata in T["provinces"].items():
        cx2, cy2 = px(pdata["centroid"][0], pdata["centroid"][1])
        if pname == "直隶":
            cy2 -= 42  # 避开长安星标
        a(f'<text x="{cx2:.1f}" y="{cy2:.1f}" text-anchor="middle" font-size="26" fill="#3a2c1a" stroke="#f0e2c4" stroke-width="3.5" paint-order="stroke" font-family="STKaiti,KaiTi,serif" font-weight="bold">{esc(pname)}</text>')
    a("</g>")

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
    print("written: ui/atlas-preview.svg / ui/atlas-preview.html")


if __name__ == "__main__":
    main()
