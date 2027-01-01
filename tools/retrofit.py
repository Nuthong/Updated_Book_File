#!/usr/bin/env python3
"""v3.7: rebuild already-published pages with the CURRENT templates (retrofit), keeping their content.

Every page made by exercise-answer-builder carries its whole content as JSON (const SECTIONS / const QUESTIONS)
plus a few settings in the HTML (title, subtitle, back link, calculator flag, quiz set size, language overlay).
This tool reads those back and runs build.py again, so an old page gets the latest design, tab bar, download button
and fixes without anyone re-creating the source JSON.

    python3 retrofit.py page1.html [page2.html ...] [--dry-run] [--keep-download-off] [--report out.json]

 * the file is replaced in place ONLY when the rebuild succeeds (validate + post-build checks passed)
 * content is compared before replacing: the embedded JSON of the new file must equal the old one (else: skipped)
 * localStorage progress keys hash title + content, so unchanged content keeps users' saved progress
 * exit code 0 = every page rebuilt (or already current), 1 = at least one page was skipped (see the report)
Pure standard library.
"""
import argparse
import html
import json
import os
import re
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
# build.py of exercise-answer-builder: next to this file, or the folder named by $EAB_SCRIPTS (when this tool is copied elsewhere)
BUILD = os.path.join(os.environ.get("EAB_SCRIPTS", HERE), "build.py")


def raw_json_after(h, marker):
    i = h.find(marker)
    if i < 0:
        return None
    j = i + len(marker)
    obj, _ = json.JSONDecoder().raw_decode(h[j:])
    return obj


SINGLE_DOLLAR_LATEX = re.compile(r"(?<!\$)\$(?!\$)([^$\n]*\\[A-Za-z]+[^$\n]*)(?<!\$)\$(?!\$)")
PROTECT = re.compile(r"(\$\$.*?\$\$|\\\(.*?\\\)|\\\[.*?\\\]|`[^`\n]*`|<code>.*?</code>)", re.S)


_ONE = re.compile(r"(?<!\$)\$(?!\$)")


def _pair_dollars(t):
    """pair the single dollars left to right; when the text has an even count and at least one pair holds a LaTeX
    command, every pair is math (so a pair like "$2^{-23}$" without a command is converted together with its siblings
    instead of being mis-paired across prose)."""
    pos = [m.start() for m in _ONE.finditer(t)]
    if len(pos) < 2 or len(pos) % 2:
        return t
    pairs = [(pos[i], pos[i + 1]) for i in range(0, len(pos), 2)]
    if not any(re.search(r"\\[A-Za-z]+", t[a + 1:b]) for a, b in pairs):
        return t
    if any(re.search(r"[\u0E00-\u0E7F]", t[a + 1:b]) for a, b in pairs):  # prose between the dollars = currency, not math
        return t
    out, last = [], 0
    for a, b in pairs:
        out += [t[last:a], "\\(", t[a + 1:b], "\\)"]
        last = b + 1
    out.append(t[last:])
    return "".join(out)


def fix_dollars(obj):
    """v3.7 legacy fix: $...$ around LaTeX (dropped delimiter) -> \\( ... \\). Only touches text that the validator
    would reject, never dollar signs used as currency, code spans or already-correct math."""
    if isinstance(obj, str):
        parts = PROTECT.split(obj)
        for k in range(0, len(parts), 2):  # even index = unprotected text
            parts[k] = _pair_dollars(parts[k])
        return "".join(parts)
    if isinstance(obj, list):
        return [fix_dollars(v) for v in obj]
    if isinstance(obj, dict):
        return {k: fix_dollars(v) for k, v in obj.items()}
    return obj


PRE_STYLE = re.compile(r'<pre style="[^"]*">')


def fix_pre(obj):
    """v3.7 legacy fix: <pre style="background:#f6f4ee;..."> (hard-coded light colours, unreadable in dark mode)
    -> <pre class="code-block"> which follows the page theme."""
    if isinstance(obj, str):
        return PRE_STYLE.sub('<pre class="code-block">', obj)
    if isinstance(obj, list):
        return [fix_pre(v) for v in obj]
    if isinstance(obj, dict):
        return {k: fix_pre(v) for k, v in obj.items()}
    return obj


def undefined_classes(data, new_html):
    """class names used by raw HTML in the content that the NEW template has no CSS for — a sign of a page-specific
    widget (its own CSS/JS lived in the old file, not in the data). Rebuilding would silently break it."""
    names = set()

    def walk(o):
        if isinstance(o, str):
            for m in re.finditer(r'class="([^"]+)"', o):
                names.update(m.group(1).split())
        elif isinstance(o, list):
            for v in o:
                walk(v)
        elif isinstance(o, dict):
            if o.get("type") in ("code", "widget"):  # v3.8: a widget carries its own css (injected at runtime from the data)
                return
            for v in o.values():
                walk(v)
    walk(data)
    css = " ".join(re.findall(r"<style[^>]*>(.*?)</style>", new_html, flags=re.S))
    return sorted(c for c in names if not re.search(r"\." + re.escape(c) + r"(?![\w-])", css))


def unknown_keys(data, mode):
    """field names in the content that the NEW template never reads (e.g. a feature an old template had, such as
    chapter navigation) — rebuilding would silently drop them. Needs the skill's assets/ folder next to scripts/."""
    assets = os.path.join(os.path.dirname(os.environ.get("EAB_SCRIPTS", HERE)), "assets")
    if not os.path.isdir(assets):
        return []
    tpl = open(os.path.join(assets, "lesson_template.html" if mode == "lesson" else "template.html"), encoding="utf-8").read()
    pdir = os.path.join(assets, "parts")
    for fn in os.listdir(pdir) if os.path.isdir(pdir) else []:
        tpl += open(os.path.join(pdir, fn), encoding="utf-8", errors="ignore").read()
    bad = set()
    items = data if isinstance(data, list) else []
    for s in items:
        if not isinstance(s, dict):
            continue
        for k in s:
            if not re.search(r"\b" + re.escape(k) + r"\b", tpl):
                bad.add(k)
        for b in s.get("blocks", []) if mode == "lesson" else []:
            for k in b:
                if not re.search(r"\b" + re.escape(k) + r"\b", tpl):
                    bad.add(f"{b.get('type')}.{k}")
    return sorted(bad)


def fix_games(data, notes):
    """v3.7 legacy fix for mini-games the current validator rejects (same content, valid game type):
    * match with a repeated left/right text  -> sort (left items into the distinct right-hand buckets)
    * cloze with a repeated {{n}} in the text -> the later copies get new ids with the same answer"""
    if not isinstance(data, list):
        return data
    for sec in data:
        gs = sec.get("games") if isinstance(sec, dict) else None
        for gi, g in enumerate(gs or []):
            if g.get("type") == "match":
                L = [p["left"] for p in g["pairs"]]
                R = [p["right"] for p in g["pairs"]]
                if len(set(L)) != len(L) or len(set(R)) != len(R):
                    if len(set(L)) == len(L):
                        buckets = list(dict.fromkeys(R))
                        gs[gi] = {"type": "sort", "title": g.get("title", ""), "buckets": buckets,
                                  "items": [{"text": p["left"], "bucket": buckets.index(p["right"])} for p in g["pairs"]]}
                        notes.append(f"match→sort: {g.get('title', '')[:40]}")
            elif g.get("type") == "cloze":
                ids = re.findall(r"\{\{(\d+)\}\}", g["text"])
                if len(set(ids)) != len(ids):
                    nxt = max(int(x) for x in ids) + 1
                    seen, parts, blanks = set(), [], list(g["blanks"])
                    pos = 0
                    for m in re.finditer(r"\{\{(\d+)\}\}", g["text"]):
                        i = m.group(1)
                        if i in seen:
                            src = next(b for b in g["blanks"] if str(b["id"]) == i)
                            nb = dict(src)
                            nb["id"] = nxt
                            blanks.append(nb)
                            parts += [g["text"][pos:m.start()], "{{%d}}" % nxt]
                            nxt += 1
                        else:
                            seen.add(i)
                            parts += [g["text"][pos:m.end()]]
                        pos = m.end()
                    parts.append(g["text"][pos:])
                    g["text"], g["blanks"] = "".join(parts), blanks
                    notes.append(f"cloze ซ้ำ: {g.get('title', '')[:40]}")
    return data


def unesc(s):
    return html.unescape(s).strip()


def parse(h):
    """settings + content of a built page (old or new template)."""
    if "const TOPICS = " in h:        # /makerecall page (also has QUESTIONS, so test it first); languages from builder v4.1
        mode, data = "recall", raw_json_after(h, "const TOPICS = ")
    elif "const QUESTIONS = " in h:
        mode, data = "quiz", raw_json_after(h, "const QUESTIONS = ")
    elif "const SECTIONS = " in h:
        mode, data = "lesson", raw_json_after(h, "const SECTIONS = ")
    elif "const RECALL = " in h:      # older /makerecall page: card deck
        mode, data = "recall", raw_json_after(h, "const RECALL = ")
    else:
        raise ValueError("ไม่พบ const SECTIONS / QUESTIONS / TOPICS / RECALL — ไม่ใช่หน้าของ builder")
    m = re.search(r"<title>(.*?)</title>", h, re.S)
    title = unesc(m.group(1)) if m else ""
    sub = ""
    if mode in ("lesson", "recall"):
        m = re.search(r'<(?:div|p)[^>]*class="subtitle"[^>]*>(.*?)</(?:div|p)>', h, re.S)
        sub = unesc(re.sub(r"<[^>]+>", "", m.group(1))) if m else ""
    else:
        m = re.search(r'<p class="hdr-meta">(.*?)</p>', h, re.S)
        sub = unesc(m.group(1)) if m else ""
    back_href, back_label, links = "", "← สารบัญทั้งหมด / All Chapters", []
    anchors = re.findall(r'<a class="back-to-index" href="([^"]*)"[^>]*>(.*?)</a>', h, re.S)
    for k, (href, label) in enumerate(anchors):
        href, label = unesc(href), unesc(re.sub(r"<[^>]+>", "", label))
        if k == 0:
            back_href, back_label = href, label
        elif (href, label) not in [(x.rsplit("=", 1)[1], x.rsplit("=", 1)[0]) for x in links]:
            links.append(f"{label}={href}")
    m = re.search(r"const INCLUDE_CALC = (true|false)", h)
    calc = "yes" if (m and m.group(1) == "true") else "no"
    m = re.search(r'data-quiz-sets data-quick="(\d+)"', h)
    sets = int(m.group(1)) if m else 0
    lang_base, lang_labels = "en", ""
    m = re.search(r'data-quiz-i18n data-base="([^"]*)" data-labels="([^"]*)"', h)
    if m:
        lang_base = unesc(m.group(1))
        labels = json.loads(unesc(m.group(2)) or "{}")
        lang_labels = ",".join(f"{k}={v}" for k, v in labels.items())
    return dict(mode=mode, data=data, title=title, subtitle=sub, back_href=back_href, back_label=back_label,
                links=links, calc=calc, sets=sets, lang_base=lang_base, lang_labels=lang_labels)


def retrofit(path, dry=False, keep_download_off=False, force=False):
    h = open(path, encoding="utf-8").read()
    p = parse(h)
    p["data"] = fix_pre(fix_dollars(p["data"]))
    notes = []
    if p["mode"] == "lesson":
        p["data"] = fix_games(p["data"], notes)
    with tempfile.TemporaryDirectory() as td:
        dj = os.path.join(td, "data.json")
        with open(dj, "w", encoding="utf-8") as f:
            json.dump(p["data"], f, ensure_ascii=False)
        out = os.path.join(td, os.path.basename(path))
        cmd = [sys.executable, BUILD, p["mode"], "--data", dj, "--title", p["title"], "--subtitle", p["subtitle"],
               "--calc", p["calc"], "--out", out]
        if p["back_href"]:
            cmd += ["--back-href", p["back_href"], "--back-label", p["back_label"]]
        for l in p["links"]:
            cmd += ["--link", l]
        if not keep_download_off:
            cmd += ["--download"]
        if p["sets"]:
            cmd += ["--sets", str(p["sets"])]
        if p["lang_labels"]:
            cmd += ["--lang-base", p["lang_base"], "--lang-labels", p["lang_labels"]]
        if p["mode"] == "recall" and p["data"] and isinstance(p["data"], list) and p["data"][0].get("i18n"):
            for lang, v in raw_json_after(h, "const head = ").items():
                cmd += ["--head", f"{lang}={v['title']}|{v['subtitle']}"]
        r = subprocess.run(cmd, capture_output=True, text=True)
        log = (r.stdout + r.stderr).strip()
        if r.returncode != 0 or not os.path.exists(out):
            return dict(file=path, ok=False, why="build ล้มเหลว", log=log[-1500:])
        nh = open(out, encoding="utf-8").read()
        key = {"quiz": "const QUESTIONS = ", "recall": "const TOPICS = " if "const TOPICS = " in h else "const RECALL = "}.get(p["mode"], "const SECTIONS = ")
        if raw_json_after(nh, key) != p["data"]:
            return dict(file=path, ok=False, why="เนื้อหาในไฟล์ใหม่ไม่ตรงกับเดิม", log="")
        if not force:
            unk = unknown_keys(p["data"], p["mode"])
            if unk:
                return dict(file=path, ok=False, why="เนื้อหามีฟีเจอร์ที่ template ใหม่ไม่อ่าน (ฟิลด์: " + ", ".join(unk[:8])
                            + ") — ไม่ retrofit เพื่อไม่ให้ของเดิมหาย (ใช้ --force ถ้ายืนยัน)", log="")
            miss = undefined_classes(p["data"], nh)
            if miss:
                return dict(file=path, ok=False, why="มี widget เฉพาะหน้า (class ที่ template ใหม่ไม่มี CSS): " + ", ".join(miss[:8])
                            + " — ไม่ retrofit เพื่อไม่ให้ของเดิมพัง (ใช้ --force ถ้ายืนยัน)", log="")
        if not dry:
            with open(path, "w", encoding="utf-8") as f:
                f.write(nh)
        return dict(file=path, ok=True, mode=p["mode"], kb_old=len(h) // 1024, kb_new=len(nh) // 1024,
                    warnings=[l for l in log.splitlines() if l.startswith("[WARN")][:5], fixes=notes)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("files", nargs="+")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--keep-download-off", action="store_true")
    ap.add_argument("--force", action="store_true", help="retrofit แม้พบ widget เฉพาะหน้า (อาจทำให้ widget นั้นพัง)")
    ap.add_argument("--report")
    a = ap.parse_args()
    res = []
    for f in a.files:
        try:
            r = retrofit(f, a.dry_run, a.keep_download_off, a.force)
        except Exception as e:  # noqa: BLE001
            r = dict(file=f, ok=False, why=f"{type(e).__name__}: {e}", log="")
        res.append(r)
        print(("OK   " if r["ok"] else "SKIP ") + f + ("" if r["ok"] else " — " + r["why"]))
    if a.report:
        with open(a.report, "w", encoding="utf-8") as fh:
            json.dump(res, fh, ensure_ascii=False, indent=1)
    return 0 if all(r["ok"] for r in res) else 1


if __name__ == "__main__":
    sys.exit(main())
