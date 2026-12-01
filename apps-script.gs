/**
 * Google Apps Script — Instant Student Showcase API
 *
 * วิธีติดตั้ง (ใช้เวลา ~1 นาที):
 * 1. เปิด Google Sheet ที่ผูกกับ Google Form ของคุณ
 * 2. ไปที่เมนู Extensions > Apps Script
 * 3. ลบโค้ดเดิมทั้งหมด แล้ววางโค้ดนี้ลงไป กด Save (Ctrl+S)
 * 4. กดปุ่ม Deploy > New deployment
 *    - Select type: Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. กด Deploy แล้วคัดลอก Web app URL (ลงท้ายด้วย /exec)
 * 6. นำ URL นั้นไปใส่ในตัวแปร LIVE_API_URL ในไฟล์ index.html (หรือกดปุ่ม ⚙️ บนหน้าเว็บ)
 */

function doGet(e) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheets()[0];
  const data = sheet.getDataRange().getValues();

  if (data.length < 2) {
    return jsonResponse({
      updatedAt: new Date().toISOString(),
      mode: "live",
      subjects: [],
      assignments: [],
      sections: [],
      students: []
    });
  }

  const headers = data[0].map(h => String(h || "").trim().toLowerCase());
  const idCols = findAllCols(headers, [/\bid\b/, /รหัส/], [1]);
  const nameCols = findAllCols(headers, [/name/, /ชื่อ/], []);
  const secCols = findAllCols(headers, [/section/, /group/, /กลุ่ม/, /ห้อง/], []);
  const subCols = findAllCols(headers, [/subject/, /course/, /วิชา/, /รายวิชา/], []);
  const assignCols = findAllCols(headers, [/assignment/, /assign/, /งานที่/, /ชิ้นงาน/, /\bref\b/], []);
  const urlCols = findAllCols(headers, [/url/, /link/, /ลิงก์/, /เว็บ/], [2]);

  const latestMap = new Map();

  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    const id = pickValue(row, idCols);
    const rawUrl = pickValue(row, urlCols);
    if (!id || !rawUrl) continue;

    const name = pickValue(row, nameCols);
    const section = pickValue(row, secCols) || "ไม่ระบุกลุ่ม";
    const subject = pickValue(row, subCols) || "ทั่วไป";
    const assignment = pickValue(row, assignCols) || "ทั่วไป";

    const url = /^https?:\/\//i.test(rawUrl) ? rawUrl : "https://" + rawUrl;
    const key = `${subject.toLowerCase()}::${assignment.toLowerCase()}::${id.toLowerCase()}`;

    latestMap.set(key, {
      id: id,
      name: name || id,
      section: section,
      subject: subject,
      assignment: assignment,
      url: url,
      source: "live",
      status: "submitted",
      errorReason: "",
      iframeBlocked: false,
      pageTitle: "",
      hasPreview: false,
      previewPath: "",
      audit: null
    });
  }

  const students = Array.from(latestMap.values());
  const subjects = [...new Set(students.map(s => s.subject))];
  const assignments = [...new Set(students.map(s => s.assignment))];
  const sections = [...new Set(students.map(s => s.section))];

  return jsonResponse({
    updatedAt: new Date().toISOString(),
    mode: "live",
    subjects: subjects,
    assignments: assignments,
    sections: sections,
    students: students
  });
}

function findAllCols(headers, patterns, fallbackCols) {
  const cols = [];
  for (let i = headers.length - 1; i >= 0; i--) {
    for (const p of patterns) {
      if (p.test(headers[i])) {
        cols.push(i);
        break;
      }
    }
  }
  return cols.length > 0 ? cols : fallbackCols;
}

function pickValue(row, cols) {
  for (const c of cols) {
    const val = String(row[c] || "").trim();
    if (val) return val;
  }
  return "";
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Helper (รันครั้งเดียวใน Apps Script Editor เมื่อต้องการตั้งค่าคำถาม Google Form 6 ช่อง):
 * เลือกฟังก์ชัน updateMyShowcaseForm ด้านบน แล้วกด Run
 */
function updateMyShowcaseForm() {
  const formUrl = SpreadsheetApp.getActiveSpreadsheet().getFormUrl();
  if (!formUrl) {
    throw new Error("ไม่พบ Google Form ที่ผูกกับชีตนี้");
  }
  const form = FormApp.openByUrl(formUrl);

  form.getItems().forEach(item => form.deleteItem(item));

  form.addTextItem()
    .setTitle("รหัสนักศึกษา (Student ID)")
    .setRequired(true);

  form.addTextItem()
    .setTitle("ชื่อ-นามสกุล (Full Name)")
    .setRequired(true);

  form.addTextItem()
    .setTitle("กลุ่มเรียน (Section)")
    .setHelpText("เช่น กลุ่ม 1")
    .setRequired(true);

  form.addTextItem()
    .setTitle("รายวิชา (Subject)")
    .setHelpText("เช่น พื้นฐานธุรกิจดิจิทัล")
    .setRequired(true);

  form.addTextItem()
    .setTitle("งานที่ (Assignment)")
    .setHelpText("เช่น HW1, HW2, Project")
    .setRequired(true);

  const urlValidation = FormApp.createTextValidation()
    .requireTextIsUrl()
    .build();

  form.addTextItem()
    .setTitle("ลิงก์เว็บเพจ (Index URL)")
    .setValidation(urlValidation)
    .setRequired(true);

  Logger.log("Updated Form URL: " + form.getPublishedUrl());
}
