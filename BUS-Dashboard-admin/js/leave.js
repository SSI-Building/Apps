// อนุมัติการลา (N1 -> N2 -> N3 / VIP) ใช้ชื่อและระดับจากล็อกอิน LINE
(() => {
  const API = "https://script.google.com/macros/s/AKfycbyRBD6tYLbk3LoGQNOVbSt3djBYypVDQwo0udwJLEIjtuKnGZVqv2wN6CmnrXjjBpYn/exec";
  const EXPORT_API = "https://script.google.com/macros/s/AKfycbw9FGCNCI2nkv1mHcANpFjYIniaTO_tdLYx5LGD9xuDcbw0pnc9wd7D0yUtROUCAYsW/exec";
  const UPLOAD_PAGE = "http://192.168.115.62/leave";
  const $ = (id) => document.getElementById(id);
  const { esc, statusBadge, setLoading } = window.PortalUtils;
  const state = window.PortalState;
  let message = "กำลังโหลดข้อมูล...", shown = [], lastScrollBox = null;

  const showDate = (v) => (v && !isNaN(new Date(v)) ? new Date(v).toLocaleDateString("en-GB") : v || "-");
  const typeName = (t) => ({ AL: "ลาพักร้อน (AL)", SL: "ลาป่วย (SL)", BL: "ลากิจ (BL)" }[String(t).slice(0, 2)] || t);
  const duration = (m) => {
    m = Number(m) || 0;
    return [[Math.floor(m / 480), "วัน"], [Math.floor((m % 480) / 60), "ชม."], [m % 60, "นาที"]].filter(([v]) => v).map((x) => x.join(" ")).join(" ") || "-";
  };
  const nextStep = (r) => {
    const s = String(r[10] || "").toLowerCase(), n = [r[25], r[26], r[27]].map((v) => String(v || ""));
    if (s === "rejected" || n.some((v) => v.includes("Rejected"))) return "REJECTED";
    if (s === "approved" || n.every(Boolean)) return "DONE";
    return !n[0] ? "N1" : !n[1] ? "N2" : "N3";
  };
  const approver = () => window.PortalAuth.user || { name: "", role: "" };
  const getJson = async (params) => {
    const res = await fetch(`${API}?${new URLSearchParams({ ...params, _t: Date.now() })}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  };

  // คำนวณจำนวนแถวต่อหน้าให้พอดีกับความสูงจริงของกล่องตารางใน Tab ใบลา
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

  const ensureScrollObserver = (tbody) => {
    const scrollBox = tbody?.closest(".table-scroll-box, .table-wrap, .table-responsive") || tbody?.parentElement?.parentElement;
    if (!scrollBox || scrollBox === lastScrollBox) return;
    lastScrollBox = scrollBox;

    if (window.AutoPaginator && typeof window.AutoPaginator.observe === "function") {
      window.AutoPaginator.observe(scrollBox, () => {
        if (state.activeView === "leave" && shown.length) window.renderLeaveView();
      });
    } else if ("ResizeObserver" in window) {
      let timer = null;
      new ResizeObserver(() => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          if (state.activeView === "leave" && shown.length) window.renderLeaveView();
        }, 80);
      }).observe(scrollBox);
    }
  };

  const load = async () => {
    const today = new Date(), from = new Date();
    from.setDate(today.getDate() - 40);
    setLoading(true);
    try {
      const out = await getJson({ action: "read", startDate: $("startDate").value || from.toLocaleDateString("sv-SE"), endDate: $("endDate").value || today.toLocaleDateString("sv-SE") });
      if (out.status !== "success" || !Array.isArray(out.data)) throw new Error(out.message || "รูปแบบข้อมูลไม่ตรง");
      state.data.leave = out.data.map((r) => ({ raw: r, id: String(r[19] || ""), empCode: String(r[0] || ""), name: String(r[1] || ""), type: String(r[4] || ""), date: r[5], created: r[11], status: String(r[10] || "pending").toLowerCase() }));
      message = "";
    } catch (err) {
      console.error(err);
      state.data.leave = [];
      message = `โหลดข้อมูลไม่สำเร็จ (${err.message})`;
    } finally {
      setLoading(false);
      window.PortalRender.renderAll();
    }
  };

  const actions = (x, dup) => {
    const r = x.raw, step = nextStep(r), me = approver();
    const pills = ["N1", "N2", "N3"].map((n, i) => {
      const stamp = String(r[25 + i] || "");
      const cls = stamp.includes("Rejected") ? "no" : stamp ? "done" : step === n ? "turn" : "";
      return `<span class="step ${cls}" title="${esc(stamp)}">${n}</span>`;
    }).join("");
    const btn = (act, label, css = "") => `<button type="button" class="btn-sm ${css}" data-act="${act}" data-id="${esc(x.id)}">${label}</button>`;
    let html = "";
    if (step.startsWith("N")) {
      if (me.name && (me.role === step || me.role === "VIP")) {
        html += btn("ok", `อนุมัติ ${step}`) + (me.role === "VIP" && step !== "N3" ? btn("vip", "VIP จบ") : "") + btn("no", "ไม่อนุมัติ", "danger");
      } else html += `<small>รอ ${step}</small>`;
    }
    html += btn("print", '<i class="fas fa-print" aria-label="พิมพ์"></i>');
    if (dup) html += `<small class="dup">ข้อมูลซ้ำ</small>` + btn("del", "ลบ", "danger");
    return `<div class="steps">${pills}</div><div class="row-actions">${html}</div>`;
  };

  window.renderLeaveView = () => {
    if (state.activeView !== "leave") return;
    const f = state.filters;
    shown = state.data.leave
      .filter((x) => (!f.search || `${x.empCode} ${x.name}`.toLowerCase().includes(f.search)) && (!f.type || x.type.startsWith(f.type)) && (!f.status || x.status === f.status))
      .sort((a, b) => (state.sortDesc ? -1 : 1) * ((new Date(a.created) - new Date(b.created)) || 0));

    const tbody = $("tbody-leave");
    ensureScrollObserver(tbody);

    const scrollBox = tbody?.closest(".table-scroll-box, .table-wrap, .table-responsive") || tbody?.parentElement?.parentElement;
    const size = getPageSize(scrollBox);
    const totalPages = Math.max(1, Math.ceil(shown.length / size));
    state.page = Math.min(Math.max(1, Number(state.page) || 1), totalPages);

    const key = (x) => `${x.empCode}|${x.type}|${showDate(x.date)}`;
    const seen = {};
    state.data.leave.forEach((x) => (seen[key(x)] = (seen[key(x)] || 0) + 1));

    const pageRows = shown.slice((state.page - 1) * size, state.page * size);
    tbody.innerHTML = pageRows.length
      ? pageRows.map((x) => {
          const r = x.raw, link = String(r[24] || "");
          const doc = r[14] === "มี" && link.startsWith("http") ? `<a href="${esc(link)}" target="_blank" rel="noopener">ดูเอกสาร</a>` : "ไม่มี";
          const cells = [esc(x.empCode), esc(x.name), esc(typeName(x.type)), doc, esc(showDate(r[5])), esc(r[6] || "-"), esc(showDate(r[7])), esc(r[8] || "-"), duration(r[9]), statusBadge(x.status), esc(showDate(r[11])), actions(x, seen[key(x)] > 1)];
          return `<tr>${cells.map((c) => `<td>${c}</td>`).join("")}</tr>`;
        }).join("")
      : `<tr><td colspan="12">${esc(message || "ไม่พบรายการ")}</td></tr>`;

    const pagerEl = $("pagination-leave") || $("leave-pagination");
    if (pagerEl && window.AutoPaginator && typeof window.AutoPaginator.renderControls === "function") {
      window.AutoPaginator.renderControls(pagerEl, {
        totalItems: shown.length,
        currentPage: state.page,
        rowsPerPage: size,
        onPageChange: (nextPage) => {
          state.page = nextPage;
          window.renderLeaveView();
        }
      });
    } else {
      window.PortalRender.renderPagination(shown.length);
    }
  };

  const askPassword = async () => {
    const { value } = await Swal.fire({ title: "ยืนยันรหัสผ่าน", input: "password", inputAttributes: { autocomplete: "new-password" }, showCancelButton: true, confirmButtonText: "ยืนยัน", cancelButtonText: "ยกเลิก" });
    if (!value) return false;
    const out = await getJson({ action: "verifyWebPassword", password: value });
    if (out.status !== "success") throw new Error(out.message || "รหัสผ่านไม่ถูกต้อง");
    return true;
  };

  const decide = async (x, act) => {
    const me = approver(), r = x.raw, vip = act === "vip", status = act === "no" ? "Rejected" : "Approved";
    const step = vip ? "N3" : nextStep(r);
    const comment = await window.askComment(status === "Approved", `${status === "Approved" ? "อนุมัติ" : "ไม่อนุมัติ"} (${step}) ${x.name}`);
    if (comment === null) return;
    setLoading(true, "กำลังบันทึก...");
    const out = await getJson({ action: "multiStepApprove", uuid: x.id, step, status, adminName: me.name, adminRole: me.role, vipApproveAll: vip, comment });
    setLoading(false);
    if (out.status !== "success") throw new Error(out.message || "บันทึกไม่สำเร็จ");
    await load();
  };

  const remove = async (x) => {
    const { isConfirmed } = await Swal.fire({ icon: "warning", title: "ลบรายการลา?", text: `${x.name} · ${typeName(x.type)} · ${showDate(x.date)}`, showCancelButton: true, confirmButtonText: "ลบ", cancelButtonText: "ยกเลิก" });
    if (!isConfirmed || !(await askPassword())) return;
    const out = await getJson({ action: "deleteLeaveRecord", uuid: x.id, adminName: approver().name || "Admin" });
    if (out.status !== "success") throw new Error(out.message || "ลบไม่สำเร็จ");
    await load();
  };

  $("tbody-leave").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-act]");
    const x = b && state.data.leave.find((i) => i.id === b.dataset.id);
    if (!x) return;
    b.disabled = true;
    try {
      if (b.dataset.act === "print") await window.printLeave(x.raw);
      else if (!x.id) throw new Error("รายการนี้ไม่มี UUID ในคอลัมน์ T");
      else if (b.dataset.act === "del") await remove(x);
      else await decide(x, b.dataset.act);
    } catch (err) {
      setLoading(false);
      Swal.fire({ icon: "error", title: "ไม่สำเร็จ", text: err.message });
    } finally {
      b.disabled = false;
    }
  });

  // ปุ่มโซ่: ส่งออก Excel แล้วเปิดหน้าอัปโหลด SSI
  $("btnSync").addEventListener("click", async () => {
    if (!shown.length) return Swal.fire({ icon: "warning", title: "ไม่มีข้อมูลให้ส่งออก" });
    const ok = await Swal.fire({ title: `ส่งออก ${shown.length} รายการ?`, text: "ตามตัวกรองปัจจุบัน", showCancelButton: true, confirmButtonText: "ดาวน์โหลด Excel", cancelButtonText: "ยกเลิก" });
    if (!ok.isConfirmed) return;
    setLoading(true, "กำลังสร้างไฟล์ Excel...");
    try {
      const res = await fetch(EXPORT_API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "exportHistory", data: shown.map((x) => x.raw) }) });
      const out = await res.json();
      if (out.error) throw new Error(out.error);
      const a = document.createElement("a");
      a.href = `data:${out.mimeType};base64,${out.data}`;
      a.download = "BUS-LeaveSystem.xlsx";
      a.click();
      setLoading(false);
      const next = await Swal.fire({ icon: "success", title: "ดาวน์โหลดแล้ว", confirmButtonText: "เปิดหน้าอัปโหลด", showCancelButton: true, cancelButtonText: "ปิด" });
      if (next.isConfirmed) window.open(UPLOAD_PAGE, "_blank");
    } catch (err) {
      setLoading(false);
      Swal.fire({ icon: "error", title: "ดาวน์โหลดไม่สำเร็จ", text: err.message });
    }
  });

  $("btnLoadData").addEventListener("click", load);
  $("btnResetFilter").addEventListener("click", () => setTimeout(load));
  window.PortalAuth.ready.then(load);
})();