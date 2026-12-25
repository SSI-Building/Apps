// อนุมัติ OT และลืมบันทึกเวลา (เชื่อม Google Sheets ผ่าน Apps Script)
(() => {
  const API = {
    ot: "https://script.google.com/macros/s/AKfycbx7KgARiI-R9nIznIHAHwGiflBIy-NKhNGFH5glMomM-IZY564xYmJND_8nRLrLiORA/exec",
    time: "https://script.google.com/macros/s/AKfycbz5izENQNDBPgjoljK2T8gbXXWcTbxaJEYO5CHJvG_Nj03vppZtXZZTyZUM7GKQM0zw/exec"
  };
  const REQUIRED_ROLE = {
    time: "N1", // ลืมบันทึกเวลา -> N1 เท่านั้น
    ot: "N2"    // อนุมัติ OT -> N2 เท่านั้น
  };

  const $ = (id) => document.getElementById(id);
  const { esc, statusBadge } = window.PortalUtils;
  const state = window.PortalState;
  const message = { ot: "กำลังโหลดข้อมูล...", time: "กำลังโหลดข้อมูล..." };

  // อ่านระดับผู้ใช้ปัจจุบันจากหน้าเว็บ/Auth (รองรับทั้ง object และข้อความมุมขวาบน เช่น "ระดับ N1")
  const getUserRole = () => {
    const authUser = window.PortalAuth?.user || state.currentUser || {};
    const fromAuth = authUser.role || authUser.level || authUser.rank || "";
    const fromDom = $("adminRole")?.textContent || document.querySelector(".user-role, .admin-role")?.textContent || "";
    const raw = String(fromAuth || fromDom).toUpperCase();
    const match = raw.match(/\b(N\d+)\b/);
    return match ? match[1] : raw.trim();
  };

  const canApprove = (kind) => {
    const need = REQUIRED_ROLE[kind];
    if (!need) return true;
    return getUserRole() === need;
  };

  const isLocked = (status) => {
    const s = String(status || "pending").trim().toLowerCase();
    return s !== "pending" && s !== "รออนุมัติ";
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
        status: r.status || "pending", remark: r.remark
      }));
      message[kind] = "";
    } catch (err) {
      console.error(err);
      message[kind] = `โหลดข้อมูลไม่สำเร็จ (${err.message})`;
    }
    window.PortalRender.renderAll();
  };

  const renderActionCell = (kind, r) => {
    if (isLocked(r.status)) {
      return `<button type="button" class="btn-sm" disabled style="opacity:0.55;cursor:not-allowed;">ดำเนินการแล้ว</button>`;
    }
    if (!canApprove(kind)) {
      return `<span style="color:#94a3b8;font-size:12px;">เฉพาะ ${REQUIRED_ROLE[kind]}</span>`;
    }
    return `<button type="button" class="btn-sm" data-decide="${esc(r.id)}">พิจารณา</button>`;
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
    const size = window.PortalConfig.pageSize;
    state.page = Math.min(state.page, Math.max(1, Math.ceil(rows.length / size)));

    $(`tbody-${kind}`).innerHTML = rows.length
      ? rows.slice((state.page - 1) * size, state.page * size).map((r) =>
          `<tr>${cells(r).map((v) => `<td>${esc(v || "-")}</td>`).join("")}<td>${statusBadge(r.status)}</td><td>${renderActionCell(kind, r)}</td></tr>`).join("")
      : `<tr><td colspan="${cols}">${esc(message[kind] || "ไม่พบรายการ")}</td></tr>`;
    window.PortalRender.renderPagination(rows.length);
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

  ["ot", "time"].forEach((kind) => $(`tbody-${kind}`).addEventListener("click", (e) => {
    const btn = e.target.closest("[data-decide]");
    if (!btn) return;
    const r = state.data[kind].find((x) => x.id === btn.dataset.decide);
    if (!r || isLocked(r.status) || !canApprove(kind)) return;

    window.openDecisionModal(kind, r.id);
    const detail = kind === "ot" ? `${r.start} - ${r.end} (${r.hours} ชม.)` : `${r.type} ${r.time}`;
    $("decisionSummary").insertAdjacentHTML("beforeend", `<div>${esc(detail)}</div><div>เหตุผล: ${esc(r.reason || "-")}</div>`);
  }));

  // บันทึกผลอนุมัติกลับลง Sheet
  const localDecision = window.applyDecision;
  window.applyDecision = async (status) => {
    const pending = state.pendingDecision;
    if (!pending || !API[pending.moduleName]) return localDecision(status);

    const item = (state.data[pending.moduleName] || []).find((x) => x.id === pending.id);
    if (!item || isLocked(item.status)) {
      alert("รายการนี้ดำเนินการไปแล้ว ไม่สามารถแก้ไขสถานะได้");
      return;
    }
    if (!canApprove(pending.moduleName)) {
      alert(`เฉพาะระดับ ${REQUIRED_ROLE[pending.moduleName]} เท่านั้นที่มีสิทธิ์อนุมัติ`);
      return;
    }

    const buttons = [$("btnApproveItem"), $("btnRejectItem")];
    buttons.forEach((b) => (b.disabled = true));
    window.PortalUtils.setLoading(true, "กำลังบันทึก...");
    try {
      const res = await fetch(API[pending.moduleName], {
        method: "POST",
        body: JSON.stringify({
          action: "updateStatus", requestId: pending.id, status,
          approverName: $("adminName").textContent.trim(), remark: $("decisionRemark").value.trim()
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
