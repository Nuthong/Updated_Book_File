#!/usr/bin/env python3
"""ใส่ชั้นกลางของห้องสมุด (assets/shell.css + assets/shell.js) ในทุกหน้า แล้วสร้าง assets/catalog.js ใหม่

    python3 tools/apply_shell.py            # ทำทุกหน้า (รันซ้ำได้ ผลเท่าเดิม)
    python3 tools/apply_shell.py --check    # ตรวจอย่างเดียว ไม่เขียนไฟล์ (exit 1 ถ้ามีหน้าที่ขาดหรือสารบัญค้นหาเก่า)

รันหลังเพิ่มหรือแก้หน้าทุกครั้ง
"""
import glob
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MARK = "data-lib-shell"
TAG_RE = re.compile(r'\n?<link rel="stylesheet" href="[^"]*assets/shell\.css" data-lib-shell><script src="[^"]*assets/shell\.js" data-lib-shell></script>')
KIND = [("ds-badge--recall", "ทวนความจำ"), ("ds-badge--quiz", "ข้อสอบ"), ("tag quiz", "ข้อสอบ")]


def read(p):
    with open(p, encoding="utf-8") as f:
        return f.read()


def pages():
    return sorted(os.path.relpath(p, ROOT).replace(os.sep, "/") for p in glob.glob(os.path.join(ROOT, "**", "*.html"), recursive=True))


def is_redirect(h):
    return len(h) < 4000 and bool(re.search(r"location\.replace|http-equiv=\"refresh\"|ย้ายไปที่", h))


def with_shell(rel, h):
    """h with exactly one pair of shell tags, last in the page's own <head> (so it wins over the page's styles)"""
    h = TAG_RE.sub("", h)
    up = "../" * rel.count("/")
    tags = f'\n<link rel="stylesheet" href="{up}assets/shell.css" {MARK}><script src="{up}assets/shell.js" {MARK}></script>'
    i = h.index("</head>")
    j = len(h[:i].rstrip())
    return h[:j] + tags + "\n" + h[i:]


def text(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s))).strip()


def headings(h):
    """topic titles of a page: builder data first, otherwise its h2/h3"""
    out = []
    for name in ("SECTIONS", "TOPICS", "QUESTIONS"):
        m = re.search(r"const %s = (\[)" % name, h)
        if not m:
            continue
        try:
            data, _ = json.JSONDecoder().raw_decode(h[m.start(1):])
        except ValueError:
            continue
        out = [x.get("title") or x.get("chapter") or "" for x in data if isinstance(x, dict)]
    if not [x for x in out if x]:
        body = h[h.find("<body"):]
        out = [text(x) for x in re.findall(r"<h[23][^>]*>(.*?)</h[23]>", re.sub(r"<script.*?</script>", "", body, flags=re.S), re.S)]
    seen = []
    for x in out:
        x = text(x)
        if x and x not in ("สารบัญข้อ", "สารบัญ", "Statistics Calculator") and "${" not in x and "'+" not in x and x not in seen and len(x) < 120:
            seen.append(x)
    return seen[:60]


def catalog(all_pages):
    """{books:[{id,t,g,icon}], pages:[{u,t,c,b,k,w,d,h}]}: what search and the home page list"""
    home = read(os.path.join(ROOT, "index.html"))
    books, group = [], ""
    for m in re.finditer(r'<h2 class="ds-group-title">(.*?)</h2>|<a class="book-card" href="([^"]+)/index\.html">(.*?)</a>', home, re.S):
        if m.group(1):
            group = text(m.group(1))
        elif m.group(2) != "lab":
            b = m.group(3)
            t = re.search(r'class="book-title">(.*?)</div>', b, re.S).group(1)
            books.append({"id": m.group(2), "t": text(re.sub(r'<span class="ds-code">.*?</span>', "", t, flags=re.S)), "g": group, "icon": text(re.search(r'class="book-icon">(.*?)</div>', b, re.S).group(1))})
    out, listed = [], set()
    for b in books:
        hub = f"{b['id']}/index.html"
        h = read(os.path.join(ROOT, hub))
        cards = []
        unit = "บทที่" if 'data-week-start="chapter"' in h else "สัปดาห์ที่"
        for m in re.finditer(r'<(a|div) class="chapter-card[^"]*"([^>]*)>(.*?)\n</\1>', h, re.S):
            href = re.search(r'href="([^"#?]+\.html)"', m.group(2) + m.group(3))
            w = re.search(r'data-week="(\d+)"', m.group(2))
            t = re.search(r'class="chapter-title">(.*?)</div>', m.group(3), re.S)
            d = re.search(r'class="chapter-desc">(.*?)</div>', m.group(3), re.S)
            if href and t:
                cards.append((href.group(1), text(t.group(1)), m.group(3), w and int(w.group(1)), text(d.group(1)) if d else "", unit))
        for ch in re.finditer(r'<div class="chapter-head">(.*?)</div>\s*<div class="items">(.*?)</div>', h, re.S):
            for a in re.finditer(r'<a class="item" href="([^"#?]+\.html)"[^>]*>(.*?)</a>', ch.group(2), re.S):
                lab = re.search(r'class="label">(.*?)</span>', a.group(2), re.S)
                cards.append((a.group(1), text(lab.group(1) if lab else a.group(2)), a.group(2), None, text(ch.group(1)), ""))
        if not cards:
            cards = [("index.html", b["t"], "", None, "", "")] if b["id"] != "programming" else []
        for href, t, block, w, d, u in cards:
            p = os.path.normpath(os.path.join(b["id"], html.unescape(href))).replace(os.sep, "/")
            if p in listed or not os.path.exists(os.path.join(ROOT, p)):
                continue
            listed.add(p)
            k = next((v for c, v in KIND if c in block), "สรุป")
            row = {"u": p, "t": t, "c": b["t"], "b": b["id"], "k": k, "h": headings(read(os.path.join(ROOT, p)))}
            if w is not None:
                row["w"] = f"{u} {w}" if w else "ภาพรวม"
            if d:
                row["d"] = d[:160]
            out.append(row)
    return {"books": books, "pages": out}


def main():
    check = "--check" in sys.argv
    ps, bad = pages(), []
    for rel in ps:
        p = os.path.join(ROOT, rel)
        h = read(p)
        if is_redirect(h) or "</head>" not in h:
            continue
        n = with_shell(rel, h)
        if n != h:
            bad.append(rel)
            if not check:
                with open(p, "w", encoding="utf-8", newline="") as f:
                    f.write(n)
    c = catalog(ps)
    js = "/* สร้างโดย tools/apply_shell.py อย่าแก้ด้วยมือ */\nwindow.LIB_CATALOG=" + json.dumps(c, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c") + ";\n"
    cp = os.path.join(ROOT, "assets", "catalog.js")
    old = read(cp) if os.path.exists(cp) else ""
    if js != old:
        bad.append("assets/catalog.js")
        if not check:
            with open(cp, "w", encoding="utf-8") as f:
                f.write(js)
    print(("ต้องแก้ " if check else "อัปเดต ") + f"{len(bad)} ไฟล์ · {len(ps)} หน้า · สารบัญค้นหา {len(c['pages'])} หน้า {len(js)//1024} KB")
    if check and bad:
        print("\n".join("  " + x for x in bad[:20]))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
