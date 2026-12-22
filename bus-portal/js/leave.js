// ===== โมดูลระบบลางาน (leave.js) — เชื่อมต่อ Google Apps Script =====
const FONT_BASE64 = "เว้นไว้"; // วาง Base64 ฟอนต์ Sarabun ตอนใช้งานจริง

let leaveQuota = {
  AL: { label: "พักร้อน (AL)", total: 0, used: 0 },
  SL: { label: "ลาป่วย (SL)", total: 0, used: 0 },
  BL: { label: "ลากิจ (BL)", total: 0, used: 0 }
};

let leaveHistoryRows = [];
let currentFormDocBase64 = "";
let currentReuploadIdx = null;
let sigDirty = false;
let drawing = false;

function showLeaveTab(id){
  document.querySelectorAll('[data-ltab]').forEach(b=>{
    const on = b.dataset.ltab === id;
    b.setAttribute('aria-pressed', on);
    $(b.dataset.ltab).hidden = !on;
  });
  if(id === 'leaveTabForm') setTimeout(resizeSigCanvas, 40);
  renderLeave();
}

async function fetchLeaveBalance() {
  if (!currentUser.empId) return;
  try {
    const url = `${APP_CONFIG.API.GET_BALANCE}?action=getBalance&empId=${encodeURIComponent(currentUser.empId)}`;
    const resp = await fetch(url);
    const data = await resp.json();
    if (data) {
      const b = data.data || data;
      // รองรับทั้งรูปแบบจำนวนวัน หรือนาที (หาร 480)
      const toDays = v => { const n = Number(v) || 0; return n > 100 ? Math.round((n / 480) * 10) / 10 : n; };
      if (b.AL !== undefined || b.alTotal !== undefined) {
        leaveQuota.AL = { label: "พักร้อน (AL)", total: toDays(b.alTotal ?? b.AL?.total ?? 10), used: toDays(b.alUsed ?? b.AL?.used ?? 0) };
      }
      if (b.SL !== undefined || b.slTotal !== undefined) {
        leaveQuota.SL = { label: "ลาป่วย (SL)", total: toDays(b.slTotal ?? b.SL?.total ?? 30), used: toDays(b.slUsed ?? b.SL?.used ?? 0) };
      }
      if (b.BL !== undefined || b.blTotal !== undefined) {
        leaveQuota.BL = { label: "ลากิจ (BL)", total: toDays(b.blTotal ?? b.BL?.total ?? 6), used: toDays(b.blUsed ?? b.BL?.used ?? 0) };
      }
      renderLeave();
    }
  } catch (err) {
    console.error("fetchLeaveBalance error:", err);
  }
}

async function fetchLeaveHistory() {
  if (!currentUser.empId) return;
  try {
    const url = `${APP_CONFIG.API.LEAVE_HISTORY}?empId=${encodeURIComponent(currentUser.empId)}`;
    const resp = await fetch(url);
    const data = await resp.json();
    if (Array.isArray(data)) {
      leaveHistoryRows = data;
    } else if (data && Array.isArray(data.data)) {
      leaveHistoryRows = data.data;
    } else if (data && Array.isArray(data.rows)) {
      leaveHistoryRows = data.rows;
    }
    renderLeave();
    renderRecentAll();
  } catch (err) {
    console.error("fetchLeaveHistory error:", err);
  }
}

function calcLeaveMinutes(){
  const sDate = val('leaveStart'), eDate = val('leaveEnd');
  const sTime = val('leaveStartTime')||'08:00', eTime = val('leaveEndTime')||'17:00';
  if(!sDate || !eDate) return 0;
  const start = new Date(`${sDate}T${sTime}`), end = new Date(`${eDate}T${eTime}`);
  if(isNaN(start)||isNaN(end)||end<=start) return 0;
  const diffDays = Math.floor((new Date(eDate) - new Date(sDate))/86400000);
  const [sh,sm] = sTime.split(':').map(Number), [eh,em] = eTime.split(':').map(Number);
  const dayMins = Math.max(0, Math.min(480, (eh*60+em)-(sh*60+sm) - ((sh<12&&eh>=13)?60:0)));
  return Math.max(0, diffDays * 480 + dayMins);
}

function calcLeaveDuration(){
  $('leaveDurationText').textContent = formatMinutes(calcLeaveMinutes());
}

function previewFormDoc(input){
  const file = input.files[0];
  if(!file){ currentFormDocBase64=""; $('leaveDocPreview').classList.add('hidden'); return; }
  const reader = new FileReader();
  reader.onload = ev => {
    currentFormDocBase64 = ev.target.result;
    $('leaveDocPreview').innerHTML = `<img src="${currentFormDocBase64}" alt="ตัวอย่างเอกสาร">`;
    $('leaveDocPreview').classList.remove('hidden');
  };
  reader.readAsDataURL(file);
}

function initSignaturePad(){
  const sigCanvas = $('sigCanvas');
  if(!sigCanvas) return;
  const sigCtx = sigCanvas.getContext('2d');
  const pos = e => { const r = sigCanvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  sigCanvas.onpointerdown = e => {
    drawing = true; sigCanvas.setPointerCapture(e.pointerId);
    const p = pos(e); sigCtx.beginPath(); sigCtx.moveTo(p.x,p.y);
  };
  sigCanvas.onpointermove = e => {
    if(!drawing) return;
    const p = pos(e); sigCtx.lineTo(p.x,p.y); sigCtx.stroke();
    sigDirty = true; $('sigStatus').textContent = 'เซ็นชื่อแล้ว ✓';
  };
  sigCanvas.onpointerup = sigCanvas.onpointercancel = () => drawing = false;
}

function resizeSigCanvas(){
  const sigCanvas = $('sigCanvas');
  const rect = sigCanvas.getBoundingClientRect();
  if(!rect.width) return;
  sigCanvas.width = rect.width; sigCanvas.height = 150;
  const sigCtx = sigCanvas.getContext('2d');
  sigCtx.lineWidth = 2.5; sigCtx.lineCap = 'round'; sigCtx.strokeStyle = '#073b2e';
}

function clearSignature(){
  const sigCanvas = $('sigCanvas');
  sigCanvas.getContext('2d').clearRect(0,0,sigCanvas.width,sigCanvas.height);
  sigDirty = false; $('sigStatus').textContent = 'ยังไม่ได้เซ็นชื่อ';
}

async function submitLeaveForm(e){
  e.preventDefault();
  const mins = calcLeaveMinutes();
  if(mins <= 0) return showToast('กรุณาตรวจสอบวันที่และเวลาให้ถูกต้อง');
  if(!sigDirty) return showToast('กรุณาเซ็นชื่อในช่องลายมือชื่อก่อนส่ง');

  const sigData = $('sigCanvas').toDataURL('image/png');
  const type = val('leaveType');
  const payload = {
    empId: currentUser.empId,
    name: currentUser.name,
    position: currentUser.position,
    department: currentUser.dept,
    leaveType: type,
    startDate: val('leaveStart'),
    startTime: val('leaveStartTime'),
    endDate: val('leaveEnd'),
    endTime: val('leaveEndTime'),
    totalMinutes: mins,
    reason: val('leaveReason'),
    signature: sigData,
    document: currentFormDocBase64 || "",
    hasDocument: currentFormDocBase64 ? "มี" : "ไม่มี",
    lineUserId: currentUser.lineUserId
  };

  try {
    showLoading("กำลังส่งคำขอลา...");
    const resp = await fetch(APP_CONFIG.API.SUBMIT_LEAVE, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    await resp.json().catch(() => ({}));

    e.target.reset();
    clearSignature();
    currentFormDocBase64 = "";
    $('leaveDocPreview').classList.add('hidden');
    calcLeaveDuration();

    await fetchLeaveHistory();
    await fetchLeaveBalance();
    hideLoading();
    showLeaveTab('leaveTabHistory');
    showToast('ส่งคำขอลาเรียบร้อยแล้ว');
  } catch (err) {
    hideLoading();
    console.error("submitLeaveForm error:", err);
    Swal.fire('เกิดข้อผิดพลาด', 'ไม่สามารถส่งคำขอลาได้ กรุณาลองใหม่อีกครั้ง', 'error');
  }
}

function getStepTrackerHtml(row){
  const main = String(row[10]||'pending').toLowerCase();
  const n1=row[25]||'', n2=row[26]||'', n3=row[27]||'';
  let next='';
  if(main!=='approved'&&main!=='rejected'){
    if(!n1) next='N1'; else if(!n2) next='N2'; else if(!n3) next='N3';
  }
  const pill = (lbl,v) => String(v).includes('Rejected')?`<span class="step-pill rejected">✖ ${lbl}</span>`:v?`<span class="step-pill done">✔ ${lbl}</span>`:next===lbl?`<span class="step-pill active-turn">⏳ รอ ${lbl}</span>`:`<span class="step-pill">${lbl}</span>`;
  return `<div class="step-tracker">${pill('N1',n1)}${pill('N2',n2)}${pill('N3',n3)}</div>`;
}

function leaveTypeName(t){ return t==='AL'?'ลาพักร้อน (AL)':t==='SL'?'ลาป่วย (SL)':t==='BL'?'ลากิจ (BL)':t; }
function leaveStatusInfo(s){ return s==='approved'?['อนุมัติแล้ว','approved']:s==='rejected'?['ไม่อนุมัติ','rejected']:['รออนุมัติ','pending']; }

function renderLeave(){
  $('quotaGrid').innerHTML = Object.values(leaveQuota).map(q => {
    const remain = Math.max(0, q.total - q.used);
    const pct = q.total > 0 ? Math.min(100, Math.round((remain/q.total)*100)) : 0;
    return `<div class="card quota-card"><small>${q.label}</small><strong>${remain}</strong><small>จาก ${q.total} วัน</small><div class="quota-bar"><div class="quota-fill" style="width:${pct}%"></div></div></div>`;
  }).join('');

  $('leaveHistoryList').innerHTML = leaveHistoryRows.map((row,i) => {
    const [stText,stCls] = leaveStatusInfo(String(row[10]||'pending').toLowerCase());
    const hasDoc = row[14]==='มี' && row[24];
    return `<div class="card item leave">
      <div class="top">
        <span class="ico">${ICONS.leave}</span>
        <span class="grow"><b>${leaveTypeName(row[4])}</b><small>ยื่น: ${formatDate(row[11])} | เอกสาร: ${row[14]||'ไม่มี'}</small></span>
        <span class="status ${stCls}">${stText}</span>
      </div>
      <p><strong>เหตุผล:</strong> ${escapeHtml(row[12]||'-')}<br><strong>วันที่:</strong> ${formatDate(row[5])} (${row[6]}) - ${formatDate(row[7])} (${row[8]})<br><strong>รวม:</strong> ${formatMinutes(row[9])}</p>
      ${getStepTrackerHtml(row)}
      <div class="card-actions">
        ${hasDoc?`<button type="button" class="btn-card-action btn-view-file" onclick="previewDoc(${i})"><i class="fas fa-eye"></i> ดูเอกสาร</button>`:''}
        <button type="button" class="btn-card-action btn-reupload" onclick="triggerReupload(${i})"><i class="fas fa-upload"></i> ${hasDoc?'อัปโหลดใหม่':'แนบเพิ่ม'}</button>
        <button type="button" class="btn-card-action btn-print-pdf" onclick="printRow(${i})"><i class="fas fa-print"></i> PDF</button>
        <button type="button" class="btn-card-action btn-share-line" onclick="shareModal(${i})"><i class="fab fa-line"></i> ส่งต่อ</button>
      </div>
    </div>`;
  }).join('') || '<div class="card empty">ยังไม่มีประวัติการลา</div>';
}

async function fetchBase64IfNeeded(fileRef) {
  if (!fileRef) return "";
  if (String(fileRef).startsWith("data:image")) return fileRef;
  try {
    const url = `${APP_CONFIG.API.GET_FILE_BASE64}?fileId=${encodeURIComponent(fileRef)}&url=${encodeURIComponent(fileRef)}`;
    const resp = await fetch(url);
    const data = await resp.json();
    return data.base64 || data.data || fileRef;
  } catch (e) {
    return fileRef;
  }
}

async function previewDoc(idx){
  const raw = leaveHistoryRows[idx][24];
  showLoading("กำลังโหลดเอกสาร...");
  const src = await fetchBase64IfNeeded(raw);
  hideLoading();
  Swal.fire({ title:'เอกสารประกอบการลา', html:`<img src="${src}" style="max-width:100%;max-height:60vh;border-radius:12px">`, confirmButtonText:'ปิด' });
}

function triggerReupload(idx){ currentReuploadIdx = idx; $('reuploadFileInput').value=''; $('reuploadFileInput').click(); }

function initReuploadListener(){
  $('reuploadFileInput').onchange = e => {
    const f = e.target.files[0]; if(!f||currentReuploadIdx===null) return;
    const rd = new FileReader();
    rd.onload = async ev => {
      const base64 = ev.target.result;
      const row = leaveHistoryRows[currentReuploadIdx];
      const uuid = row[19] || "";
      try {
        showLoading("กำลังอัปโหลดเอกสารใหม่...");
        await fetch(APP_CONFIG.API.LEAVE_HISTORY, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'reuploadDocument', uuid, empId: currentUser.empId, document: base64 })
        });
        leaveHistoryRows[currentReuploadIdx][14] = 'มี';
        leaveHistoryRows[currentReuploadIdx][24] = base64;
        renderLeave();
        showToast('อัปโหลดเอกสารใหม่เรียบร้อย');
      } catch (err) {
        Swal.fire('เกิดข้อผิดพลาด', 'อัปโหลดเอกสารไม่สำเร็จ', 'error');
      } finally {
        hideLoading();
      }
    };
    rd.readAsDataURL(f);
  };
}

async function printRow(idx){
  const row = leaveHistoryRows[idx];
  showLoading("กำลังสร้างไฟล์ PDF...");
  try {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    if(FONT_BASE64 && FONT_BASE64.length > 100){
      doc.addFileToVFS("Sarabun-Regular.ttf", FONT_BASE64);
      doc.addFont("Sarabun-Regular.ttf", "Sarabun", "normal");
      doc.setFont("Sarabun");
    }
    doc.setFontSize(16); doc.text("LEAVE APPLICATION", 105, 20, { align:'center' });
    doc.setFontSize(12);
    doc.text(`Employee: ${row[0]} - ${row[1]}`, 20, 40);
    doc.text(`Type: ${row[4]} | Duration: ${formatMinutes(row[9])}`, 20, 52);
    doc.text(`Date: ${formatDate(row[5])} (${row[6]}) to ${formatDate(row[7])} (${row[8]})`, 20, 64);
    doc.text(`Reason: ${row[12]}`, 20, 76);

    if(row[13]){
      const sigBase64 = await fetchBase64IfNeeded(row[13]);
      if(String(sigBase64).startsWith('data:image')) doc.addImage(sigBase64, 'PNG', 130, 90, 45, 20);
    }
    doc.save(`Leave_${row[0]}.pdf`);
    showToast('ดาวน์โหลด PDF เรียบร้อย');
  } finally {
    hideLoading();
  }
}

function shareModal(idx){
  const row = leaveHistoryRows[idx];
  Swal.fire({
    title: 'ส่งต่อใบลา',
    text: 'เลือกช่องทางที่ต้องการส่งต่อ',
    showDenyButton: true,
    confirmButtonText: 'ดาวน์โหลด PDF',
    denyButtonText: 'แชร์ผ่าน LINE',
    confirmButtonColor: '#38bdf8',
    denyButtonColor: '#06C755'
  }).then(async res => {
    if(res.isConfirmed) {
      printRow(idx);
    } else if(res.isDenied) {
      if (isLiffReady && liff.isApiAvailable('shareTargetPicker')) {
        await liff.shareTargetPicker([{
          type: "text",
          text: `ใบลาพนักงาน: ${row[1]} (${row[0]})\nประเภท: ${leaveTypeName(row[4])}\nวันที่: ${formatDate(row[5])} (${row[6]}) - ${formatDate(row[7])} (${row[8]})\nรวม: ${formatMinutes(row[9])}\nเหตุผล: ${row[12]}`
        }]);
        showToast('แชร์ผ่าน LINE สำเร็จ');
      } else {
        showToast('อุปกรณ์นี้ไม่รองรับการแชร์ผ่าน LINE');
      }
    }
  });
}