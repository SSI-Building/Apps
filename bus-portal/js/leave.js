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
    $(b.dataset.ltab).hidden = !on;
  });
  if(id === 'leaveTabForm') setTimeout(resizeSigCanvas, 40);
  renderLeave();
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

function submitLeaveForm(e){
  e.preventDefault();
  const mins = calcLeaveMinutes();
  if(mins <= 0) return showToast('กรุณาตรวจสอบวันที่และเวลาให้ถูกต้อง');
  if(!sigDirty) return showToast('กรุณาเซ็นชื่อในช่องลายมือชื่อก่อนส่ง');
  const sigData = $('sigCanvas').toDataURL('image/png');
  const type = val('leaveType');
  const nowStr = new Date().toISOString().slice(0,10);
  const newRow = [
    MOCK_USER.empId, MOCK_USER.name, MOCK_USER.position, MOCK_USER.dept,
    type, val('leaveStart'), val('leaveStartTime'), val('leaveEnd'), val('leaveEndTime'),
    mins, 'pending', nowStr, val('leaveReason'), sigData,
    currentFormDocBase64 ? 'มี' : 'ไม่มี',
    0,0,0,mins, `UUID-${Date.now()}`, 0,0,0,0, currentFormDocBase64,
    '','',''
  ];
  leaveHistoryRows.unshift(newRow);
  e.target.reset(); clearSignature(); currentFormDocBase64=""; $('leaveDocPreview').classList.add('hidden');
  calcLeaveDuration();
  showLeaveTab('leaveTabHistory');
  renderRecentAll();
  showToast('ส่งคำขอลาสำเร็จ (โหมดทดสอบ)');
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
  $('quotaGrid').innerHTML = Object.values(leaveQuota).map(q => {
    const remain = q.total - q.used;
    const pct = Math.min(100, Math.round((remain/q.total)*100));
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

function previewDoc(idx){
  const src = leaveHistoryRows[idx][24];
  Swal.fire({ title:'เอกสารประกอบการลา', html:`<img src="${src}" style="max-width:100%;max-height:60vh;border-radius:12px">`, confirmButtonText:'ปิด' });
}
function triggerReupload(idx){ currentReuploadIdx = idx; $('reuploadFileInput').value=''; $('reuploadFileInput').click(); }
function initReuploadListener(){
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