# ==========================================
# สคริปต์แตกไฟล์จาก Google Classroom + Git Push อัตโนมัติ (Windows)
# ==========================================
Add-Type -AssemblyName System.IO.Compression.FileSystem

$ProjectDir = $PSScriptRoot
Set-Location $ProjectDir

$StudentsDir = Join-Path $ProjectDir "students"
$TempDir = Join-Path $ProjectDir "_temp_classroom"

$MainZip = Get-ChildItem -Path $ProjectDir -Filter "*.zip" | Select-Object -First 1

if (-not $MainZip) {
    Write-Host "❌ ไม่พบไฟล์ .zip ในโฟลเดอร์นี้ กรุณานำไฟล์ .zip ที่โหลดจาก Google Classroom มาวางไว้คู่กับสคริปต์นี้" -ForegroundColor Red
    Pause
    exit
}

Write-Host "📦 กำลังแตกไฟล์หลัก: $($MainZip.Name)..." -ForegroundColor Cyan
if (Test-Path $TempDir) { Remove-Item $TempDir -Recurse -Force }
New-Item -ItemType Directory -Path $TempDir | Out-Null
New-Item -ItemType Directory -Path $StudentsDir -Force | Out-Null

[System.IO.Compression.ZipFile]::ExtractToDirectory($MainZip.FullName, $TempDir)

$SubmissionDirs = Get-ChildItem -Path $TempDir -Directory -Recurse | Where-Object { $_.Name -like "*_assignsubmission_file_*" }
if ($SubmissionDirs.Count -eq 0) {
    $SubmissionDirs = Get-ChildItem -Path $TempDir -Directory
}

Write-Host "🔍 พบรายการส่งงานของนักศึกษาจำนวน $($SubmissionDirs.Count) คน`n" -ForegroundColor Yellow

foreach ($subDir in $SubmissionDirs) {
    Get-ChildItem -Path $subDir.FullName -Filter "__MACOSX" -Recurse | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue

    $InnerZip = Get-ChildItem -Path $subDir.FullName -Filter "*.zip" | Select-Object -First 1

    $StudentId = $null
    if ($InnerZip -and $InnerZip.BaseName -match '(\d{4,15})') {
        $StudentId = $Matches[1]
    } elseif ($subDir.Name -match '(\d{4,15})') {
        $StudentId = $Matches[1]
    } else {
        $FirstFile = Get-ChildItem -Path $subDir.FullName -File | Select-Object -First 1
        if ($FirstFile -and $FirstFile.BaseName -match '(\d{4,15})') {
            $StudentId = $Matches[1]
        } else {
            $StudentId = ($subDir.Name -split '_')[0] -replace '[^a-zA-Z0-9_-]', ''
        }
    }

    $WorkDir = Join-Path $TempDir "work_$StudentId"
    if (Test-Path $WorkDir) { Remove-Item $WorkDir -Recurse -Force }
    New-Item -ItemType Directory -Path $WorkDir | Out-Null

    $ModeLabel = ""
    if ($InnerZip) {
        [System.IO.Compression.ZipFile]::ExtractToDirectory($InnerZip.FullName, $WorkDir)
        Get-ChildItem -Path $WorkDir -Filter "__MACOSX" -Recurse | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
        $ModeLabel = "ZIP"
    } else {
        Copy-Item -Path "$($subDir.FullName)\*" -Destination $WorkDir -Recurse -Force
        $ModeLabel = "ไฟล์เดี่ยว"
    }

    $IndexFile = Get-ChildItem -Path $WorkDir -Filter "index.html" -Recurse | Select-Object -First 1
    $SourceRoot = if ($IndexFile) { $IndexFile.Directory.FullName } else { $WorkDir }

    $TargetDir = Join-Path $StudentsDir $StudentId
    if (Test-Path $TargetDir) { Remove-Item $TargetDir -Recurse -Force }
    New-Item -ItemType Directory -Path $TargetDir | Out-Null

    Copy-Item -Path "$SourceRoot\*" -Destination $TargetDir -Recurse -Force

    if (-not (Test-Path (Join-Path $TargetDir "index.html"))) {
        $HtmlFiles = Get-ChildItem -Path $TargetDir -Filter "*.html"
        if ($HtmlFiles.Count -eq 1) {
            Rename-Item -Path $HtmlFiles[0].FullName -NewName "index.html"
            Write-Host "✅ [$StudentId] ($ModeLabel) จัดเก็บสำเร็จ (เปลี่ยนชื่อ $($HtmlFiles[0].Name) -> index.html)" -ForegroundColor Green
            continue
        }
    }

    if (Test-Path (Join-Path $TargetDir "index.html")) {
        Write-Host "✅ [$StudentId] ($ModeLabel) จัดเก็บสำเร็จ" -ForegroundColor Green
    } else {
        Write-Host "⚠️ [$StudentId] ($ModeLabel) จัดเก็บแล้ว แต่ไม่พบไฟล์ index.html" -ForegroundColor DarkYellow
    }
}

Remove-Item $TempDir -Recurse -Force

Write-Host "`n🚀 กำลังอัปโหลดงานขึ้น GitHub..." -ForegroundColor Cyan

git add students/
$Status = git status --porcelain students/

if (-not $Status) {
    Write-Host "ℹ️ ไม่พบไฟล์ใหม่หรือการเปลี่ยนแปลงในโฟลเดอร์ students/" -ForegroundColor Gray
} else {
    $Timestamp = Get-Date -Format "yyyy-MM-dd HH:mm"
    git commit -m "chore: update student submissions ($Timestamp)"
    
    git pull --rebase origin main
    git push origin main

    if ($LASTEXITCODE -eq 0) {
        Write-Host "`n🎉 อัปโหลดสำเร็จ! GitHub Action กำลังตรวจโค้ดและสร้างภาพปก (รอประมาณ 30-45 วินาที)" -ForegroundColor Green
    } else {
        Write-Host "`n❌ เกิดข้อผิดพลาดในการ Push กรุณาตรวจสอบการเชื่อมต่อ Git" -ForegroundColor Red
    }
}

Pause
