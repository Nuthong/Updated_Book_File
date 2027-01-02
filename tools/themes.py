#!/usr/bin/env python3
"""ชุดสีแบบจับคู่ (สว่าง+มืด) ไฟล์นี้เหมือนกันทั้งในห้องสมุด (tools/themes.py) และใน skill (scripts/themes.py)
ใช้: python3 themes.py          เขียนสีและรายชื่อลงไฟล์ปลายทาง (ห้องสมุด: assets/shell.* · skill: assets/parts/themes.*)
     python3 themes.py --check  ตรวจว่าไฟล์ตรงกับที่นี่ และทุกสีผ่านเกณฑ์ความอ่านง่าย
เพิ่มชุดใหม่: เพิ่มหนึ่งรายการใน PAIRS แล้วรัน สีที่จางเกินเกณฑ์จะถูกปรับให้เอง"""
import colorsys, json, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = "assets/shell" if (ROOT / "assets/shell.css").exists() else "assets/parts/themes"

# สีหลักของแต่ละด้าน: พื้น, กล่อง, เส้น, ตัวอักษร, ข้อความรอง, ลิงก์, แถบหัว, ปุ่ม
# None = ด้านนี้ใช้สีเดิมที่เขียนไว้ใน shell.css หรือในหน้า (ใส่ [พื้น, ตัวอักษร, ลิงก์] สำหรับภาพตัวอย่างแทน)
# สีอ้างอิง (MIT): Everforest, Rosé Pine, Catppuccin, Nord, Gruvbox, Solarized
PAIRS = [
 ("paper", "กระดาษ", ("paper", ["#f6f4ee", "#2a2a26", "#2b6cb0"]), ("dark", ["#1b2028", "#e8e5dc", "#8ec1f2"])),
 ("white", "ขาวสะอาด", ("white", ["#ffffff", "#1f2328", "#2b6cb0"]), ("black", ["#000000", "#e9eaec", "#8ec1f2"])),
 ("sepia", "ซีเปีย", ("sepia", ["#f1e7d0", "#3b2f1e", "#7a4312"]),
  ("sepia-dark", "#231a12 #2e231a #57442f #ecdcc0 #b9a587 #e0a86a #150f0a #e0a86a")),
 ("grey", "เทา", ("grey", ["#dfe2e6", "#22262b", "#2b5c96"]),
  ("grey-dark", "#202225 #2a2d31 #484d54 #e3e5e8 #abb1b8 #9cc0e8 #15171a #9cc0e8")),
 ("contrast", "คมชัดสูง", ("contrast", ["#ffffff", "#000000", "#0000b8"]),
  ("contrast-dark", "#000000 #000000 #ffffff #ffffff #e6e6e6 #ffe14d #000000 #ffe14d")),
 ("forest", "ป่าสน", ("forest", "#efebd4 #fdf6e3 #d3cdb0 #5c6a72 #879686 #8da101 #3f5a3c #4f6b34"),
  ("forest-dark", "#2d353b #343f44 #4f585e #d3c6aa #9aa79d #a7c080 #21272b #a7c080")),
 ("rose", "กุหลาบ", ("rose", "#faf4ed #fffaf3 #e3d6cb #575279 #797593 #b4637a #575279 #9a4560"),
  ("rose-dark", "#191724 #1f1d2e #3a3650 #e0def4 #908caa #ebbcba #26233a #ebbcba")),
 ("pastel", "พาสเทล", ("pastel", "#e6e9ef #eff1f5 #bcc0cc #4c4f69 #6c6f85 #8839ef #4c4f8a #7a2fe0"),
  ("pastel-dark", "#1e1e2e #28283d #45475a #cdd6f4 #a6adc8 #cba6f7 #11111b #cba6f7")),
 ("polar", "ขั้วโลก", ("polar", "#e5e9f0 #eceff4 #c3cbd8 #2e3440 #4c566a #5e81ac #3b4f6b #3f648f"),
  ("polar-dark", "#2e3440 #3b4252 #55607a #eceff4 #d8dee9 #88c0d0 #242933 #88c0d0")),
 ("retro", "ย้อนยุค", ("retro", "#fbf1c7 #fdf6dc #d5c4a1 #3c3836 #665c54 #af3a03 #5a3a1c #af3a03"),
  ("retro-dark", "#282828 #32302f #504945 #ebdbb2 #a89984 #fabd2f #1d1b1a #fabd2f")),
 ("deep", "ทะเลลึก", ("deep", "#fdf6e3 #fffbf2 #d9d2c2 #586e75 #657b83 #268bd2 #073642 #1a6a9f"),
  ("deep-dark", "#002b36 #073642 #1d5363 #93a1a1 #839496 #2aa198 #00212b #2aa198")),
]

def rgb(h): return [int(h[i:i+2], 16) / 255 for i in (1, 3, 5)]
def hx(c): return "#%02x%02x%02x" % tuple(round(max(0, min(1, v)) * 255) for v in c)
def mix(a, b, k): return hx([x + (y - x) * k for x, y in zip(rgb(a), rgb(b))])
def lum(h): return sum(w * (c / 12.92 if c <= .03928 else ((c + .055) / 1.055) ** 2.4) for w, c in zip((.2126, .7152, .0722), rgb(h)))
def cr(a, b):
    x, y = sorted((lum(a), lum(b)))
    return (y + .05) / (x + .05)

def fit(c, bgs, need, dark):
    """ขยับความสว่างทีละน้อยจนตัดกับพื้นทุกสีใน bgs ไม่ต่ำกว่า need"""
    while min(cr(c, b) for b in bgs) < need:
        h, l, s = colorsys.rgb_to_hls(*rgb(c))
        l += .01 if dark else -.01
        if not 0 <= l <= 1: raise SystemExit(f"ปรับสี {c} ให้ผ่าน {need} ไม่ได้")
        c = hx(colorsys.hls_to_rgb(h, l, s))
    return c

def theme(spec, dark):
    paper, panel, border, text, soft, link, hdr, go = spec.split()
    N = 4.6
    hi = lambda k: mix(panel, text, k)
    good, bad, gold = ("#7fd0a0", "#f0958a", "#e3bd74") if dark else ("#256d46", "#b3341f", "#b7862c")
    tint = .16 if dark else .1
    s1, s2 = hi(.05), hi(.08)
    gs, bs, fs, ls = (mix(panel, c, tint) for c in (good, bad, gold, link))
    plain = [paper, panel, s1, s2, mix(paper, link, .08), mix(panel, link, .08)]
    every = plain + [gs, bs, fs, ls]
    text = fit(text, plain[:2], 7, dark); text = fit(text, every, N, dark)
    soft, link = fit(soft, every, N, dark), fit(link, every, N, dark)
    good, bad = fit(good, plain + [gs], N, dark), fit(bad, plain + [bs], N, dark)
    flag = fit(gold if dark else "#886321", plain + [fs], N, dark)
    lite = ["#f2efe6", "#eaf1fa"]
    # ลิงก์กลับสารบัญ (#c9dcf0) อยู่บนพื้นโปร่ง 18% ตอนชี้เมาส์ จึงต้องวัดกับพื้นนั้นด้วย
    while min(cr(t, hdr) for t in lite) < 6 or cr("#c9dcf0", mix(hdr, "#f2efe6", .18)) < 4.6: hdr = mix(hdr, "#000000", .05)
    brand = link if dark else fit(hdr, every, N, dark)
    on = "#14161a" if dark else "#ffffff"
    tok = ("#e3a6dc", "#f0b98a", "#9bd8a8", "#aaa79b") if dark else ("#8a2a7c", "#9a4a00", "#1c6b3a", "#6b6558")
    k, n, s, c = (fit(x, plain, N, dark) for x in tok)
    r = lambda h, a: "rgba(%d,%d,%d,%s)" % (*[round(v * 255) for v in rgb(h)], a)
    v = {}
    def put(val, *names):
        for x in names: v["--" + x] = val
    put(paper, "paper", "bg", "cream"); put(panel, "panel", "diagram-bg"); put(border, "border", "line")
    put(text, "text", "ink"); put(soft, "text-soft", "muted")
    put(brand, "navy", "accent"); put(text if dark else brand, "heading"); put(hdr, "navy-deep")
    put(link, "accent2", "accent2-text", "blue"); put(on, "on-accent")
    put(ls, "accent-soft", "blue-soft"); put(s1, "soft"); put(s2, "soft2")
    put(gold, "flag", "gold"); put(fs, "flag-soft"); put(flag, "flag-text")
    put(good, "correct", "good"); put(gs, "correct-soft", "good-bg")
    put(bad, "incorrect", "bad"); put(bs, "incorrect-soft", "bad-bg", "badbg")
    put(f"linear-gradient(135deg,{mix(hdr, '#000000', .18)} 0%,{hdr} 100%)", "ds-hdr")
    put(r(text, .16), "ds-line"); put(r(link, .08), "ds-tint")
    put(k, "t-k"); put(n, "t-n"); put(s, "t-s"); put(c, "t-c")
    put(go, "lib-go"); put("#ffffff" if cr("#ffffff", go) >= 4.5 else "#14161a", "lib-go-t")
    if dark: put(link, "a11y-focus")
    assert cr(v["--lib-go-t"], go) >= 4.5 and cr(on, brand) >= 4.5, spec
    return v, [paper, text, link]

def build():
    css, js = [], []
    for pid, name, light, dark in PAIRS:
        row = [pid, name]
        for dk, (tid, spec) in enumerate((light, dark)):
            if isinstance(spec, str):
                v, spec = theme(spec, bool(dk))
                css.append(f':root[data-lib-theme="{tid}"][data-theme]{{' + ";".join(f"{a}:{b}" for a, b in v.items()) + "}")
            row.append([tid] + spec)
        js.append(json.dumps(row, ensure_ascii=False, separators=(",", ":")))
    return "\n".join(css), "var PAIRS = [" + ",\n  ".join(js) + "];"

def main():
    css, js = build(); bad = 0
    for f, body in ((BASE + ".css", css), (BASE + ".js", js)):
        p = ROOT / f; old = p.read_text(encoding="utf-8")
        new, n = re.subn(r"(/\* themes:start[^\n]*\n).*?(\n/\* themes:end \*/)", lambda m: m[1] + body + m[2], old, flags=re.S)
        if n != 1: raise SystemExit(f"{f}: ไม่พบเครื่องหมาย themes:start / themes:end")
        if new != old:
            if "--check" in sys.argv: print(f"{f}: สีไม่ตรงกับ themes.py ให้รัน python3 {sys.argv[0]}"); bad = 1
            else: p.write_text(new, encoding="utf-8"); print("เขียนแล้ว", f)
    return bad

if __name__ == "__main__": sys.exit(main())
