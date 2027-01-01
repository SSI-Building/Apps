// มุมมองปฏิทินของแท็บ OT และลืมบันทึกเวลา: นับจำนวนพนักงานต่อวัน กดวันเพื่อดูรายชื่อ
(() => {
  const $ = (id) => document.getElementById(id);
  const { esc, statusBadge } = window.PortalUtils;
  const state = window.PortalState;
  const todayStr = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" });
  const toDay = (v) => {
    const s = String(v || "");
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const d = new Date(s);
    return s && !isNaN(d) ? d.toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" }) : "";
  };
  document.head.insertAdjacentHTML("beforeend", `<style>
  .portal-shell:not(:has(#view-ot.active)) #btnCal-ot, .portal-shell:not(:has(#view-time.active)) #btnCal-time { display:none !important; }
  .view-panel.cal-on .table-card { display:none !important; }
  .portal-shell:has(.view-panel.active.cal-on) #paginationBar { display:none !important; }
  .req-cal[hidden] { display:none; }
  .view-panel .req-cal { flex:1 1 0; min-height:0; overflow:auto; background:#fff; border:1px solid var(--line); border-radius:16px; padding:12px; }
  .cal-head { display:flex; align-items:center; gap:8px; margin-bottom:10px; flex-wrap:wrap; }
  .cal-head h3 { margin:0; flex:1; font-size:1.1rem; color:#2c3e50; }
  .cal-head button { border:1px solid var(--line); background:#fff; border-radius:8px; padding:6px 12px; font:inherit; cursor:pointer; }
  .cal-grid { display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:4px; }
  .cal-grid > b { text-align:center; padding:4px 0; font-size:.8rem; color:#fff; background:#2c3e50; border-radius:6px; }
  .cal-day { min-height:64px; display:flex; flex-direction:column; align-items:center; justify-content:space-between; gap:4px; padding:4px 2px; border:1px solid var(--line); border-radius:8px; background:#fff; font:inherit; color:#2c3e50; }
  .cal-day.sun > span:first-child { color:#d6294a; }
  .cal-day.today { border:2px solid #4350e6; }
  .cal-day:not(:disabled) { cursor:pointer; background:#eef1ff; }
  .cal-day:disabled { opacity:.75; }
  .cal-count { padding:2px 8px; border-radius:99px; background:#4350e6; color:#fff; font-size:.8rem; font-weight:600; white-space:nowrap; }
  @media (max-width:760px) { .view-panel .req-cal { padding:8px; } .cal-day { min-height:52px; } .cal-count small { display:none; } }
  .view-panel .req-cal { position:relative; }
  .cal-day.picked { outline:3px solid #4350e6; outline-offset:-1px; }
  .cal-pop { position:absolute; z-index:5; width:320px; max-height:320px; overflow:auto; box-sizing:border-box; padding:0 14px 8px; background:#fff; border:1px solid #c7cdf8; border-radius:14px; box-shadow:0 14px 34px rgba(30,40,90,.22); }
  .cal-pop header { position:sticky; top:0; display:flex; align-items:center; justify-content:space-between; gap:8px; padding:10px 0; background:#fff; border-bottom:2px solid #eef1ff; color:#2c3e50; }
  .cal-pop header button { border:0; background:#eef1ff; border-radius:8px; width:32px; height:32px; cursor:pointer; font-size:1.1rem; }
  @media (max-width:760px) { .cal-pop { position:static; width:100%; max-height:none; margin-top:10px; scroll-margin-bottom:96px; } }
  /* กันหน้าจอยุบตอนมีหน้าต่าง SweetAlert */
  @media screen and (min-width:761px) { body.swal2-height-auto { height:100vh !important; height:100dvh !important; } }
  .cal-list { list-style:none; margin:0; padding:0; text-align:left; font-size:.9rem; }
  .cal-who { display:flex; align-items:center; justify-content:space-between; gap:10px; }
  .cal-who .status-pill { flex-shrink:0; margin-left:auto; }
  .cal-list li { padding:8px 0; border-bottom:1px solid #eee; }
  </style>`);

  const title = { ot: "OT", time: "ลืมบันทึกเวลา" };

  // สร้างปฏิทินแยกของแต่ละแท็บ (เดือนและวันที่เลือกไม่ปนกัน)
  ["time", "ot"].forEach((kind) => {
  const detail = (r) => kind === "ot"
    ? `${esc(r.start || "-")} - ${esc(r.end || "-")} · ${esc(r.hours)} ชม.`
    : `${esc(r.type || "-")} · ${esc(r.time || "-")}`;

  $("btnToggleFilter").insertAdjacentHTML("afterend",
    `<button type="button" id="btnCal-${kind}" class="btn-muted" aria-pressed="false"></button>`);
  $(`view-${kind}`).insertAdjacentHTML("beforeend", `<div class="req-cal" hidden></div>`);
  const button = $(`btnCal-${kind}`), box = $(`view-${kind}`).querySelector(".req-cal");
  let month = todayStr().slice(0, 7), on = false, byDay = new Map(), selected = "";

  const label = () => {
    button.innerHTML = on ? '<i class="fas fa-table"></i> ตาราง' : '<i class="fas fa-calendar-days"></i> ปฏิทิน';
    button.setAttribute("aria-label", on ? "ดูแบบตาราง" : "ดูแบบปฏิทิน");
    button.setAttribute("aria-pressed", String(on));
  };

  const draw = () => {
    if (!on || state.activeView !== kind) return;
    const f = state.filters;
    byDay = new Map();
    state.data[kind].forEach((r) => {
      const date = toDay(r.date);
      // รายการที่ไม่อนุมัติไม่นับ นอกจากเลือกกรองสถานะนั้นเอง
      if (!date.startsWith(month) || (f.status ? r.status !== f.status : r.status === "rejected")) return;
      if (kind === "time" && f.type && r.type !== f.type) return;
      if (f.search && !`${r.empCode} ${r.name}`.toLowerCase().includes(f.search)) return;
      if (!byDay.has(date)) byDay.set(date, []);
      byDay.get(date).push(r);
    });
    const [y, m] = month.split("-").map(Number);
    const offset = new Date(y, m - 1, 1).getDay(), length = new Date(y, m, 0).getDate();
    let cells = "<span></span>".repeat(offset);
    for (let d = 1; d <= length; d++) {
      const date = `${month}-${String(d).padStart(2, "0")}`;
      const people = new Set((byDay.get(date) || []).map((r) => r.empCode)).size;
      cells += `<button type="button" class="cal-day ${(offset + d - 1) % 7 ? "" : "sun"} ${date === todayStr() ? "today" : ""}" data-day="${date}" ${people ? "" : "disabled"}><span>${d}</span>${people ? `<span class="cal-count">${people}<small> คน</small></span>` : "<span></span>"}</button>`;
    }
    const heading = new Date(y, m - 1, 1).toLocaleDateString("th-TH", { month: "long", year: "numeric" });
    box.innerHTML = `<div class="cal-head"><h3>${heading}</h3>
      <button type="button" data-move="-1" aria-label="เดือนก่อน">‹</button>
      <button type="button" data-move="0">เดือนนี้</button>
      <button type="button" data-move="1" aria-label="เดือนถัดไป">›</button></div>
      <div class="cal-grid">${["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"].map((n) => `<b>${n}</b>`).join("")}${cells}</div>`;
    showDay();
  };

  // รายชื่อของวันที่เลือก: คอมแสดงใต้ช่องวัน / มือถือแสดงใต้ปฏิทิน
  const showDay = (scroll) => {
    box.querySelector(".cal-pop")?.remove();
    box.querySelectorAll(".picked").forEach((c) => c.classList.remove("picked"));
    const list = byDay.get(selected), cell = box.querySelector(`[data-day="${selected}"]`);
    if (!list || !cell) return;
    cell.classList.add("picked");
    const people = new Set(list.map((r) => r.empCode)).size;
    box.insertAdjacentHTML("beforeend", `<div class="cal-pop" role="region" aria-label="รายชื่อ ${title[kind]}">
      <header><strong>${title[kind]} ${selected.split("-").reverse().join("/")} (${people} คน)</strong><button type="button" data-close-day aria-label="ปิด">×</button></header>
      <ul class="cal-list">${list.map((r) => `<li><div class="cal-who"><strong>${esc(r.name)}</strong>${statusBadge(r.status)}</div>${detail(r)}<br>${esc(r.reason || "-")}</li>`).join("")}</ul></div>`);
    const pop = box.querySelector(".cal-pop");
    if (innerWidth > 760) {
      const left = cell.offsetLeft + cell.offsetWidth / 2 - pop.offsetWidth / 2;
      pop.style.left = `${Math.max(8, Math.min(left, box.clientWidth - pop.offsetWidth - 8))}px`;
      pop.style.top = `${cell.offsetTop + cell.offsetHeight + 6}px`;
    }
    if (scroll) pop.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  button.addEventListener("click", () => {
    on = !on;
    $(`view-${kind}`).classList.toggle("cal-on", on);
    box.hidden = !on;
    label();
    draw();
  });

  box.addEventListener("click", (e) => {
    const move = e.target.closest("[data-move]");
    if (move) {
      const step = Number(move.dataset.move);
      const [y, m] = month.split("-").map(Number);
      month = step ? new Date(y, m - 1 + step, 15).toLocaleDateString("sv-SE").slice(0, 7) : todayStr().slice(0, 7);
      selected = "";
      return draw();
    }
    if (e.target.closest("[data-close-day]")) { selected = ""; return showDay(); }
    const day = e.target.closest("[data-day]");
    if (!day) return;
    selected = selected === day.dataset.day ? "" : day.dataset.day;
    showDay(true);
  });

  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && on && selected) { selected = ""; showDay(); } });
  addEventListener("resize", () => { if (on && selected) showDay(); });

  // วาดใหม่เมื่อข้อมูลหรือตัวกรองเปลี่ยน (ตาราง OT ถูกวาดใหม่)
  new MutationObserver(draw).observe($(`tbody-${kind}`), { childList: true });
  label();
  });
})();
