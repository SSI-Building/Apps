// อนุมัติการลา (N1 -> N2 -> N3 / VIP) ใช้ชื่อและระดับจากล็อกอิน LINE
(() => {
  const API = "https://script.google.com/macros/s/AKfycbyRBD6tYLbk3LoGQNOVbSt3djBYypVDQwo0udwJLEIjtuKnGZVqv2wN6CmnrXjjBpYn/exec";
  const EXPORT_API = "https://script.google.com/macros/s/AKfycbw9FGCNCI2nkv1mHcANpFjYIniaTO_tdLYx5LGD9xuDcbw0pnc9wd7D0yUtROUCAYsW/exec";
  const UPLOAD_PAGE = "http://192.168.115.62/leave";
  const $ = (id) => document.getElementById(id);
  const { esc, statusBadge, setLoading } = window.PortalUtils;
  const state = window.PortalState;
  let message = "กำลังโหลดข้อมูล...", shown = [];

  // ===== หน้าตาแบบหน้าเดิม =====
  document.head.insertAdjacentHTML("beforeend", `<style>
  #view-leave thead th { background:#2c3e50; color:#fff; }
  #view-leave .del-col { display:none; }
  #view-leave table.del-mode .del-col { display:table-cell; }
  #view-leave .status-pill { border-radius:20px; color:#fff; font-weight:600; }
  #view-leave .status-approved { background:#27ae60; } #view-leave .status-rejected { background:#c0392b; } #view-leave .status-pending { background:#f39c12; color:#333; }
  .lv-step { display:inline-block; font-size:.72rem; font-weight:600; padding:1px 7px; margin:0 2px 4px; border-radius:6px; background:#edf2f7; color:#718096; border:1px solid #e2e8f0; }
  .lv-step.done { background:#d4edda; color:#155724; } .lv-step.turn { background:#fff3cd; color:#856404; } .lv-step.no { background:#f8d7da; color:#721c24; }
  #view-leave [data-act=ok] { background:#2ecc71; color:#fff; } #view-leave [data-act=no], #view-leave [data-act=del] { background:#e74c3c; color:#fff; }
  #view-leave [data-act=vip] { background:linear-gradient(45deg,#f12711,#f5af19); color:#fff; } #view-leave [data-act=print] { background:#555; color:#fff; }
  .lv-doc { display:inline-block; padding:4px 12px; border-radius:12px; font-size:.82rem; font-weight:600; border:1px solid #e2e8f0; color:#6c757d; text-decoration:none; }
  a.lv-doc { background:#e8f4fd; color:#1d8cf8; border-color:#b3d7ff; }
  .portal-shell:has(#view-ot.active, #view-time.active) #queueFilter { display:none; }
  </style>`);
  $("btnSortOrder").insertAdjacentHTML("beforebegin", `<select id="queueFilter" aria-label="คิวอนุมัติ"><option value="">📋 ทุกรายการ</option><option value="MY">⚡ รอฉันอนุมัติ</option><option value="N1">⏳ รอ N1</option><option value="N2">⏳ รอ N2</option><option value="N3">⏳ รอ N3</option></select>`);
  $("queueFilter").addEventListener("input", () => { state.page = 1; window.PortalRender.renderAll(); });
  const table = document.querySelector("#view-leave table");
  table.tHead.rows[0].lastElementChild.insertAdjacentHTML("beforeend", ` <button type="button" class="btn-sm" id="btnDelMode" title="โหมดลบรายการซ้ำ"><i class="fas fa-cog"></i></button>`);
  table.tHead.rows[0].insertAdjacentHTML("beforeend", `<th class="del-col">ลบรายการ</th>`);
  $("btnDelMode").addEventListener("click", () => { table.classList.toggle("del-mode"); window.PortalRender.renderAll(); });
  const inQueue = (x, q) => {
    const s = nextStep(x.raw), role = approver().role;
    return !q || (q === "MY" ? s.startsWith("N") && (role === "VIP" || role === s) : s === q);
  };

  const showDate = (v) => (v && !isNaN(new Date(v)) ? new Date(v).toLocaleDateString("en-GB") : v || "-");
  // แสดงรหัสเต็มตามที่บันทึกในชีต เช่น SL1, SL2, BL1, BL2
  const typeName = (t) => {
    const code = String(t).trim().toUpperCase();
    const name = { AL: "ลาพักร้อน", SL: "ลาป่วย", BL: "ลากิจ" }[code.slice(0, 2)];
    return name ? `${name} (${code})` : t;
  };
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

  let archive = ""; // "" = ปีปัจจุบัน (History) หรือชื่อชีต OldHistory-ปี
  const load = async () => {
    const source = archive;
    const today = new Date(), from = new Date();
    from.setDate(today.getDate() - 40);
    setLoading(true);
    try {
      // ข้อมูลย้อนหลังแสดงทั้งปี เว้นแต่เลือกช่วงวันที่เอง
      const range = source ? { sheet: source, startDate: $("startDate").value, endDate: $("endDate").value }
        : { startDate: $("startDate").value || from.toLocaleDateString("sv-SE"), endDate: $("endDate").value || today.toLocaleDateString("sv-SE") };
      const out = await getJson({ action: "read", ...range });
      if (out.status !== "success" || !Array.isArray(out.data)) throw new Error(out.message || "รูปแบบข้อมูลไม่ตรง");
      if (source !== archive) return; // เปลี่ยนปีระหว่างโหลด ทิ้งผลเก่า
      state.data.leave = out.data.map((r, i) => ({ raw: r, archived: !!source, id: String(r[19] || (source ? `old-${i}` : "")), empCode: String(r[0] || ""), name: String(r[1] || ""), type: String(r[4] || ""), date: r[5], created: r[11], status: String(r[10] || "pending").toLowerCase() }));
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

  const actions = (x) => {
    const r = x.raw, step = nextStep(r), me = approver();
    const pills = ["N1", "N2", "N3"].map((n, i) => {
      const stamp = String(r[25 + i] || "");
      const [cls, label] = stamp.includes("Rejected") ? ["no", `✕ ${n}`] : stamp ? ["done", `✓ ${n}`] : step === n ? ["turn", `รอ ${n}`] : ["", n];
      return `<span class="lv-step ${cls}" title="${esc(stamp)}">${label}</span>`;
    }).join("");
    const btn = (act, label) => `<button type="button" class="btn-sm" data-act="${act}" data-id="${esc(x.id)}">${label}</button>`;
    let html = step === "DONE" ? "<small>✔✔ อนุมัติครบ</small>" : step === "REJECTED" ? "<small>ไม่อนุมัติ</small>"
      : me.role === step || me.role === "VIP" ? btn("ok", `✓ อนุมัติ (${step})`) + (me.role === "VIP" && step !== "N3" ? btn("vip", "⚡ VIP จบ") : "") + btn("no", "✕")
      : `<small>⏳ รอคิว ${step}</small>`;
    html += btn("print", '<i class="fas fa-print" aria-label="พิมพ์"></i>');
    return `<div>${pills}</div><div class="row-actions">${html}</div>`;
  };

  // ตัวเลือกปี แสดงเมื่อสคริปต์ส่งรายชื่อชีตย้อนหลังมา
  const addYearPicker = async () => {
    try {
      const out = await getJson({ action: "read", list: 1 });
      if (!out.sheets?.length) return;
      document.head.insertAdjacentHTML("beforeend", `<style>
      #yearPick { border:1px solid var(--line); border-radius:10px; padding:8px 10px; background:#fff; font:inherit; }
      .portal-shell:not(:has(#view-leave.active)) #yearPick { display:none; }
      /* กว้างเท่าข้อความ และอยู่ชิดปุ่มตัวกรอง */
      @media (min-width:761px) {
        #filterToolbar .filter-bar #yearPick { flex:0 0 auto; width:auto; margin:0 0 0 auto; }
        .portal-shell:has(#view-leave.active) #filterToolbar #yearPick + #btnToggleFilter { margin-left:0; }
      }
      @media (max-width:760px) { #yearPick { flex:1 0 100%; } }
      </style>`);
      $("btnToggleFilter").insertAdjacentHTML("beforebegin", `<select id="yearPick" aria-label="เลือกปีข้อมูล"><option value="">ปีปัจจุบัน</option>${out.sheets.map((n) => `<option value="${esc(n)}">ปี ${esc(n.slice(-4))}</option>`).join("")}</select>`);
      $("yearPick").addEventListener("change", async (e) => {
        archive = e.target.value;
        ["startDate", "endDate"].forEach((id) => { $(id).value = ""; $(id).dispatchEvent(new Event("input", { bubbles: true })); });
        state.data.leave = [];
        await load();
        document.querySelector(`.q-tabs [data-q="${archive ? "" : "MY"}"]`)?.click();
      });
    } catch (err) {
      console.error(err);
    }
  };
  window.PortalAuth.ready.then(addYearPicker);

  window.renderLeaveView = () => {
    if (state.activeView !== "leave") return;
    const f = state.filters;
    shown = state.data.leave
      .filter((x) => (!f.search || `${x.empCode} ${x.name}`.toLowerCase().includes(f.search)) && (!f.type || x.type.startsWith(f.type)) && (!f.status || x.status === f.status) && inQueue(x, $("queueFilter").value))
      .sort((a, b) => (state.sortDesc ? -1 : 1) * ((new Date(a.created) - new Date(b.created)) || 0));
    const size = window.PortalConfig.pageSize;
    state.page = Math.min(state.page, Math.max(1, Math.ceil(shown.length / size)));
    const key = (x) => `${x.empCode}|${x.type}|${showDate(x.date)}`;
    const seen = {};
    state.data.leave.forEach((x) => (seen[key(x)] = (seen[key(x)] || 0) + 1));

    $("tbody-leave").innerHTML = shown.length
      ? shown.slice((state.page - 1) * size, state.page * size).map((x) => {
          const r = x.raw, link = String(r[24] || "");
          const doc = r[14] === "มี" && link.startsWith("http") ? `<a class="lv-doc" href="${esc(link)}" target="_blank" rel="noopener">📎 ดูรูปภาพ</a>` : `<span class="lv-doc">ไม่มี</span>`;
          const cells = [esc(x.empCode), esc(x.name), esc(typeName(x.type)), doc, esc(showDate(r[5])), esc(r[6] || "-"), esc(showDate(r[7])), esc(r[8] || "-"), duration(r[9]), statusBadge(x.status), esc(showDate(r[11])), x.archived ? `<button type="button" class="btn-sm" data-act="print" data-id="${esc(x.id)}" title="พิมพ์" aria-label="พิมพ์"><i class="fas fa-print"></i></button>` : actions(x)];
          const del = x.archived ? "<td></td>" : `<td class="del-col">${seen[key(x)] > 1 ? "<small>⚠ ข้อมูลซ้ำ</small> " : ""}<button type="button" class="btn-sm" data-act="del" data-id="${esc(x.id)}">ลบ</button></td>`;
          return `<tr data-id="${esc(x.id)}">${cells.map((c) => `<td>${c}</td>`).join("")}${del}</tr>`;
        }).join("")
      : `<tr><td colspan="13">${esc(message || "ไม่พบรายการ")}</td></tr>`;
    window.PortalRender.renderPagination(shown.length);
  };

  const decide = async (x, act) => {
    const me = approver(), r = x.raw, vip = act === "vip", status = act === "no" ? "Rejected" : "Approved";
    const step = vip ? "N3" : nextStep(r), label = status === "Approved" ? "อนุมัติ" : "ไม่อนุมัติ";
    let comment = "";
    if (step !== "N1" || vip || status === "Rejected") {
      comment = await window.askComment(status === "Approved", vip ? `👑 VIP อนุมัติจบ: ${x.name}` : `${label} (${step}) ${x.name}`);
      if (comment === null) return;
    } else if (!(await Swal.fire({ title: `ยืนยันการอนุมัติ N1`, text: x.name, showCancelButton: true, confirmButtonText: "ยืนยัน", cancelButtonText: "ยกเลิก" })).isConfirmed) return;
    setLoading(true, "กำลังบันทึก...");
    const out = await getJson({ action: "multiStepApprove", uuid: x.id, step, status, adminName: me.name, adminRole: me.role, vipApproveAll: vip, comment });
    setLoading(false);
    if (out.status !== "success") throw new Error(out.message || "บันทึกไม่สำเร็จ");
    // อัปเดตแถวทันทีโดยไม่ต้องโหลดใหม่
    const base = `${status} (${me.name})`, stamp = out.stamp || (comment ? `${base} | ${comment}` : base), col = { N1: 25, N2: 26, N3: 27 }[step];
    if (vip) { r[25] ||= base; r[26] ||= stamp; r[27] = stamp; }
    else r[col] = step === "N1" && status === "Approved" ? base : stamp;
    r[10] = status === "Rejected" ? "Rejected" : vip || step === "N3" ? "Approved" : "pending";
    x.status = r[10].toLowerCase();
    window.PortalRender.renderAll();
  };

  const remove = async (x) => {
    const { value } = await Swal.fire({ title: "🗑️ ยืนยันการลบรายการลา", text: `${x.name} (${x.empCode}) · ${typeName(x.type)} · ${showDate(x.date)}`, input: "password", inputPlaceholder: "รหัสผ่านเข้าหน้าเว็บ", inputAttributes: { autocomplete: "new-password" }, showCancelButton: true, confirmButtonText: "ยืนยันการลบ", cancelButtonText: "ยกเลิก", confirmButtonColor: "#ef4444", inputValidator: (v) => (v ? undefined : "กรุณากรอกรหัสผ่าน") });
    if (!value) return;
    const check = await getJson({ action: "verifyWebPassword", password: value });
    if (check.status !== "success") throw new Error(check.message || "รหัสผ่านไม่ถูกต้อง");
    const out = await getJson({ action: "deleteLeaveRecord", uuid: x.id, adminName: approver().name || "Admin" });
    if (out.status !== "success") throw new Error(out.message || "ลบไม่สำเร็จ");
    state.data.leave = state.data.leave.filter((i) => i !== x);
    window.PortalRender.renderAll();
  };

  $("tbody-leave").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-act]");
    const x = b && state.data.leave.find((i) => i.id === b.dataset.id);
    if (!x) return;
    b.disabled = true;
    try {
      if (b.dataset.act === "print") await window.printLeave(x.raw);
      else if (x.archived) return;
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
    const pages = window.PortalPager().map((rows) => rows.map((tr) => shown.find((x) => x.id === tr.dataset.id)?.raw).filter(Boolean));
    const boxes = () => [...document.querySelectorAll(".lv-page")];
    const { value: picked } = await Swal.fire({ title: "ส่งออกประวัติเป็น Excel", showCancelButton: true, confirmButtonText: "ดาวน์โหลด Excel", cancelButtonText: "ยกเลิก", confirmButtonColor: "#1D6F42",
      html: `<p>ทั้งหมด ${pages.length} หน้า · เลือกแล้ว <b id="lvCount">0</b> หน้า</p><div style="max-height:300px;overflow:auto;text-align:left"><label style="display:block;padding:8px"><input type="checkbox" id="lvAll"> <b>เลือก/ยกเลิกทั้งหมด</b></label>${pages.map((p, i) => `<label style="display:block;padding:8px"><input type="checkbox" class="lv-page" value="${i}"> ข้อมูลหน้า ${i + 1} (${p.length} รายการ)</label>`).join("")}</div>`,
      reverseButtons: true,
      didOpen: (popup) => popup.addEventListener("change", (e) => {
        if (e.target.id === "lvAll") boxes().forEach((b) => (b.checked = e.target.checked));
        const n = boxes().filter((b) => b.checked).length;
        $("lvCount").textContent = n;
        $("lvAll").checked = n === boxes().length;
        $("lvAll").indeterminate = n > 0 && n < boxes().length;
      }),
      preConfirm: () => {
        const list = boxes().filter((b) => b.checked).map((b) => Number(b.value));
        if (!list.length) Swal.showValidationMessage("กรุณาเลือกอย่างน้อย 1 หน้า");
        return list.length ? list : false;
      } });
    if (!picked) return;
    setLoading(true, `กำลังรวมข้อมูล ${picked.length} หน้า และสร้างไฟล์ Excel...`);
    try {
      const res = await fetch(EXPORT_API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "exportHistory", data: picked.flatMap((i) => pages[i]) }) });
      const out = await res.json().catch(() => { throw new Error("เซิร์ฟเวอร์ตอบสนองขัดข้อง ข้อมูลอาจใหญ่เกินไป กรุณาลดจำนวนหน้า"); });
      if (out.error) throw new Error(out.error);
      const a = document.createElement("a");
      a.href = `data:${out.mimeType};base64,${out.data}`;
      a.download = `BUS-LeaveSystem-${picked.length === pages.length ? "All" : `Pages-${picked.map((i) => i + 1).join("-")}`}.xlsx`;
      a.click();
      setLoading(true, "ดาวน์โหลดเสร็จสิ้น! กำลังเปิดหน้าอัปโหลด...");
      await new Promise((r) => setTimeout(r, 1500));
      setLoading(false);
      // ถ้าเบราว์เซอร์บล็อกหน้าต่างใหม่ ให้กดเปิดเอง
      if (!window.open(UPLOAD_PAGE, "_blank")) {
        const next = await Swal.fire({ icon: "success", title: "ดาวน์โหลดแล้ว", confirmButtonText: "เปิดหน้าอัปโหลด", showCancelButton: true, cancelButtonText: "ปิด" });
        if (next.isConfirmed) window.open(UPLOAD_PAGE, "_blank");
      }
    } catch (err) {
      setLoading(false);
      Swal.fire({ icon: "error", title: "ดาวน์โหลดไม่สำเร็จ", text: err.message });
    }
  });

  $("btnLoadData").addEventListener("click", load);
  $("btnResetFilter").addEventListener("click", () => { $("queueFilter").value = ""; setTimeout(load); });
  window.PortalAuth.ready.then(load);
})();
