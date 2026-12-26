// อนุมัติ OT และลืมบันทึกเวลา (เชื่อม Google Sheets ผ่าน Apps Script)
(() => {
  const API = {
    ot: "https://script.google.com/macros/s/AKfycbx7KgARiI-R9nIznIHAHwGiflBIy-NKhNGFH5glMomM-IZY564xYmJND_8nRLrLiORA/exec",
    time: "https://script.google.com/macros/s/AKfycbz5izENQNDBPgjoljK2T8gbXXWcTbxaJEYO5CHJvG_Nj03vppZtXZZTyZUM7GKQM0zw/exec"
  };
  const $ = (id) => document.getElementById(id);
  const { esc, statusBadge } = window.PortalUtils;
  const state = window.PortalState;
  // ระดับที่อนุมัติได้ของแต่ละแท็บ
  const ROLE = { time: "N1", ot: "N2" };
  const allowed = (kind) => window.PortalAuth.user?.role === ROLE[kind];
  const message = { ot: "กำลังโหลดข้อมูล...", time: "กำลังโหลดข้อมูล..." };
  const observedBoxes = { ot: null, time: null };

  // คำนวณจำนวนแถวต่อหน้าให้พอดีกับความสูงจริงของกล่องตารางในแต่ละ Tab
  const getPageSize = (scrollBox) => {
    const fallback = Math.max(1, Number(window.PortalConfig?.pageSize) || 10);
    if (window.AutoPaginator && typeof window.AutoPaginator.calcRowsPerPage === "function") {
      return window.AutoPaginator.calcRowsPerPage(scrollBox, fallback);
    }
    if (!scrollBox) return fallback;
    const table = scrollBox.querySelector("table");
    if (!table) return fallback;
    const headH = table.querySelector("thead")?.getBoundingClientRect().height || 40;
    const availH = scrollBox.clientHeight - headH - 6;
    if (availH <= 0) return 1;
    const rowH = table.querySelector("tbody tr")?.getBoundingClientRect().height || 44;
    return Math.max(1, Math.floor(availH / Math.max(24, rowH)));
  };

  const ensureScrollObserver = (kind, tbody) => {
    const scrollBox = tbody?.closest(".table-scroll-box, .table-wrap, .table-responsive") || tbody?.parentElement?.parentElement;
    if (!scrollBox || scrollBox === observedBoxes[kind]) return;
    observedBoxes[kind] = scrollBox;

    const rerender = () => {
      if (state.activeView === kind && state.data[kind]?.length) {
        if (kind === "ot") window.renderOtView();
        else window.renderTimeView();
      }
    };

    if (window.AutoPaginator && typeof window.AutoPaginator.observe === "function") {
      window.AutoPaginator.observe(scrollBox, rerender);
    } else if ("ResizeObserver" in window) {
      let timer = null;
      new ResizeObserver(() => {
        clearTimeout(timer);
        timer = setTimeout(rerender, 80);
      }).observe(scrollBox);
    }
  };

  const load = async (kind) => {
    try {
      const res = await fetch(`${API[kind]}?all=1`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error(data.message || "รูปแบบข้อมูลไม่ตรง");
      state.data[kind] = data.map((r) => ({
        id: r.requestId, empCode: r.empId, name: r.name, dept: r.department,
        date: r.date, created: r.created, type: r.type, reason: r.reason,
        start: r.start, end: r.end, hours: +((Number(r.totalMinutes) || 0) / 60).toFixed(2),
        time: [r.time, r.endTime].filter(Boolean).join(" - "),
        status: r.status || "pending", remark: r.remark, approver: r.approverName, approvedAt: r.approvedAt
      }));
      message[kind] = "";
    } catch (err) {
      console.error(err);
      message[kind] = `โหลดข้อมูลไม่สำเร็จ (${err.message})`;
    }
    window.PortalRender.renderAll();
  };

  const render = (kind, cols, cells) => {
    if (state.activeView !== kind) return;
    const f = state.filters;
    const rows = state.data[kind]
      .filter((r) =>
        (!f.search || `${r.empCode} ${r.name}`.toLowerCase().includes(f.search)) &&
        (kind !== "time" || !f.type || r.type === f.type) &&
        (!f.status || r.status === f.status) &&
        (!f.startDate || r.date >= f.startDate) &&
        (!f.endDate || r.date <= f.endDate))
      .sort((a, b) => (state.sortDesc ? -1 : 1) * `${a.created}`.localeCompare(`${b.created}`));

    const tbody = $(`tbody-${kind}`);
    ensureScrollObserver(kind, tbody);

    const scrollBox = tbody?.closest(".table-scroll-box, .table-wrap, .table-responsive") || tbody?.parentElement?.parentElement;
    const size = getPageSize(scrollBox);
    const totalPages = Math.max(1, Math.ceil(rows.length / size));
    state.page = Math.min(Math.max(1, Number(state.page) || 1), totalPages);

    const pageRows = rows.slice((state.page - 1) * size, state.page * size);
    tbody.innerHTML = pageRows.length
      ? pageRows.map((r) =>
          `<tr>${cells(r).map((v) => `<td>${esc(v || "-")}</td>`).join("")}<td>${statusBadge(r.status)}</td><td>${r.status !== "pending"
            ? `<small title="${esc(r.remark || "")}">ดำเนินการแล้ว${r.approver ? `<br>${esc(r.approver)}` : ""}</small>${r.status === "approved" ? ` <button type="button" class="btn-sm" data-print="${esc(r.id)}" title="พิมพ์ PDF" aria-label="พิมพ์ PDF"><i class="fas fa-print"></i></button>` : ""}`
            : allowed(kind)
              ? `<button type="button" class="btn-sm" data-decide="${esc(r.id)}">พิจารณา</button>`
              : `<small>รอ ${ROLE[kind]}</small>`}</td></tr>`).join("")
      : `<tr><td colspan="${cols}">${esc(message[kind] || "ไม่พบรายการ")}</td></tr>`;

    const pagerEl = $(`pagination-${kind}`) || $(`${kind}-pagination`);
    if (pagerEl && window.AutoPaginator && typeof window.AutoPaginator.renderControls === "function") {
      window.AutoPaginator.renderControls(pagerEl, {
        totalItems: rows.length,
        currentPage: state.page,
        rowsPerPage: size,
        onPageChange: (nextPage) => {
          state.page = nextPage;
          if (kind === "ot") window.renderOtView();
          else window.renderTimeView();
        }
      });
    } else {
      window.PortalRender.renderPagination(rows.length);
    }
  };

  window.renderOtView = () => render("ot", 10, (r) => [r.empCode, r.name, r.dept, r.date, r.start, r.end, r.hours, r.reason]);
  window.renderTimeView = () => render("time", 9, (r) => [r.empCode, r.name, r.dept, r.date, r.type, r.time, r.reason]);

  // ตัวเลือกประเภทของแท็บลืมบันทึกเวลา ดึงจากข้อมูลจริง
  const baseTypes = window.PortalRender.renderTypeOptions;
  window.PortalRender.renderTypeOptions = function () {
    if (state.activeView !== "time") return baseTypes.call(this);
    const select = $("filterType"), prev = state.filters.type;
    const types = [...new Set(state.data.time.map((r) => r.type).filter(Boolean))];
    select.innerHTML = `<option value="">ทั้งหมด</option>` + types.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join("");
    select.value = types.includes(prev) ? prev : "";
  };

  ["ot", "time"].forEach((kind) => $(`tbody-${kind}`).addEventListener("click", async (e) => {
    const print = e.target.closest("[data-print]");
    if (print) {
      const item = state.data[kind].find((x) => x.id === print.dataset.print);
      try {
        if (item?.status === "approved") await window.printRequest(kind, item);
      } catch (err) {
        alert(err.message);
      }
      return;
    }
    const btn = e.target.closest("[data-decide]");
    if (!btn) return;
    const r = state.data[kind].find((x) => x.id === btn.dataset.decide);
    if (!r || r.status !== "pending" || !allowed(kind)) return;
    window.openDecisionModal(kind, r.id);
    const detail = kind === "ot" ? `${r.start} - ${r.end} (${r.hours} ชม.)` : `${r.type} ${r.time}`;
    $("decisionSummary").insertAdjacentHTML("beforeend", `<div>${esc(detail)}</div><div>เหตุผล: ${esc(r.reason || "-")}</div>`);
  }));

  // บันทึกผลอนุมัติกลับลง Sheet
  const localDecision = window.applyDecision;
  window.applyDecision = async (status) => {
    const pending = state.pendingDecision;
    if (!pending || !API[pending.moduleName]) return localDecision(status);
    const approve = status === "approved";
    const remark = await window.askComment(approve, approve ? "อนุมัติคำขอ" : "ไม่อนุมัติคำขอ", pending.moduleName);
    if (remark === null) return;
    const buttons = [$("btnApproveItem"), $("btnRejectItem")];
    buttons.forEach((b) => (b.disabled = true));
    window.PortalUtils.setLoading(true, "กำลังบันทึก...");
    try {
      // ดึงข้อมูลล่าสุดก่อน เผื่อมีคนดำเนินการไปแล้ว
      await load(pending.moduleName);
      const current = state.data[pending.moduleName].find((x) => x.id === pending.id);
      if (!allowed(pending.moduleName)) throw new Error(`เฉพาะ ${ROLE[pending.moduleName]} เท่านั้นที่ดำเนินการได้`);
      if (message[pending.moduleName]) throw new Error(message[pending.moduleName]);
      if (current?.status !== "pending") {
        $("decisionModal").hidden = true;
        state.pendingDecision = null;
        throw new Error("รายการนี้ถูกดำเนินการไปแล้ว");
      }
      const res = await fetch(API[pending.moduleName], {
        method: "POST",
        body: JSON.stringify({
          action: "updateStatus", requestId: pending.id, status,
          approverName: $("adminName").textContent.trim(), remark
        })
      });
      const out = await res.json();
      if (out.status !== "success") throw new Error(out.message || "บันทึกไม่สำเร็จ");
      $("decisionModal").hidden = true;
      state.pendingDecision = null;
      await load(pending.moduleName);
    } catch (err) {
      alert(`บันทึกไม่สำเร็จ: ${err.message}`);
    } finally {
      buttons.forEach((b) => (b.disabled = false));
      window.PortalUtils.setLoading(false);
    }
  };

  const loadAll = () => { load("ot"); load("time"); };
  $("btnLoadData").addEventListener("click", loadAll);
  window.PortalAuth.ready.then(loadAll);
})();