# Updated_Book_File
To updating some book and making it beautiful and first time you see you want to read it end.

## มาตรฐานและเครื่องมือ

- [`STANDARD.md`](STANDARD.md) — มาตรฐานเดียวของทุกวิชา (สารบัญรายสัปดาห์, ปุ่มดาวน์โหลด, หน้าไฟล์เดียวออฟไลน์) และขั้นตอนเพิ่มวิชาใหม่
- `python3 tools/check_standard.py` — ตรวจว่าทุกวิชาตรงมาตรฐาน (exit 1 เมื่อมี ERROR)
- `python3 tools/retrofit.py <หน้า.html …>` — อัปเกรดหน้าเก่าด้วย template ล่าสุดของ builder (ต้องตั้ง `EAB_SCRIPTS`)
