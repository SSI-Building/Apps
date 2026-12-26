// ตารางสรุปพนักงาน: ดึงสิทธิลาจาก API (หน่วยเป็นนาที)
(() => {
  const API_URL = "https://script.google.com/macros/s/AKfycbxe8-gbiYacq6o3jwkDkp3JfUeGaY7wJeMR_hESazJIMRxtyHiG-MdeN-XltsR988IlKw/exec";
  const $ = (id) => document.getElementById(id);
  const { esc, statusBadge } = window.PortalUtils;
  const view = { mode: "balance", key: "code", asc: true, q: "", page: 1 };
  const keys = ["code", "name", "dept", "al", "sl", "bl", "ot", "missed"];
  let db = null, shown = [], message = "กำลังโหลดข้อมูล...", lastScrollBox = null;

  // คำนวณจำนวนแถวต่อหน้าให้พอดีกับความสูงจริงของกล่องตารางใน Tab สรุปพนักงาน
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

    const rerender = () => {
      if (window.PortalState?.activeView === "summary" && shown.length) draw();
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

  // 480 นาที = 1 วัน
  const time = (m) => {
    m = Number(m) || 0;
    if (m <= 0) return "-";
    return [[Math.floor(m / 480), "วัน"], [Math.floor((m % 480) / 60), "ชม."], [m % 60, "นาที"]]
      .filter(([v]) => v).map(([v, u]) => `${v} ${u}`).join(" ");
  };
  const title = () => (view.mode === "balance" ? "สิทธิลาคงเหลือ" : "สิทธิลาที่ใช้ไป");

  const rows = (mode) => {
    const { ot, time: missed } = window.PortalState.data;
    return (db?.[mode] || []).map((r) => {
      const code = String(r.empId ?? "");
      const myOt = ot.filter((x) => x.empCode === code && x.status === "approved");
      return {
        code, name: String(r.name ?? ""), dept: r.position || "-",
        al: Number(r.al) || 0, sl: Number(r.sl) || 0, bl: Number(r.bl) || 0,
        ot: myOt.reduce((s, x) => s + Number(x.hours || 0), 0),
        missed: missed.filter((x) => x.empCode === code && x.status === "approved").length
      };
    });
  };
  const cells = (r) => [r.code, r.name, r.dept, time(r.al), time(r.sl), time(r.bl), r.ot ? r.ot.toFixed(1) : "-", r.missed || "-"];

  const draw = () => {
    const value = (r) => (view.key === "total" ? r.al + r.sl + r.bl : r[view.key]);
    shown = rows(view.mode)
      .filter((r) => `${r.code} ${r.name} ${r.dept}`.toLowerCase().includes(view.q))
      .sort((a, b) => {
        const x = value(a), y = value(b);
        const d = typeof x === "number" ? x - y : x.localeCompare(y, "th", { numeric: true });
        return view.asc ? d : -d;
      });

    const tbody = $("tbody-summary");
    ensureScrollObserver(tbody);

    const scrollBox = tbody?.closest(".table-scroll-box, .table-wrap, .table-responsive") || tbody?.parentElement?.parentElement;
    const size = getPageSize(scrollBox);
    const pages = Math.max(1, Math.ceil(shown.length / size));
    view.page = Math.min(Math.max(1, view.page), pages);

    const pageRows = shown.slice((view.page - 1) * size, view.page * size);
    tbody.innerHTML = pageRows.length
      ? pageRows.map((r) => {
          const c = cells(r).map(esc);
          c[1] = `<button type="button" class="name-link">${c[1]}</button>`;
          return `<tr class="clickable" data-code="${esc(r.code)}">${c.map((v) => `<td>${v}</td>`).join("")}</tr>`;
        }).join("")
      : `<tr><td colspan="8">${esc(message || "ไม่พบพนักงาน")}</td></tr>`;

    if ($("sumInfo")) $("sumInfo").textContent = `${title()} · ${shown.length} คน · หน้า ${view.page}/${pages}`;
    if ($("sumPrev")) $("sumPrev").disabled = view.page <= 1;
    if ($("sumNext")) $("sumNext").disabled = view.page >= pages;

    // รองรับแถบเปลี่ยนหน้ามาตรฐาน AutoPaginator หากมี container ใน HTML
    const pagerEl = $("pagination-summary") || $("summary-pagination");
    if (pagerEl && window.AutoPaginator && typeof window.AutoPaginator.renderControls === "function") {
      window.AutoPaginator.renderControls(pagerEl, {
        totalItems: shown.length,
        currentPage: view.page,
        rowsPerPage: size,
        onPageChange: (nextPage) => {
          view.page = nextPage;
          draw();
        }
      });
    }

    document.querySelectorAll("#view-summary th").forEach((th, i) =>
      th.setAttribute("aria-sort", keys[i] === view.key ? (view.asc ? "ascending" : "descending") : "none"));
    if ($("sumSort")) $("sumSort").value = view.key;
    if ($("sumDir")) $("sumDir").textContent = view.asc ? "น้อย → มาก" : "มาก → น้อย";
  };

  window.PortalRender.renderSummaryView = () => {
    const used = rows("records");
    const { ot, time: missed } = window.PortalState.data;
    $("kpiEmployees").textContent = db ? rows("balance").length : "-";
    $("kpiLeaveHours").textContent = db ? (used.reduce((s, r) => s + r.al + r.sl + r.bl, 0) / 60).toFixed(1) : "-";
    const okOt = ot.filter((x) => x.status === "approved");
    $("kpiOtHours").textContent = okOt.length ? okOt.reduce((s, x) => s + Number(x.hours || 0), 0).toFixed(1) : "-";
    $("kpiMissedCount").textContent = missed.filter((x) => x.status === "approved").length || "-";
    draw();
  };

  const load = async () => {
    try {
      const res = await fetch(API_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data.balance) || !Array.isArray(data.records)) throw new Error("รูปแบบข้อมูลไม่ตรง");
      db = data;
      message = "";
    } catch (err) {
      console.error(err);
      message = `โหลดข้อมูลไม่สำเร็จ (${err.message}) กรุณารีเฟรชหน้า`;
    }
    window.PortalRender.renderSummaryView();
  };

  const showPerson = (code) => {
    const left = rows("balance").find((r) => r.code === code);
    const used = rows("records").find((r) => r.code === code);
    const p = left || used;
    if (!p) return;
    const { ot, time: missed } = window.PortalState.data;
    const history = (name, list, text) => {
      const mine = list.filter((x) => x.empCode === code);
      return `<h4>${name}</h4>` + (mine.length
        ? `<ul class="history">${mine.map((x) => `<li><span>${esc(x.date || "-")} · ${esc(text(x))}</span>${statusBadge(x.status)}</li>`).join("")}</ul>`
        : `<p class="none">ไม่มีข้อมูล</p>`);
    };
    $("personName").textContent = p.name;
    $("personSub").textContent = `${p.code} · ${p.dept}`;
    $("personBody").innerHTML = [["สิทธิคงเหลือ", left], ["ใช้ไปแล้ว", used]].map(([name, r]) =>
      `<h4>${name}</h4><div class="person-stats">${[["พักร้อน", "al"], ["ป่วย", "sl"], ["กิจ", "bl"]]
        .map(([label, k]) => `<div><span>${label}</span><strong>${esc(time(r?.[k]))}</strong></div>`).join("")}</div>`).join("") +
      history("ประวัติ OT", ot, (x) => `${x.hours || 0} ชม.`) +
      history("ลืมบันทึกเวลา", missed, (x) => `${x.type || "-"} ${x.time || ""}`);
    $("personModal").hidden = false;
    $("closePerson").focus();
  };

  const table = () => [["รหัสพนักงาน", "ชื่อ-สกุล", "ตำแหน่ง", "พักร้อน (AL)", "ลาป่วย (SL)", "ลากิจ (BL)", "OT (ชม.)", "ลืมบันทึกเวลา"], ...shown.map(cells)];

  $("sumExcel").addEventListener("click", () => {
    if (!db || !window.XLSX) return alert("ยังส่งออกไม่ได้ ข้อมูลยังไม่พร้อม");
    const sheet = XLSX.utils.aoa_to_sheet([[`${title()} ณ ${new Date().toLocaleDateString("th-TH")}`], ...table()]);
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, "LeaveSummary");
    XLSX.writeFile(book, `Report_${view.mode}_${Date.now()}.xlsx`);
  });
  $("sumPrint").addEventListener("click", () => {
    const [head, ...body] = table();
    $("printArea").innerHTML = `<h2>${title()}</h2><p>ข้อมูล ณ ${new Date().toLocaleString("th-TH")}</p><table><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr>${body.map((r) => `<tr>${r.map((v) => `<td>${esc(v)}</td>`).join("")}</tr>`).join("")}</table>`;
    window.print();
  });

  const reset = () => { view.page = 1; draw(); };
  document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => {
    view.mode = b.dataset.mode;
    document.querySelectorAll("[data-mode]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    reset();
  }));
  $("sumSearch").addEventListener("input", (e) => { view.q = e.target.value.trim().toLowerCase(); reset(); });
  $("sumSort").addEventListener("change", (e) => { view.key = e.target.value; reset(); });
  $("sumDir").addEventListener("click", () => { view.asc = !view.asc; reset(); });
  if ($("sumPrev")) $("sumPrev").addEventListener("click", () => { view.page--; draw(); });
  if ($("sumNext")) $("sumNext").addEventListener("click", () => { view.page++; draw(); });
  document.querySelectorAll("#view-summary th").forEach((th, i) => {
    th.tabIndex = 0;
    const pick = () => {
      view.asc = view.key === keys[i] ? !view.asc : true;
      view.key = keys[i];
      reset();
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
  window.reloadSummary = load;
  window.PortalAuth.ready.then(load);
})();