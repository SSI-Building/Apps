// ===== โมดูลระบบลางาน & ประวัติการลา (js/leave.js) =====
const HISTORY_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbxLFopyAEdfzkDM02dZhp2oD7h0VtaJNlxTvoP4O6cxMsL_mpw3ZR6iiCcZncN3r8N6ng/exec";
const FILE_PROXY_API_URL = "https://script.google.com/macros/s/AKfycbzfMQdmiwDMNo34oa5UPzo8vZRw_d3t3rcuwS_HnxBIfxutlgo9jCOpBW4JN5di3YObgQ/exec";
const BASE_RETURN_LIFF_URL = (typeof MY_LIFF_ID !== "undefined" && MY_LIFF_ID)
  ? `https://liff.line.me/${MY_LIFF_ID}`
  : "https://liff.line.me/2007956727-6V7DrnMD";

// ฟังก์ชันสร้างลิงก์กลับเข้า LINE พร้อมสั่งเปิดหน้าประวัติการลาอัตโนมัติ
function getReturnLineUrl(empId = "") {
  const params = new URLSearchParams({
    tab: "leaveTabHistory",
    autoLogin: "1"
  });
  if (empId) params.set("empId", empId);
  return `${BASE_RETURN_LIFF_URL}?${params.toString()}`;
}

// ตัวกลางเปิดลิงก์เบราว์เซอร์ภายนอก (กัน LIFF บล็อกหรือเงียบไม่เด้งบนมือถือ)
function openExternalBrowserUrl(url) {
  try {
    if (typeof showToast === "function") showToast("กำลังเปิดเบราว์เซอร์ภายนอก...");
  } catch (e) {}

  try {
    if (typeof liff !== "undefined" && liff.isInClient && liff.isInClient() && typeof liff.openWindow === "function") {
      liff.openWindow({ url, external: true });
      setTimeout(() => {
        if (!document.hidden) window.location.assign(url);
      }, 1200);
      return;
    }
  } catch (e) {}

  const win = window.open(url, "_blank", "noopener,noreferrer");
  if (!win) {
    window.location.assign(url);
  }
}

const leaveQuota = {
  AL: { label: "พักร้อน (AL)", total: 10, used: 2 },
  SL: { label: "ลาป่วย (SL)", total: 30, used: 1 },
  BL: { label: "ลากิจ (BL)", total: 6, used: 1 }
};

// โควตาลาป่วยได้เงิน (SL1): 10 วัน = 4,800 นาที
const SL1_MAX_MINUTES = 10 * 480;

// ลากิจแบบแนบเอกสาร (BL1): 3 วันต่อปี จากสิทธิ์ลากิจ 6 วัน ส่วนที่เกินเป็น BL2
const BL1_MAX_MINUTES = 3 * 480;

// นับ BL1 ของปีที่ลา รวมรายการรออนุมัติด้วย จะได้ยื่นซ้อนจนเกินไม่ได้
function getUsedBL1Minutes(year) {
  return (Array.isArray(leaveHistoryRows) ? leaveHistoryRows : []).reduce((sum, row) => {
    const type = String(row[4] || '').trim().toUpperCase();
    const status = String(row[10] || '').trim().toLowerCase();
    const counted = type === 'BL1' && !status.startsWith('reject') && new Date(row[5]).getFullYear() === year;
    return counted ? sum + (Number(row[9]) || 0) : sum;
  }, 0);
}

// บังคับเปิด-ปิดหน้าโหลดโดยตรง ไม่ต้องรอพึ่ง js/app.js
function forceShowLoading(msg = "กำลังดำเนินการ...") {
  const el = document.getElementById('loading-screen');
  const txt = document.getElementById('loadingText');
  if (txt) txt.textContent = msg;
  if (el) {
    el.classList.remove('hidden');
    el.style.display = 'flex';
  }
}

function forceHideLoading() {
  const el = document.getElementById('loading-screen');
  if (el) {
    el.classList.add('hidden');
    el.style.display = 'none';
  }
}

let leaveHistoryRows = [];
let currentFormDocBase64 = "";
let currentReuploadRow = null;
let sigDirty = false;
let drawing = false;
let isHistoryLoaded = false;
let isFetchingLeaveHistory = false;

function showLeaveTab(id){
  document.querySelectorAll('[data-ltab]').forEach(b=>{
    const on = b.dataset.ltab === id;
    b.setAttribute('aria-pressed', on);
    if ($(b.dataset.ltab)) $(b.dataset.ltab).hidden = !on;
  });
  if(id === 'leaveTabForm') setTimeout(resizeSigCanvas, 40);
  if(id === 'leaveTabHistory' && !isHistoryLoaded) {
    fetchLeaveHistory();
  } else {
    renderLeave();
  }
}

// ===== ส่วนคำนวณและฟอร์มยื่นใบลา =====
function calcLeaveMinutes(){
  const sDate = val('leaveStart'), eDate = val('leaveEnd');
  const sTime = val('leaveStartTime') || '08:00', eTime = val('leaveEndTime') || '17:00';
  if (typeof calculateLeaveMinutes === 'function') {
    return calculateLeaveMinutes(sDate, sTime, eDate, eTime);
  }
  return 0;
}

function calcLeaveDuration(){
  // เลือกวันเริ่มแล้ว ตั้งวันสิ้นสุดให้เป็นวันเดียวกันก่อน
  const from = val('leaveStart');
  if (from && $('leaveEnd') && (!val('leaveEnd') || val('leaveEnd') < from)) $('leaveEnd').value = from;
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

// ===== ระบบลายมือชื่อ (ป้องกันลายเซ็นหายเมื่อ Resize บนคอมและมือถือ) =====
function initSignaturePad(){
  const sigCanvas = $('sigCanvas');
  if(!sigCanvas) return;
  sigCanvas.style.touchAction = 'none';
  const sigCtx = sigCanvas.getContext('2d');
  const pos = e => {
    const r = sigCanvas.getBoundingClientRect();
    const clientX = e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
    const clientY = e.clientY !== undefined ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
    return {
      x: (clientX - r.left) * (sigCanvas.width / r.width),
      y: (clientY - r.top) * (sigCanvas.height / r.height)
    };
  };

  const startDraw = e => {
    drawing = true;
    if (sigCanvas.setPointerCapture && e.pointerId !== undefined) {
      try { sigCanvas.setPointerCapture(e.pointerId); } catch (err) {}
    }
    const p = pos(e);
    sigCtx.beginPath();
    sigCtx.moveTo(p.x, p.y);
    sigCtx.lineTo(p.x, p.y);
    sigCtx.stroke();
    sigDirty = true;
    if ($('sigStatus')) $('sigStatus').textContent = 'เซ็นชื่อแล้ว ✓';
  };

  const moveDraw = e => {
    if (!drawing) return;
    const p = pos(e);
    sigCtx.lineTo(p.x, p.y);
    sigCtx.stroke();
    sigDirty = true;
    if ($('sigStatus')) $('sigStatus').textContent = 'เซ็นชื่อแล้ว ✓';
  };

  const endDraw = () => {
    drawing = false;
  };

  sigCanvas.onpointerdown = startDraw;
  sigCanvas.onpointermove = moveDraw;
  sigCanvas.onpointerup = sigCanvas.onpointercancel = endDraw;
}

function resizeSigCanvas(){
  const sigCanvas = $('sigCanvas');
  if(!sigCanvas) return;
  const rect = sigCanvas.getBoundingClientRect();
  if(!rect.width) return;

  const targetW = Math.round(rect.width);
  const targetH = 150;

  if (sigCanvas.width === targetW && sigCanvas.height === targetH) {
    const sigCtx = sigCanvas.getContext('2d');
    sigCtx.lineWidth = 2.5;
    sigCtx.lineCap = 'round';
    sigCtx.lineJoin = 'round';
    sigCtx.strokeStyle = '#073b2e';
    return;
  }

  let backupData = null;
  if (sigDirty && sigCanvas.width > 0 && sigCanvas.height > 0) {
    try { backupData = sigCanvas.toDataURL('image/png'); } catch (e) {}
  }

  sigCanvas.width = targetW;
  sigCanvas.height = targetH;

  const sigCtx = sigCanvas.getContext('2d');
  sigCtx.lineWidth = 2.5;
  sigCtx.lineCap = 'round';
  sigCtx.lineJoin = 'round';
  sigCtx.strokeStyle = '#073b2e';

  if (backupData) {
    const img = new Image();
    img.onload = () => {
      sigCtx.drawImage(img, 0, 0, targetW, targetH);
    };
    img.src = backupData;
  }
}

function clearSignature(){
  const sigCanvas = $('sigCanvas');
  if(!sigCanvas) return;
  sigCanvas.getContext('2d').clearRect(0,0,sigCanvas.width,sigCanvas.height);
  sigDirty = false;
  if ($('sigStatus')) $('sigStatus').textContent = 'ยังไม่ได้เซ็นชื่อ';
}

async function submitLeaveForm(e){
  e.preventDefault();
  const type = val('leaveType');
  const sDate = val('leaveStart'), sTime = val('leaveStartTime') || '08:00';
  const eDate = val('leaveEnd'), eTime = val('leaveEndTime') || '17:00';
  const reason = val('leaveReason').trim();
  const mins = calcLeaveMinutes();

  if(!type) return showToast('กรุณาเลือกประเภทการลา');
  if(mins <= 0) return showToast('กรุณาตรวจสอบวันที่และเวลาให้ถูกต้อง');
  if(!reason) return showToast('กรุณาระบุเหตุผลในการลา');
  if(!sigDirty) return showToast('กรุณาเซ็นชื่อในช่องลายมือชื่อก่อนส่ง');

  const sigData = $('sigCanvas').toDataURL('image/png');
  const hasDoc = currentFormDocBase64 ? 'มี' : 'ไม่มี';

  let finalLeaveType = type;
  let slNoticeHtml = '';

  if (type === 'SL' || type === 'SL1') {
    if (!isHistoryLoaded) {
      forceShowLoading("กำลังตรวจสอบสิทธิ์ลาป่วย SL1...");
      await fetchLeaveHistory();
      forceHideLoading();
    }

    const usedSL1 = getUsedSL1Minutes();
    if (usedSL1 >= SL1_MAX_MINUTES) {
      finalLeaveType = 'SL2';
      slNoticeHtml = `
        <div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:#fff3cd;color:#856404;font-size:13px;">
          <i class="fas fa-exclamation-triangle"></i> <b>แจ้งเตือน:</b> คุณใช้สิทธิ์ลาป่วยได้เงิน (SL1) ครบ 10 วันแล้ว<br>
          ${hasDoc === 'มี' ? 'แม้จะแนบเอกสารประกอบมาแล้ว ' : ''}ระบบจะปรับใบลานี้เป็น <b>ลาป่วยไม่ได้เงิน (SL2)</b> ให้อัตโนมัติครับ
        </div>`;
    } else if (hasDoc === 'มี') {
      finalLeaveType = 'SL1';
    } else {
      finalLeaveType = 'SL2';
      slNoticeHtml = `
        <div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:#f8d7da;color:#721c24;font-size:13px;">
          <i class="fas fa-info-circle"></i> ไม่มีใบรับรองแพทย์ ระบบจะบันทึกเป็น <b>ลาป่วยไม่ได้เงิน (SL2)</b>
        </div>`;
    }
  }

  let bl1Remain = 0;
  if (type === 'BL' && hasDoc === 'มี') {
    if (!isHistoryLoaded) {
      forceShowLoading("กำลังตรวจสอบสิทธิ์ลากิจ BL1...");
      await fetchLeaveHistory();
      forceHideLoading();
    }
    if (!isHistoryLoaded) return showToast('ตรวจสอบสิทธิ์ BL1 ไม่สำเร็จ กรุณาลองใหม่');

    bl1Remain = Math.max(0, BL1_MAX_MINUTES - getUsedBL1Minutes(new Date(sDate).getFullYear()));
    // เหลือไม่พอแม้แต่วันแรก ให้เป็น BL2 ทั้งรายการ
    const firstDay = Math.min(mins, calculateLeaveMinutes(sDate, sTime, sDate, sDate === eDate ? eTime : '17:00'));
    finalLeaveType = bl1Remain >= firstDay && bl1Remain > 0 ? 'BL1' : 'BL2';
    if (mins > bl1Remain) {
      slNoticeHtml = `
        <div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:#fff3cd;color:#856404;font-size:13px;">
          <b>แจ้งเตือน:</b> สิทธิ์ BL1 เหลือ ${bl1Remain ? formatMinutes(bl1Remain) : '0 วัน'} (จาก 3 วัน)<br>
          ${finalLeaveType === 'BL1' ? 'วันที่เกินสิทธิ์จะบันทึกเป็น <b>BL2</b>' : 'ใบลานี้จะบันทึกเป็น <b>BL2</b>'}
        </div>`;
    }
  }

  if (finalLeaveType === 'SL1' && hasDoc !== 'มี') {
    return Swal.fire({
      icon: 'warning',
      title: 'จำเป็นต้องแนบเอกสาร',
      text: 'การลาป่วยได้เงิน (SL1) จำเป็นต้องแนบเอกสารประกอบการลา (เช่น ใบรับรองแพทย์) ก่อนกดส่งครับ',
      confirmButtonColor: '#1994b6'
    });
  }

  const leaveData = {
    empId: (typeof MOCK_USER !== 'undefined' && MOCK_USER.empId) || localStorage.getItem('empId') || '',
    empName: (typeof MOCK_USER !== 'undefined' && MOCK_USER.name) || localStorage.getItem('empName') || '',
    position: (typeof MOCK_USER !== 'undefined' && MOCK_USER.position) || '-',
    department: (typeof MOCK_USER !== 'undefined' && MOCK_USER.dept) || 'BUS',
    leaveType: finalLeaveType,
    reason,
    hasDocument: hasDoc,
    documentData: currentFormDocBase64 || '',
    startDate: sDate,
    startTime: sTime,
    endDate: eDate,
    endTime: eTime,
    leaveMinutes: mins,
    signatureData: sigData,
    sl1RemainMinutes: finalLeaveType === 'BL1' ? bl1Remain : Math.max(0, SL1_MAX_MINUTES - getUsedSL1Minutes())
  };

  const docHtml = hasDoc === 'มี'
    ? `<div style="margin-top:8px"><img src="${currentFormDocBase64}" style="max-width:100%;max-height:140px;border-radius:8px;border:1px solid #ddd"></div>`
    : '<span style="color:#888">ไม่มีเอกสารแนบ</span>';

  const confirmRes = await Swal.fire({
    title: 'ตรวจสอบข้อมูลใบลา',
    html: `
      <div style="text-align:left;font-size:14px;line-height:1.6">
        <b>ชื่อ-สกุล:</b> ${escapeHtml(leaveData.empName)}<br>
        <b>ประเภท:</b> ${leaveTypeName(finalLeaveType)}<br>
        <b>วันที่:</b> ${formatDate(sDate)} (${sTime}) - ${formatDate(eDate)} (${eTime})<br>
        <b>รวมเวลา:</b> ${formatMinutes(mins)}<br>
        ${sDate !== eDate ? '<b>ระบบจะบันทึกแยกเป็นรายการละ 1 วัน</b> (ไม่นับวันอาทิตย์)<br>' : ''}
        ${finalLeaveType === 'SL1' && mins > leaveData.sl1RemainMinutes ? '<b>วันที่เกินโควตา SL1 จะบันทึกเป็น SL2</b><br>' : ''}
        <b>เหตุผล:</b> ${escapeHtml(reason)}<br>
        ${slNoticeHtml}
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

  if (typeof submitLeaveRequestToGAS === 'function') {
    const ok = await submitLeaveRequestToGAS(leaveData);
    if (!ok) return;
  }

  e.target.reset();
  clearSignature();
  currentFormDocBase64 = "";
  if ($('leaveDocPreview')) $('leaveDocPreview').classList.add('hidden');
  calcLeaveDuration();
  isHistoryLoaded = false;
  showLeaveTab('leaveTabHistory');
}

// ===== ดึงประวัติการลาจริงจาก Google Sheets (ใช้ empId/lineUserId จาก session ก่อน + กันยิงซ้อน) =====
async function fetchLeaveHistory() {
  const listEl = $('leaveHistoryList');
  if (isFetchingLeaveHistory) return;
  isFetchingLeaveHistory = true;

  if (listEl && !leaveHistoryRows.length) {
    listEl.innerHTML = `<div class="card empty">กำลังโหลดประวัติการลา...</div>`;
  }

  try {
    let empId = (typeof MOCK_USER !== 'undefined' && MOCK_USER.empId && MOCK_USER.empId !== '-')
      ? MOCK_USER.empId
      : '';
    let lineUserId = (typeof MOCK_USER !== 'undefined' && MOCK_USER.lineUserId)
      ? MOCK_USER.lineUserId
      : '';

    if (!empId) {
      try { empId = localStorage.getItem('empId') || ''; } catch (e) {}
    }
    if (!lineUserId) {
      try {
        const saved = JSON.parse(sessionStorage.getItem('portal-session') || localStorage.getItem('portal-session') || 'null');
        if (saved) {
          lineUserId = saved.lineUserId || '';
          if (!empId) empId = saved.empId || '';
        }
      } catch (e) {}
    }

    let url = HISTORY_WEB_APP_URL;
    if (empId && empId !== '-') {
      url += `?empId=${encodeURIComponent(empId)}`;
    } else if (lineUserId) {
      url += `?lineUserId=${encodeURIComponent(lineUserId)}`;
    } else if (typeof liff !== 'undefined' && liff.isLoggedIn && liff.isLoggedIn()) {
      const profile = await liff.getProfile();
      url += `?lineUserId=${encodeURIComponent(profile.userId)}`;
    } else {
      if (listEl) listEl.innerHTML = `<div class="card empty">ไม่พบรหัสพนักงาน กรุณาเข้าสู่ระบบ</div>`;
      return;
    }

    const resp = await fetch(url, { cache: 'no-store' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();

    if (!Array.isArray(data) || data.error || data.length === 0) {
      leaveHistoryRows = [];
      isHistoryLoaded = true;
      renderLeave();
      if (typeof renderRecentAll === 'function') renderRecentAll();
      if (typeof updateBellBadge === 'function') updateBellBadge();
      return;
    }

    data.sort((a, b) => new Date(b[11]) - new Date(a[11]));
    leaveHistoryRows = data;
    isHistoryLoaded = true;
    renderLeave();
    if (typeof renderRecentAll === 'function') renderRecentAll();
    if (typeof updateBellBadge === 'function') updateBellBadge();
  } catch (err) {
    console.error("fetchLeaveHistory error:", err);
    if (listEl) {
      listEl.innerHTML = `
        <div class="card empty" style="color:#e74c3c;">
          ❌ เกิดข้อผิดพลาดในการโหลดข้อมูล<br>
          <button type="button" class="btn-card-action" style="margin-top:8px" onclick="isHistoryLoaded=false;fetchLeaveHistory()">ลองใหม่อีกครั้ง</button>
        </div>`;
    }
  } finally {
    isFetchingLeaveHistory = false;
  }
}

function getStepTrackerHtml(row){
  const main = String(row[10] || 'pending').trim().toLowerCase();
  const n1 = String(row[25] || '').trim();
  const n2 = String(row[26] || '').trim();
  const n3 = String(row[27] || '').trim();
  let next = '';
  if(main !== 'approved' && main !== 'rejected' && main !== 'reject'){
    if(!n1) next='N1'; else if(!n2) next='N2'; else if(!n3) next='N3';
  }
  const pill = (lbl,v) => v.includes('Rejected')?`<span class="step-pill rejected">✖ ${lbl}</span>`:v?`<span class="step-pill done">✔ ${lbl}</span>`:next===lbl?`<span class="step-pill active-turn">⏳ รอ ${lbl}</span>`:`<span class="step-pill">${lbl}</span>`;
  return `<div class="step-tracker">${pill('N1',n1)}${pill('N2',n2)}${pill('N3',n3)}</div>`;
}

function leaveTypeName(t){
  const raw = String(t || '').trim().toUpperCase();
  if (raw === 'SL1') return 'ลาป่วยได้เงิน (SL1)';
  if (raw === 'SL2') return 'ลาป่วยไม่ได้เงิน (SL2)';
  if (raw.startsWith('AL')) return 'ลาพักร้อน (AL)';
  if (raw.startsWith('SL')) return 'ลาป่วย (SL)';
  if (raw === 'BL1') return 'ลากิจ มีเอกสาร (BL1)';
  if (raw === 'BL2') return 'ลากิจ (BL2)';
  if (raw.startsWith('BL')) return 'ลากิจ (BL)';
  return raw;
}

function leaveStatusInfo(s){
  const st = String(s || '').trim().toLowerCase();
  return st === 'approved' ? ['อนุมัติแล้ว','approved']
    : (st === 'rejected' || st === 'reject') ? ['ไม่อนุมัติ','rejected']
    : ['รออนุมัติ','pending'];
}

function getUsedSL1Minutes() {
  if (!Array.isArray(leaveHistoryRows)) return 0;
  return leaveHistoryRows.reduce((sum, row) => {
    const type = String(row[4] || '').trim().toUpperCase();
    const mainStatus = String(row[10] || '').trim().toLowerCase();
    const mins = Number(row[9]) || 0;

    if (type === 'SL1' && mainStatus === 'approved') {
      return sum + mins;
    }
    return sum;
  }, 0);
}

function renderLeave(){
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
      const [stText,stCls] = leaveStatusInfo(row[10]);
      const hasDoc = String(row[14] || 'ไม่มี').trim() === 'มี' && String(row[24] || '').trim();
      return `<div class="card item leave">
        <div class="top">
          <span class="ico">${ICONS.leave}</span>
          <span class="grow"><b>${leaveTypeName(row[4])}</b><small>ยื่น: ${formatDate(row[11])} | เอกสาร: ${row[14]||'ไม่มี'}</small></span>
          <span class="status ${stCls}">${stText}</span>
        </div>
        <p><strong>เหตุผล:</strong> ${escapeHtml(row[12]||'-')}<br>
           <strong>ตั้งแต่:</strong> ${formatDate(row[5])} (${row[6]||'-'})<br>
           <strong>ถึง:</strong> ${formatDate(row[7])} (${row[8]||'-'})<br>
           <strong>รวม:</strong> ${formatMinutes(row[9])}</p>
        ${getStepTrackerHtml(row)}
        <div class="card-actions">
          ${hasDoc?`<button type="button" class="btn-card-action btn-view-file" onclick="previewDoc(${i})"><i class="fas fa-eye"></i> ดูเอกสารเดิม</button>`:''}
          <button type="button" class="btn-card-action btn-reupload" onclick="triggerReupload(${i})"><i class="fas fa-upload"></i> ${hasDoc?'อัปโหลดใหม่':'แนบเพิ่ม'}</button>
          <button type="button" class="btn-card-action btn-print-pdf" onclick="printRow(${i})"><i class="fas fa-print"></i> ปริ้นใบลา</button>
          <button type="button" class="btn-card-action btn-share-line" onclick="shareModal(${i})"><i class="fab fa-line"></i> ส่งต่อ</button>
        </div>
      </div>`;
    }).join('') || '<div class="card empty">ยังไม่มีประวัติการลา</div>';
  }
}

// ===== ดูรูปเอกสารแนบเดิม (ผ่าน Proxy ไม่ติดสิทธิ์ Drive) =====
async function previewDoc(idx){
  const docUrl = String(leaveHistoryRows[idx][24] || '');
  if (docUrl.startsWith('data:image')) {
    return Swal.fire({ title:'เอกสารประกอบการลา', html:`<img src="${docUrl}" style="max-width:100%;max-height:60vh;border-radius:12px">`, confirmButtonText:'ปิด' });
  }
  const match = docUrl.match(/[-\w]{25,}/);
  if (!match) return window.open(docUrl, "_blank");
  const imgApiUrl = `${FILE_PROXY_API_URL}?id=${match[0]}`;
  forceShowLoading("กำลังเปิดดูเอกสารแนบ...");
  try {
    const res = await fetch(imgApiUrl);
    const base64Img = await res.text();
    forceHideLoading();
    if (base64Img && base64Img.startsWith("data:image")) {
      Swal.fire({
        title: "เอกสารประกอบการลา",
        html: `<img src="${base64Img}" style="max-width:100%;max-height:65vh;border-radius:10px;border:1px solid #ddd;">`,
        confirmButtonText: "ปิดหน้าต่าง",
        confirmButtonColor: "#1994b6"
      });
    } else {
      window.open(docUrl, "_blank");
    }
  } catch (err) {
    forceHideLoading();
    window.open(docUrl, "_blank");
  } finally {
    forceHideLoading();
  }
}

// ===== อัปโหลดเอกสารแนบใหม่ / แนบเพิ่ม =====
function compressImageFile(file, maxWidth = 1200, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > maxWidth) { h = Math.round((h * maxWidth) / w); w = maxWidth; }
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function triggerReupload(idx){
  const row = leaveHistoryRows[idx];
  if (!row || !row[19]) {
    return Swal.fire({ icon: 'warning', title: 'ไม่สามารถอัปเดตได้', text: 'รายการนี้ไม่มีรหัสอ้างอิง (UUID)' });
  }
  currentReuploadRow = row;
  $('reuploadFileInput').value = '';
  $('reuploadFileInput').click();
}

function initReuploadListener(){
  if (!$('reuploadFileInput')) return;
  $('reuploadFileInput').onchange = async e => {
    const file = e.target.files[0];
    if (!file || !currentReuploadRow) return;
    if (!file.type.startsWith("image/")) {
      return Swal.fire({ icon: "error", title: "ไฟล์ไม่ถูกต้อง", text: "กรุณาเลือกเฉพาะไฟล์รูปภาพเท่านั้นครับ" });
    }
    try {
      const compressedBase64 = await compressImageFile(file, 1200, 0.85);
      const confirmRes = await Swal.fire({
        title: "ยืนยันอัปโหลดเอกสารใหม่?",
        html: `<div style="font-size:0.9em;color:#555;margin-bottom:10px;">ตรวจสอบความชัดเจนของรูปภาพก่อนกดยืนยัน</div><img src="${compressedBase64}" style="max-width:100%;max-height:260px;border-radius:10px;border:1px solid #ddd;">`,
        showCancelButton: true,
        confirmButtonText: "อัปโหลดทันที",
        cancelButtonText: "เลือกไฟล์ใหม่",
        confirmButtonColor: "#1994b6"
      });
      if (!confirmRes.isConfirmed) return;

      forceShowLoading("กำลังอัปโหลดเอกสารใหม่...");
      const resp = await fetch(HISTORY_WEB_APP_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "reuploadDocument",
          uuid: currentReuploadRow[19],
          empId: currentReuploadRow[0],
          documentData: compressedBase64
        })
      });
      const result = await resp.json();
      forceHideLoading();

      if (result.status === "success") {
        await Swal.fire({ icon: "success", title: "อัปโหลดสำเร็จ!", text: "บันทึกเอกสารแนบใหม่เรียบร้อยแล้ว", confirmButtonColor: "#36a761" });
        fetchLeaveHistory();
      } else {
        throw new Error(result.message || "เกิดข้อผิดพลาด");
      }
    } catch (err) {
      forceHideLoading();
      Swal.fire({ icon: "error", title: "อัปโหลดไม่สำเร็จ", text: err.message });
    } finally {
      forceHideLoading();
    }
  };
}

// ===== สร้างไฟล์ใบลา PDF เต็มรูปแบบ (ใช้ FONT_BASE64 จาก js/font.js) =====
function formatDateThailand(dateString) {
  if (!dateString) return "";
  const d = new Date(dateString);
  if (isNaN(d)) return dateString;
  return d.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok" });
}

function drawSingleLeavePage(doc, rowData) {
  return new Promise(async (resolve) => {
    try {
      const fullName = rowData[1] || '';
      const empId = rowData[0] || '';
      const position = rowData[2] || '';
      const department = rowData[3] || '';
      const Shift = "Day";
      const leaveType = rowData[4] || '';
      const startDate = rowData[5] || '';
      const startTime = rowData[6] || '';
      const endDate = rowData[7] || '';
      const endTime = rowData[8] || '';
      const sumDate = rowData[9] || '';
      const createDate = rowData[11] || '';
      const reason = rowData[12] || '';
      const Parper = rowData[14] || '';
      const sumAL = rowData[15] == 0 ? '-' : rowData[15] || '';
      const sumSL = rowData[16] == 0 ? '-' : rowData[16] || '';
      const sumBL = rowData[17] == 0 ? '-' : rowData[17] || '';
      const totalLeave = rowData[18] == 0 ? '-' : rowData[18] || '';
      const balAL = rowData[20] == 0 ? '-' : rowData[20] || '';
      const balSL = rowData[21] == 0 ? '-' : rowData[21] || '';
      const balBL = rowData[22] == 0 ? '-' : rowData[22] || '';
      const balanceTotal = rowData[23] == 0 ? '-' : rowData[23] || '';
      const Signature = String(rowData[13] || '');

      if (typeof FONT_BASE64 !== 'undefined' && FONT_BASE64 && FONT_BASE64.length > 100) {
        doc.addFileToVFS("Sarabun-Regular.ttf", FONT_BASE64);
        doc.addFont("Sarabun-Regular.ttf", "Sarabun", "normal");
        doc.setFont("Sarabun");
      }
      doc.setFontSize(14);
      doc.rect(15, 42, 180, 30, 'S');
      const pageWidth = doc.internal.pageSize.getWidth();
      const firstChar = empId.charAt(0);

      const companyMap = {
        "M": "ห้างหุ้นส่วนจำกัด แม่รำพึง ดี แอนด์ ที บีสชิเนส",
        "P": "ห้างหุ้นส่วนจำกัด พชรพล บางสะพาน",
        "I": "บริษัท ทัศนพงศ์ ธุรกิจ จำกัด",
        "T": "ห้างหุ่นส่วนจำกัด ทองหลาง กรุ๊ป",
        "K": "ห้างหุ้นส่วนจำกัด เขาสีเสียดซัพพลายกรุ๊ป"
      };
      const addressMap = {
        "M": "89 หมู่ 5 ต.แม่รำพึง อ.บางสะพาน จ.ประจวบคีรีขันธ์ 77140 โทร. 0-3289-2264, 0-3254-8267",
        "P": "35/6 หมู่ 6 ต.แม่รำพึง อ.บางสะพาน จ.ประจวบคีรีขันธ์ 77140 โทร. 087-9063162, 032-692447",
        "I": "121 หมู่ 5 ต.กำเนิดนพคุณ อ.บางสะพาน จ.ประจวบคีรีขันธ์ 77140 โทร. 032-693326",
        "T": "115/15 หมู่ 6 ต.แม่รำพึง อ.บางสะพาน จ.ประจวบคีรีขันธ์ 77140 โทร. 086-1711018",
        "K": "115/15 หมู่ที่ 6, ตำบลแม่รำพึง อำเภอบางสะพาน จังหวัดประจวบคีรีขันธ์ 77140"
      };

      doc.setFontSize(20);
      doc.text(companyMap[firstChar] || "", pageWidth / 2, 15, { align: 'center' });
      doc.setFontSize(12);
      doc.text(addressMap[firstChar] || "", pageWidth / 2, 20, { align: 'center' });
      doc.setFontSize(16);
      doc.text("ใบลาหยุดงาน ( LEAVE APPLICATION )", pageWidth / 2, 38, { align: 'center' });

      const dots = "...........................................";
      const lineText_02 = ".......................";
      const lineText_03 = "...............................................................................................................................................................................";
      const lineText_04 = ".....................................";

      doc.setFontSize(14);
      doc.text(`ชื่อ - สกุล`, 33, 52, { align: "right" });
      doc.text(dots, 34, 54);
      doc.text(fullName, 34 + (doc.getTextWidth(dots) - doc.getTextWidth(fullName)) / 2, 52);
      doc.text(`(พนักงาน)`, 70, 52);

      doc.text(`รหัสพนักงาน`, 163, 52, { align: "right" });
      doc.text(lineText_02, 164, 54);
      doc.text(empId, 164 + (doc.getTextWidth(lineText_02) - doc.getTextWidth(empId)) / 2, 52);

      doc.text(`ตำแหน่ง`, 33, 64, { align: "right" });
      doc.text(dots, 34, 66);
      doc.text(position, 34 + (doc.getTextWidth(dots) - doc.getTextWidth(position)) / 2, 64);

      doc.text(`ฝ่าย`, 100, 64, { align: "right" });
      doc.text(lineText_02, 101, 66);
      doc.text(department, 101 + (doc.getTextWidth(lineText_02) - doc.getTextWidth(department)) / 2, 64);

      doc.text(`กะ`, 163, 64, { align: "right" });
      doc.text(lineText_02, 164, 66);
      doc.text(Shift, 164 + (doc.getTextWidth(lineText_02) - doc.getTextWidth(Shift)) / 2, 64);

      doc.text(`ประเภทการลา`, 40, 82, { align: "right" });
      let x = 50, y = 85, size = 5;
      doc.rect(x, y, size, size, 'S');
      if (["SL1","SL2","SL"].includes(leaveType)) { doc.setFont("ZapfDingbats"); doc.setFontSize(size + 12); doc.text("3", x + 1, y + size - 0.5); doc.setFont("Sarabun"); }
      doc.setFontSize(12); doc.text("ลาป่วย(SL)", x + size + 2, 88.5);
      y = 97; doc.rect(x, y, size, size, 'S'); doc.text("ลาป่วยอุบัติเหตุจากการทำงาน(AW/L)", x + size + 2, 100.5);
      y = 109; doc.rect(x, y, size, size, 'S');
      if (["BL1","BL2","BL"].includes(leaveType)) { doc.setFont("ZapfDingbats"); doc.setFontSize(size + 12); doc.text("3", x + 0.7, y + size - 0.3); doc.setFont("Sarabun"); }
      doc.setFontSize(12); doc.text("ลากิจ Business Leave(BL)", x + size + 2, 112.5);
      y = 121; doc.rect(x, y, size, size, 'S'); doc.text("ลาคลอด(MT/L)", x + size + 2, 124.5);

      x = 125; y = 85; doc.rect(x, y, size, size, 'S');
      if (["AL1","AL"].includes(leaveType)) { doc.setFont("ZapfDingbats"); doc.setFontSize(size + 12); doc.text("3", x + 0.7, y + size - 0.3); doc.setFont("Sarabun"); }
      doc.setFontSize(12); doc.text("ลาพักร้อนประจำปี (AL)", x + size + 2, 88.5);
      y = 97; doc.rect(x, y, size, size, 'S'); doc.text("ลาอุปสมบท/ประกอบพิธีฮัจย์(PR/L)", x + size + 2, 100.5);
      y = 109; doc.rect(x, y, size, size, 'S'); doc.text("ลาเพื่อรับราชการทหาร(ML/L)", x + size + 2, 112.5);
      y = 121; doc.rect(x, y, size, size, 'S'); doc.text("ลาอื่นๆ Other", x + size + 2, 124.5);

      const fStart = formatDateThailand(startDate), fEnd = formatDateThailand(endDate), fCreate = formatDateThailand(createDate);
      doc.setFontSize(14);
      doc.text(`เหตุผลที่ขอลา`, 40, 135, { align: "right" });
      doc.text(`${reason}`, 43, 135);
      doc.text(lineText_03, 41, 137);

      doc.text(`ลาตั้งแต่วันที่`, 40, 147, { align: "right" }); doc.text(lineText_04, 42, 149); doc.text(fStart, 42 + (doc.getTextWidth(lineText_04) - doc.getTextWidth(fStart)) / 2, 147);
      doc.text(`เวลา`, 80, 147, { align: "right" }); doc.text(lineText_02, 82, 149); doc.text(startTime, 82 + (doc.getTextWidth(lineText_02) - doc.getTextWidth(startTime)) / 2, 147);
      doc.text(`ถึงวันที่`, 120, 147, { align: "right" }); doc.text(lineText_04, 122, 149); doc.text(fEnd, 122 + (doc.getTextWidth(lineText_04) - doc.getTextWidth(fEnd)) / 2, 147);
      doc.text(`เวลา`, 160, 147, { align: "right" }); doc.text(lineText_02, 162, 149); doc.text(endTime, 162 + (doc.getTextWidth(lineText_02) - doc.getTextWidth(endTime)) / 2, 147);

      const sumStr = formatMinutes(sumDate);
      doc.text(`จำนวนวันลา`, 40, 159, { align: "right" }); doc.text(lineText_04, 42, 161); doc.text(sumStr, 42 + (doc.getTextWidth(lineText_04) - doc.getTextWidth(sumStr)) / 2, 159);

      doc.text(`เอกสารประกอบ`, 137, 159, { align: "right" });
      doc.rect(147, 155.5, size, size, 'S');
      if (Parper === "มี") { doc.setFont("ZapfDingbats"); doc.setFontSize(size + 12); doc.text("3", 147.7, 160.2); doc.setFont("Sarabun"); }
      doc.setFontSize(12); doc.text(`มี`, 157, 159, { align: "right" });
      doc.rect(167, 155.5, size, size, 'S');
      if (Parper === "ไม่มี") { doc.setFont("ZapfDingbats"); doc.setFontSize(size + 12); doc.text("3", 167.7, 160.2); doc.setFont("Sarabun"); }
      doc.setFontSize(12); doc.text(`ไม่มี`, 180, 159, { align: "right" });

      // ตารางสิทธิลา
      const tby1 = 170, rowH = 6, tby2 = tby1 + rowH * 8, tbx1 = 15, tbx2 = 103;
      const colXs = [40, 47, 54, 61, 68, 75, 82, 89, 96];
      const col1Mid = (tbx1 + colXs[0]) / 2;
      for (let i = 0; i <= 8; i++) {
        let yLine = tby1 + i * rowH;
        if (i === 3 || i === 4 || i === 6 || i === 7) { doc.setFontSize(10); doc.text(".".repeat(132), col1Mid, yLine + 1); }
        else doc.line(tbx1, yLine, tbx2, yLine);
      }
      doc.line(tbx1, tby1, tbx1, tby2);
      colXs.forEach(cx => doc.line(cx, tby1 + rowH, cx, tby2));
      doc.line(tbx2, tby1, tbx2, tby2);
      doc.line(col1Mid, tby1 + rowH * 2, col1Mid, tby2);

      doc.setFontSize(11);
      doc.text("สิทธิลาที่ใช้/สิทธิลาคงเหลือ", (tbx1 + tbx2) / 2, tby1 + rowH - 2, { align: "center" });
      doc.text("รายการ", 27.5, tby1 + rowH * 2 - 2, { align: "center" });
      ["SL", "AL", "AW/L", "PR/L", "BL", "ML/L", "MT/L", "OTH", "Total"].forEach((h, i) => {
        doc.text(h, (colXs[i] + (colXs[i+1] || tbx2)) / 2, tby1 + rowH * 2 - 2, { align: "center" });
      });
      doc.text("ลาสะสม", tbx1 + 2, tby1 + rowH * 3.5);
      doc.text("คงเหลือ", tbx1 + 2, tby1 + rowH * 6.5);
      const hc = (col1Mid + colXs[0]) / 2;
      ["วัน","ชั่วโมง","นาที","วัน","ชั่วโมง","นาที"].forEach((u, idx) => doc.text(u, hc, tby1 + rowH * (3 + idx) - (idx % 3 === 1 ? 1.3 : 2), { align: "center" }));

      const gD = m => { const d = Math.floor((m/60)/8); return d > 0 ? String(d) : ""; };
      const gH = m => { const h = Math.floor((m/60)%8); return h > 0 ? String(h) : ""; };
      const gM = m => { const n = Math.round(m%60); return n > 0 ? String(n) : ""; };
      const vals = [
        [gD(sumSL), 43.5, 3],[gD(sumAL), 50.5, 3],[gD(sumBL), 71.5, 3],[gD(totalLeave), 99.5, 3],
        [gH(sumSL), 43.5, 4],[gH(sumAL), 50.5, 4],[gH(sumBL), 71.5, 4],[gH(totalLeave), 99.5, 4],
        [gM(sumSL), 43.5, 5],[gM(sumAL), 50.5, 5],[gM(sumBL), 71.5, 5],[gM(totalLeave), 99.5, 5],
        [gD(balSL), 43.5, 6],[gD(balAL), 50.5, 6],[gD(balBL), 71.5, 6],[gD(balanceTotal), 99.5, 6],
        [gH(balSL), 43.5, 7],[gH(balAL), 50.5, 7],[gH(balBL), 71.5, 7],[gH(balanceTotal), 99.5, 7],
        [gM(balSL), 43.5, 8],[gM(balAL), 50.5, 8],[gM(balBL), 71.5, 8],[gM(balanceTotal), 99.5, 8]
      ];
      vals.forEach(([v, px, r]) => doc.text(v, px, tby1 + rowH * r - (r === 4 || r === 7 ? 1.2 : 2), { align: "center" }));

      // ผู้อนุมัติ N2 / N3
      const parseApp = raw => {
        const s = String(raw || '').trim();
        if (!s) return { name: '', comment: '' };
        const [main, custom] = s.split('|').map(p => (p || '').trim());
        const m = main.match(/^(Approved|Rejected)\s*\((.+)\)$/i);
        if (m) return { name: m[2].trim(), comment: custom || (m[1].toLowerCase() === 'rejected' ? 'ไม่เห็นสมควร' : 'เห็นสมควร') };
        return { name: main, comment: custom || 'เห็นสมควร' };
      };
      const n2 = parseApp(rowData[26]), n3 = parseApp(rowData[27]), offY = 20;
      doc.setFontSize(14);
      doc.rect(15, 205 + offY, 180, 55, 'S');
      doc.line(15, 215 + offY, 195, 215 + offY);
      doc.line(105, 205 + offY, 105, 260 + offY);
      doc.text("ความเห็นผู้บังคับบัญชา", 45, 211 + offY);
      doc.text("ความเห็น .............................................................................", 20, 225 + offY);
      doc.text("ลงชื่อ ............................................................. (รับทราบ)", 25, 233 + offY);
      doc.text("(                                              )", 32, 241 + offY);
      doc.text("วันที่ .............................................................", 26, 249 + offY);
      if (n2.name) {
        doc.text(n2.comment, 60, 224 + offY, { align: "center" });
        doc.text(n2.name, 57, 232 + offY, { align: "center" });
        doc.text(n2.name, 57, 240.5 + offY, { align: "center" });
        doc.text(fCreate, 57, 248 + offY, { align: "center" });
      }
      doc.text("ความเห็นผู้มีอํานาจอนุมัติระดับส่วน/ฝ่าย", 123, 211 + offY);
      doc.text("ความเห็น .............................................................................", 110, 225 + offY);
      doc.text("ลงชื่อ ............................................................. (อนุมัติ)", 115, 233 + offY);
      doc.text("(                                              )", 122, 241 + offY);
      doc.text("วันที่ .............................................................", 116, 249 + offY);
      if (n3.name) {
        doc.text(n3.comment, 150, 224 + offY, { align: "center" });
        doc.text(n3.name, 147, 232 + offY, { align: "center" });
        doc.text(n3.name, 147, 240.5 + offY, { align: "center" });
        doc.text(fCreate, 147, 248 + offY, { align: "center" });
      }

      // ลายเซ็นพนักงาน
      const lineText = "............................................", lineX = 131, lineW = doc.getTextWidth(lineText);
      doc.text("ลงชื่อ", 130, 183.5, { align: "right" });
      doc.text(lineText, lineX, 185.5);
      doc.text("(พนักงาน)", 180, 183.5, { align: "right" });
      const nt = `( ${fullName} )`;
      doc.text(nt, lineX + (lineW - doc.getTextWidth(nt)) / 2, 190.5);
      const dt = `วันที่ ${fCreate}`;
      doc.text(dt, lineX + (lineW - doc.getTextWidth(dt)) / 2, 197.5);

      const sigMatch = Signature.match(/[-\w]{25,}/);
      if (sigMatch) {
        try {
          const r = await fetch(`${FILE_PROXY_API_URL}?id=${sigMatch[0]}`);
          const b64 = await r.text();
          if (b64 && b64.startsWith("data:image")) doc.addImage(b64, "JPEG", lineX + (lineW - 25) / 2, 177, 25, 10);
        } catch (e) {}
      }

      // หน้า 2: เอกสารแนบ
      const docUrl = String(rowData[24] || '');
      if (Parper === "มี" && docUrl) {
        const dm = docUrl.match(/[-\w]{25,}/);
        if (dm) {
          try {
            const rd = await fetch(`${FILE_PROXY_API_URL}?id=${dm[0]}`);
            const b64d = await rd.text();
            if (b64d && b64d.startsWith("data:image")) {
              doc.addPage();
              doc.setFontSize(16); doc.text(`เอกสารประกอบการลา - ${fullName} (${empId})`, pageWidth / 2, 18, { align: 'center' });
              doc.setFontSize(12); doc.text(`วันที่ลา: ${fStart} ถึง ${fEnd}`, pageWidth / 2, 25, { align: 'center' });
              const props = doc.getImageProperties(b64d);
              let fw = 180, fh = fw / (props.width / props.height);
              if (fh > 245) { fh = 245; fw = fh * (props.width / props.height); }
              doc.addImage(b64d, b64d.includes("image/png") ? "PNG" : "JPEG", (pageWidth - fw) / 2, 32, fw, fh);
            }
          } catch (e) {}
        }
      }
    } catch (e) { console.error("drawSingleLeavePage error:", e); }
    finally { resolve(); }
  });
}

// ===== ปริ้น PDF =====
async function printRow(idx) {
  const rowData = leaveHistoryRows[idx];
  if (!rowData) return;

  const isInLineApp =
    (typeof liff !== "undefined" && liff.isInClient && liff.isInClient()) ||
    /Line\//i.test(navigator.userAgent);

  if (isInLineApp) {
    const baseUrl = window.location.href.split("?")[0].split("#")[0];
    const params = new URLSearchParams({
      downloadPdf: "1",
      empId: rowData[0] || "",
      uuid: rowData[19] || "",
      ct: rowData[11] || "",
      openExternalBrowser: "1"
    });
    openExternalBrowserUrl(`${baseUrl}?${params.toString()}`);
    return;
  }

  forceShowLoading("กำลังสร้างไฟล์ใบลา PDF...");
  try {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    await drawSingleLeavePage(doc, rowData);
    doc.save(`ใบลา_${String(rowData[1] || "พนักงาน").replace(/\s+/g, "_")}.pdf`);
  } catch (err) {
    console.error("Print Error:", err);
    Swal.fire({ icon: "error", title: "ดาวน์โหลด PDF ไม่สำเร็จ", text: err.message });
  } finally {
    forceHideLoading();
  }
}

// ===== เช็กความพร้อมและ Session ของ LIFF ก่อนส่งการ์ด =====
async function ensureLiffReadyForShare() {
  if (typeof liff === "undefined") return false;
  try {
    if (liff.ready) await liff.ready;
    if (typeof liff.isLoggedIn === "function" && !liff.isLoggedIn()) {
      if (typeof liff.login === "function") {
        liff.login({ redirectUri: BASE_RETURN_LIFF_URL });
        return false;
      }
    }
    return true;
  } catch (e) {
    console.warn("ensureLiffReadyForShare error:", e);
    return false;
  }
}

async function shareModal(idx) {
  const rowData = leaveHistoryRows[idx];
  if (!rowData) return;
  const res = await Swal.fire({
    title: 'เลือกช่องทางการส่งต่อ',
    showDenyButton: true,
    showCancelButton: true,
    confirmButtonText: 'ส่งเป็นไฟล์ PDF',
    denyButtonText: 'ส่งการ์ดใน LINE',
    cancelButtonText: 'ยกเลิก',
    confirmButtonColor: '#1994b6',
    denyButtonColor: '#06C755'
  });

  if (res.isConfirmed) {
    const isInLineApp =
      (typeof liff !== "undefined" && liff.isInClient && liff.isInClient()) ||
      /Line\//i.test(navigator.userAgent);
    if (isInLineApp) {
      const baseUrl = window.location.href.split("?")[0].split("#")[0];
      const params = new URLSearchParams({
        sharePdf: "1",
        empId: rowData[0] || "",
        uuid: rowData[19] || "",
        ct: rowData[11] || "",
        openExternalBrowser: "1"
      });
      openExternalBrowserUrl(`${baseUrl}?${params.toString()}`);
      return;
    }
    printRow(idx);
    return;
  }

  if (!res.isDenied) return;

  const baseUrl = window.location.href.split("?")[0].split("#")[0];
  const directPdfUrl = `${baseUrl}?downloadPdf=1&empId=${encodeURIComponent(rowData[0] || "")}&uuid=${encodeURIComponent(rowData[19] || "")}&ct=${encodeURIComponent(rowData[11] || "")}&openExternalBrowser=1`;
  const summaryText = `📄 ใบลาหยุดงาน - ${rowData[1] || "-"} (${rowData[0] || "-"})\nประเภท: ${leaveTypeName(rowData[4])}\nตั้งแต่: ${formatDate(rowData[5])} (${rowData[6] || "-"})\nถึง: ${formatDate(rowData[7])} (${rowData[8] || "-"})\nรวม: ${formatMinutes(rowData[9])}\nลิงก์ดาวน์โหลด PDF: ${directPdfUrl}`;

  if (typeof liff === "undefined") {
    return Swal.fire({ icon: "warning", title: "ไม่พบ LIFF SDK", text: "ฟีเจอร์ส่งการ์ดใช้ได้เฉพาะใน LINE ครับ" });
  }

  const liffReady = await ensureLiffReadyForShare();
  if (!liffReady) return;

  // ลองส่งผ่าน Share Target Picker ก่อน (มี try/catch กันเงียบ)
  let pickerAvailable = false;
  try {
    pickerAvailable = typeof liff.isApiAvailable === "function" && liff.isApiAvailable("shareTargetPicker");
  } catch (e) {
    pickerAvailable = false;
  }

  if (pickerAvailable) {
    try {
      const pickerRes = await liff.shareTargetPicker([{
        type: "flex",
        altText: `ใบลาหยุดงาน - ${rowData[1] || ""} (${leaveTypeName(rowData[4])})`,
        contents: {
          type: "bubble",
          header: {
            type: "box",
            layout: "vertical",
            backgroundColor: "#1994b6",
            contents: [
              { type: "text", text: "📄 เอกสารใบลาหยุดงาน", color: "#ffffff", weight: "bold", size: "md" },
              { type: "text", text: `${rowData[1] || "-"} (${rowData[0] || "-"})`, color: "#e0f7fa", size: "sm" }
            ]
          },
          body: {
            type: "box",
            layout: "vertical",
            spacing: "sm",
            contents: [
              { type: "text", text: leaveTypeName(rowData[4]), weight: "bold", size: "lg" },
              { type: "text", text: `ตั้งแต่: ${formatDate(rowData[5])} (${rowData[6] || "-"})`, size: "xs" },
              { type: "text", text: `ถึง: ${formatDate(rowData[7])} (${rowData[8] || "-"})`, size: "xs" },
              { type: "text", text: `รวม: ${formatMinutes(rowData[9])}`, size: "xs", weight: "bold" }
            ]
          },
          footer: {
            type: "box",
            layout: "vertical",
            contents: [
              { type: "button", style: "primary", color: "#36a761", action: { type: "uri", label: "📥 ดาวน์โหลด PDF", uri: directPdfUrl } }
            ]
          }
        }
      }]);
      if (pickerRes) {
        if (typeof showToast === "function") showToast("ส่งการ์ดใน LINE เรียบร้อยแล้ว");
      }
      return;
    } catch (err) {
      console.warn("shareTargetPicker failed:", err);
      const errMsg = String((err && (err.message || err.code)) || err || "").toLowerCase();
      const isAuthErr = errMsg.includes("401") || errMsg.includes("expired") || errMsg.includes("invalid access token") || errMsg.includes("unauthorized") || errMsg.includes("token");
      if (isAuthErr) {
        const reloginRes = await Swal.fire({
          icon: "warning",
          title: "เซสชัน LINE หมดอายุ",
          text: "กรุณาล็อกอิน LINE ใหม่อีกครั้งเพื่อส่งการ์ดใบลา",
          confirmButtonText: "ล็อกอิน LINE ใหม่",
          cancelButtonText: "ยกเลิก",
          showCancelButton: true,
          confirmButtonColor: "#06C755"
        });
        if (reloginRes.isConfirmed && typeof liff.login === "function") {
          try { if (liff.isLoggedIn && liff.isLoggedIn()) liff.logout(); } catch (e) {}
          liff.login({ redirectUri: BASE_RETURN_LIFF_URL });
        }
        return;
      }
    }
  }

  // สำรอง 1: ส่งเป็นข้อความในห้องแชทปัจจุบัน (ถ้าอยู่ใน LINE Client)
  try {
    if (liff.isInClient && liff.isInClient() && typeof liff.sendMessages === "function") {
      await liff.sendMessages([{ type: "text", text: summaryText }]);
      await Swal.fire({
        icon: "success",
        title: "ส่งข้อมูลใบลาในแชทแล้ว",
        text: "บัญชีนี้ยังไม่เปิด Share Target Picker ระบบจึงส่งสรุปและลิงก์ PDF เข้าห้องแชทให้แทนครับ",
        confirmButtonColor: "#06C755"
      });
      return;
    }
  } catch (err) {
    console.warn("sendMessages fallback failed:", err);
  }

  // สำรอง 2: คัดลอกข้อความ/ลิงก์ให้วางส่งเอง
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(summaryText);
    }
  } catch (e) {}

  await Swal.fire({
    icon: "info",
    title: "ไม่สามารถเปิดหน้าต่างเลือกผู้รับได้",
    html: `<div style="text-align:left;font-size:13px;white-space:pre-line">${escapeHtml(summaryText)}</div><div style="margin-top:8px;color:#36a761;font-size:12px;">คัดลอกข้อความและลิงก์ไว้ให้แล้วครับ</div>`,
    confirmButtonText: "เปิดลิงก์ PDF",
    showCancelButton: true,
    cancelButtonText: "ปิด",
    confirmButtonColor: "#1994b6"
  }).then((r) => {
    if (r.isConfirmed) openExternalBrowserUrl(directPdfUrl);
  });
}

// ===== ดักจับโหมดดาวน์โหลด PDF / แชร์ PDF บนเบราว์เซอร์นอก (ไม่ให้เด้งไปหน้า Login) =====
async function checkAutoDownloadMode() {
  const params = new URLSearchParams(window.location.search);
  const isDownload = params.get("downloadPdf") === "1";
  const isShare = params.get("sharePdf") === "1";
  if (!isDownload && !isShare) return false;

  const empId = params.get("empId") || "";
  const uuid = params.get("uuid") || "";
  const createTime = params.get("ct") || "";

  if ($('authScreen')) $('authScreen').classList.add('hidden');
  if ($('mainApp')) $('mainApp').classList.add('hidden');
  forceShowLoading(isShare ? "กำลังเตรียมไฟล์ PDF สำหรับส่งต่อ..." : "กำลังสร้างและดาวน์โหลดไฟล์ใบลา PDF...");

  try {
    const resp = await fetch(`${HISTORY_WEB_APP_URL}?empId=${encodeURIComponent(empId)}`);
    const data = await resp.json();
    if (!Array.isArray(data) || data.length === 0) throw new Error("ไม่พบข้อมูลใบลา");

    const targetRow = data.find(r => uuid && String(r[19] || "").trim() === uuid)
                   || data.find(r => createTime && String(r[11] || "") === createTime)
                   || data[0];

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    await drawSingleLeavePage(doc, targetRow);

    const safeName = String(targetRow[1] || "พนักงาน").replace(/\s+/g, "_");
    const fileName = `ใบลา_${safeName}.pdf`;
    forceHideLoading();

    if (isShare) {
      const pdfBlob = doc.output("blob");
      const pdfFile = new File([pdfBlob], fileName, { type: "application/pdf" });

      if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
        await Swal.fire({
          icon: "success",
          title: `เตรียมไฟล์ ${fileName} พร้อมส่งแล้ว`,
          text: "แตะปุ่มด้านล่าง แล้วเลือกแอป LINE เพื่อส่งไฟล์ .pdf ให้ผู้รับได้เลยครับ",
          confirmButtonText: '<i class="fab fa-line"></i> เลือกผู้รับใน LINE',
          confirmButtonColor: "#06C755",
          showCancelButton: true,
          cancelButtonText: "ดาวน์โหลดลงเครื่อง",
          allowOutsideClick: false,
          preConfirm: async () => {
            try {
              await navigator.share({ files: [pdfFile], title: fileName });
              return true;
            } catch (shareErr) {
              if (shareErr.name !== "AbortError") {
                Swal.showValidationMessage("ไม่สามารถเปิดหน้าต่างแชร์ได้: " + shareErr.message);
              }
              return false;
            }
          }
        }).then((result) => {
          if (result.dismiss === Swal.DismissReason.cancel) {
            doc.save(fileName);
          }
        });
      } else {
        doc.save(fileName);
        await Swal.fire({
          icon: "success",
          title: "ดาวน์โหลดเรียบร้อย",
          text: `ไฟล์ ${fileName} ถูกบันทึกลงเครื่องแล้ว`,
          confirmButtonText: "กลับเข้าแอป LINE",
          confirmButtonColor: "#06C755",
          allowOutsideClick: false
        });
      }
    } else {
      doc.save(fileName);
      await Swal.fire({
        icon: "success",
        title: "เตรียมไฟล์เรียบร้อย",
        text: `ไฟล์ ${fileName} พร้อมใช้งานแล้ว`,
        confirmButtonText: "กลับเข้าแอป LINE",
        confirmButtonColor: "#06C755",
        allowOutsideClick: false
      });
    }

    window.location.href = getReturnLineUrl(empId);
  } catch (err) {
    forceHideLoading();
    await Swal.fire({
      icon: "error",
      title: "ดำเนินการไม่สำเร็จ",
      text: err.message,
      confirmButtonText: "กลับเข้าแอป LINE",
      confirmButtonColor: "#06C755"
    });
    window.location.href = getReturnLineUrl(empId);
  } finally {
    forceHideLoading();
  }
  return true;
}

function checkReturnFromPdf() {
  const params = new URLSearchParams(window.location.search);
  const isAutoLogin = params.get("autoLogin") === "1";
  const targetTab = params.get("tab");
  const empIdFromUrl = params.get("empId");

  if (!isAutoLogin && !targetTab) return;

  if (empIdFromUrl) {
    try { localStorage.setItem("empId", empIdFromUrl); } catch (e) {}
  }

  try {
    const cleanUrl = window.location.href.split("?")[0] + window.location.hash;
    window.history.replaceState({}, document.title, cleanUrl);
  } catch (e) {}

  let savedUser = null;
  try {
    const raw = sessionStorage.getItem("portal-session") || localStorage.getItem("portal-session");
    if (raw) savedUser = JSON.parse(raw);
  } catch (e) {}

  if (savedUser && (savedUser.lineUserId || savedUser.empId)) {
    if (typeof enterApp === "function") enterApp(savedUser);
    if (targetTab === "leaveTabHistory") showLeaveTab("leaveTabHistory");
    return;
  }

  if (typeof loginWithLine === "function") {
    loginWithLine("user");
  }
}

function autoFetchHistoryWhenReady(retry = 0) {
  if (isHistoryLoaded) return;

  const hasLiff = typeof liff !== "undefined" && liff.isLoggedIn && liff.isLoggedIn();
  const hasEmpId = (typeof MOCK_USER !== "undefined" && MOCK_USER.empId && MOCK_USER.empId !== "-") || localStorage.getItem("empId");

  if (hasLiff || hasEmpId) {
    fetchLeaveHistory();
    return;
  }

  if (retry < 10) {
    setTimeout(() => autoFetchHistoryWhenReady(retry + 1), 500);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  checkAutoDownloadMode().then((handled) => {
    if (!handled) {
      checkReturnFromPdf();
      autoFetchHistoryWhenReady();
    }
  });
});
