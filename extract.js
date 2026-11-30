const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const AdmZip = require("adm-zip");

const projectDir = __dirname;
const studentsDir = path.join(projectDir, "students");
const tempDir = path.join(projectDir, "_temp_classroom");

const zipFiles = fs.readdirSync(projectDir).filter(f => f.toLowerCase().endsWith(".zip"));
if (zipFiles.length === 0) {
  console.error("❌ ไม่พบไฟล์ .zip ในโฟลเดอร์นี้ กรุณาวางไฟล์ที่โหลดจาก Google Classroom ไว้คู่กับ extract.js");
  process.exit(1);
}

const mainZipPath = path.join(projectDir, zipFiles[0]);
console.log(`📦 กำลังแตกไฟล์หลัก: ${zipFiles[0]}...`);

if (fs.existsSync(tempDir)) fs.rmSync(tempDir, { recursive: true, force: true });
fs.mkdirSync(tempDir, { recursive: true });
fs.mkdirSync(studentsDir, { recursive: true });

const mainZip = new AdmZip(mainZipPath);
mainZip.extractAllTo(tempDir, true);

function findSubmissionDirs(dir, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === "__MACOSX") continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.name.includes("_assignsubmission_file_")) {
      results.push(fullPath);
    } else {
      findSubmissionDirs(fullPath, results);
    }
  }
  return results;
}

function findFiles(dir, predicate, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "__MACOSX" || entry.name === ".DS_Store") continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      findFiles(fullPath, predicate, results);
    } else if (predicate(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

let submissionDirs = findSubmissionDirs(tempDir);
if (submissionDirs.length === 0) {
  submissionDirs = fs.readdirSync(tempDir, { withFileTypes: true })
    .filter(d => d.isDirectory() && d.name !== "__MACOSX")
    .map(d => path.join(tempDir, d.name));
}

console.log(`🔍 พบรายการส่งงานของนักศึกษาจำนวน ${submissionDirs.length} คน\n`);

for (const subDir of submissionDirs) {
  const subFolderName = path.basename(subDir);
  const filesInside = fs.readdirSync(subDir).filter(f => f !== "__MACOSX" && f !== ".DS_Store");
  const innerZipName = filesInside.find(f => f.toLowerCase().endsWith(".zip"));

  const firstFileName = filesInside[0] || "";
  const idMatch =
    (innerZipName && innerZipName.match(/(\d{4,15})/)) ||
    subFolderName.match(/(\d{4,15})/) ||
    firstFileName.match(/(\d{4,15})/);

  const studentId = idMatch
    ? idMatch[1]
    : subFolderName.split("_")[0].replace(/[^a-zA-Z0-9_-]/g, "");

  const workDir = path.join(tempDir, `work_${studentId}`);
  fs.mkdirSync(workDir, { recursive: true });

  let modeLabel = "";
  if (innerZipName) {
    const subZip = new AdmZip(path.join(subDir, innerZipName));
    subZip.extractAllTo(workDir, true);
    modeLabel = "ZIP";
  } else {
    for (const item of filesInside) {
      fs.cpSync(path.join(subDir, item), path.join(workDir, item), { recursive: true });
    }
    modeLabel = "ไฟล์เดี่ยว";
  }

  const indexFiles = findFiles(workDir, name => name.toLowerCase() === "index.html");
  const sourceRoot = indexFiles.length > 0 ? path.dirname(indexFiles[0]) : workDir;

  const targetDir = path.join(studentsDir, studentId);
  if (fs.existsSync(targetDir)) fs.rmSync(targetDir, { recursive: true, force: true });
  fs.cpSync(sourceRoot, targetDir, { recursive: true });

  const macJunk = path.join(targetDir, "__MACOSX");
  if (fs.existsSync(macJunk)) fs.rmSync(macJunk, { recursive: true, force: true });

  const targetIndex = path.join(targetDir, "index.html");
  if (!fs.existsSync(targetIndex)) {
    const htmlFiles = fs.readdirSync(targetDir).filter(f => f.toLowerCase().endsWith(".html"));
    if (htmlFiles.length === 1) {
      fs.renameSync(path.join(targetDir, htmlFiles[0]), targetIndex);
      console.log(`✅ [${studentId}] (${modeLabel}) จัดเก็บสำเร็จ (เปลี่ยนชื่อ ${htmlFiles[0]} -> index.html)`);
      continue;
    }
  }

  if (fs.existsSync(targetIndex)) {
    console.log(`✅ [${studentId}] (${modeLabel}) จัดเก็บสำเร็จ`);
  } else {
    console.log(`⚠️ [${studentId}] (${modeLabel}) จัดเก็บแล้ว แต่ไม่พบไฟล์ index.html`);
  }
}

fs.rmSync(tempDir, { recursive: true, force: true });

console.log("\n🚀 กำลังอัปโหลดงานขึ้น GitHub...");
try {
  execSync("git add students/", { cwd: projectDir, stdio: "inherit" });
  const status = execSync("git status --porcelain students/", { cwd: projectDir }).toString().trim();

  if (!status) {
    console.log("ℹ️ ไม่พบไฟล์ใหม่หรือการเปลี่ยนแปลงในโฟลเดอร์ students/");
  } else {
    const timestamp = new Date().toISOString().slice(0, 16).replace("T", " ");
    execSync(`git commit -m "chore: update student submissions (${timestamp})"`, { cwd: projectDir, stdio: "inherit" });
    execSync("git pull --rebase origin main", { cwd: projectDir, stdio: "inherit" });
    execSync("git push origin main", { cwd: projectDir, stdio: "inherit" });
    console.log("\n🎉 อัปโหลดสำเร็จ! GitHub Action กำลังตรวจโค้ดและสร้างภาพปก (รอประมาณ 30-45 วินาที)");
  }
} catch (err) {
  console.error("\n❌ เกิดข้อผิดพลาดในการรันคำสั่ง Git:", err.message);
}
