// ศูนย์กลางโครงสร้าง Template (พร้อมเชื่อม API ภายหลัง)
window.PortalConfig = {
  endpoints: {
    leaveApiUrl: "",
    otApiUrl: "",
    timeApiUrl: "",
    employeesApiUrl: ""
  },
  pageSize: 10,
  statusLabel: {
    pending: "รออนุมัติ",
    approved: "อนุมัติแล้ว",
    rejected: "ไม่อนุมัติ"
  },
  approverRoleByModule: {
    time: "N1",
    ot: "N2"
  }
};

window.PortalState = {
  activeView: "leave",
  sortDesc: true,
  page: 1,
  currentUser: null,
  filters: {
    startDate: "",
    endDate: "",
    search: "",
    type: "",
    status: ""
  },
  data: {
    leave: [],
    ot: [],
    time: [],
    employees: [
      { code: "S3309", name: "พนัดดา คำทะเนตร", dept: "BUS", position: "วิศวกรโยธา" }
    ]
  },
  pendingDecision: null
};

(function initPortalAuthHelpers() {
  const existing = window.PortalAuth || {};
  existing.getRole = existing.getRole || function () {
    const u = existing.user || window.PortalState.currentUser || window.CurrentUser || window.PortalUser || {};
    const raw = String(u.role || u.level || u.rank || "").toUpperCase();
    const match = raw.match(/\b(N\d+)\b/);
    return match ? match[1] : raw.trim();
  };
  existing.canApprove = existing.canApprove || function (moduleName) {
    const required = window.PortalConfig.approverRoleByModule[moduleName];
    if (!required) return true;
    return existing.getRole() === String(required).toUpperCase();
  };
  existing.isLockedStatus = existing.isLockedStatus || function (status) {
    const s = String(status || "pending").trim().toLowerCase();
    return s !== "pending" && s !== "รออนุมัติ";
  };
  if (!existing.ready) {
    existing.ready = Promise.resolve();
  }
  window.PortalAuth = existing;
})();

window.PortalUtils = {
  esc(v) {
    return String(v ?? "")
      .replace(/&/g, "&")
      .replace(/</g, "<")
      .replace(/>/g, ">")
      .replace(/"/g, """);
  },
  setLoading(show, text = "กำลังโหลดข้อมูล...") {
    const overlay = document.getElementById("loading-overlay");
    const label = overlay?.querySelector(".loading-text");
    if (label) label.textContent = text;
    if (overlay) {
      overlay.classList.toggle("visible", !!show);
      overlay.setAttribute("aria-hidden", String(!show));
    }
  },
  statusBadge(status) {
    const key = String(status || "pending").toLowerCase();
    const label = window.PortalConfig.statusLabel[key] || status || "รออนุมัติ";
    return `<span class="status-pill status-${window.PortalUtils.esc(key)}">${window.PortalUtils.esc(label)}</span>`;
  }
};

window.PortalRender = {
  renderAll() {
    this.updateCounts();
    this.renderTypeOptions();
    if (typeof window.renderLeaveView === "function") window.renderLeaveView();
    if (typeof window.renderOtView === "function") window.renderOtView();
    if (typeof window.renderTimeView === "function") window.renderTimeView();
    this.renderSummaryView();
    this.renderEmployeesView();
  },

  updateCounts() {
    const d = window.PortalState.data;
    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setText("count-leave", d.leave.filter((x) => x.status === "pending").length);
    setText("count-ot", d.ot.filter((x) => x.status === "pending").length);
    setText("count-time", d.time.filter((x) => x.status === "pending").length);
  },

  renderTypeOptions() {
    const select = document.getElementById("filterType");
    if (!select) return;
    const view = window.PortalState.activeView;
    const prev = select.value;
    const options = ['<option value="">ทั้งหมด</option>'];
    if (view === "leave") {
      options.push('<option value="AL">ลาพักร้อน (AL)</option>', '<option value="SL">ลาป่วย (SL)</option>', '<option value="BL">ลากิจ (BL)</option>');
    } else if (view === "time") {
      options.push('<option value="เข้างาน">เข้างาน</option>', '<option value="ออกงาน">ออกงาน</option>');
    }
    select.innerHTML = options.join("");
    select.value = [...select.options].some((o) => o.value === prev) ? prev : "";
  },

  renderSummaryView() {
    const { leave, ot, time, employees } = window.PortalState.data;
    const map = new Map();
    employees.forEach((e) => {
      map.set(e.code, { code: e.code, name: e.name, dept: e.dept, al: 0, sl: 0, bl: 0, otHours: 0, missed: 0 });
    });

    leave.forEach((r) => {
      const row = map.get(r.empCode) || { code: r.empCode, name: r.name, dept: r.dept || "-", al: 0, sl: 0, bl: 0, otHours: 0, missed: 0 };
      if (r.type === "AL") row.al += Number(r.days || 0);
      if (r.type === "SL") row.sl += Number(r.days || 0);
      if (r.type === "BL") row.bl += Number(r.days || 0);
      map.set(r.empCode, row);
    });
    ot.forEach((r) => {
      const row = map.get(r.empCode) || { code: r.empCode, name: r.name, dept: r.dept || "-", al: 0, sl: 0, bl: 0, otHours: 0, missed: 0 };
      row.otHours += Number(r.hours || 0);
      map.set(r.empCode, row);
    });
    time.forEach((r) => {
      const row = map.get(r.empCode) || { code: r.empCode, name: r.name, dept: r.dept || "-", al: 0, sl: 0, bl: 0, otHours: 0, missed: 0 };
      row.missed += 1;
      map.set(r.empCode, row);
    });

    const rows = [...map.values()];
    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setText("kpiEmployees", rows.length);
    setText("kpiLeaveHours", rows.reduce((s, x) => s + (x.al + x.sl + x.bl) * 8, 0));
    setText("kpiOtHours", rows.reduce((s, x) => s + x.otHours, 0).toFixed(1));
    setText("kpiMissedCount", rows.reduce((s, x) => s + x.missed, 0));

    const tbody = document.getElementById("tbody-summary");
    if (!tbody) return;
    const { esc } = window.PortalUtils;
    tbody.innerHTML = rows.length
      ? rows.map((r) => `<tr><td>${esc(r.code)}</td><td>${esc(r.name)}</td><td>${esc(r.dept)}</td><td>${r.al} วัน</td><td>${r.sl} วัน</td><td>${r.bl} วัน</td><td>${r.otHours.toFixed(1)}</td><td>${r.missed}</td></tr>`).join("")
      : `<tr><td colspan="8">ยังไม่มีข้อมูลพนักงาน</td></tr>`;
  },

  renderEmployeesView() {
    const tbody = document.getElementById("tbody-employees");
    if (!tbody) return;
    const { esc } = window.PortalUtils;
    const list = window.PortalState.data.employees;
    tbody.innerHTML = list.length
      ? list.map((e, idx) => `<tr><td>${esc(e.code)}</td><td>${esc(e.name)}</td><td>${esc(e.position || "-")}</td><td>${e.startDate ? new Date(e.startDate + "T00:00").toLocaleDateString("th-TH") : "-"}</td><td>${e.sl ?? "-"}</td><td>${e.bl ?? "-"}</td><td>${annualLeave(e.startDate)}</td><td><button type="button" class="btn-sm" data-delete-emp="${idx}"><i class="fas fa-trash"></i> ลบ</button></td></tr>`).join("")
      : `<tr><td colspan="8">ยังไม่มีรายชื่อพนักงาน</td></tr>`;
  },

  renderPagination(totalItems) {
    const wrap = document.getElementById("paginationBar");
    if (!wrap) return;
    const totalPages = Math.max(1, Math.ceil(totalItems / window.PortalConfig.pageSize));
    if (totalItems === 0) { wrap.innerHTML = ""; return; }
    let html = "";
    for (let i = 1; i <= totalPages; i++) {
      html += `<button type="button" class="page-btn ${i === window.PortalState.page ? "active" : ""}" data-page="${i}">${i}</button>`;
    }
    wrap.innerHTML = html;
  }
};

function annualLeave(startDate) {
  if (!startDate) return "-";
  const due = new Date(startDate + "T00:00");
  due.setFullYear(due.getFullYear() + 1);
  return due <= new Date() ? 6 : 0;
}

window.openDecisionModal = function (moduleName, id) {
  const item = (window.PortalState.data[moduleName] || []).find((x) => x.id === id);
  if (!item) return;

  const locked = window.PortalAuth.isLockedStatus(item.status);
  const allowed = window.PortalAuth.canApprove(moduleName);
  const canAct = !locked && allowed;

  window.PortalState.pendingDecision = canAct ? { moduleName, id } : null;
  document.getElementById("decisionModalTitle").textContent = `พิจารณารายการ (${item.id})`;
  document.getElementById("decisionSummary").innerHTML =
    `<div><strong>${window.PortalUtils.esc(item.name)}</strong> (${window.PortalUtils.esc(item.empCode)})</div>` +
    `<div>วันที่: ${window.PortalUtils.esc(item.date || "-")}</div>` +
    (locked ? `<div class="text-muted">รายการนี้ดำเนินการแล้ว ไม่สามารถแก้ไขสถานะได้</div>` : "") +
    (!allowed ? `<div class="text-muted">เฉพาะระดับ ${window.PortalConfig.approverRoleByModule[moduleName]} เท่านั้นที่มีสิทธิ์อนุมัติ</div>` : "");

  const remarkEl = document.getElementById("decisionRemark");
  remarkEl.value = item.remark || "";
  remarkEl.disabled = !canAct;

  const approveBtn = document.getElementById("btnApproveItem");
  const rejectBtn = document.getElementById("btnRejectItem");
  approveBtn.disabled = !canAct;
  rejectBtn.disabled = !canAct;
  approveBtn.hidden = !canAct;
  rejectBtn.hidden = !canAct;

  document.getElementById("decisionModal").hidden = false;
};

window.applyDecision = function (nextStatus) {
  const pending = window.PortalState.pendingDecision;
  if (!pending) return;

  const { moduleName, id } = pending;
  if (!window.PortalAuth.canApprove(moduleName)) return;

  const item = (window.PortalState.data[moduleName] || []).find((x) => x.id === id);
  if (!item || window.PortalAuth.isLockedStatus(item.status)) return;

  item.status = nextStatus;
  item.remark = document.getElementById("decisionRemark").value.trim();

  document.getElementById("decisionModal").hidden = true;
  window.PortalState.pendingDecision = null;
  window.PortalRender.renderAll();
};

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".nav-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const view = tab.dataset.view;
      window.PortalState.activeView = view;
      window.PortalState.page = 1;
      document.querySelectorAll(".nav-tab").forEach((t) => t.classList.toggle("active", t === tab));
      document.querySelectorAll(".view-panel").forEach((p) => {
        const active = p.dataset.view === view;
        p.classList.toggle("active", active);
        p.hidden = !active;
      });
      const showFilter = ["leave", "ot", "time"].includes(view);
      const filterToolbar = document.getElementById("filterToolbar");
      const paginationBar = document.getElementById("paginationBar");
      if (filterToolbar) filterToolbar.hidden = !showFilter;
      if (paginationBar) paginationBar.hidden = !showFilter;
      window.PortalRender.renderAll();
    });
  });

  document.getElementById("btnResetFilter")?.addEventListener("click", () => {
    ["searchName", "filterType", "filterStatus"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });
    window.PortalState.filters = { startDate: "", endDate: "", search: "", type: "", status: "" };
    window.PortalState.page = 1;
    window.PortalRender.renderAll();
  });

  document.getElementById("btnSortOrder")?.addEventListener("click", () => {
    window.PortalState.sortDesc = !window.PortalState.sortDesc;
    const badge = document.querySelector("#btnSortOrder .badge-soft");
    if (badge) badge.textContent = window.PortalState.sortDesc ? "ล่าสุดก่อน" : "เก่าสุดก่อน";
    window.PortalRender.renderAll();
  });

  ["searchName", "filterType", "filterStatus", "startDate", "endDate"].forEach((id) => {
    document.getElementById(id)?.addEventListener("input", () => {
      const f = window.PortalState.filters;
      f.startDate = document.getElementById("startDate")?.value || "";
      f.endDate = document.getElementById("endDate")?.value || "";
      f.search = (document.getElementById("searchName")?.value || "").trim().toLowerCase();
      f.type = document.getElementById("filterType")?.value || "";
      f.status = document.getElementById("filterStatus")?.value || "";
      window.PortalState.page = 1;
      window.PortalRender.renderAll();
    });
  });

  document.getElementById("paginationBar")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-page]");
    if (!btn) return;
    window.PortalState.page = Number(btn.dataset.page);
    window.PortalRender.renderAll();
  });

  document.getElementById("closeDecisionModal")?.addEventListener("click", () => {
    window.PortalState.pendingDecision = null;
    document.getElementById("decisionModal").hidden = true;
  });
  document.getElementById("btnApproveItem")?.addEventListener("click", () => window.applyDecision("approved"));
  document.getElementById("btnRejectItem")?.addEventListener("click", () => window.applyDecision("rejected"));

  document.getElementById("btnLoadData")?.addEventListener("click", () => window.PortalRender.renderAll());
  window.PortalRender.renderAll();
});
