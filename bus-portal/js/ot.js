// ===== โมดูลระบบขอทำโอที (js/ot.js) =====
const OT_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbx7KgARiI-R9nIznIHAHwGiflBIy-NKhNGFH5glMomM-IZY564xYmJND_8nRLrLiORA/exec";

let otHistoryRows = [];
let isOtHistoryLoaded = false;
let isFetchingOtHistory = false;

function showOtTab(id) {
  const buttons = document.querySelectorAll('[data-ottab], #otPage [data-tab], [data-tab^="otTab"]');
  buttons.forEach(b => {
    const targetId = b.dataset.otab || b.dataset.tab;
    const on = targetId === id;
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-selected', String(on));
    b.classList.toggle('active', on);
    const panel = $(targetId);
    if (panel) panel.hidden = !on;
  });

  const formPanel = $('otTabForm');
  const histPanel = $('otTabHistory');
  if (formPanel && histPanel && id !== 'otTabForm' && id !== 'otTabHistory') {
    formPanel.hidden = true;
    histPanel.hidden = false;
  }

  if (id === 'otTabHistory') {
    renderOt();
    if (!isOtHistoryLoaded) {
      fetchOtHistory();
    }
  } else {
    renderOt();
  }
}

function calcOtMinutes(startStr, endStr) {
  if (!startStr || !endStr) return 0;
  const [sh, sm] = String(startStr).split(':').map(Number);
  const [eh, em] = String(endStr).split(':').map(Number);
  if ([sh, sm, eh, em].some(Number.isNaN)) return 0;
  let diff = (eh * 60 + em) - (sh * 60 + sm);
  if (diff < 0) diff += 24 * 60;
  return diff;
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
        totalMinutes: Number(item.totalMinutes) || calcOtMinutes(item.start, item.end),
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
  const mins = calcOtMinutes(start, end);

  if (!date || !start || !end) return showToast('กรุณากรอกวันที่และเวลาโอทีให้ครบ');
  if (mins <= 0) return showToast('ช่วงเวลาโอทีไม่ถูกต้อง');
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
    const mins = Number(r.totalMinutes) || calcOtMinutes(r.start, r.end);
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
