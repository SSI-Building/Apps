// ===== โมดูลขอทำโอที (ot.js) =====
let otHistoryRows = [
  { id: 'OT-001', date: '2026-12-21', start: '17:30', end: '20:30', reason: 'ซ่อมบำรุงโครงสร้างหลังเลิกงาน', status: 'pending', created: '2026-12-21' }
];

function showOtTab(id){
  document.querySelectorAll('[data-ottab]').forEach(b=>{
    const on = b.dataset.ottab === id;
    b.setAttribute('aria-pressed', on);
    $(b.dataset.ottab).hidden = !on;
  });
  renderOt();
}

function submitOtForm(e){
  e.preventDefault();
  const item = {
    id: `OT-${Date.now().toString().slice(-4)}`,
    date: val('otDate'),
    start: val('otStart'),
    end: val('otEnd'),
    reason: val('otReason'),
    status: 'pending',
    created: new Date().toISOString().slice(0,10)
  };
  otHistoryRows.unshift(item);
  e.target.reset();
  showOtTab('otTabHistory');
  renderRecentAll();
  showToast('ส่งคำขอโอทีสำเร็จ (ยังไม่เชื่อม API โอที)');
}

function renderOt(){
  const stMap = s => s==='approved'?['อนุมัติแล้ว','approved']:s==='rejected'?['ไม่อนุมัติ','rejected']:['รออนุมัติ','pending'];
  $('otHistoryList').innerHTML = otHistoryRows.map(r => {
    const [stText,stCls] = stMap(r.status);
    return `<div class="card item ot">
      <div class="top">
        <span class="ico">${ICONS.ot}</span>
        <span class="grow"><b>ขอทำโอที · ${formatDate(r.date)}</b><small>${r.start} - ${r.end} น. | ยื่น: ${formatDate(r.created)}</small></span>
        <span class="status ${stCls}">${stText}</span>
      </div>
      <p><strong>รายละเอียด:</strong> ${escapeHtml(r.reason)}</p>
    </div>`;
  }).join('') || '<div class="card empty">ยังไม่มีประวัติขอทำโอที</div>';
}