// ===== โมดูลระบบลางาน (leave.js) =====
const FONT_BASE64 = "เว้นไว้"; // วาง Base64 ฟอนต์ Sarabun ตอนใช้งานจริง

const leaveQuota = {
  AL: { label: "พักร้อน (AL)", total: 10, used: 2 },
  SL: { label: "ลาป่วย (SL)", total: 30, used: 1 },
  BL: { label: "ลากิจ (BL)", total: 6, used: 1 }
};

let leaveHistoryRows = [
  ["P1024","คุณพนักงาน (ทดสอบ)","วิศวกรโยธา","ซ่อมบำรุง","AL","2026-12-26","08:00","2026-12-27","17:00",960,"pending","2026-12-20","พักผ่อนกับครอบครัว","","ไม่มี",960,480,480,1920,"UUID-001",3840,13920,2400,20160,"","Approved (หัวหน้างาน A)","",""],
  ["P1024","คุณพนักงาน (ทดสอบ)","วิศวกรโยธา","ซ่อมบำรุง","SL","2026-12-10","08:00","2026-12-10","17:00",480,"approved","2026-12-10","เป็นไข้หวัด","","มี",480,480,480,1440,"UUID-002",4320,13920,2400,20640,"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='320' height='200'><rect width='320' height='200' fill='%23eef3f0'/><text x='50%25' y='50%25' text-anchor='middle' fill='%23073b2e' font-size='20'>ตัวอย่างใบรับรองแพทย์</text></svg>","Approved (หัวหน้างาน A)","Approved (ผจก. B)","Approved (ฝ่ายบุคคล C)"]
];

let currentFormDocBase64 = "";
let currentReuploadIdx = null;
let sigDirty = false;
let drawing = false;

function showLeaveTab(id){
  document.querySelectorAll('[data-ltab]').forEach(b=>{
    const on = b.dataset.ltab === id;
    b.setAttribute('aria-pressed', on);
    if ($(b.dataset.ltab)) $(b.dataset.ltab).hidden = !on;
  });
  if(id === 'leaveTabForm') setTimeout(resizeSigCanvas, 40);
  renderLeave();
}

// ใช้กฎคำนวณนาทีลาจริง (จ.-ศ. และ เสาร์) จาก js/app.js
function calcLeaveMinutes(){
  const sDate = val('leaveStart'), eDate = val('leaveEnd');
  const sTime = val('leaveStartTime') || '08:00', eTime = val('leaveEndTime') || '17:00';
  if (typeof calculateLeaveMinutes === 'function') {
    return calculateLeaveMinutes(sDate, sTime, eDate, eTime);
  }
  return 0;
}

function calcLeaveDuration(){
  if ($('leaveDurationText')) {
    $('leaveDurationText').textContent = formatMinutes(calcLeaveMinutes());
  }
}

function previewFormDoc(input){
  const file = input.files[0];
  if(!file){
    currentFormDocBase64 = "";
    if ($('leaveDocPreview')) $('leaveDocPreview').classList.add('hidden');
    return;
  }
  const reader = new FileReader();
  reader.onload = ev => {
    currentFormDocBase64 = ev.target.result;
    if ($('leaveDocPreview')) {
      $('leaveDocPreview').innerHTML = `<img src="${currentFormDocBase64}" alt="ตัวอย่างเอกสาร">`;
      $('leaveDocPreview').classList.remove('hidden');
    }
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
    sigDirty = true;
    if ($('sigStatus')) $('sigStatus').textContent = 'เซ็นชื่อแล้ว ✓';
  };
  sigCanvas.onpointerup = sigCanvas.onpointercancel = () => drawing = false;
}

function resizeSigCanvas(){
  const sigCanvas = $('sigCanvas');
  if(!sigCanvas) return;
  const rect = sigCanvas.getBoundingClientRect();
  if(!rect.width) return;
  sigCanvas.width = rect.width; sigCanvas.height = 150;
  const sigCtx = sigCanvas.getContext('2d');
  sigCtx.lineWidth = 2.5; sigCtx.lineCap = 'round'; sigCtx.strokeStyle = '#073b2e';
}

function clearSignature(){
  const sigCanvas = $('sigCanvas');
  if(!sigCanvas) return;
  sigCanvas.getContext('2d').clearRect(0,0,sigCanvas.width,sigCanvas.height);
  sigDirty = false;
  if ($('sigStatus')) $('sigStatus').textContent = 'ยังไม่ได้เซ็นชื่อ';
}

// ส่งฟอร์ม: เปิดหน้าต่าง Preview ยืนยันข้อมูลก่อน แล้วค่อยส่งจริงเข้า Google Sheets
async function submitLeaveForm(e){
  e.preventDefault();
  const type = val('leaveType');
  const sDate = val('leaveStart'), sTime = val('leaveStartTime') || '08:00';
  const eDate = val('leaveEnd'), eTime = val('leaveEndTime') || '17:00';
  const reason = val('leaveReason').trim();
  const mins = calcLeaveMinutes();

  if(!type) return showToast('กรุณาเลือกประเภทการลา');
  if(mins <= 0) return showToast('กรุณาตรวจสอบวันที่และเวลาให้ถูกต้อง');
  if(mins > 480) {
    return Swal.fire('เกินกำหนด', 'ไม่อนุญาตให้ลาเกิน 1 วันต่อครั้ง กรุณากรอกแยกทีละวันครับ', 'warning');
  }
  if(!reason) return showToast('กรุณาระบุเหตุผลในการลา');
  if(!sigDirty) return showToast('กรุณาเซ็นชื่อในช่องลายมือชื่อก่อนส่ง');

  const sigData = $('sigCanvas').toDataURL('image/png');
  const hasDoc = currentFormDocBase64 ? 'มี' : 'ไม่มี';

  const leaveData = {
    empId: MOCK_USER.empId || '',
    empName: MOCK_USER.name || '',
    position: MOCK_USER.position || '-',
    department: MOCK_USER.dept || 'BUS',
    leaveType: type,
    reason,
    hasDocument: hasDoc,
    documentData: currentFormDocBase64 || '',
    startDate: sDate,
    startTime: sTime,
    endDate: eDate,
    endTime: eTime,
    leaveMinutes: mins,
    signatureData: sigData
  };

  // หน้าต่าง Preview ยืนยันก่อนกดส่ง
  const docHtml = hasDoc === 'มี'
    ? `<div style="margin-top:8px"><img src="${currentFormDocBase64}" style="max-width:100%;max-height:140px;border-radius:8px;border:1px solid #ddd"></div>`
    : '<span style="color:#888">ไม่มีเอกสารแนบ</span>';

  const confirmRes = await Swal.fire({
    title: 'ตรวจสอบข้อมูลใบลา',
    html: `
      <div style="text-align:left;font-size:14px;line-height:1.6">
        <b>ชื่อ-สกุล:</b> ${escapeHtml(leaveData.empName)}<br>
        <b>ประเภท:</b> ${leaveTypeName(type)}<br>
        <b>วันที่:</b> ${formatDate(sDate)} (${sTime}) - ${formatDate(eDate)} (${eTime})<br>
        <b>รวมเวลา:</b> ${formatMinutes(mins)}<br>
        <b>เหตุผล:</b> ${escapeHtml(reason)}<br>
        <b>เอกสารประกอบ:</b> ${hasDoc}${docHtml}
        <div style="margin-top:10px;border:1px dashed #ccc;border-radius:8px;padding:6px;background:#fff;text-align:center">
          <img src="${sigData}" style="max-height:70px" alt="ลายเซ็น">
        </div>
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: 'ยืนยันและส่ง',
    cancelButtonText: 'แก้ไข',
    confirmButtonColor: '#36a761'
  });

  if (!confirmRes.isConfirmed) return;

  // เรียกฟังก์ชันส่งข้อมูลจริงใน js/app.js
  if (typeof submitLeaveRequestToGAS === 'function') {
    const ok = await submitLeaveRequestToGAS(leaveData);
    if (!ok) return;
  }

  // เพิ่มรายการใหม่เข้าประวัติหน้าเว็บทันที
  const nowStr = new Date().toISOString().slice(0,10);
  const newRow = [
    leaveData.empId, leaveData.empName, leaveData.position, leaveData.department,
    type, sDate, sTime, eDate, eTime,
    mins, 'pending', nowStr, reason, sigData, hasDoc,
    0,0,0,mins, `UUID-${Date.now()}`, 0,0,0,0, currentFormDocBase64,
    '','',''
  ];
  leaveHistoryRows.unshift(newRow);

  // ล้างฟอร์มและกลับไปหน้าประวัติ
  e.target.reset();
  clearSignature();
  currentFormDocBase64 = "";
  if ($('leaveDocPreview')) $('leaveDocPreview').classList.add('hidden');
  calcLeaveDuration();
  showLeaveTab('leaveTabHistory');
  if (typeof renderRecentAll === 'function') renderRecentAll();
}

function getStepTrackerHtml(row){
  const main = String(row[10]||'pending').toLowerCase();
  const n1=row[25]||'', n2=row[26]||'', n3=row[27]||'';
  let next='';
  if(main!=='approved'&&main!=='rejected'){
    if(!n1) next='N1'; else if(!n2) next='N2'; else if(!n3) next='N3';
  }
  const pill = (lbl,v) => v.includes('Rejected')?`<span class="step-pill rejected">✖ ${lbl}</span>`:v?`<span class="step-pill done">✔ ${lbl}</span>`:next===lbl?`<span class="step-pill active-turn">⏳ รอ ${lbl}</span>`:`<span class="step-pill">${lbl}</span>`;
  return `<div class="step-tracker">${pill('N1',n1)}${pill('N2',n2)}${pill('N3',n3)}</div>`;
}

function leaveTypeName(t){ return t==='AL'?'ลาพักร้อน (AL)':t==='SL'?'ลาป่วย (SL)':t==='BL'?'ลากิจ (BL)':t; }
function leaveStatusInfo(s){ return s==='approved'?['อนุมัติแล้ว','approved']:s==='rejected'?['ไม่อนุมัติ','rejected']:['รออนุมัติ','pending']; }

function renderLeave(){
  // พยายามอ่านสิทธิ์จริงจาก localStorage (set1=คงเหลือ, set2=ใช้ไป) ถ้าไม่มีใช้ leaveQuota เดิม
  let quotaCards = [];
  try {
    const s1 = JSON.parse(localStorage.getItem('leaveSet1'));
    const s2 = JSON.parse(localStorage.getItem('leaveSet2'));
    if (s1 && s2) {
      quotaCards = [
        { label: 'พักร้อน (AL)', remainMin: Number(s1[3])||0, usedMin: Number(s2[3])||0 },
        { label: 'ลาป่วย (SL)', remainMin: Number(s1[4])||0, usedMin: Number(s2[4])||0 },
        { label: 'ลากิจ (BL)', remainMin: Number(s1[5])||0, usedMin: Number(s2[5])||0 }
      ];
    }
  } catch (e) {}

  if ($('quotaGrid')) {
    if (quotaCards.length) {
      $('quotaGrid').innerHTML = quotaCards.map(q => {
        const totalMin = q.remainMin + q.usedMin;
        const pct = totalMin > 0 ? Math.min(100, Math.round((q.remainMin / totalMin) * 100)) : 0;
        const remainDays = (q.remainMin / 480).toFixed(1).replace(/\.0$/, '');
        const totalDays = (totalMin / 480).toFixed(1).replace(/\.0$/, '');
        return `<div class="card quota-card"><small>${q.label}</small><strong>${remainDays}</strong><small>จาก ${totalDays} วัน</small><div class="quota-bar"><div class="quota-fill" style="width:${pct}%"></div></div></div>`;
      }).join('');
    } else {
      $('quotaGrid').innerHTML = Object.values(leaveQuota).map(q => {
        const remain = q.total - q.used;
        const pct = Math.min(100, Math.round((remain/q.total)*100));
        return `<div class="card quota-card"><small>${q.label}</small><strong>${remain}</strong><small>จาก ${q.total} วัน</small><div class="quota-bar"><div class="quota-fill" style="width:${pct}%"></div></div></div>`;
      }).join('');
    }
  }

  if ($('leaveHistoryList')) {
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
}

function previewDoc(idx){
  const src = leaveHistoryRows[idx][24];
  Swal.fire({ title:'เอกสารประกอบการลา', html:`<img src="${src}" style="max-width:100%;max-height:60vh;border-radius:12px">`, confirmButtonText:'ปิด' });
}
function triggerReupload(idx){ currentReuploadIdx = idx; $('reuploadFileInput').value=''; $('reuploadFileInput').click(); }
function initReuploadListener(){
  if (!$('reuploadFileInput')) return;
  $('reuploadFileInput').onchange = e => {
    const f = e.target.files[0]; if(!f||currentReuploadIdx===null) return;
    const rd = new FileReader();
    rd.onload = ev => {
      leaveHistoryRows[currentReuploadIdx][14] = 'มี';
      leaveHistoryRows[currentReuploadIdx][24] = ev.target.result;
      renderLeave(); showToast('อัปโหลดเอกสารใหม่เรียบร้อย');
    };
    rd.readAsDataURL(f);
  };
}

async function printRow(idx){
  const row = leaveHistoryRows[idx];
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
  if(row[13] && String(row[13]).startsWith('data:image')) doc.addImage(row[13], 'PNG', 130, 90, 45, 20);
  doc.save(`Leave_${row[0]}.pdf`);
  showToast('ดาวน์โหลด PDF เรียบร้อย');
}

function shareModal(idx){
  Swal.fire({
    title: 'ส่งต่อใบลา',
    text: 'เลือกช่องทางที่ต้องการส่ง (โหมดทดสอบยังไม่เชื่อม LIFF)',
    showDenyButton: true,
    confirmButtonText: 'ดาวน์โหลด PDF',
    denyButtonText: 'จำลองแชร์ LINE',
    confirmButtonColor: '#38bdf8',
    denyButtonColor: '#06C755'
  }).then(res => {
    if(res.isConfirmed) printRow(idx);
    else if(res.isDenied) showToast('จำลองการส่ง Flex Card ผ่าน LINE สำเร็จ');
  });
}