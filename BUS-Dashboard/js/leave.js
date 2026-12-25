// โมดูลอนุมัติการลา (รอต่อ API จริง)
window.renderLeaveView = function() {
  if (window.PortalState.activeView !== "leave") return;
  const { esc, statusBadge } = window.PortalUtils;
  const f = window.PortalState.filters;
  let rows = [...window.PortalState.data.leave];

  if (f.search) rows = rows.filter((r) => `${r.empCode} ${r.name}`.toLowerCase().includes(f.search));
  if (f.type) rows = rows.filter((r) => r.type === f.type);
  if (f.status) rows = rows.filter((r) => r.status === f.status);
  rows.sort((a, b) => window.PortalState.sortDesc ? String(b.created || b.date).localeCompare(String(a.created || a.date)) : String(a.created || a.date).localeCompare(String(b.created || b.date)));

  const pageSize = window.PortalConfig.pageSize;
  const start = (window.PortalState.page - 1) * pageSize;
  const pageRows = rows.slice(start, start + pageSize);

  const tbody = document.getElementById("tbody-leave");
  tbody.innerHTML = pageRows.length
    ? pageRows.map((r) => `<tr><td>${esc(r.empCode)}</td><td>${esc(r.name)}</td><td>${esc(r.type)}</td><td>${r.hasDoc ? "มีเอกสาร" : "ไม่มี"}</td><td>${esc(r.date)}</td><td>${esc(r.startTime || "-")}</td><td>${esc(r.endDate || r.date)}</td><td>${esc(r.endTime || "-")}</td><td>${esc(r.days || 0)} วัน</td><td>${statusBadge(r.status)}</td><td>${esc(r.created || r.date)}</td><td><button type="button" class="btn-sm" onclick="openDecisionModal('leave','${esc(r.id)}')">พิจารณา</button></td></tr>`).join("")
    : `<tr><td colspan="12">ยังไม่มีข้อมูลการลา (รอเชื่อมต่อ API)</td></tr>`;

  window.PortalRender.renderPagination(rows.length);
};
