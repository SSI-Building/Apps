// ===== โมดูลระบบขอทำโอที (js/ot.js) =====
const OT_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbx7KgARiI-R9nIznIHAHwGiflBIy-NKhNGFH5glMomM-IZY564xYmJND_8nRLrLiORA/exec";

let otHistoryRows = [];
let isOtHistoryLoaded = false;
let isFetchingOtHistory = false;

function showOtTab(id) {
  document.querySelectorAll('[data-ottab]').forEach(b => {
    const on = b.dataset.ottab === id;
    b.setAttribute('aria-pressed', String(on));
    const panel = $(b.dataset.ottab);
    if (panel) panel.hidden = !on;
  });

  if (id === 'otTabHistory') {
    renderOt();
    if (!isOtHistoryLoaded) {
      fetchOtHistory();
    }
  } else {
    renderOt();
  }
}

// นาทีโอทีตามวันที่
// อาทิตย์: นับเวลาจริง หักพักเที่ยง 12:00-13:00
// จันทร์-ศุกร์: นับเฉพาะหลัง 17:00 / เสาร์: นับเฉพาะหลัง 16:00
function calcOtMinutes(startStr, endStr, dateStr) {
  if (!startStr || !endStr) return 0;
  const [sh, sm] = String(startStr).split(':').map(Number);
  const [eh, em] = String(endStr).split(':').map(Number);
  if ([sh, sm, eh, em].some(Number.isNaN)) return 0;
  const start = sh * 60 + sm;
  let end = eh * 60 + em;
  if (end < start) end += 24 * 60; // ข้ามเที่ยงคืน
  const overlap = (from, to) => Math.max(0, Math.min(end, to) - Math.max(start, from));

  const day = new Date(`${String(dateStr).slice(0, 10)}T00:00`).getDay();
  if (day === 0) return end - start - overlap(12 * 60, 13 * 60) - overlap(36 * 60, 37 * 60);
  const workEnd = (day === 6 ? 16 : 17) * 60;
  return Math.max(0, end - Math.max(start, workEnd));
}

function otStatusInfo(s) {
  const st = String(s || 'pending').trim().toLowerCase();
  if (st === 'approved') return ['อนุมัติแล้ว', 'approved'];
  if (st === 'rejected' || st === 'reject') return ['ไม่อนุมัติ', 'rejected'];
  return ['รออนุมัติ', 'pending'];
}

function getCurrentOtUser() {
  let empId = (typeof MOCK_USER !== 'undefined' && MOCK_USER.empId && MOCK_USER.empId !== '-') ? MOCK_USER.empId : '';
  let lineUserId = (typeof MOCK_USER !== 'undefined' && MOCK_USER.lineUserId) ? MOCK_USER.lineUserId : '';

  if (!empId) {
    try { empId = localStorage.getItem('empId') || ''; } catch (e) {}
  }
  if (!lineUserId) {
    try { lineUserId = sessionStorage.getItem('lineUserId') || ''; } catch (e) {}
  }

  return {
    lineUserId,
    empId: empId || '-',
    fullName: (typeof MOCK_USER !== 'undefined' && MOCK_USER.name) ? MOCK_USER.name : 'พนักงาน',
    position: (typeof MOCK_USER !== 'undefined' && MOCK_USER.position) ? MOCK_USER.position : '-',
    department: (typeof MOCK_USER !== 'undefined' && MOCK_USER.dept) ? MOCK_USER.dept : 'BUS'
  };
}

async function fetchOtHistory() {
  const listEl = $('otHistoryList');
  if (isFetchingOtHistory) return;
  isFetchingOtHistory = true;

  if (listEl && !otHistoryRows.length) {
    listEl.innerHTML = `<div class="card empty">กำลังโหลดประวัติโอที...</div>`;
  }

  try {
    const u = getCurrentOtUser();
    const qs = new URLSearchParams();
    if (u.empId && u.empId !== '-') qs.set('empId', u.empId);
    if (u.lineUserId) qs.set('lineUserId', u.lineUserId);

    if (!qs.toString()) {
      otHistoryRows = [];
      isOtHistoryLoaded = false;
      renderOt();
      return;
    }

    const resp = await fetch(`${OT_WEB_APP_URL}?${qs.toString()}`, { cache: 'no-store' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();

    if (!Array.isArray(data) || data.error) {
      otHistoryRows = [];
    } else {
      otHistoryRows = data.map(item => ({
        requestId: item.requestId || '',
        created: item.created || '',
        lineUserId: item.lineUserId || '',
        empId: item.empId || u.empId,
        name: item.name || u.fullName,
        position: item.position || '-',
        department: item.department || 'BUS',
        date: item.date || '',
        start: item.start || '',
        end: item.end || '',
        totalMinutes: Number(item.totalMinutes) || calcOtMinutes(item.start, item.end, item.date),
        reason: item.reason || '-',
        status: String(item.status || 'pending').trim().toLowerCase(),
        approverName: item.approverName || '',
        remark: item.remark || ''
      }));
    }

    isOtHistoryLoaded = true;
    renderOt();
    if (typeof renderRecentAll === 'function') renderRecentAll();
    if (typeof updateBellBadge === 'function') updateBellBadge();
  } catch (err) {
    console.error('fetchOtHistory error:', err);
    if (listEl) {
      listEl.innerHTML = `
        <div class="card empty" style="color:#f87171;">
          โหลดประวัติโอทีไม่สำเร็จ<br>
          <button type="button" class="btn-card-action" style="margin-top:8px" onclick="isOtHistoryLoaded=false;fetchOtHistory()">ลองใหม่อีกครั้ง</button>
        </div>`;
    }
  } finally {
    isFetchingOtHistory = false;
  }
}

async function submitOtForm(e) {
  e.preventDefault();
  const date = val('otDate');
  const start = val('otStart');
  const end = val('otEnd');
  const reason = (val('otReason') || '').trim();
  const mins = calcOtMinutes(start, end, date);

  if (!date || !start || !end) return showToast('กรุณากรอกวันที่และเวลาโอทีให้ครบ');
  if (mins <= 0) return showToast('ไม่มีชั่วโมงโอที: จ.-ศ. นับหลัง 17:00 และเสาร์นับหลัง 16:00');
  if (!reason) return showToast('กรุณาระบุเหตุผลในการขอทำโอที');

  const u = getCurrentOtUser();
  const payload = {
    action: 'create',
    lineUserId: u.lineUserId,
    empId: u.empId,
    fullName: u.fullName,
    position: u.position,
    department: u.department,
    otDate: date,
    startTime: start,
    endTime: end,
    totalMinutes: mins,
    reason
  };

  if (typeof showLoading === 'function') showLoading(true, 'กำลังบันทึกคำขอโอที...');
  try {
    const resp = await fetch(OT_WEB_APP_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    const result = await resp.json();
    if (result.status !== 'success') {
      throw new Error(result.message || 'บันทึกคำขอโอทีไม่สำเร็จ');
    }

    e.target.reset();
    isOtHistoryLoaded = false;
    await fetchOtHistory();
    showOtTab('otTabHistory');
    Swal.fire('สำเร็จ', `บันทึกคำขอโอทีเรียบร้อย (${result.requestId || ''})`, 'success');
  } catch (err) {
    console.error('submitOtForm error:', err);
    Swal.fire('เกิดข้อผิดพลาด', err.message || 'ไม่สามารถส่งคำขอโอทีได้', 'error');
  } finally {
    if (typeof showLoading === 'function') showLoading(false);
    if (typeof forceHideLoading === 'function') forceHideLoading();
  }
}

function renderOt() {
  const listEl = $('otHistoryList');
  if (!listEl) return;

  listEl.innerHTML = otHistoryRows.map(r => {
    const [stText, stCls] = otStatusInfo(r.status);
    const mins = Number(r.totalMinutes) || calcOtMinutes(r.start, r.end, r.date);
    return `<div class="card item ot">
      <div class="top">
        <span class="ico">${ICONS.ot}</span>
        <span class="grow"><b>ขอทำโอที</b><small>${escapeHtml(r.name || '-')} (${escapeHtml(r.empId || '-')}) · ${escapeHtml(r.position || '-')}</small></span>
        <span class="status ${stCls}">${stText}</span>
      </div>
      <p><strong>วันที่:</strong> ${formatDate(r.date)} (${escapeHtml(r.start)} - ${escapeHtml(r.end)} น. · ${formatMinutes(mins)})<br>
         <strong>เหตุผล:</strong> ${escapeHtml(r.reason || '-')}${r.remark ? `<br><strong>หมายเหตุ:</strong> ${escapeHtml(r.remark)}` : ''}</p>
    </div>`;
  }).join('') || '<div class="card empty">ยังไม่มีประวัติการขอทำโอที</div>';
}

// เวลาเริ่มโอที: อาทิตย์ 08:00 / เสาร์ 16:00 / จันทร์-ศุกร์ 17:00
document.addEventListener('change', e => {
  if (e.target.id !== 'otDate' || !e.target.value) return;
  const day = new Date(`${e.target.value}T00:00`).getDay();
  document.getElementById('otStart').value = day === 0 ? '08:00' : day === 6 ? '16:00' : '17:00';
  document.getElementById('otEnd').value = ''; // ให้พนักงานกรอกเวลาสิ้นสุดเอง
});
