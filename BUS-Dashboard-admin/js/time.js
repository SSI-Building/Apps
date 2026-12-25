// โมดูลลืมบันทึกเวลา
window.renderTimeView = function() {
  if (window.PortalState.activeView !== "time") return;
  const { esc, statusBadge } = window.PortalUtils;
  const f = window.PortalState.filters;
  let rows = [...window.PortalState.data.time];

  // ดึงสิทธิ์ผู้ใช้ปัจจุบัน (ปรับชื่อ property ให้ตรงกับระบบถ้าไม่ใช่ role/level)
  const currentUser = window.PortalState.currentUser || {};
  const userRole = String(currentUser.role || currentUser.level || "").trim().toUpperCase();
  const isN1 = userRole === "N1" || userRole.includes("N1");

  if (f.search) rows = rows.filter((r) => `${r.empCode} ${r.name}`.toLowerCase().includes(f.search));
  if (f.type) rows = rows.filter((r) => r.type === f.type);
  if (f.status) rows = rows.filter((r) => r.status === f.status);
  rows.sort((a, b) => window.PortalState.sortDesc ? String(b.date).localeCompare(String(a.date)) : String(a.date).localeCompare(String(b.date)));

  const pageSize = window.PortalConfig.pageSize;
  const start = (window.PortalState.page - 1) * pageSize;
  const pageRows = rows.slice(start, start + pageSize);

  const isFinal = (status) => {
    const s = String(status || "").trim().toUpperCase();
    return s === "อนุมัติแล้ว" || s === "ไม่อนุมัติ" || s === "APPROVED" || s === "REJECTED";
  };

  const tbody = document.getElementById("tbody-time");
  tbody.innerHTML = pageRows.length
    ? pageRows.map((r) => {
        let actionHtml = "";
        if (isFinal(r.status)) {
          actionHtml = `<button type="button" class="btn-sm" disabled style="opacity:0.55;cursor:not-allowed;">ดำเนินการแล้ว</button>`;
        } else if (!isN1) {
          actionHtml = `<span style="color:#94a3b8;font-size:12px;">เฉพาะ N1</span>`;
        } else {
          actionHtml = `<button type="button" class="btn-sm" onclick="openDecisionModal('time','${esc(r.id)}')">พิจารณา</button>`;
        }

        return `<tr>
          <td>${esc(r.empCode)}</td>
          <td>${esc(r.name)}</td>
          <td>${esc(r.dept || "-")}</td>
          <td>${esc(r.date)}</td>
          <td>${esc(r.type || "-")}</td>
          <td>${esc(r.time || "-")}</td>
          <td>${esc(r.reason || "-")}</td>
          <td>${statusBadge(r.status)}</td>
          <td>${actionHtml}</td>
        </tr>`;
      }).join("")
    : `<tr><td colspan="9">ยังไม่มีข้อมูลลืมบันทึกเวลา (รอเชื่อมต่อ API)</td></tr>`;

  window.PortalRender.renderPagination(rows.length);
};
