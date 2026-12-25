// ตารางสรุปพนักงาน: ค้นหา เรียงลำดับ และดูรายบุคคล
(() => {
  const $ = (id) => document.getElementById(id);
  const { esc, statusBadge } = window.PortalUtils;
  const view = { key: "code", asc: true, q: "" };
  const keys = ["code", "name", "dept", "al", "sl", "bl", "otHours", "missed"];
  let rows = [];

  const collect = () => {
    const { employees, leave, ot, time } = window.PortalState.data;
    const map = new Map();
    const get = (code, r) => {
      if (!map.has(code)) map.set(code, { code, name: r.name, dept: r.position || r.dept || "-", al: 0, sl: 0, bl: 0, otHours: 0, missed: 0 });
      return map.get(code);
    };
    employees.forEach((e) => get(e.code, e));
    leave.forEach((r) => {
      const row = get(r.empCode, r);
      const k = String(r.type).toLowerCase();
      if (["al", "sl", "bl"].includes(k)) row[k] += Number(r.days || 0);
    });
    ot.forEach((r) => (get(r.empCode, r).otHours += Number(r.hours || 0)));
    time.forEach((r) => (get(r.empCode, r).missed += 1));
    return [...map.values()];
  };

  const draw = () => {
    const list = rows
      .filter((r) => `${r.code} ${r.name} ${r.dept}`.toLowerCase().includes(view.q))
      .sort((a, b) => {
        const x = a[view.key], y = b[view.key];
        const d = typeof x === "number" ? x - y : String(x).localeCompare(String(y), "th", { numeric: true });
        return view.asc ? d : -d;
      });
    $("tbody-summary").innerHTML = list.length
      ? list.map((r) => `<tr class="clickable" data-code="${esc(r.code)}"><td>${esc(r.code)}</td><td><button type="button" class="name-link">${esc(r.name)}</button></td><td>${esc(r.dept)}</td><td>${r.al} วัน</td><td>${r.sl} วัน</td><td>${r.bl} วัน</td><td>${r.otHours.toFixed(1)}</td><td>${r.missed}</td></tr>`).join("")
      : `<tr><td colspan="8">ไม่พบพนักงาน</td></tr>`;

    document.querySelectorAll("#view-summary th").forEach((th, i) => {
      th.setAttribute("aria-sort", keys[i] === view.key ? (view.asc ? "ascending" : "descending") : "none");
    });
    $("sumSort").value = view.key;
    $("sumDir").textContent = view.asc ? "น้อย → มาก" : "มาก → น้อย";
  };

  window.PortalRender.renderSummaryView = () => {
    rows = collect();
    const sum = (f) => rows.reduce((s, r) => s + f(r), 0);
    $("kpiEmployees").textContent = rows.length;
    $("kpiLeaveHours").textContent = sum((r) => (r.al + r.sl + r.bl) * 8);
    $("kpiOtHours").textContent = sum((r) => r.otHours).toFixed(1);
    $("kpiMissedCount").textContent = sum((r) => r.missed);
    draw();
  };

  const showPerson = (code) => {
    const p = rows.find((r) => r.code === code);
    if (!p) return;
    const { leave, ot, time } = window.PortalState.data;
    const section = (title, list, text) => `<h4>${title}</h4>` + (list.length
      ? `<ul class="history">${list.filter((r) => r.empCode === code).map((r) => `<li><span>${esc(r.date || "-")} · ${esc(text(r))}</span>${statusBadge(r.status)}</li>`).join("")}</ul>`
      : "");
    const block = (title, all, text) => {
      const mine = all.filter((r) => r.empCode === code).sort((a, b) => String(b.date).localeCompare(String(a.date)));
      return section(title, mine, text) + (mine.length ? "" : `<p class="none">ไม่มีรายการ</p>`);
    };
    $("personName").textContent = p.name;
    $("personSub").textContent = `${p.code} · ${p.dept}`;
    $("personBody").innerHTML =
      `<div class="person-stats">${[["ลาพักร้อน", p.al], ["ลาป่วย", p.sl], ["ลากิจ", p.bl], ["OT (ชม.)", p.otHours.toFixed(1)], ["ลืมเวลา", p.missed]]
        .map(([k, v]) => `<div><span>${k}</span><strong>${v}</strong></div>`).join("")}</div>` +
      block("ประวัติการลา", leave, (r) => `${r.type} ${r.days || 0} วัน`) +
      block("ประวัติ OT", ot, (r) => `${r.hours || 0} ชม.`) +
      block("ลืมบันทึกเวลา", time, (r) => `${r.type || "-"} ${r.time || ""}`);
    $("personModal").hidden = false;
    $("closePerson").focus();
  };

  $("sumSearch").addEventListener("input", (e) => { view.q = e.target.value.trim().toLowerCase(); draw(); });
  $("sumSort").addEventListener("change", (e) => { view.key = e.target.value; draw(); });
  $("sumDir").addEventListener("click", () => { view.asc = !view.asc; draw(); });
  document.querySelectorAll("#view-summary th").forEach((th, i) => {
    th.tabIndex = 0;
    const pick = () => {
      view.asc = view.key === keys[i] ? !view.asc : true;
      view.key = keys[i];
      draw();
    };
    th.addEventListener("click", pick);
    th.addEventListener("keydown", (e) => { if (e.key === "Enter") pick(); });
  });
  $("tbody-summary").addEventListener("click", (e) => {
    const tr = e.target.closest("tr[data-code]");
    if (tr) showPerson(tr.dataset.code);
  });
  const close = () => ($("personModal").hidden = true);
  $("closePerson").addEventListener("click", close);
  $("personModal").addEventListener("click", (e) => { if (e.target.id === "personModal") close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
})();
