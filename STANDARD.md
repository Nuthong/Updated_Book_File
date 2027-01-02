# มาตรฐานเดียวของห้องสมุดวิชา

ทุกวิชาในโฟลเดอร์นี้ต้องผ่าน `python3 tools/check_standard.py` (exit 0) ก่อน merge เข้า `main`
ข้อยกเว้นที่ตั้งใจเก็บไว้อยู่ใน `tools/standard.json` พร้อมเหตุผล

## 1. โครงของวิชา (course)

| ส่วน | ข้อกำหนด |
|---|---|
| โฟลเดอร์ | `<ชื่อวิชา>/index.html` (สารบัญ) + หน้าเนื้อหา `*.html` ในโฟลเดอร์เดียวกัน |
| หน้าแรก | `index.html` ที่ root มีการ์ดวิชา (`book-card`) และบรรทัด `book-meta` |
| สารบัญ | แบ่งตามสัปดาห์: `.chapter-list` มี `data-week-start="YYYY-MM-DD"` (วันจันทร์ของสัปดาห์ 1) และทุกการ์ดมี `data-week="N"` (0 = ภาพรวมทั้งวิชา) · หนังสือที่เรียงตามบทใช้ `data-week-start="chapter"` แล้ว `data-week` คือเลขบท |
| การ์ด | มี badge ประเภท (`ds-badge`) และปุ่มดาวน์โหลด (`cc-has-dl`) ชี้ไฟล์ที่มีอยู่จริง · การ์ดที่ชี้ข้ามไปวิชาอื่น (`../…`) ไม่ต้องมีปุ่มดาวน์โหลด |
| ไฟล์ | ทุกไฟล์ `*.html` ในโฟลเดอร์ต้องมีการ์ดในสารบัญ (ไม่มี = WARN) |

## 2. หน้า (page)

- สร้างด้วย **exercise-answer-builder** (มี `const SECTIONS`, `const QUESTIONS`, `const TOPICS` หรือ `const RECALL` ในไฟล์) → ไฟล์เดียวจบ ออฟไลน์ได้
- มี `<html lang>`, `<title>`, meta viewport, ลิงก์กลับสารบัญ (`back-to-index`) ที่ชี้ไฟล์ที่มีอยู่
- มีปุ่มดาวน์โหลดในหน้า (`class="dl-btn"` — สร้างด้วย `--download`)
- หน้าสรุปแบบแท็บใช้ tab bar แบบ ARIA (`role="tablist"`, builder v3.6 ขึ้นไป)
- ไม่โหลด script / stylesheet / ฟอนต์จากอินเทอร์เน็ต
- หน้าเรียนแล้วใช้เลย (`/makerecall`, มี `const TOPICS`): ชื่อไฟล์ลงท้าย `_Recall` · ป้าย “ทวนความจำ” · วางต่อจากหน้าสรุปของสัปดาห์/บทเดียวกัน · หลายภาษา (v4.1) เก็บใน `i18n` ของแต่ละหัวข้อ ไทยเป็นภาษาหลัก · ห้ามเปลี่ยนชื่อหัวข้อและคำถามการ์ดฉบับไทยโดยไม่จำเป็น เพราะความคืบหน้าผูกกับข้อความนี้
- หน้าการ์ดทวนความจำแบบชุด (`const RECALL`, OS และ Japanese): ชื่อไฟล์ลงท้าย `_Recall` หรือ `_Recall_<ช่วง>` · ทุกหน้าของวิชาใช้ชื่อ `deck` เดียวกัน (ชื่อโฟลเดอร์วิชา) และห้ามเปลี่ยนภายหลัง เพราะความจำของผู้เรียนผูกกับชื่อนี้ · แก้หน้ารายสัปดาห์แล้วต้องสร้างหน้าภาพรวมใหม่ด้วย · ผ่าน `play_recall.js`
- ผ่าน `audit_page.js` (ไม่มี overflow, contrast, ข้อผิดพลาด JS) — ตรวจก่อน publish ทุกครั้ง

## 3. วิชาหน้าเดียว (single-page)

วิชาที่ตัวสารบัญคือเนื้อหา (`7habits`, `statistics`, `kana_quiz`) ประกาศใน `standard.json` → `single_page_courses`
ต้องมี `lang`, `title`, viewport และลิงก์กลับหน้าหลัก · การโหลด script จาก CDN เป็น WARN (ยังออฟไลน์ไม่ได้)

## 4. เพิ่มวิชาใหม่ (ขั้นตอนมาตรฐาน)

```bash
# 1) สร้างหน้าด้วย builder (ใช้ --download และ --back-href index.html เสมอ)
python3 build.py lesson --data x.json --title "…" --subtitle "…" --calc no --back-href index.html --download --out W01.html

# 2) publish: ถ้าเป็นวิชาใหม่ publish.py สร้างสารบัญตามแบบมาตรฐานให้ (รายสัปดาห์ + การ์ดดาวน์โหลด)
python3 publish.py --library . --book <โฟลเดอร์> --file W01.html --name W01.html --week 1 --week-start 2026-11-09 \
   --download --icon 📘 --tag summary --card-title "…" --card-desc "…" \
   --new-book-title "ชื่อวิชา" --new-book-desc "…" --new-book-icon 📚 --code 310-xxxx --hub-like operating-systems --auto-meta

# 3) ตรวจมาตรฐาน
python3 tools/check_standard.py <โฟลเดอร์>
```

## 5. เมื่อ builder ออกรุ่นใหม่ — อัปเกรดหน้าเก่า

หน้าทุกหน้าเก็บเนื้อหาไว้ในไฟล์เป็น JSON จึงสร้างซ้ำด้วย template ล่าสุดได้โดยไม่ต้องมีต้นฉบับ:

```bash
export EAB_SCRIPTS=<โฟลเดอร์ scripts ของ exercise-answer-builder>
python3 tools/retrofit.py --dry-run $(grep -lE "const (SECTIONS|QUESTIONS|TOPICS|RECALL) = " */*.html | grep -v /index.html)   # ดูก่อน
python3 tools/retrofit.py $(grep -lE "const (SECTIONS|QUESTIONS|TOPICS|RECALL) = " */*.html | grep -v /index.html)             # แทนที่จริง
python3 tools/check_standard.py
```

- retrofit ตรวจว่าเนื้อหาไฟล์ใหม่ตรงกับเดิมก่อนเขียนทับ (ไม่ผ่านจะข้ามและรายงาน)
- แก้ของเก่าที่ validator รุ่นใหม่ไม่รับให้อัตโนมัติ: `$…$` ครอบสูตร → `\(…\)`, เกม match/cloze ที่ซ้ำ → sort/เลขช่องใหม่, `<pre style=…>` → `<pre class="code-block">`
- ความคืบหน้าของผู้เรียนในเบราว์เซอร์ผูกกับ hash ของ title + เนื้อหา ถ้าเนื้อหาไม่เปลี่ยนความคืบหน้าจะคงอยู่

## 6. ข้อยกเว้นปัจจุบัน

ไม่มี — ทุกหน้าในเว็บสร้างด้วย exercise-answer-builder (รวมหน้าเดิมที่เคยเขียนมือ: Topic 10–12 รุ่นเดิมและ V3,
Docker, HTTP, Final Exam Summary, Final Quiz ซึ่งแปลงเป็นข้อมูล SECTIONS/QUESTIONS ใน template v3.8 แล้ว)
ถ้าจำเป็นต้องยกเว้นหน้าใดจริง ๆ ให้เพิ่มรายการใน `tools/standard.json` → `legacy_pages` พร้อมเหตุผล
(`{"file": "โฟลเดอร์/ไฟล์.html", "reason": "…"}`) แล้วลบออกเมื่อแปลงเสร็จ

หน้าที่ต้องมี widget เฉพาะหน้าหรือฟีเจอร์พิเศษ ใช้ block `widget` (html + css + js ในข้อมูล) และโหมดบทของแท็บ
(`tabTitle`/`tabNum`/`tabMeta`) แทนการเขียนมือ — ดู SKILL.md ของ exercise-answer-builder (v3.8)

ฟีเจอร์ที่ต้องใช้อินเทอร์เน็ต (เช่นปุ่มรันโค้ด C ใน `operating-systems/OS_ExamPrep_W1-7.html`) ใช้ได้เมื่อส่วนที่เหลือของหน้าทำงานออฟไลน์ครบ
และมีข้อความบอกผู้อ่านตอนไม่มีเน็ต โดยประกาศ `"online": "เหตุผล"` ใน block `widget`
ต้องใช้ validator ที่รู้จักช่อง `online` (ใหม่กว่า v3.8) รุ่นเดิมจะปฏิเสธการ build/retrofit หน้านี้ แต่ไม่เขียนทับไฟล์

## ชั้นกลางของห้องสมุด (ม.ค. 2027)

ทุกหน้าใช้ `assets/shell.css` และ `assets/shell.js` ร่วมกัน: แถบเมนู ค้นหา ตั้งค่า (โหมดสว่าง/มืด/ตามเครื่อง ชุดสี 11 คู่ ขนาด/แบบอักษร ลดการเคลื่อนไหว ภาษาเริ่มต้น) แจ้งปัญหา และปุ่ม "ลองรัน" บนโค้ด

- **หลังเพิ่มหรือแก้หน้าทุกครั้ง** รัน `python3 tools/apply_shell.py` (ใส่ชั้นกลาง + สร้าง `assets/catalog.js` ที่ใช้ค้นหาและแสดงในหน้าแรก) ลืมแล้ว `check_standard.py` ไม่ผ่าน
- หน้าที่ดาวน์โหลดไปเปิดเดี่ยว ๆ ยังใช้งานได้ครบ เพราะเนื้อหาไม่พึ่งชั้นกลาง ห้ามย้ายฟีเจอร์ของบทเรียนมาไว้ที่นี่
- ชุดสีใหม่: เพิ่มหนึ่งคู่ (สว่าง+มืด) ใน `PAIRS` ของ `tools/themes.py` แล้วรันสคริปต์นั้น สีที่จางเกินเกณฑ์ (เนื้อหา 7:1 ข้อความอื่น 4.5:1) ถูกปรับให้เอง ห้ามแก้ส่วน `themes:start`–`themes:end` ด้วยมือ · ไฟล์นี้ต้องเหมือนกับ `scripts/themes.py` ของ skill exercise-answer-builder (v4.2) แก้ที่ไหนให้คัดลอกไปอีกที่
- หมวดของหน้าแรกมาจาก `<h2 class="ds-group-title">` ใน `index.html` หมวดใหม่ขึ้นในแถบซ้ายเอง
- ค่าผู้ใช้เก็บที่ `lib-set` (ตั้งค่า), `lib-last` (อ่านต่อ), `lab-*` (โค้ดใน Code Lab)
- ภาษาอื่นใช้ Google Translate โหลดเฉพาะเมื่อผู้อ่านเลือกภาษาที่ไม่ใช่ไทย หน้าที่มีภาษานั้นในตัวใช้ฉบับในตัว · `pre`/`code`/สูตรไม่ถูกแปล
- คำร้องส่งเป็น GitHub Issue ชื่อขึ้นต้น `[เนื้อหาไม่ถูก]`, `[บัก]`, `[ใช้งานยาก]`, `[ขอเพิ่ม]` ในเนื้อความมีหน้า หัวข้อ และตำแหน่ง
- `lab/run.js`: Wandbox และ Compiler Explorer สำรองกัน ส่งทุกแท็บพร้อมกัน
