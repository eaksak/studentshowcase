# ระบบติดตามและรวมผลงานเว็บเพจนักศึกษา (GitHub Pages + Actions)

ระบบรวมผลงานเว็บเพจของนักศึกษาไว้ในโดเมนเดียว (`github.io`) พร้อมระบบตรวจรายชื่ออัตโนมัติ ตรวจโครงสร้างแท็ก HTML จับภาพปกหน้าเว็บ และส่งออกรายงานคะแนน

## โครงสร้างไฟล์ในโปรเจกต์
- `apps-script.gs` — โค้ด Google Apps Script สำหรับโหมดอัปเดตทันที (Live Mode) ไม่ต้องรอ GitHub Actions และไม่ต้องใช้ `roster.csv`
- `.github/workflows/build-list.yml` — GitHub Action ตรวจรายชื่อ ตรวจโค้ด HTML และจับภาพปกอัตโนมัติ (กรณีใช้โหมด `roster.csv`)
- `index.html` — หน้าหลักแสดงภาพรวม กรองกลุ่มเรียน ดูตัวอย่างเว็บแบบ Modal (Desktop/Mobile) คัดลอกประกาศ และ Export CSV
- `roster.csv` — รายชื่อนักศึกษา (`id,name,section,url,subject,assignments`) หรือใช้ตัวแปร `ROSTER_CSV_URL` เพื่อดึงรายชื่อจาก Google Sheets โดยตรง
- `rosters/` — (ตัวเลือกสำหรับหลายรายวิชา) สร้างไฟล์ `.csv` แยกตามรายวิชาได้ เช่น `rosters/Web101.csv`
- `assignments.csv` — (ตัวเลือก) กำหนดรายการงานในแต่ละวิชา (`subject,assignment`) หรือให้นักศึกษาส่งชื่อ/รหัสงานผ่าน Google Form ระบบจะสร้างให้อัตโนมัติ
- `extract-classroom.ps1` — สคริปต์แตกไฟล์จาก Google Classroom และสั่ง Git Push อัตโนมัติ (Windows)
- `extract.js` — สคริปต์แตกไฟล์จาก Google Classroom และสั่ง Git Push อัตโนมัติ (Node.js สำหรับ macOS/Linux/Windows)
- `students/` — โฟลเดอร์เก็บงานของนักศึกษาแยกตามรหัสนักศึกษา (เช่น `students/67001/index.html`)

## การตั้งค่าครั้งแรกบน GitHub
1. สร้าง Repository ใหม่แบบ **Public** และอัปโหลดไฟล์ทั้งหมดในชุดนี้ขึ้นไป
2. เปิดสิทธิ์ให้ GitHub Action เขียนไฟล์: ไปที่ **Settings > Actions > General > Workflow permissions** เลือก **Read and write permissions** แล้วกด **Save**
3. เปิดใช้งานเว็บไซต์: ไปที่ **Settings > Pages** เลือก Branch `main` โฟลเดอร์ `/ (root)` แล้วกด **Save**
4. แก้ไขรายชื่อนักศึกษาในไฟล์ `roster.csv` (บันทึกแบบ UTF-8)

## การใช้งานประจำสัปดาห์
### แบบที่ 0: โหมดอัปเดตทันทีผ่าน Google Apps Script (Live Mode — แนะนำ, ไม่ต้องแก้ `roster.csv`)
1. เปิด Google Sheet ที่ผูกกับ Google Form → ไปที่ **Extensions > Apps Script**
2. วางโค้ดจากไฟล์ `apps-script.gs` ลงไป แล้วกด **Save**
3. กด **Deploy > New deployment** เลือก **Web app** (`Execute as: Me`, `Who has access: Anyone`) แล้วคัดลอกลิงก์ `/exec`
4. นำลิงก์ `/exec` ไปใส่ในตัวแปร `LIVE_API_URL` ในไฟล์ `index.html` (หรือเปิดเว็บพร้อม `?api=ลิงก์_exec` เพื่อทดสอบก่อน)
5. นักศึกษาส่งฟอร์มปุ๊บ ข้อมูลขึ้นหน้าเว็บทันที ไม่ต้องรอ GitHub Actions!

### แบบที่ 1: ให้นักศึกษาส่งลิงก์ผ่าน Google Form → Google Sheet อัตโนมัติ (โหมดตรวจ HTML + จับภาพปก)
1. สร้าง **Google Form** ให้มีคำถาม: **รหัสนักศึกษา** (Short answer), **รายวิชา** (Dropdown), **งานที่ / Assignment** (Short answer หรือ Dropdown เช่น `HW1`, `HW2`) และ **ลิงก์เว็บเพจ** (Short answer) แล้วผูกผลลัพธ์กับ **Google Sheet**
2. ใน Google Sheet ไปที่ **File > Share > Publish to web** เลือกชีตคำตอบเป็น **Comma-separated values (.csv)** แล้วคัดลอกลิงก์ที่ได้ (`https://docs.google.com/spreadsheets/d/e/.../pub?output=csv`)
3. บน GitHub ไปที่ **Settings > Secrets and variables > Actions > Variables > New repository variable** ตั้งชื่อ `SHEET_CSV_URL` แล้ววางลิงก์ CSV ลงไป *(และสามารถเพิ่ม `ROSTER_CSV_URL` สำหรับชีตรายชื่อนักศึกษาเพื่อแก้ไขรายชื่อใน Google Sheets แทน `roster.csv` ได้)*
4. ระบบจะซิงค์ลิงก์จาก Google Sheet อัตโนมัติทุกชั่วโมง (หรือกด **Actions > Run workflow** เพื่ออัปเดตทันทีได้ตลอดเวลา) — หากนักศึกษาส่งซ้ำ ระบบจะใช้ลิงก์ล่าสุดให้อัตโนมัติ
5. สามารถแชร์ลิงก์แยกตามรายวิชาและงานได้ เช่น `?subject=Web101&assignment=HW1`

### แบบที่ 2: วางลิงก์เว็บ (URL) ใน `roster.csv` ด้วยตนเอง
1. นำลิงก์เว็บเพจของนักศึกษา (เช่น `https://username.github.io/my-site/` หรือลิงก์ที่ไม่มี `https://` ระบบจะเติมให้) มาวางในคอลัมน์ `url` ของไฟล์ `roster.csv` (ค่าที่กรอกใน `roster.csv` จะมีความสำคัญกว่า Google Sheet เสมอ)
2. สั่ง `git add roster.csv && git commit -m "update roster urls" && git push`
3. รอ GitHub Action ทำงานประมาณ 30–60 วินาที เพื่อเปิดตรวจหน้าเว็บจริง จับภาพปก ตรวจ `X-Frame-Options`/CSP และอัปเดต `students.json`

### แบบที่ 3: ดาวน์โหลดไฟล์ `.zip` จาก Google Classroom (สำรอง/ใช้งานร่วมกันได้)
1. ดาวน์โหลดงานทั้งหมดจาก Google Classroom เป็นไฟล์ `.zip` มาวางไว้ในโฟลเดอร์โปรเจกต์
2. คลิกขวาที่ `extract-classroom.ps1` เลือก **Run with PowerShell** (หรือรัน `npm install adm-zip --no-save && node extract.js`)
3. รอ GitHub Action ทำงานประมาณ 30–45 วินาที จากนั้นเปิดหน้าเว็บ `github.io` เพื่อตรวจงาน แจ้งเตือน หรือกด Export CSV
