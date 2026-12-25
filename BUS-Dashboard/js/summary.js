// ตารางสรุปพนักงาน: ดึงข้อมูล 3 ระบบ + ค้นหา เรียงลำดับ และดูรายบุคคล
(() => {
  const $ = (id) => document.getElementById(id);
  const { esc, statusBadge } = window.PortalUtils;

  const API = {
    time: "https://script.google.com/macros/s/AKfycbz5izENQNDBPgjoljK2T8gbXXWcTbxaJEYO5CHJvG_Nj03vppZtXZZTyZUM7GKQM0zw/exec",
    ot: "https://script.google.com/macros/s/AKfycbx7KgARiI-R9nIznIHAHwGiflBIy-NKhNGFH5glMomM-IZY564xYmJND_8nRLrLiORA/exec",
    leave: "https://script.google.com/macros/s/AKfycbxe8-gbiYacq6o3jwkDkp3JfUeGaY7wJeMR_hESazJIMRxtyHiG-MdeN-XltsR988IlKw/exec"
  };

  const view = { key: "code", asc: true, q: "" };
  const keys = ["code", "name", "dept", "al", "sl", "bl", "otHours", "missed"];
  let rows = [];
  let loading = false;

  const listFrom = (payload, preferKeys = []) => {
    if (Array.isArray(payload)) return payload;
    for (const k of [...preferKeys, "data", "rows", "records", "items", "balance"]) {
      if (Array.isArray(payload?.[k])) return payload[k];
    }
    return [];
  };

  const toBkkIso = (v) => {
    if (!v) return "";
    const s = String(v).trim();
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) return s.slice(0, 10);
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Bangkok",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(d);
  };

  const normStatus = (s) => {
    const v = String(s || "pending").trim().toLowerCase();
    if (["approved", "approve", "อนุมัติ", "อนุมัติแล้ว", "n3", "vip"].includes(v)) return "approved";
    if (["rejected", "reject", "ไม่อนุมัติ"].includes(v)) return "rejected";
    return "pending";
  };

  const normLeaveType = (raw) => {
    const t = String(raw || "").trim().toUpperCase();
    if (t.startsWith("AL") || t.includes("พักร้อน")) return "AL";
    if (t.startsWith("SL") || t.includes("ป่วย")) return "SL";
    if (t.startsWith("BL") || t.includes("กิจ")) return "BL";
    return t || "-";
  };

  const toDays = (r) => {
    if (r.days != null && r.days !== "") return Number(r.days) || 0;
    const mins = Number(r.totalMinutes ?? r.minutes ?? r.mins ?? 0);
    if (mins) return mins / 480;
    return 0;
  };

  const mapLeaveRecord = (r) => {
    if (Array.isArray(r)) {
      const mins = Number(r[9]) || 0;
      return {
        id: String(r[19] || r[0] || ""),
        empCode: String(r[0] || "").trim(),
        name: String(r[1] || "-").trim(),
        dept: String(r[3] || "BUS").trim(),
        type: normLeaveType(r[4]),
        days: mins > 0 ? mins / 480 : Number(r[8]) || 0,
        date: toBkkIso(r[5]),
        status: normStatus(r[10])
      };
    }
    return {
      id: String(r.requestId || r.uuid || r.id || ""),
      empCode: String(r.empId || r.empCode || r.code || r.employeeCode || "").trim(),
      name: String(r.name || r.fullName || r.empName || "-").trim(),
      dept: String(r.department || r.dept || r.position || "BUS").trim(),
      type: normLeaveType(r.leaveType || r.type || r.leave_type),
      days: toDays(r),
      date: toBkkIso(r.date || r.startDate || r.createdAt),
      status: normStatus(r.status)
    };
  };

  const mapLeaveBalance = (r) => {
    const code = String(r.empId || r.empCode || r.code || "").trim();
    const toDayVal = (v) => {
      const n = Number(v) || 0;
      return n >= 60 ? n / 480 : n; // รองรับทั้งหน่วยนาที (เช่น 480) และหน่วยวัน
    };
    return {
      code,
      name: String(r.name || r.fullName || "-").trim(),
      dept: String(r.position || r.department || r.dept || "-").trim(),
      al: toDayVal(r.al ?? r.AL),
      sl: toDayVal(r.sl ?? r.SL),
      bl: toDayVal(r.bl ?? r.BL)
    };
  };

  const mapOt = (r) => {
    const mins = Number(r.totalMinutes || r.minutes || 0);
    return {
      id: String(r.requestId || r.id || ""),
      empCode: String(r.empId || r.empCode || r.code || "").trim(),
      name: String(r.name || r.fullName || "-").trim(),
      dept: String(r.department || r.dept || "BUS").trim(),
      hours: r.hours != null ? Number(r.hours) : mins / 60,
      date: toBkkIso(r.date),
      status: normStatus(r.status)
    };
  };

  const mapTime = (r) => ({
    id: String(r.requestId || r.id || ""),
    empCode: String(r.empId || r.empCode || r.code || "").trim(),
    name: String(r.name || r.fullName || "-").trim(),
    dept: String(r.department || r.dept || "BUS").trim(),
    type: String(r.type || r.shiftType || "-"),
    time: String(r.time || r.adjustedTime || ""),
    date: toBkkIso(r.date),
    status: normStatus(r.status)
  });

  const fmtNum = (n, dec = 1) => {
    const num = Number(n) || 0;
    return dec === 0 ? String(Math.round(num)) : num.toFixed(dec).replace(/\.0$/, "");
  };

  const collect = () => {
    const { employees = [], leave = [], leaveBalance = [], ot = [], time = [] } = window.PortalState.data;
    const map = new Map();

    const get = (code, r = {}) => {
      const k = String(code || r.name || "").trim();
      if (!k) return null;
      if (!map.has(k)) {
        map.set(k, {
          code: String(code || "-"),
          name: r.name || "-",
          dept: r.position || r.dept || "-",
          al: 0,
          sl: 0,
          bl: 0,
          otHours: 0,
          missed: 0
        });
      } else {
        const cur = map.get(k);
        if (cur.name === "-" && r.name) cur.name = r.name;
        if ((cur.dept === "-" || cur.dept === "BUS") && (r.position || r.dept)) {
          cur.dept = r.position || r.dept;
        }
      }
      return map.get(k);
    };

    employees.forEach((e) => get(e.code, e));

    // ถ้ามีข้อมูลประวัติการลา (records) ให้รวมตามประเภท AL/SL/BL; ถ้าไม่มีให้ใช้ยอดจาก balance
    if (leave.length) {
      leave.forEach((r) => {
        const row = get(r.empCode, r);
        if (!row) return;
        const t = normLeaveType(r.type).toLowerCase();
        if (["al", "sl", "bl"].includes(t)) row[t] += Number(r.days || 0);
      });
    } else if (leaveBalance.length) {
      leaveBalance.forEach((b) => {
        const row = get(b.code, b);
        if (!row) return;
        row.al += Number(b.al || 0);
        row.sl += Number(b.sl || 0);
        row.bl += Number(b.bl || 0);
      });
    }

    ot.forEach((r) => {
      const row = get(r.empCode, r);
      if (row) row.otHours += Number(r.hours || 0);
    });

    time.forEach((r) => {
      const row = get(r.empCode, r);
      if (row) row.missed += 1;
    });

    return [...map.values()];
  };

  const draw = () => {
    const list = rows
      .filter((r) => `${r.code} ${r.name} ${r.dept}`.toLowerCase().includes(view.q))
      .sort((a, b) => {
        const x = a[view.key];
        const y = b[view.key];
        const d = typeof x === "number" ? x - y : String(x).localeCompare(String(y), "th", { numeric: true });
        return view.asc ? d : -d;
      });

    $("tbody-summary").innerHTML = list.length
      ? list.map((r) => `
          <tr class="clickable" data-code="${esc(r.code)}">
            <td>${esc(r.code)}</td>
            <td><button type="button" class="name-link">${esc(r.name)}</button></td>
            <td>${esc(r.dept)}</td>
            <td>${fmtNum(r.al)} วัน</td>
            <td>${fmtNum(r.sl)} วัน</td>
            <td>${fmtNum(r.bl)} วัน</td>
            <td>${fmtNum(r.otHours)}</td>
            <td>${r.missed}</td>
          </tr>
        `).join("")
      : `<tr><td colspan="8">ไม่พบพนักงาน</td></tr>`;

    document.querySelectorAll("#view-summary th").forEach((th, i) => {
      th.setAttribute("aria-sort", keys[i] === view.key ? (view.asc ? "ascending" : "descending") : "none");
    });
    if ($("sumSort")) $("sumSort").value = view.key;
    if ($("sumDir")) $("sumDir").textContent = view.asc ? "น้อย → มาก" : "มาก → น้อย";
  };

  const renderSummaryView = () => {
    rows = collect();
    const sum = (fn) => rows.reduce((s, r) => s + fn(r), 0);
    $("kpiEmployees").textContent = rows.length;
    $("kpiLeaveHours").textContent = fmtNum(sum((r) => (r.al + r.sl + r.bl) * 8));
    $("kpiOtHours").textContent = fmtNum(sum((r) => r.otHours));
    $("kpiMissedCount").textContent = sum((r) => r.missed);
    draw();
  };

  window.PortalRender.renderSummaryView = renderSummaryView;

  window.loadSummarySources = async function loadSummarySources({ showOverlay = true } = {}) {
    if (loading) return;
    loading = true;
    if (showOverlay) window.PortalUtils.setLoading(true, "กำลังโหลดข้อมูลสรุป...");

    const startDate = $("startDate")?.value || "";
    const endDate = $("endDate")?.value || "";
    const leaveQs = new URLSearchParams({ action: "read", _t: String(Date.now()) });
    if (startDate) leaveQs.set("startDate", startDate);
    if (endDate) leaveQs.set("endDate", endDate);

    const [leaveRes, otRes, timeRes] = await Promise.allSettled([
      fetch(`${API.leave}?${leaveQs.toString()}`, { cache: "no-store" }).then((r) => r.json()),
      fetch(`${API.ot}?all=1&_t=${Date.now()}`, { cache: "no-store" }).then((r) => r.json()),
      fetch(`${API.time}?all=1&_t=${Date.now()}`, { cache: "no-store" }).then((r) => r.json())
    ]);

    const d = window.PortalState.data;
    if (leaveRes.status === "fulfilled") {
      const payload = leaveRes.value;
      const recordsRaw = listFrom(payload, ["records", "leaveRecords", "history"]);
      const balanceRaw = Array.isArray(payload?.balance) ? payload.balance : [];
      d.leave = recordsRaw.map(mapLeaveRecord).filter((x) => x.empCode);
      d.leaveBalance = balanceRaw.map(mapLeaveBalance).filter((x) => x.code);
    }
    if (otRes.status === "fulfilled") {
      d.ot = listFrom(otRes.value, ["ot", "records"]).map(mapOt).filter((x) => x.empCode);
    }
    if (timeRes.status === "fulfilled") {
      d.time = listFrom(timeRes.value, ["time", "records"]).map(mapTime).filter((x) => x.empCode);
    }

    window.PortalRender.updateCounts();
    renderSummaryView();

    if (showOverlay) window.PortalUtils.setLoading(false);
    loading = false;

    const failed = [leaveRes, otRes, timeRes].filter((x) => x.status === "rejected").length;
    if (failed && window.Swal) {
      Swal.fire({
        icon: "warning",
        title: "โหลดข้อมูลได้บางส่วน",
        text: `เชื่อมต่อไม่สำเร็จ ${failed} ระบบ`
      });
    }
  };

  const showPerson = (code) => {
    const p = rows.find((r) => r.code === code);
    if (!p) return;
    const { leave = [], ot = [], time = [] } = window.PortalState.data;

    const block = (title, all, text) => {
      const mine = all
        .filter((r) => r.empCode === code)
        .sort((a, b) => String(b.date).localeCompare(String(a.date)));
      if (!mine.length) return `<h4>${title}</h4><p class="none">ไม่มีรายการ</p>`;
      return `<h4>${title}</h4><ul class="history">${mine
        .map((r) => `<li><span>${esc(r.date || "-")} · ${esc(text(r))}</span>${statusBadge(r.status)}</li>`)
        .join("")}</ul>`;
    };

    $("personName").textContent = p.name;
    $("personSub").textContent = `${p.code} · ${p.dept}`;
    $("personBody").innerHTML =
      `<div class="person-stats">${[
        ["ลาพักร้อน", fmtNum(p.al)],
        ["ลาป่วย", fmtNum(p.sl)],
        ["ลากิจ", fmtNum(p.bl)],
        ["OT (ชม.)", fmtNum(p.otHours)],
        ["ลืมเวลา", p.missed]
      ].map(([k, v]) => `<div><span>${k}</span><strong>${v}</strong></div>`).join("")}</div>` +
      block("ประวัติการลา", leave, (r) => `${r.type} ${fmtNum(r.days)} วัน`) +
      block("ประวัติ OT", ot, (r) => `${fmtNum(r.hours)} ชม.`) +
      block("ลืมบันทึกเวลา", time, (r) => `${r.type || "-"} ${r.time || ""}`);

    $("personModal").hidden = false;
    $("closePerson").focus();
  };

  $("sumSearch")?.addEventListener("input", (e) => { view.q = e.target.value.trim().toLowerCase(); draw(); });
  $("sumSort")?.addEventListener("change", (e) => { view.key = e.target.value; draw(); });
  $("sumDir")?.addEventListener("click", () => { view.asc = !view.asc; draw(); });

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

  $("tbody-summary")?.addEventListener("click", (e) => {
    const tr = e.target.closest("tr[data-code]");
    if (tr) showPerson(tr.dataset.code);
  });

  const close = () => { $("personModal").hidden = true; };
  $("closePerson")?.addEventListener("click", close);
  $("personModal")?.addEventListener("click", (e) => { if (e.target.id === "personModal") close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

  $("btnLoadData")?.addEventListener("click", () => {
    if (window.PortalState.activeView === "summary") window.loadSummarySources();
  });

  document.querySelector('.nav-tab[data-view="summary"]')?.addEventListener("click", () => {
    const { leave, leaveBalance, ot, time } = window.PortalState.data;
    if (!leave?.length && !leaveBalance?.length && !ot?.length && !time?.length) {
      window.loadSummarySources({ showOverlay: false });
    } else {
      renderSummaryView();
    }
  });
})();
