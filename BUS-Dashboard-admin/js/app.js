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
  }
};

window.PortalState = {
  activeView: "leave",
  sortDesc: true,
  page: 1,
  pages: { leave: 1, ot: 1, time: 1, summary: 1, employees: 1 },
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

window.AutoPaginator = {
  calcRowsPerPage(scrollBoxEl, fallback = 10) {
    if (!scrollBoxEl) return fallback;
    const table = scrollBoxEl.querySelector("table");
    if (!table) return fallback;

    const headH = table.querySelector("thead")?.getBoundingClientRect().height || 40;
    const availH = scrollBoxEl.clientHeight - headH - 6;
    if (availH <= 0) return 1;

    const rowH = table.querySelector("tbody tr")?.getBoundingClientRect().height || 44;
    return Math.max(1, Math.floor(availH / Math.max(24, rowH)));
  },

  renderControls(containerEl, { totalItems, currentPage, rowsPerPage, onPageChange }) {
    if (!containerEl) return;
    const size = Math.max(1, Number(rowsPerPage) || 10);
    const totalPages = Math.max(1, Math.ceil(totalItems / size));
    const page = Math.min(Math.max(1, Number(currentPage) || 1), totalPages);

    containerEl.className = "pagination-bar";
    containerEl.innerHTML = "";
    if (!totalItems) return;

    const fromIdx = (page - 1) * size + 1;
    const toIdx = Math.min(page * size, totalItems);

    const info = document.createElement("div");
    info.className = "page-info";
    info.textContent = `แสดง ${fromIdx}–${toIdx} จาก ${totalItems} รายการ (หน้า ${page}/${totalPages})`;

    const btns = document.createElement("div");
    btns.className = "page-buttons";

    const addBtn = (label, target, disabled, active) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.disabled = disabled;
      if (active) b.classList.add("active");
      b.addEventListener("click", () => onPageChange(target));
      btns.appendChild(b);
    };

    addBtn("‹ ก่อนหน้า", page - 1, page <= 1, false);
    const start = Math.max(1, Math.min(page - 2, totalPages - 4));
    const end = Math.min(totalPages, start + 4);
    for (let p = start; p <= end; p++) addBtn(String(p), p, false, p === page);
    addBtn("ถัดไป ›", page + 1, page >= totalPages, false);

    containerEl.append(info, btns);
  },

  observe(scrollBoxEl, onResize) {
    if (!scrollBoxEl || !("ResizeObserver" in window)) return;
    let timer = null;
    const ro = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(onResize, 80);
    });
    ro.observe(scrollBoxEl);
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
    document.getElementById("count-leave").textContent = d.leave.filter((x) => x.status === "pending").length;
    document.getElementById("count-ot").textContent = d.ot.filter((x) => x.status === "pending").length;
    document.getElementById("count-time").textContent = d.time.filter((x) => x.status === "pending").length;
  },

  renderTypeOptions() {
    const select = document.getElementById("filterType");
    const view = window.PortalState.activeView;
    const prev = select.value;
    let options = ['<option value="">ทั้งหมด</option>'];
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
    document.getElementById("kpiEmployees").textContent = rows.length;
    document.getElementById("kpiLeaveHours").textContent = rows.reduce((s, x) => s + (x.al + x.sl + x.bl) * 8, 0);
    document.getElementById("kpiOtHours").textContent = rows.reduce((s, x) => s + x.otHours, 0).toFixed(1);
    document.getElementById("kpiMissedCount").textContent = rows.reduce((s, x) => s + x.missed, 0);

    const tbody = document.getElementById("tbody-summary");
    const { esc } = window.PortalUtils;
    tbody.innerHTML = rows.length
      ? rows.map((r) => `<tr><td>${esc(r.code)}</td><td>${esc(r.name)}</td><td>${esc(r.dept)}</td><td>${r.al} วัน</td><td>${r.sl} วัน</td><td>${r.bl} วัน</td><td>${r.otHours.toFixed(1)}</td><td>${r.missed}</td></tr>`).join("")
      : `<tr><td colspan="8">ยังไม่มีข้อมูลพนักงาน</td></tr>`;
  },

  renderEmployeesView() {
    const tbody = document.getElementById("tbody-employees");
    const { esc } = window.PortalUtils;
    const list = window.PortalState.data.employees;
    tbody.innerHTML = list.length
      ? list.map((e, idx) => `<tr><td>${esc(e.code)}</td><td>${esc(e.name)}</td><td>${esc(e.position || "-")}</td><td>${e.startDate ? new Date(e.startDate + "T00:00").toLocaleDateString("th-TH") : "-"}</td><td>${e.sl ?? "-"}</td><td>${e.bl ?? "-"}</td><td>${annualLeave(e.startDate)}</td><td><button type="button" class="btn-sm" data-delete-emp="${idx}"><i class="fas fa-trash"></i> ลบ</button></td></tr>`).join("")
      : `<tr><td colspan="8">ยังไม่มีรายชื่อพนักงาน</td></tr>`;
  },

  renderPagination(totalItems) {
    const view = window.PortalState.activeView;
    const wrap =
      document.getElementById(`pagination-${view}`) ||
      document.getElementById(`${view}-pagination`) ||
      document.getElementById("paginationBar");
    if (!wrap) return;

    const scrollBox = document
      .getElementById(`tbody-${view}`)
      ?.closest(".table-scroll-box, .table-wrap, .table-responsive");
    const fallback = Math.max(1, Number(window.PortalConfig.pageSize) || 10);
    const rowsPerPage = window.AutoPaginator.calcRowsPerPage(scrollBox, fallback);
    const currentPage = window.PortalState.pages?.[view] ?? window.PortalState.page;

    window.AutoPaginator.renderControls(wrap, {
      totalItems,
      currentPage,
      rowsPerPage,
      onPageChange: (nextPage) => {
        window.PortalState.pages[view] = nextPage;
        window.PortalState.page = nextPage;
        window.PortalRender.renderAll();
      }
    });
  }
};

// พักร้อน 6 วัน เมื่ออายุงานครบ 1 ปี
function annualLeave(startDate) {
  if (!startDate) return "-";
  const due = new Date(startDate + "T00:00");
  due.setFullYear(due.getFullYear() + 1);
  return due <= new Date() ? 6 : 0;
}

window.openDecisionModal = function(moduleName, id) {
  const item = (window.PortalState.data[moduleName] || []).find((x) => x.id === id);
  if (!item) return;
  window.PortalState.pendingDecision = { moduleName, id };
  document.getElementById("decisionModalTitle").textContent = `พิจารณารายการ (${item.id})`;
  document.getElementById("decisionSummary").innerHTML = `<div><strong>${window.PortalUtils.esc(item.name)}</strong> (${window.PortalUtils.esc(item.empCode)})</div><div>วันที่: ${window.PortalUtils.esc(item.date || "-")}</div>`;
  document.getElementById("decisionRemark").value = item.remark || "";
  document.getElementById("decisionModal").hidden = false;
};

function applyDecision(nextStatus) {
  const pending = window.PortalState.pendingDecision;
  if (!pending) return;
  const item = (window.PortalState.data[pending.moduleName] || []).find((x) => x.id === pending.id);
  if (item) {
    item.status = nextStatus;
    item.remark = document.getElementById("decisionRemark").value.trim();
  }
  document.getElementById("decisionModal").hidden = true;
  window.PortalState.pendingDecision = null;
  window.PortalRender.renderAll();
}

document.addEventListener("DOMContentLoaded", () => {
  const resetAllPages = () => {
    window.PortalState.page = 1;
    Object.keys(window.PortalState.pages).forEach((k) => { window.PortalState.pages[k] = 1; });
  };

  document.querySelectorAll(".nav-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const view = tab.dataset.view;
      window.PortalState.activeView = view;
      window.PortalState.page = window.PortalState.pages[view] || 1;
      document.querySelectorAll(".nav-tab").forEach((t) => t.classList.toggle("active", t === tab));
      document.querySelectorAll(".view-panel").forEach((p) => {
        const active = p.dataset.view === view;
        p.classList.toggle("active", active);
        p.hidden = !active;
      });
      const showFilter = ["leave", "ot", "time"].includes(view);
      document.getElementById("filterToolbar").hidden = !showFilter;
      document.getElementById("paginationBar").hidden = !showFilter;
      window.PortalRender.renderAll();
    });
  });

  document.getElementById("btnResetFilter").addEventListener("click", () => {
    document.getElementById("searchName").value = "";
    document.getElementById("filterType").value = "";
    document.getElementById("filterStatus").value = "";
    window.PortalState.filters = { startDate: "", endDate: "", search: "", type: "", status: "" };
    resetAllPages();
    window.PortalRender.renderAll();
  });

  document.getElementById("btnSortOrder").addEventListener("click", () => {
    window.PortalState.sortDesc = !window.PortalState.sortDesc;
    document.querySelector("#btnSortOrder .badge-soft").textContent = window.PortalState.sortDesc ? "ล่าสุดก่อน" : "เก่าสุดก่อน";
    window.PortalRender.renderAll();
  });

  ["searchName", "filterType", "filterStatus", "startDate", "endDate"].forEach((id) => {
    document.getElementById(id).addEventListener("input", () => {
      const f = window.PortalState.filters;
      f.startDate = document.getElementById("startDate").value;
      f.endDate = document.getElementById("endDate").value;
      f.search = document.getElementById("searchName").value.trim().toLowerCase();
      f.type = document.getElementById("filterType").value;
      f.status = document.getElementById("filterStatus").value;
      resetAllPages();
      window.PortalRender.renderAll();
    });
  });

  document.getElementById("paginationBar").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-page]");
    if (!btn) return;
    const page = Number(btn.dataset.page);
    const view = window.PortalState.activeView;
    window.PortalState.page = page;
    window.PortalState.pages[view] = page;
    window.PortalRender.renderAll();
  });

  document.getElementById("closeDecisionModal").addEventListener("click", () => {
    document.getElementById("decisionModal").hidden = true;
  });
  document.getElementById("btnApproveItem").addEventListener("click", () => applyDecision("approved"));
  document.getElementById("btnRejectItem").addEventListener("click", () => applyDecision("rejected"));

  document.getElementById("btnLoadData").addEventListener("click", () => window.PortalRender.renderAll());
  window.PortalRender.renderAll();
});
