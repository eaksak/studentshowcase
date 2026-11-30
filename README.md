# ระบบติดตามและรวมผลงานเว็บเพจนักศึกษา (GitHub Pages + Actions)

ระบบรวมผลงานเว็บเพจของนักศึกษาไว้ในโดเมนเดียว (`github.io`) พร้อมระบบตรวจรายชื่ออัตโนมัติ ตรวจโครงสร้างแท็ก HTML จับภาพปกหน้าเว็บ และส่งออกรายงานคะแนน

## โครงสร้างไฟล์ในโปรเจกต์
- `.github/workflows/build-list.yml` — GitHub Action ตรวจรายชื่อ ตรวจโค้ด HTML และจับภาพปกอัตโนมัติ
- `index.html` — หน้าหลักแสดงภาพรวม กรองกลุ่มเรียน ดูตัวอย่างเว็บแบบ Modal (Desktop/Mobile) คัดลอกประกาศ และ Export CSV
- `roster.csv` — รายชื่อนักศึกษาทั้งหมด (`id,name,section,url`) รองรับทั้งการใส่ลิงก์เว็บที่นักศึกษาส่งมาในคอลัมน์ `url` หรือปล่อยว่างเพื่อใช้ไฟล์ใน `students/`
- `extract-classroom.ps1` — สคริปต์แตกไฟล์จาก Google Classroom และสั่ง Git Push อัตโนมัติ (Windows)
- `extract.js` — สคริปต์แตกไฟล์จาก Google Classroom และสั่ง Git Push อัตโนมัติ (Node.js สำหรับ macOS/Linux/Windows)
- `students/` — โฟลเดอร์เก็บงานของนักศึกษาแยกตามรหัสนักศึกษา (เช่น `students/67001/index.html`)

## การตั้งค่าครั้งแรกบน GitHub
1. สร้าง Repository ใหม่แบบ **Public** และอัปโหลดไฟล์ทั้งหมดในชุดนี้ขึ้นไป
2. เปิดสิทธิ์ให้ GitHub Action เขียนไฟล์: ไปที่ **Settings > Actions > General > Workflow permissions** เลือก **Read and write permissions** แล้วกด **Save**
3. เปิดใช้งานเว็บไซต์: ไปที่ **Settings > Pages** เลือก Branch `main` โฟลเดอร์ `/ (root)` แล้วกด **Save**
4. แก้ไขรายชื่อนักศึกษาในไฟล์ `roster.csv` (บันทึกแบบ UTF-8)

## การใช้งานประจำสัปดาห์
### แบบที่ 1: ให้นักศึกษาส่งลิงก์เว็บ (URL)
1. นำลิงก์เว็บเพจของนักศึกษา (เช่น `https://username.github.io/my-site/` หรือลิงก์ที่ไม่มี `https://` ระบบจะเติมให้) มาวางในคอลัมน์ `url` ของไฟล์ `roster.csv`
2. สั่ง `git add roster.csv && git commit -m "update roster urls" && git push`
3. รอ GitHub Action ทำงานประมาณ 30–60 วินาที เพื่อเปิดตรวจหน้าเว็บจริง จับภาพปก ตรวจ `X-Frame-Options`/CSP และอัปเดต `students.json`

### แบบที่ 2: ดาวน์โหลดไฟล์ `.zip` จาก Google Classroom (สำรอง/ใช้งานร่วมกันได้)
1. ดาวน์โหลดงานทั้งหมดจาก Google Classroom เป็นไฟล์ `.zip` มาวางไว้ในโฟลเดอร์โปรเจกต์
2. คลิกขวาที่ `extract-classroom.ps1` เลือก **Run with PowerShell** (หรือรัน `npm install adm-zip --no-save && node extract.js`)
3. รอ GitHub Action ทำงานประมาณ 30–45 วินาที จากนั้นเปิดหน้าเว็บ `github.io` เพื่อตรวจงาน แจ้งเตือน หรือกด Export CSV
