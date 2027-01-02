// แถบกรองแท็บอนุมัติการลา + สีผู้ช่วย AI แบบหน้าเดิม (โหลดต่อจาก ai-chat.js)
(() => {
  const $ = (id) => document.getElementById(id);
  const q = $("queueFilter");
  document.head.insertAdjacentHTML("beforeend", `<style>
  #filterToolbar .filter-bar { display:flex; flex-wrap:wrap; gap:10px; align-items:center; }
  #filterToolbar .search-field { flex:1 1 200px; min-width:0; }
  #filterToolbar .search-field input { width:100%; }
  .q-tabs { display:flex; gap:4px; padding:4px; border-radius:12px; background:var(--soft); }
  .q-tabs button { border:0; border-radius:9px; padding:8px 16px; background:none; color:inherit; font:inherit; font-weight:600; cursor:pointer; white-space:nowrap; }
  .q-tabs button[aria-pressed=true] { background:#2c3e50; color:#fff; }
  .q-tabs b { display:inline-flex; align-items:center; justify-content:center; min-width:30px; height:24px; padding:0 9px; box-sizing:border-box; margin-left:10px; font-variant-numeric:tabular-nums; border-radius:99px; background:#fff; color:#2c3e50; font-size:.78rem; }
  .q-tabs [data-q=MY] b.has { background:#f39c12; }
  .portal-shell:has(#view-ot.active, #view-time.active) .q-tabs { display:none; }
  @media (max-width:760px) { .q-tabs { width:100%; } .q-tabs button { flex:1; padding-inline:6px; } }
  #aiFab { background:linear-gradient(45deg,#3498db,#2c3e50) !important; }
  #aiBox header { background:#2c3e50 !important; }
  #aiLog .opts button, #aiChips button { border-radius:999px; border:1px solid #3498db; background:#fff; color:#3498db; }
  #aiLog .opts button:hover, #aiChips button:hover { background:#3498db; color:#fff; }
  .ai-card { display:grid; grid-template-columns:repeat(3,1fr); gap:6px; text-align:center; }
  .ai-card h4 { grid-column:1/-1; margin:0; text-align:left; color:#2c3e50; }
  .ai-card div { padding:6px 2px; border-radius:8px; background:#fff; font-size:.75rem; }
  .ai-card b { display:block; font-size:1.05rem; }
  #aiBox #aiChips { flex-wrap:wrap; overflow:visible; }
  #aiBox #aiChips button { flex:1 1 auto; margin:0; padding:5px 8px; min-height:32px; font-size:.78rem; }
  .swal2-popup label:has(.lv-page), .swal2-popup label:has(#lvAll) { display:flex !important; flex-direction:row; align-items:center; gap:12px; margin:0 0 6px; border:1px solid var(--line); border-radius:10px; cursor:pointer; }
  .swal2-popup input.lv-page, .swal2-popup input#lvAll { flex:none; width:18px !important; height:18px; min-height:0; margin:0 !important; padding:0; accent-color:#1D6F42; }
  .summary-strip { gap:8px; margin-bottom:10px; }
  .summary-strip .kpi-box { padding:8px 14px; gap:0; font-size:.76rem; }
  .summary-strip .kpi-box strong { font-size:1.25rem; }
  .person-stats strong { font-size:1.05rem; line-height:1.5; }
  .btn-sm, .filter-bar button, .filter-actions button { display:inline-flex; align-items:center; justify-content:center; gap:6px; line-height:1.2; }
  .btn-sm i, .filter-bar button i { line-height:1; margin:0; }
  .btn-sm[data-print], #view-leave [data-act=print], #btnSync { width:38px; height:34px; min-height:0; padding:0; }
  #aiBox header button, #aiForm button, #aiFab { display:inline-flex; align-items:center; justify-content:center; padding:0; min-height:0; line-height:1; }
  .done-cell { display:inline-flex; align-items:center; justify-content:center; gap:8px; white-space:nowrap; }
  #filterToolbar #btnResetFilter { color:#d6294a; }
  #filterToolbar #btnResetFilter, #filterToolbar #btnLoadData { white-space:nowrap; flex-shrink:0; }
  #showAll { display:block; margin:12px auto 0; padding:8px 18px; border:1px solid #3498db; border-radius:999px; background:#fff; color:#3498db; font:inherit; font-weight:600; cursor:pointer; }
  </style>`);

  // ตัวเลือกคิวละเอียด (N1-N3) ย้ายไปอยู่ในปุ่ม "ตัวกรอง"
  $("filterPanel").prepend(q);
  document.querySelector("#filterToolbar .filter-bar").insertAdjacentHTML("afterbegin",
    `<div class="q-tabs" role="group" aria-label="มุมมองรายการ"><button type="button" data-q="MY">รอฉันอนุมัติ<b>0</b></button><button type="button" data-q="">รายการทั้งหมด<b>0</b></button></div>`);
  // ปุ่มล้างตัวกรอง อยู่ในแผงตัวกรอง ข้างปุ่มโหลดข้อมูล
  const reset = $("btnResetFilter");
  reset.innerHTML = '<i class="fas fa-filter-circle-xmark"></i> Reset';
  reset.title = "ล้างตัวกรอง";
  $("btnLoadData").innerHTML = '<i class="fas fa-rotate"></i> Reload';
  $("btnLoadData").title = "โหลดข้อมูล";
  // มือถือ: ย้ายปุ่มแชทขึ้นไปบนหัวเว็บ จะได้ไม่บังรายการ
  const fab = $("aiFab"), phone = matchMedia("(max-width:760px)");
  const dock = () => {
    if (phone.matches) {
      $("btnLogout").before(fab);
    } else {
      document.body.append(fab);
    }
  };
  phone.addEventListener("change", dock);
  dock();
  // ปุ่มบนมือถือเหลือแต่ไอคอน จึงใส่ชื่อปุ่มไว้ และเปลี่ยนไอคอนตามลำดับการเรียง
  $("btnToggleFilter").setAttribute("aria-label", "ตัวกรอง");
  const sortBtn = $("btnSortOrder");
  const sortIcon = () => {
    const desc = window.PortalState.sortDesc;
    sortBtn.querySelector("i").className = `fas ${desc ? "fa-arrow-down-wide-short" : "fa-arrow-up-short-wide"}`;
    sortBtn.setAttribute("aria-label", desc ? "เรียง: ล่าสุดก่อน" : "เรียง: เก่าสุดก่อน");
  };
  sortBtn.addEventListener("click", () => setTimeout(sortIcon));
  sortIcon();
  const tabs = [...document.querySelectorAll(".q-tabs button")];

  const waiting = (x) => {
    if (x.archived) return false;
    const r = x.raw, s = String(r[10] || "").toLowerCase(), n = [25, 26, 27].map((i) => String(r[i] || ""));
    if (s === "rejected" || s === "approved" || n.some((v) => v.includes("Rejected")) || n.every(Boolean)) return false;
    const step = !n[0] ? "N1" : !n[1] ? "N2" : "N3", role = window.PortalAuth.user?.role;
    return role === "VIP" || role === step;
  };
  // เลขบนแท็บเมนู นับเฉพาะรายการที่รอผู้ล็อกอินอนุมัติ (ลืมเวลา = N1, OT = N2)
  window.PortalRender.updateCounts = () => {
    const d = window.PortalState.data, role = window.PortalAuth.user?.role;
    const pending = (list, level) => (role === level ? list.filter((x) => x.status === "pending").length : 0);
    $("count-leave").textContent = d.leave.filter(waiting).length;
    $("count-ot").textContent = pending(d.ot, "N2");
    $("count-time").textContent = pending(d.time, "N1");
  };
  const sync = () => {
    window.PortalRender.updateCounts();
    const all = window.PortalState.data.leave, mine = all.filter(waiting).length;
    tabs.forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.q === q.value));
      const badge = b.querySelector("b"), n = b.dataset.q ? mine : all.length;
      badge.textContent = n;
      badge.classList.toggle("has", n > 0);
    });
    const empty = $("tbody-leave").querySelector("td[colspan]");
    if (q.value === "MY" && all.length && empty?.textContent === "ไม่พบรายการ") empty.innerHTML = 'ไม่มีรายการรอคุณอนุมัติในตัวกรองนี้<button type="button" id="showAll">ดูรายการทั้งหมด</button>';
  };
  const pick = (value) => { q.value = value; q.dispatchEvent(new Event("input", { bubbles: true })); sync(); };
  tabs.forEach((b) => b.addEventListener("click", () => pick(b.dataset.q)));
  q.addEventListener("input", sync);
  $("tbody-leave").addEventListener("click", (e) => { if (e.target.closest("#showAll")) pick(""); });
  new MutationObserver(sync).observe($("tbody-leave"), { childList: true });
  window.PortalAuth.ready.then(() => pick("MY"));
})();
