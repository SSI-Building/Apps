// ตารางสรุปพนักงาน: ดึงข้อมูล 3 ระบบ + สลับดูวันลาที่ใช้ไป/คงเหลือ + ค้นหา เรียงลำดับ และดูรายบุคคล
(() => {
  const $ = (id) => document.getElementById(id);
  const { esc, statusBadge } = window.PortalUtils;

  const API = {
    time: "https://script.google.com/macros/s/AKfycbz5izENQNDBPgjoljK2T8gbXXWcTbxaJEYO5CHJvG_Nj03vppZtXZZTyZUM7GKQM0zw/exec",
    ot: "https://script.google.com/macros/s/AKfycbx7KgARiI-R9nIznIHAHwGiflBIy-NKhNGFH5glMomM-IZY564xYmJND_8nRLrLiORA/exec",
    leave: "https://script.google.com/macros/s/AKfycbxe8-gbiYacq6o3jwkDkp3JfUeGaY7wJeMR_hESazJIMRxtyHiG-MdeN-XltsR988IlKw/exec"
  };

  // leaveMode: 'used' = วันลาที่ใช้ไป, 'remain' = วันลาคงเหลือ
  const view = { key: "code", asc: true, q: "", leaveMode: "used" };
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

  // แปลงนาที -> วัน (480 นาที = 1 วัน) ถ้าน้อยกว่า 60 ให้ถือว่าเป็นหน่วยวันอยู่แล้ว
  const minToDay = (v) => {
    const n = Number(v) || 0;
    return n >= 60 ? n / 480 : n;
  };

  const fmtMinFull = (totalMin) => {
    const mTotal = Number(totalMin) || 0;
    if (mTotal <= 0) return "0 วัน";
    const days = Math.floor(mTotal / 480);
    const hrs = Math.floor((mTotal % 480) / 60);
    const mins = Math.round(mTotal % 60);
    const parts = [];
    if (days > 0) parts.push(`${days} วัน`);
    if (hrs > 0) parts.push(`${hrs} ชม.`);
    if (mins > 0) parts.push(`${mins} นาที`);
    return parts.join(" ") || "0 วัน";
  };

  const fmtNum = (n, dec = 1) => {
    const num = Number(n) || 0;
    return dec === 0 ? String(Math.round(num)) : num.toFixed(dec).replace(/\.0$/, "");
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

  // แทรกปุ่มสลับโหมด ใช้ไป / คงเหลือ ใน .sum-bar อัตโนมัติ (ไม่ต้องแก้ index.html)
  const injectModeSwitcher = () => {
    if ($("sumModeToggle")) return;
    const sumBar = document.querySelector("#view-summary .sum-bar");
    if (!sumBar) return;

    const wrap = document.createElement("div");
    wrap.id = "sumModeToggle";
    wrap.style.cssText = "display:inline-flex; gap:4px; padding:4px; background:#f3f5fd; border-radius:12px; border:1px solid #e3e7f4;";
    wrap.innerHTML = `
      <button type="button" data-mode="used" style="padding:7px 14px; border-radius:9px; font-size:0.86rem; font-weight:600; background:var(--brand, #4350e6); color:#fff; border:0;">ใช้ไป</button>
      <button type="button" data-mode="remain" style="padding:7px 14px; border-radius:9px; font-size:0.86rem; font-weight:600; background:transparent; color:#66708f; border:0;">คงเหลือ</button>
    `;

    sumBar.prepend(wrap);

    wrap.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-mode]");
      if (!btn) return;
      view.leaveMode = btn.dataset.mode;
      wrap.querySelectorAll("button[data-mode]").forEach((b) => {
        const active = b.dataset.mode === view.leaveMode;
        b.style.background = active ? (view.leaveMode === "remain" ? "#0f9f6e" : "var(--brand, #4350e6)") : "transparent";
        b.style.color = active ? "#fff" : "#66708f";
      });
      renderSummaryView();
    });
  };

  const collect = () => {
    const {
      employees = [],
      leaveSummary = [],
      leaveBalance = [],
      ot = [],
      time = []
    } = window.PortalState.data;

    const map = new Map();
    const get = (code, r = {}) => {
      const k = String(code || r.name || "").trim();
      if (!k) return null;
      if (!map.has(k)) {
        map.set(k, {
          code: String(code || "-"),
          name: r.name || "-",
          dept: r.position || r.dept || "-",
          // ยอดที่ใช้ไป
          usedAl: 0, usedSl: 0, usedBl: 0,
          usedAlMin: 0, usedSlMin: 0, usedBlMin: 0,
          // ยอดคงเหลือ
          remAl: 0, remSl: 0, remBl: 0,
          remAlMin: 0, remSlMin: 0, remBlMin: 0,
          // OT & ลืมเวลา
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

    // ยอดลาที่ใช้ไป (จาก records)
    leaveSummary.forEach((s) => {
      const row = get(s.code, s);
      if (!row) return;
      row.usedAlMin = Number(s.alMin) || 0;
      row.usedSlMin = Number(s.slMin) || 0;
      row.usedBlMin = Number(s.blMin) || 0;
      row.usedAl = Number(s.al) || 0;
      row.usedSl = Number(s.sl) || 0;
      row.usedBl = Number(s.bl) || 0;
    });

    // ยอดลาคงเหลือ (จาก balance)
    leaveBalance.forEach((b) => {
      const row = get(b.code, b);
      if (!row) return;
      row.remAlMin = Number(b.alMin) || 0;
      row.remSlMin = Number(b.slMin) || 0;
      row.remBlMin = Number(b.blMin) || 0;
      row.remAl = Number(b.al) || 0;
      row.remSl = Number(b.sl) || 0;
      row.remBl = Number(b.bl) || 0;
    });

    ot.forEach((r) => {
      const row = get(r.empCode, r);
      if (row) row.otHours += Number(r.hours || 0);
    });

    time.forEach((r) => {
      const row = get(r.empCode, r);
      if (row) row.missed += 1;
    });

    // คืนค่ารวม al/sl/bl ตามโหมดที่เลือกอยู่เพื่อให้การ sort ทำงานตรงโหมด
    return [...map.values()].map((r) => ({
      ...r,
      al: view.leaveMode === "remain" ? r.remAl : r.usedAl,
      sl: view.leaveMode === "remain" ? r.remSl : r.usedSl,
      bl: view.leaveMode === "remain" ? r.remBl : r.usedBl,
      alMin: view.leaveMode === "remain" ? r.remAlMin : r.usedAlMin,
      slMin: view.leaveMode === "remain" ? r.remSlMin : r.usedSlMin,
      blMin: view.leaveMode === "remain" ? r.remBlMin : r.usedBlMin
    }));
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

    const isRemain = view.leaveMode === "remain";
    const badgeColor = isRemain ? "background:#e2f8ef; color:#08754f;" : "background:#fff4e0; color:#a85b00;";
    const fmtCell = (minVal, dayVal) => {
      const text = minVal > 0 ? fmtMinFull(minVal) : `${fmtNum(dayVal)} วัน`;
      return `<span style="display:inline-block; padding:3px 9px; border-radius:99px; font-size:.82rem; font-weight:600; ${badgeColor}">${esc(text)}</span>`;
    };

    $("tbody-summary").innerHTML = list.length
      ? list.map((r) => `
          <tr class="clickable" data-code="${esc(r.code)}">
            <td>${esc(r.code)}</td>
            <td><button type="button" class="name-link">${esc(r.name)}</button></td>
            <td>${esc(r.dept)}</td>
            <td>${fmtCell(r.alMin, r.al)}</td>
            <td>${fmtCell(r.slMin, r.sl)}</td>
            <td>${fmtCell(r.blMin, r.bl)}</td>
            <td>${fmtNum(r.otHours)}</td>
            <td>${r.missed}</td>
          </tr>
        `).join("")
      : `<tr><td colspan="8">ไม่พบพนักงาน</td></tr>`;

    // อัปเดตหัวตารางให้บอกชัดเจนว่ากำลังดู "ใช้ไป" หรือ "คงเหลือ"
    const ths = document.querySelectorAll("#view-summary th");
    if (ths[3]) ths[3].textContent = isRemain ? "พักร้อนคงเหลือ (AL)" : "พักร้อนที่ใช้ (AL)";
    if (ths[4]) ths[4].textContent = isRemain ? "ป่วยคงเหลือ (SL)" : "ป่วยที่ใช้ (SL)";
    if (ths[5]) ths[5].textContent = isRemain ? "กิจคงเหลือ (BL)" : "กิจที่ใช้ (BL)";

    ths.forEach((th, i) => {
      th.setAttribute("aria-sort", keys[i] === view.key ? (view.asc ? "ascending" : "descending") : "none");
    });
    if ($("sumSort")) $("sumSort").value = view.key;
    if ($("sumDir")) $("sumDir").textContent = view.asc ? "น้อย → มาก" : "มาก → น้อย";
  };

  const renderSummaryView = () => {
    injectModeSwitcher();
    rows = collect();
    const sum = (fn) => rows.reduce((s, r) => s + fn(r), 0);
    $("kpiEmployees").textContent = rows.length;
    $("kpiLeaveHours").textContent = fmtNum(sum((r) => (r.al + r.sl + r.bl) * 8));
    $("kpiOtHours").textContent = fmtNum(sum((r) => r.otHours));
    $("kpiMissedCount").textContent = sum((r) => r.missed);

    const kpiLabel = document.querySelector("#kpiLeaveHours")?.previousElementSibling;
    if (kpiLabel) {
      kpiLabel.textContent = view.leaveMode === "remain" ? "วันลาคงเหลือรวม (ชม.)" : "วันลาที่ใช้ไปรวม (ชม.)";
    }

    draw();
  };

  window.PortalRender.renderSummaryView = renderSummaryView;

  window.loadSummarySources = async function loadSummarySources({ showOverlay = true } = {}) {
    if (loading) return;
    loading = true;
    if (showOverlay) window.PortalUtils.setLoading(true, "กำลังโหลดข้อมูลสรุป...");

    const [leaveRes, otRes, timeRes] = await Promise.allSettled([
      fetch(`${API.leave}?_t=${Date.now()}`, { cache: "no-store" }).then((r) => r.json()),
      fetch(`${API.ot}?all=1&_t=${Date.now()}`, { cache: "no-store" }).then((r) => r.json()),
      fetch(`${API.time}?all=1&_t=${Date.now()}`, { cache: "no-store" }).then((r) => r.json())
    ]);

    const d = window.PortalState.data;
    if (leaveRes.status === "fulfilled") {
      const payload = leaveRes.value;
      const usedList = Array.isArray(payload?.records) ? payload.records : [];
      const balList = Array.isArray(payload?.balance) ? payload.balance : [];

      const mapRow = (r) => ({
        code: String(r.empId || r.empCode || r.code || "").trim(),
        name: String(r.name || "-").trim(),
        dept: String(r.position || r.dept || "-").trim(),
        alMin: Number(r.al) || 0,
        slMin: Number(r.sl) || 0,
        blMin: Number(r.bl) || 0,
        al: minToDay(r.al),
        sl: minToDay(r.sl),
        bl: minToDay(r.bl)
      });

      d.leaveSummary = usedList.map(mapRow).filter((x) => x.code);
      d.leaveBalance = balList.map(mapRow).filter((x) => x.code);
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
    const { ot = [], time = [] } = window.PortalState.data;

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
        ["พักร้อน (ใช้/เหลือ)", `${fmtNum(p.usedAl)}/${fmtNum(p.remAl)}`],
        ["ป่วย (ใช้/เหลือ)", `${fmtNum(p.usedSl)}/${fmtNum(p.remSl)}`],
        ["กิจ (ใช้/เหลือ)", `${fmtNum(p.usedBl)}/${fmtNum(p.remBl)}`],
        ["OT (ชม.)", fmtNum(p.otHours)],
        ["ลืมเวลา", p.missed]
      ].map(([k, v]) => `<div><span>${k}</span><strong style="font-size:1.1rem">${v}</strong></div>`).join("")}</div>` +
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
    const { leaveSummary, leaveBalance, ot, time } = window.PortalState.data;
    if (!leaveSummary?.length && !leaveBalance?.length && !ot?.length && !time?.length) {
      window.loadSummarySources({ showOverlay: false });
    } else {
      renderSummaryView();
    }
  });
})();
