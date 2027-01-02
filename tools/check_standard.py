#!/usr/bin/env python3
"""ตรวจว่าทุกวิชาใน repo ตรงตามมาตรฐานเดียว (ดู STANDARD.md)

    python3 tools/check_standard.py            # ตรวจทั้ง repo (รันที่ root)
    python3 tools/check_standard.py cybersecurity operating-systems   # ตรวจเฉพาะบางวิชา
    python3 tools/check_standard.py --json out.json

exit 0 = ไม่มี ERROR · exit 1 = มี ERROR (WARN ไม่ทำให้ล้ม)
ข้อยกเว้นที่ตั้งใจเก็บไว้ (หน้าเขียนมือที่ยังแปลงไม่ได้) อยู่ใน tools/standard.json พร้อมเหตุผล
Pure standard library.
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CFG = json.load(open(os.path.join(ROOT, "tools", "standard.json"), encoding="utf-8"))
LEGACY = {x["file"]: x["reason"] for x in CFG.get("legacy_pages", [])}
SINGLE = set(CFG.get("single_page_courses", []))
SKIP_DIRS = set(CFG.get("not_courses", []))


def read(p):
    with open(p, encoding="utf-8", errors="ignore") as f:
        return f.read()


class R:
    def __init__(self):
        self.items = []

    def err(self, where, msg):
        self.items.append(("ERROR", where, msg))

    def warn(self, where, msg):
        self.items.append(("WARN", where, msg))


def check_page(rep, course, path):
    rel = os.path.relpath(path, ROOT)
    h = read(path)
    name = os.path.relpath(path, ROOT)
    legacy = LEGACY.get(rel)
    builder = bool(re.search(r"const (SECTIONS|QUESTIONS|TOPICS|RECALL) = ", h))
    if not re.search(r"<html[^>]*lang=", h):
        rep.err(rel, "ไม่มี <html lang>")
    if not re.search(r"<title>[^<]+</title>", h):
        rep.err(rel, "ไม่มี <title>")
    if not re.search(r'name="viewport"', h):
        rep.err(rel, "ไม่มี meta viewport")
    if not re.search(r'class="back-to-index" href="[^"]+"', h):
        rep.err(rel, "ไม่มีลิงก์กลับสารบัญ (back-to-index)")
    else:
        for href in re.findall(r'class="back-to-index" href="([^"#]+)"', h):
            if not href.startswith(("http", "../", "#")) and not os.path.exists(os.path.join(os.path.dirname(path), href)):
                rep.err(rel, f"ลิงก์กลับสารบัญชี้ไปไฟล์ที่ไม่มี: {href}")
    if legacy:
        rep.warn(rel, "หน้าเขียนมือ (ยกเว้นใน standard.json): " + legacy)
        return
    if not builder:
        rep.err(rel, "ไม่ใช่หน้าที่สร้างด้วย exercise-answer-builder (ไม่มี const SECTIONS/QUESTIONS/TOPICS/RECALL) — สร้างใหม่ หรือเพิ่มใน standard.json พร้อมเหตุผล")
        return
    if 'class="dl-btn"' not in h:
        rep.err(rel, "ไม่มีปุ่มดาวน์โหลดในหน้า (build --download หรือ tools/retrofit.py)")
    if 'id="tabBar"' in h and 'role="tablist"' not in h:
        rep.err(rel, "tab bar ยังเป็นรุ่นเก่า (ไม่มี role=tablist) — รัน tools/retrofit.py")
    if re.search(r'<script[^>]+src="https?://', h):
        rep.err(rel, "โหลด script จากภายนอก (ต้องออฟไลน์ได้ในไฟล์เดียว)")
    if re.search(r'<link[^>]+href="https?://[^"]*(font|css)', h):
        rep.err(rel, "โหลด stylesheet/ฟอนต์จากภายนอก (ต้องฝังในไฟล์)")


def check_hub(rep, course):
    hub = os.path.join(ROOT, course, "index.html")
    h = read(hub)
    rel = f"{course}/index.html"
    pages = sorted(p for p in glob.glob(os.path.join(ROOT, course, "*.html")) if not p.endswith("index.html"))
    cards = re.findall(r'<(?:a|div) class="chapter-card([^"]*)"([^>]*)>(.*?)<div class="chapter-arrow', h, flags=re.S)
    if not re.search(r'class="chapter-list"[^>]*data-week-start="(?:\d{4}-\d{2}-\d{2}|chapter)"', h):
        rep.err(rel, "ไม่มี data-week-start บน .chapter-list (ต้องแบ่งตามสัปดาห์หรือตามบท: publish.py --week-start)")
    linked = set()
    for cls, attrs, body in cards:
        href = (re.search(r'href="([^"#]+)"', attrs) or re.search(r'href="([^"#]+)"', body))
        href = href.group(1) if href else ""
        title = re.sub(r"<[^>]+>", " ", body)[:50].strip()
        if not re.search(r'data-week="\d+"', attrs):
            rep.err(rel, f"การ์ด '{title}' ไม่มี data-week")
        if "ds-badge" not in body:
            rep.err(rel, f"การ์ด '{title}' ไม่มี badge ประเภท")
        if href and not href.startswith(("http", "../")):
            linked.add(href)
            if not os.path.exists(os.path.join(ROOT, course, href)):
                rep.err(rel, f"การ์ดชี้ไปไฟล์ที่ไม่มี: {href}")
            if "cc-has-dl" not in cls:
                rep.err(rel, f"การ์ด '{href}' ไม่มีปุ่มดาวน์โหลด (publish.py --download-card)")
    for p in pages:
        b = os.path.basename(p)
        if b not in linked:
            rep.warn(rel, f"ไฟล์ {b} ไม่มีการ์ดในสารบัญ")
    for p in pages:
        check_page(rep, course, p)


def check_single(rep, course):
    rel = f"{course}/index.html"
    h = read(os.path.join(ROOT, course, "index.html"))
    if not re.search(r"<html[^>]*lang=", h):
        rep.err(rel, "ไม่มี <html lang>")
    if not re.search(r"<title>[^<]+</title>", h):
        rep.err(rel, "ไม่มี <title>")
    if not re.search(r'name="viewport"', h):
        rep.err(rel, "ไม่มี meta viewport")
    if not re.search(r'href="(\.\./)+[^"]*"', h):
        rep.err(rel, "ไม่มีลิงก์กลับหน้าหลัก")
    ext = sorted(set(re.findall(r'<script[^>]+src="(https?://[^"]+)"', h)))
    if ext:
        rep.warn(rel, "โหลด script จาก CDN (ใช้ออฟไลน์ไม่ได้): " + ", ".join(ext))


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    out_json = None
    if "--json" in sys.argv:
        out_json = sys.argv[sys.argv.index("--json") + 1]
        args = [a for a in args if a != out_json]
    if not args:  # ชั้นกลาง (แถบเมนู ธีม ค้นหา) ต้องอยู่ครบทุกหน้าและสารบัญค้นหาต้องตรงกับหน้าจริง
        import subprocess
        r = subprocess.run([sys.executable, os.path.join(ROOT, "tools", "apply_shell.py"), "--check"], capture_output=True, text=True)
        if r.returncode:
            print(r.stdout + r.stderr + "→ รัน python3 tools/apply_shell.py")
            return 1
        r = subprocess.run([sys.executable, os.path.join(ROOT, "tools", "themes.py"), "--check"], capture_output=True, text=True)
        if r.returncode:
            print(r.stdout + r.stderr)
            return 1
    root_idx = read(os.path.join(ROOT, "index.html"))
    courses = args or sorted(d for d in os.listdir(ROOT)
                            if os.path.isfile(os.path.join(ROOT, d, "index.html")) and d not in SKIP_DIRS and not d.startswith("."))
    rep, status = R(), {}
    for c in courses:
        n0 = len(rep.items)
        if f'href="{c}/index.html"' not in root_idx and c not in CFG.get("not_on_home", []):
            rep.err("index.html", f"หน้าแรกไม่มีการ์ดของ {c}")
        (check_single if c in SINGLE else check_hub)(rep, c)
        errs = sum(1 for k, _, _ in rep.items[n0:] if k == "ERROR")
        status[c] = errs
    for k, w, m in rep.items:
        print(f"{k:5} {w}: {m}")
    print()
    for c, e in status.items():
        print(("✓ ผ่าน " if not e else f"✗ {e} ข้อ ") + c)
    if out_json:
        json.dump({"items": rep.items, "status": status}, open(out_json, "w"), ensure_ascii=False, indent=1)
    return 1 if any(status.values()) else 0


if __name__ == "__main__":
    sys.exit(main())
