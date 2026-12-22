// ===== โมดูลแจ้งลืมบันทึกเวลา (time.js) =====
let timeHistoryRows = [
  { id: 'TM-001', date: '2026-12-19', type: 'ลืมบันทึกเวลาเข้า', time: '08:00', reason: 'รีบเข้าประชุมหน้างาน', status: 'approved', created: '2026-12-19' }
];

function showTimeTab(id){
  document.querySelectorAll('[data-ttab]').forEach(b=>{
    const on = b.dataset.ttab === id;
    b.setAttribute('aria-pressed', on);
    $(b.dataset.ttab).hidden = !on;
  });
  renderTime();
}

function submitTimeForm(e){
  e.preventDefault();
  const item = {
    id: `TM-${Date.now().toString().slice(-4)}`,
    date: val('timeDate'),
    type: val('timeType'),
    time: val('timeValue'),
    reason: val('timeReason'),
    status: 'pending',
    created: new Date().toISOString().slice(0,10)
  };
  timeHistoryRows.unshift(item);
  e.target.reset();
  showTimeTab('timeTabHistory');
  renderRecentAll();
  showToast('ส่งคำขอแก้ไขเวลาสำเร็จ (ยังไม่เชื่อม API เวลา)');
}

function renderTime(){
  const stMap = s => s==='approved'?['อนุมัติแล้ว','approved']:s==='rejected'?['ไม่อนุมัติ','rejected']:['รออนุมัติ','pending'];
  $('timeHistoryList').innerHTML = timeHistoryRows.map(r => {
    const [stText,stCls] = stMap(r.status);
    return `<div class="card item time">
      <div class="top">
        <span class="ico">${ICONS.time}</span>
        <span class="grow"><b>${escapeHtml(r.type)}</b><small>${formatDate(r.date)} เวลา ${r.time} น.</small></span>
        <span class="status ${stCls}">${stText}</span>
      </div>
      <p><strong>เหตุผล:</strong> ${escapeHtml(r.reason)}</p>
    </div>`;
  }).join('') || '<div class="card empty">ยังไม่มีประวัติแจ้งแก้ไขเวลา</div>';
}