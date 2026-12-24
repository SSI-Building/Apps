// ===== โมดูลแจ้งลืมบันทึกเวลา (js/time.js) =====
const TIME_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbz5izENQNDBPgjoljK2T8gbXXWcTbxaJEYO5CHJvG_Nj03vppZtXZZTyZUM7GKQM0zw/exec"; // วาง Web App URL ของ Sheet ลืมบันทึกเวลาตรงนี้

let timeHistoryRows = [];
let isTimeHistoryLoaded = false;
let isFetchingTimeHistory = false;

function toggleTimeInputs() {
  const type = val('timeType');
  const isBoth = type === 'ลืมบันทึกเวลาเข้า-ออก';

  const singleWrap = $('timeSingleWrap');
  const rangeWrap = $('timeRangeWrap');
  const singleIn = $('timeValue');
  const inEl = $('timeInValue');
  const outEl = $('timeOutValue');
  const singleLabel = $('timeValueLabel');

  if (singleWrap) singleWrap.hidden = isBoth;
  if (rangeWrap) rangeWrap.hidden = !isBoth;

  if (singleIn) singleIn.required = !isBoth;
  if (inEl) inEl.required = isBoth;
  if (outEl) outEl.required = isBoth;

  if (!isBoth && singleLabel && singleLabel.firstChild) {
    const labelText = type === 'ลืมบันทึกเวลาเข้า'
      ? 'เวลาเข้าที่ต้องการแจ้ง'
      : type === 'ลืมบันทึกเวลาออก'
        ? 'เวลาออกที่ต้องการแจ้ง'
        : 'เวลาที่ต้องการแจ้ง';
    singleLabel.firstChild.nodeValue = labelText;
  }
}

function showTimeTab(id) {
  document.querySelectorAll('[data-ttab]').forEach(b => {
    const on = b.dataset.ttab === id;
    b.setAttribute('aria-pressed', String(on));
    const panel = $(b.dataset.ttab);
    if (panel) panel.hidden = !on;
  });

  if (id === 'timeTabHistory') {
    renderTime();
    if (!isTimeHistoryLoaded) {
      fetchTimeHistory();
    }
  } else {
    toggleTimeInputs();
    renderTime();
  }
}

function getCurrentTimeUser() {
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

async function fetchTimeHistory() {
  const listEl = $('timeHistoryList');
  if (!TIME_WEB_APP_URL) {
    isTimeHistoryLoaded = true;
    renderTime();
    if (typeof renderRecentAll === 'function') renderRecentAll();
    if (typeof updateBellBadge === 'function') updateBellBadge();
    return;
  }

  if (isFetchingTimeHistory) return;
  isFetchingTimeHistory = true;

  if (listEl && !timeHistoryRows.length) {
    listEl.innerHTML = `<div class="card empty">กำลังโหลดประวัติแจ้งแก้ไขเวลา...</div>`;
  }

  try {
    const u = getCurrentTimeUser();
    const qs = new URLSearchParams();
    if (u.empId && u.empId !== '-') qs.set('empId', u.empId);
    if (u.lineUserId) qs.set('lineUserId', u.lineUserId);

    if (!qs.toString()) {
      timeHistoryRows = [];
      isTimeHistoryLoaded = false;
      renderTime();
      return;
    }

    const resp = await fetch(`${TIME_WEB_APP_URL}?${qs.toString()}`, { cache: 'no-store' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();

    if (!Array.isArray(data) || data.error) {
      timeHistoryRows = [];
    } else {
      timeHistoryRows = data.map(item => ({
        requestId: item.requestId || item.id || '',
        created: item.created || item.date || '',
        lineUserId: item.lineUserId || '',
        empId: item.empId || u.empId,
        name: item.name || u.fullName,
        position: item.position || '-',
        department: item.department || 'BUS',
        date: item.date || '',
        type: item.type || 'แจ้งลืมบันทึกเวลา',
        time: item.time || '',
        endTime: item.endTime || '',
        reason: item.reason || '-',
        status: String(item.status || 'pending').trim().toLowerCase(),
        approverName: item.approverName || '',
        remark: item.remark || ''
      }));
    }

    isTimeHistoryLoaded = true;
    renderTime();
    if (typeof renderRecentAll === 'function') renderRecentAll();
    if (typeof updateBellBadge === 'function') updateBellBadge();
  } catch (err) {
    console.error('fetchTimeHistory error:', err);
    if (listEl) {
      listEl.innerHTML = `
        <div class="card empty" style="color:#f87171;">
          โหลดประวัติแจ้งแก้ไขเวลาไม่สำเร็จ<br>
          <button type="button" class="btn-card-action" style="margin-top:8px" onclick="isTimeHistoryLoaded=false;fetchTimeHistory()">ลองใหม่อีกครั้ง</button>
        </div>`;
    }
  } finally {
    isFetchingTimeHistory = false;
  }
}

async function submitTimeForm(e) {
  e.preventDefault();
  const date = val('timeDate');
  const type = val('timeType');
  const reason = (val('timeReason') || '').trim();
  const isBoth = type === 'ลืมบันทึกเวลาเข้า-ออก';
  const timeValue = isBoth ? val('timeInValue') : val('timeValue');
  const endTimeValue = isBoth ? val('timeOutValue') : '';

  if (!date || !type || !reason) return showToast('กรุณากรอกข้อมูลให้ครบถ้วน');
  if (isBoth && (!timeValue || !endTimeValue)) return showToast('กรุณากรอกทั้งเวลาเข้าและเวลาออก');
  if (!isBoth && !timeValue) return showToast('กรุณากรอกเวลาที่ต้องการแจ้ง');

  const u = getCurrentTimeUser();
  const payload = {
    action: 'create',
    lineUserId: u.lineUserId,
    empId: u.empId,
    fullName: u.fullName,
    position: u.position,
    department: u.department,
    eventDate: date,
    notifyType: type,
    timeValue,
    endTimeValue,
    reason
  };

  if (!TIME_WEB_APP_URL) {
    timeHistoryRows.unshift({
      requestId: `TM-${Date.now().toString().slice(-4)}`,
      date,
      type,
      time: timeValue,
      endTime: endTimeValue,
      reason,
      status: 'pending',
      created: new Date().toISOString().slice(0, 10)
    });
    e.target.reset();
    toggleTimeInputs();
    showTimeTab('timeTabHistory');
    if (typeof renderRecentAll === 'function') renderRecentAll();
    showToast('ส่งคำขอแก้ไขเวลาสำเร็จ (โหมดทดสอบ)');
    return;
  }

  if (typeof showLoading === 'function') showLoading(true, 'กำลังบันทึกคำขอแก้ไขเวลา...');
  try {
    const resp = await fetch(TIME_WEB_APP_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    const result = await resp.json();
    if (result.status !== 'success') {
      throw new Error(result.message || 'บันทึกคำขอแก้ไขเวลาไม่สำเร็จ');
    }

    e.target.reset();
    toggleTimeInputs();
    isTimeHistoryLoaded = false;
    await fetchTimeHistory();
    showTimeTab('timeTabHistory');
    Swal.fire('สำเร็จ', `บันทึกคำขอแก้ไขเวลาเรียบร้อย (${result.requestId || ''})`, 'success');
  } catch (err) {
    console.error('submitTimeForm error:', err);
    Swal.fire('เกิดข้อผิดพลาด', err.message || 'ไม่สามารถส่งคำขอแก้ไขเวลาได้', 'error');
  } finally {
    if (typeof showLoading === 'function') showLoading(false);
    if (typeof forceHideLoading === 'function') forceHideLoading();
  }
}

function formatTimeDisplay(r) {
  if (r.type === 'ลืมบันทึกเวลาเข้า-ออก' && r.endTime) {
    return `เข้า ${escapeHtml(r.time || '-')} - ออก ${escapeHtml(r.endTime)} น.`;
  }
  return `เวลา ${escapeHtml(r.time || '-')} น.`;
}

function renderTime() {
  const listEl = $('timeHistoryList');
  if (!listEl) return;
  const stMap = s => s === 'approved' ? ['อนุมัติแล้ว', 'approved'] : s === 'rejected' ? ['ไม่อนุมัติ', 'rejected'] : ['รออนุมัติ', 'pending'];

  listEl.innerHTML = timeHistoryRows.map(r => {
    const [stText, stCls] = stMap(r.status);
    return `<div class="card item time">
      <div class="top">
        <span class="ico">${ICONS.time}</span>
        <span class="grow"><b>${escapeHtml(r.type || 'แจ้งลืมบันทึกเวลา')}</b><small>${formatDate(r.date)} ${formatTimeDisplay(r)}</small></span>
        <span class="status ${stCls}">${stText}</span>
      </div>
      <p><strong>เหตุผล:</strong> ${escapeHtml(r.reason || '-')}${r.remark ? `<br><strong>หมายเหตุ:</strong> ${escapeHtml(r.remark)}` : ''}</p>
    </div>`;
  }).join('') || '<div class="card empty">ยังไม่มีประวัติแจ้งแก้ไขเวลา</div>';
}
