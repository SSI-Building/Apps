// โมดูลลืมบันทึกเวลา (รอต่อ API จริง)
window.renderTimeView = function() {
  if (window.PortalState.activeView !== "time") return;
  const { esc, statusBadge } = window.PortalUtils;
  const f = window.PortalState.filters;
  let rows = [...window.PortalState.data.time];

  if (f.search) rows = rows.filter((r) => `${r.empCode} ${r.name}`.toLowerCase().includes(f.search));
  if (f.type) rows = rows.filter((r) => r.type === f.type);
  if (f.status) rows = rows.filter((r) => r.status === f.status);
  rows.sort((a, b) => window.PortalState.sortDesc ? String(b.date).localeCompare(String(a.date)) : String(a.date).localeCompare(String(b.date)));

  const pageSize = window.PortalConfig.pageSize;
  const start = (window.PortalState.page - 1) * pageSize;
  const pageRows = rows.slice(start, start + pageSize);

  const tbody = document.getElementById("tbody-time");
  tbody.innerHTML = pageRows.length
    ? pageRows.map((r) => `<tr><td>${esc(r.empCode)}</td><td>${esc(r.name)}</td><td>${esc(r.dept || "-")}</td><td>${esc(r.date)}</td><td>${esc(r.type || "-")}</td><td>${esc(r.time || "-")}</td><td>${esc(r.reason || "-")}</td><td>${statusBadge(r.status)}</td><td><button type="button" class="btn-sm" onclick="openDecisionModal('time','${esc(r.id)}')">พิจารณา</button></td></tr>`).join("")
    : `<tr><td colspan="9">ยังไม่มีข้อมูลลืมบันทึกเวลา (รอเชื่อมต่อ API)</td></tr>`;

  window.PortalRender.renderPagination(rows.length);
};
