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
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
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
    const wrap = document.getElementById("paginationBar");
    const totalPages = Math.max(1, Math.ceil(totalItems / window.PortalConfig.pageSize));
    if (totalItems === 0) { wrap.innerHTML = ""; return; }
    let html = "";
    for (let i = 1; i <= totalPages; i++) {
      html += `<button type="button" class="page-btn ${i === window.PortalState.page ? "active" : ""}" data-page="${i}">${i}</button>`;
    }
    wrap.innerHTML = html;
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
    window.PortalState.page = 1;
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
      window.PortalState.page = 1;
      window.PortalRender.renderAll();
    });
  });

  document.getElementById("paginationBar").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-page]");
    if (!btn) return;
    window.PortalState.page = Number(btn.dataset.page);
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

window.AutoPaginator = {
  /**
   * คำนวณจำนวนแถวต่อหน้าที่พอดีกับพื้นที่ว่างจริงของตารางใน Tab ปัจจุบัน
   */
  calcRowsPerPage(scrollBoxEl, fallback = 10) {
    if (!scrollBoxEl) return fallback;
    const table = scrollBoxEl.querySelector('table');
    if (!table) return fallback;

    const boxH = scrollBoxEl.clientHeight;
    const thead = table.querySelector('thead');
    const headH = thead ? thead.getBoundingClientRect().height : 40;
    const availH = boxH - headH - 6;
    if (availH <= 0) return 1;

    const firstRow = table.querySelector('tbody tr');
    let rowH = firstRow ? firstRow.getBoundingClientRect().height : 0;
    if (!rowH || rowH < 24) rowH = 44; // ค่าประมาณเริ่มต้น

    return Math.max(1, Math.floor(availH / rowH));
  },

  /**
   * วาดปุ่มเปลี่ยนหน้ามาตรฐานเดียวกันทุก Tab
   */
  renderControls(containerEl, { totalItems, currentPage, rowsPerPage, onPageChange }) {
    if (!containerEl) return;
    const totalPages = Math.max(1, Math.ceil(totalItems / rowsPerPage));
    const safePage = Math.min(Math.max(1, currentPage), totalPages);
    const start = totalItems === 0 ? 0 : (safePage - 1) * rowsPerPage + 1;
    const end = Math.min(safePage * rowsPerPage, totalItems);

    containerEl.className = 'pagination-bar';
    containerEl.innerHTML = '';

    const info = document.createElement('div');
    info.className = 'page-info';
    info.textContent = `แสดง ${start}–${end} จาก ${totalItems} รายการ (หน้า ${safePage}/${totalPages})`;
    containerEl.appendChild(info);

    const btnWrap = document.createElement('div');
    btnWrap.className = 'page-buttons';

    const makeBtn = (label, targetPage, disabled = false, active = false) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      btn.disabled = disabled;
      if (active) btn.classList.add('active');
      btn.addEventListener('click', () => onPageChange(targetPage));
      return btn;
    };

    btnWrap.appendChild(makeBtn('‹ ก่อนหน้า', safePage - 1, safePage <= 1));

    const maxVisible = 5;
    let from = Math.max(1, safePage - 2);
    let to = Math.min(totalPages, from + maxVisible - 1);
    if (to - from < maxVisible - 1) from = Math.max(1, to - maxVisible + 1);

    for (let p = from; p <= to; p++) {
      btnWrap.appendChild(makeBtn(String(p), p, false, p === safePage));
    }

    btnWrap.appendChild(makeBtn('ถัดไป ›', safePage + 1, safePage >= totalPages));
    containerEl.appendChild(btnWrap);
  },

  /**
   * ผูก ResizeObserver เพื่อให้ทุก Tab ปรับจำนวนแถวอัตโนมัติเมื่อย่อ/ขยายจอหรือสลับ Tab
   */
  observe(scrollBoxEl, onResize) {
    if (!scrollBoxEl || !('ResizeObserver' in window)) return;
    let timer = null;
    const ro = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(onResize, 80);
    });
    ro.observe(scrollBoxEl);
  }
};
