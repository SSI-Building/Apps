// แบ่งหน้าชุดเดียวใช้ทุกแท็บ: วัดความสูงแถวจริง ให้พอดีจอโดยไม่ต้องเลื่อนทั้งหน้า
(() => {
  window.PortalConfig.pageSize = 1e9; // ให้ทุกโมดูลวาดครบ แล้วไฟล์นี้ตัดหน้าเอง
  window.PortalRender.renderPagination = () => {};
  document.head.insertAdjacentHTML("beforeend", `<style>
  @media screen { .portal-table tr[hidden], .sum-pager { display:none !important; } }
  @media screen and (min-width:761px) {
    body { height:100vh; height:100dvh; box-sizing:border-box; overflow:hidden; }
    .portal-shell { height:100%; display:flex; flex-direction:column; min-height:0; }
    .portal-shell > * { flex-shrink:0; }
    .portal-shell > .view-panel:not([hidden]) { flex:1 1 0; min-height:0; }
    .view-panel:not([hidden]):not(#view-employees) { display:flex; flex-direction:column; }
    .view-panel > :not(.table-card) { flex-shrink:0; }
    .view-panel .table-card { flex:1; min-height:160px; display:flex; flex-direction:column; }
    .view-panel .table-scroll-box { flex:1; min-height:0; overflow:auto; }
    #view-employees:not([hidden]) { display:grid; grid-template-rows:minmax(0,1fr); align-items:stretch; overflow:hidden; }
    #employeeForm { margin-bottom:0; }
    .emp-list { height:100%; overflow:hidden; }
    .portal-shell { gap:10px; }
    .emp-list-head { padding:10px 18px; margin-bottom:8px; }
    #employeeForm { overflow:auto; min-height:0; }
    .emp-list { display:flex; flex-direction:column; min-height:0; }
    .portal-table tr[hidden], .sum-pager { display:none !important; }
    #paginationBar { padding-top:8px; }
  }
  @media screen and (min-width:761px) { body { padding-top:10px; padding-bottom:10px; } }
  @media screen and (min-width:761px) and (max-width:1100px) { #view-employees:not([hidden]) { grid-template-rows:minmax(0,38%) minmax(0,1fr); } }
  .portal-table .row-actions { flex-wrap:nowrap; }
  #paginationBar { flex-wrap:nowrap; justify-content:safe center; overflow-x:auto; min-height:44px; scrollbar-width:thin; }
  #paginationBar .page-btn { flex:0 0 auto; min-width:32px; padding:5px 9px; }
  @media screen and (min-width:761px) {
    .portal-table td:not(:last-child) { white-space:nowrap; }
    #employeeForm { overflow:hidden; padding:10px 14px; }
    #employeeForm fieldset { padding:4px 10px 8px; margin:0 0 6px; row-gap:4px; }
    #employeeForm input { min-height:0; padding:5px 10px; }
    #employeeForm .chip { padding:3px 9px; }
    #employeeForm button { min-height:0; padding-block:6px; }
  }
  </style>`);

  const bar = document.getElementById("paginationBar");
  const page = {};
  let pages = [], queued = false;
  const view = () => window.PortalState.activeView;
  const panel = () => document.getElementById(`view-${view()}`);

  const show = () => {
    const n = pages.length, p = (page[view()] = Math.min(Math.max(page[view()] || 1, 1), n || 1));
    pages.forEach((rows, i) => rows.forEach((tr) => (tr.hidden = i !== p - 1)));
    bar.hidden = false;
    const btn = (i, label, off) => `<button type="button" class="page-btn ${label === p ? "active" : ""}" data-pg="${i}" ${off ? "disabled" : ""}>${label}</button>`;
    const middle = innerWidth <= 760 ? `<span>หน้า ${p} / ${n || 1}</span>` : pages.map((_, i) => btn(i + 1, i + 1)).join("");
    bar.innerHTML = btn(p - 1, "‹", p <= 1) + middle + btn(p + 1, "›", p >= n);
    const on = bar.querySelector(".active");
    if (on) bar.scrollLeft = on.offsetLeft - bar.offsetLeft - bar.clientWidth / 2;
  };

  // ย่อฟอร์มเพิ่มพนักงานให้พอดีความสูง ไม่ต้องมีแถบเลื่อน
  const fitForm = () => {
    const f = document.getElementById("employeeForm");
    f.style.zoom = 1;
    if (view() !== "employees" || innerWidth <= 1100) return;
    const room = f.parentElement.clientHeight;
    f.style.alignSelf = "start";
    const need = f.scrollHeight + 2;
    f.style.alignSelf = "";
    if (need > room) f.style.zoom = room / need;
  };
  window.PortalPager = () => pages;
  const fit = () => {
    queued = false;
    fitForm();
    bar.hidden = false; // จองที่ไว้ก่อนวัด
    const box = panel().querySelector(".table-scroll-box");
    const rows = [...box.querySelectorAll("tbody tr")];
    // มือถือ: หน้าละ 5 การ์ด ไม่ต้องวัดความสูง
    if (innerWidth <= 760) {
      rows.forEach((tr) => (tr.style.height = ""));
      pages = [];
      for (let i = 0; i < rows.length; i += 5) pages.push(rows.slice(i, i + 5));
      show();
      return;
    }
    rows.forEach((tr) => { tr.hidden = false; tr.style.height = ""; });
    box.style.overflowY = "hidden"; // วัดตอนไม่มีแถบเลื่อน แถวจะได้ไม่ถูกบีบจนสูงเกินจริง
    box.scrollTop = 0;
    const room = box.clientHeight - box.querySelector("thead").offsetHeight - 2;
    let used = 0;
    pages = [];
    rows.forEach((tr) => {
      const h = tr.getBoundingClientRect().height + (parseFloat(getComputedStyle(tr).marginBottom) || 0);
      if (!pages.length || (used + h > room && pages[pages.length - 1].length >= 3)) { pages.push([]); used = 0; }
      pages[pages.length - 1].push(tr);
      used += h;
    });
    // ยืดแถวให้เต็มกรอบ
    if (innerWidth > 760 && pages.length > 1) {
      const h = Math.floor(room / pages[0].length);
      pages.forEach((list) => list.forEach((tr) => (tr.style.height = `${Math.min(h, Math.floor(room / list.length))}px`)));
    }
    show();
    box.style.overflowY = "";
  };
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(fit); } };

  const resize = new ResizeObserver(schedule);
  document.querySelectorAll(".view-panel .table-scroll-box").forEach((box) => {
    resize.observe(box);
    new MutationObserver(schedule).observe(box.querySelector("tbody"), { childList: true });
  });
  bar.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pg]");
    if (b) { page[view()] = Number(b.dataset.pg); show(); if (innerWidth <= 760) panel().scrollIntoView(); }
  });
  // เปลี่ยนตัวกรอง/การเรียง กลับหน้า 1
  const first = (e) => { if (e.target.closest("#filterToolbar, .sum-bar, .mode-switch, .emp-list-head, thead")) { page[view()] = 1; schedule(); } };
  document.addEventListener("input", first, true);
  document.addEventListener("click", first, true);
  document.querySelector(".main-nav-tabs").addEventListener("click", () => setTimeout(schedule));
  document.fonts?.ready.then(schedule);
  addEventListener("resize", schedule);
  schedule();
})();
