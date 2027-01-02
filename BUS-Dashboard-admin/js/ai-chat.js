// AI ผู้ช่วย (ย้ายจากหน้าเดิม) ใช้ข้อมูลและสิทธิ์ของเว็บใหม่
(() => {
  const AI_URL = "https://script.google.com/macros/s/AKfycbzm0zfIV6wrYiKljhPFgrENrJcieu7uMwuAURGWkLWqwmuhkFILAVkMi_UNSXG1RLer/exec";
  const LEAVE_API = "https://script.google.com/macros/s/AKfycbyRBD6tYLbk3LoGQNOVbSt3djBYypVDQwo0udwJLEIjtuKnGZVqv2wN6CmnrXjjBpYn/exec";
  const KEY = "easyLeaveAILoginSession";
  const $ = (id) => document.getElementById(id);
  const data = () => window.PortalState.data;
  const me = () => window.PortalAuth.user;
  const history = [];
  const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" });
  const day = (v) => (v && !isNaN(new Date(v)) ? new Date(v).toLocaleDateString("sv-SE") : "");
  const session = (sessionStorage.getItem("easyLeaveAISessionID") || crypto.randomUUID());
  sessionStorage.setItem("easyLeaveAISessionID", session);

  document.body.insertAdjacentHTML("beforeend", `<style>
  #aiFab { position:fixed; right:16px; bottom:calc(84px + env(safe-area-inset-bottom)); z-index:90; width:52px; height:52px; border:0; border-radius:50%; background:var(--grad); color:#fff; font-size:20px; cursor:pointer; box-shadow:var(--shadow); }
  #aiBox { position:fixed; right:16px; bottom:calc(144px + env(safe-area-inset-bottom)); z-index:95; width:min(370px,calc(100vw - 32px)); height:min(520px,calc(100dvh - 180px)); display:flex; flex-direction:column; background:var(--card); border:1px solid var(--line); border-radius:18px; box-shadow:0 24px 60px -20px rgba(30,40,110,.45); overflow:hidden; }
  #aiBox[hidden] { display:none; }
  #aiBox header { display:flex; justify-content:space-between; padding:10px 14px; background:var(--grad); color:#fff; }
  #aiBox header button { background:none; border:0; color:#fff; cursor:pointer; }
  #aiLog { flex:1; overflow:auto; padding:12px; font-size:.86rem; }
  #aiLog div.msg { white-space:pre-line; background:var(--soft); padding:8px 11px; border-radius:12px; margin:0 24px 8px 0; }
  #aiLog div.me { background:var(--brand); color:#fff; margin:0 0 8px 40px; }
  #aiLog .opts { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:8px; }
  #aiForm { display:flex; gap:6px; padding:8px; border-top:1px solid var(--line); }
  #aiForm input { flex:1; min-width:0; }
  #aiBox header, #aiBox .me { background:#2c3e50 !important; }
  #aiBox header button { width:28px; height:28px; border-radius:50%; background:rgba(255,255,255,.15); margin-left:6px; }
  #aiLog { background:#ecf0f1; }
  #aiLog div.msg { background:#f8fafc; border:1px solid var(--line); }
  #aiLog div.me { color:#fff; }
  #aiChips { display:flex; flex:none; gap:6px; overflow-x:auto; padding:8px; border-top:1px solid var(--line); }
  #aiChips button { flex:none; border-radius:20px; }
  #aiForm input { border-radius:22px; }
  #aiForm button { flex:none; width:40px; height:40px; border-radius:50%; background:#2c3e50; color:#fff; }
  .ai-chart { border-radius:22px !important; }
  .ai-chart h3 { margin:0; text-align:left; font-size:1.2rem; }
  .ai-chart p { text-align:left; font-size:.85rem; color:var(--muted); }
  .ai-tabs { display:flex; gap:4px; padding:4px; background:#f1f5f9; border-radius:12px; }
  .ai-tabs button { flex:1; border:0; background:none; padding:9px; border-radius:9px; font:inherit; font-size:.85rem; cursor:pointer; }
  .ai-tabs button.on { background:#fff; box-shadow:var(--shadow); font-weight:600; }
  #aiPie { height:300px; margin-top:12px; }
  #aiPie[hidden] { display:none; }
  #aiTop { height:300px; overflow:auto; margin-top:12px; text-align:left; font-size:.88rem; }
  #aiTop details { border:1px solid var(--line); border-radius:10px; padding:8px 10px; margin-bottom:6px; }
  #aiTop summary b { float:right; }
  .ai-stats { display:flex; justify-content:space-around; border-top:1px solid var(--line); margin-top:12px; padding-top:10px; font-size:.8rem; color:var(--muted); }
  .ai-stats b { display:block; font-size:1.15rem; color:#3498db; }
  </style>
  <button type="button" id="aiFab" aria-label="AI ผู้ช่วย"><i class="fas fa-robot"></i><b id="aiBadge" hidden style="position:absolute;top:-4px;right:-4px;background:#e11d48;border-radius:9px;padding:0 6px;font-size:11px"></b></button>
  <section id="aiBox" hidden aria-label="AI ผู้ช่วย">
    <header><strong><i class="fas fa-robot"></i> AI ผู้ช่วย</strong><span><button type="button" id="aiClear" aria-label="ล้างแชท"><i class="fas fa-trash-can"></i></button><button type="button" id="aiClose" aria-label="ปิด"><i class="fas fa-xmark"></i></button></span></header>
    <div id="aiLog" aria-live="polite"></div>
    <div id="aiChips"><button type="button" class="btn-sm">🙋 วันนี้ใครลา</button><button type="button" class="btn-sm">📈 กราฟเดือนนี้</button><button type="button" class="btn-sm">⚡ งานรอฉันอนุมัติ</button><button type="button" class="btn-sm">📊 สรุปตัวเลข</button><button type="button" class="btn-sm">✅ ช่วยอนุมัติ</button><button type="button" class="btn-sm">🖨️ พิมพ์</button></div>
    <form id="aiForm"><input id="aiInput" autocomplete="off" placeholder="พิมพ์คำถามหรือคำสั่ง" /><button class="btn-sm"><i class="fas fa-paper-plane"></i></button></form>
  </section>`);

  const say = (text, mine, options = []) => {
    const d = document.createElement("div");
    d.className = `msg${mine ? " me" : ""}`;
    d.textContent = text;
    $("aiLog").append(d);
    if (options.length) {
      const wrap = document.createElement("div");
      wrap.className = "opts";
      options.forEach((o) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "btn-sm"; b.textContent = o;
        b.onclick = () => send(o);
        wrap.append(b);
      });
      $("aiLog").append(wrap);
    }
    $("aiLog").scrollTop = $("aiLog").scrollHeight;
    return d;
  };

  const nextStep = (r) => {
    const s = String(r[10] || "").toLowerCase(), n = [25, 26, 27].map((i) => String(r[i] || ""));
    if (s === "rejected" || n.some((v) => v.includes("Rejected"))) return "REJECTED";
    if (s === "approved" || n.every(Boolean)) return "DONE";
    return !n[0] ? "N1" : !n[1] ? "N2" : "N3";
  };
  const mine = () => data().leave.filter((x) => {
    if (x.archived) return false;
    const s = nextStep(x.raw);
    return s.startsWith("N") && (me()?.role === "VIP" || me()?.role === s);
  });
  const onLeave = (date) => data().leave.filter((x) => {
    const from = day(x.raw[5]), to = day(x.raw[7]) || from;
    return from && from <= date && date <= to && nextStep(x.raw) !== "REJECTED";
  });
  const tomorrow = () => new Date(Date.now() + 864e5).toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" });
  const sayOnLeave = (label, date) => {
    const list = onLeave(date);
    say(list.length
      ? `${label}มีคนลา ${list.length} รายการครับ\n${list.map((x) => `• ${x.name} (${x.type})${nextStep(x.raw) === "DONE" ? "" : " - รออนุมัติ"}`).join("\n")}`
      : `${label}ไม่มีใบลาในระบบครับ`);
  };
  const setField = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event("input", { bubbles: true })); };
  const tab = (name) => document.querySelector(`.nav-tab[data-view="${name}"]`)?.click();
  const reload = async () => {
    const old = data().leave;
    $("btnLoadData").click();
    for (let i = 0; i < 150 && data().leave === old; i++) await new Promise((r) => setTimeout(r, 200));
    if (data().leave === old) throw new Error("โหลดข้อมูลใหม่ไม่ทันเวลา");
  };

  const stats = () => {
    const month = today().slice(0, 7);
    const rows = data().leave.filter((x) => day(x.date).startsWith(month));
    const count = (fn) => rows.filter(fn).length;
    const people = {};
    rows.forEach((x) => (people[x.name] = (people[x.name] || 0) + 1));
    return {
      month, total: rows.length,
      AL: count((x) => x.type.startsWith("AL")), SL: count((x) => x.type.startsWith("SL")), BL: count((x) => x.type.startsWith("BL")),
      approved: count((x) => nextStep(x.raw) === "DONE"), rejected: count((x) => nextStep(x.raw) === "REJECTED"),
      waitN1: count((x) => nextStep(x.raw) === "N1"), waitN2: count((x) => nextStep(x.raw) === "N2"), waitN3: count((x) => nextStep(x.raw) === "N3"),
      otPending: data().ot.filter((x) => x.status === "pending").length,
      timePending: data().time.filter((x) => x.status === "pending").length,
      top: Object.entries(people).sort((a, b) => b[1] - a[1]).slice(0, 5)
    };
  };
  const summary = () => {
    const s = stats(), cell = (l, v, c = "#2c3e50") => `<div>${l}<b style="color:${c}">${v}</b></div>`;
    say("").innerHTML = `<div class="ai-card"><h4>📊 เดือน ${s.month} · รวม ${s.total} รายการ</h4>${cell("อนุมัติครบ", s.approved, "#16a34a")}${cell("รออนุมัติ", s.waitN1 + s.waitN2 + s.waitN3, "#d97706")}${cell("ไม่อนุมัติ", s.rejected, "#dc2626")}${cell("รอ N1", s.waitN1)}${cell("รอ N2", s.waitN2)}${cell("รอ N3", s.waitN3)}${cell("🌴 พักร้อน", s.AL)}${cell("🤒 ลาป่วย", s.SL)}${cell("💼 ลากิจ", s.BL)}</div>`;
    say(`OT รอ ${s.otPending} · ลืมเวลารอ ${s.timePending}`, false, ["กราฟเดือนนี้", "งานรอฉันอนุมัติ"]);
  };

  const paid = (x) => /^AL|^SL1|^BL1/.test(x.type) || x.raw[14] === "มี";
  const KIND = { "อนุมัติลากิจ": (x) => x.type.startsWith("BL"), "อนุมัติพักร้อน": (x) => x.type.startsWith("AL"), "อนุมัติป่วยรับเงิน": (x) => x.type.startsWith("SL") && x.raw[14] === "มี", "อนุมัติป่วยไม่รับเงิน": (x) => x.type.startsWith("SL") && x.raw[14] !== "มี" };
  let approving = false;
  const approveAll = async (keep = () => true) => {
    if (approving) return say("กำลังอนุมัติอยู่ รอให้เสร็จก่อนนะครับ");
    const list = mine().filter((x) => x.id && keep(x));
    if (!list.length) return say("ไม่มีใบลาที่รอคิวของคุณครับ");
    const ok = await Swal.fire({ icon: "warning", title: `อนุมัติใบลา ${list.length} รายการ?`, text: list.slice(0, 8).map((x) => x.name).join(", ") + (list.length > 8 ? " ..." : ""), showCancelButton: true, confirmButtonText: "อนุมัติทั้งหมด", cancelButtonText: "ยกเลิก" });
    if (!ok.isConfirmed) return say("ยกเลิกแล้วครับ");
    if (approving) return;
    approving = true;
    const u = me(), vip = u.role === "VIP", total = list.length, failed = [];
    let done = 0;
    const progress = say("");
    const show = (title, now = "") => {
      const left = total - done - failed.length;
      progress.textContent = `${title}\n✅ เสร็จแล้ว ${done}/${total} รายการ\n⏳ เหลืออีก ${left} รายการ${failed.length ? `\n❌ ไม่สำเร็จ ${failed.length} รายการ` : ""}${now}`;
      $("aiLog").scrollTop = $("aiLog").scrollHeight;
    };
    try {
      for (const x of list) {
        show("กำลังอนุมัติ... อย่าเพิ่งปิดหน้านี้", `\nตอนนี้: ${x.name} (${x.type})`);
        try {
          const q = new URLSearchParams({ action: "multiStepApprove", uuid: x.id, step: vip ? "N3" : nextStep(x.raw), status: "Approved", adminName: u.name, adminRole: u.role, vipApproveAll: vip, comment: "เห็นสมควร", _t: Date.now() });
          if ((await (await fetch(`${LEAVE_API}?${q}`)).json()).status !== "success") throw new Error("บันทึกไม่สำเร็จ");
          done++;
        } catch (err) {
          console.error(err);
          failed.push(`${x.name} (${x.type})`);
        }
      }
      show(failed.length ? "ทำครบแล้ว แต่มีบางรายการไม่สำเร็จ" : "อนุมัติเสร็จครบแล้วครับ", failed.map((n) => `\n• ${n}`).join(""));
      await reload();
      say(`ตอนนี้เหลือใบลารอคุณ ${mine().length} รายการ`);
    } finally {
      approving = false;
    }
  };
  const PRINT = { "อนุมัติแล้ว": (x) => x.status === "approved", "รออนุมัติทั้งหมด": (x) => x.status === "pending", "รออนุมัติรับค่าจ้าง": (x) => x.status === "pending" && paid(x), "รออนุมัติไม่รับค่าจ้าง": (x) => x.status === "pending" && !paid(x) };
  const print = async (group, page) => {
    let list = data().leave.filter(PRINT[group]);
    if (!list.length) return say("ไม่มีรายการให้พิมพ์ครับ");
    const n = Math.ceil(list.length / 7);
    if (!page) return say(`มี ${list.length} รายการ เลือกชุดที่จะพิมพ์ (ชุดละ 7)`, false, [...Array.from({ length: n }, (_, i) => `พิมพ์ ${group} ชุด ${i + 1}`), `พิมพ์ ${group} ชุด ทั้งหมด`, "ยกเลิก"]);
    if (page !== "ทั้งหมด") list = list.slice((page - 1) * 7, page * 7);
    const doc = new window.jspdf.jsPDF();
    for (const [i, x] of list.entries()) {
      if (i) doc.addPage();
      await drawSingleLeavePage(doc, x.raw);
    }
    doc.save(`ใบลา_${group}_${page}.pdf`);
    say(`สร้าง PDF ${list.length} รายการแล้วครับ`);
  };

  // กรองเฉพาะคิวอนุมัติ
  const showQueue = (q) => {
    tab("leave");
    $("queueFilter").value = q || "";
    $("queueFilter").dispatchEvent(new Event("input", { bubbles: true }));
    say("กรองคิวให้แล้วครับ");
  };

  // กราฟวงกลม และอันดับคนลามาก
  const lib = () => window.Chart ? Promise.resolve() : new Promise((ok, no) => {
    const el = document.createElement("script");
    el.src = "https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js";
    el.onload = ok; el.onerror = () => no(new Error("โหลดกราฟไม่ได้"));
    document.head.append(el);
  });
  const COLORS = ["#3498db", "#2ecc71", "#f39c12", "#9b59b6", "#e74c3c"];
  const sliceText = { id: "sliceText", afterDatasetsDraw(c) {
    const v = c.data.datasets[0].data, sum = v.reduce((a, b) => a + b, 0), g = c.ctx;
    g.save(); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "bold 12px 'IBM Plex Sans Thai'";
    c.getDatasetMeta(0).data.forEach((arc, i) => {
      if (!v[i] || v[i] / sum < 0.05) return;
      const { x, y } = arc.tooltipPosition();
      g.fillText(v[i], x, y - 3); g.fillText(`(${Math.round((v[i] / sum) * 100)}%)`, x, y + 12);
    });
    g.restore();
  } };
  const chart = async (mode = "type") => {
    await lib();
    const month = today().slice(0, 7), s = stats(), { esc } = window.PortalUtils;
    const name = new Date(`${month}-01T00:00`).toLocaleDateString("th-TH", { month: "long", year: "numeric" });
    const rows = data().leave.filter((x) => day(x.date).startsWith(month));
    const sick = rows.filter((x) => x.type.startsWith("SL")), doc = sick.filter((x) => x.raw[14] === "มี").length;
    let pie;
    const draw = (m) => {
      pie?.destroy();
      document.querySelectorAll("[data-chart]").forEach((b) => b.classList.toggle("on", b.dataset.chart === m));
      $("aiPie").hidden = m === "top"; $("aiTop").hidden = m !== "top";
      if (m === "top") {
        const who = {};
        rows.forEach((x) => (who[x.name] ||= []).push(x));
        $("aiTop").innerHTML = Object.entries(who).sort((a, b) => b[1].length - a[1].length).map(([n, l], i) => `<details><summary>${["🥇", "🥈", "🥉"][i] || i + 1} ${esc(n)} <b>ลา ${l.length} ครั้ง</b></summary><small>${l.map((x) => esc(`${x.type} ${day(x.date)} (${x.raw[12] || "-"})${x.raw[14] === "มี" ? " 📎" : ""}`)).join("<br>")}</small></details>`).join("") || "ยังไม่มีการลาในเดือนนี้";
        return;
      }
      const [labels, values] = m === "status"
        ? [["อนุมัติครบแล้ว", "รอคิว N1", "รอคิว N2", "รอคิว N3", "ไม่อนุมัติ"], [s.approved, s.waitN1, s.waitN2, s.waitN3, s.rejected]]
        : [["ลาพักร้อน (AL)", "ลาป่วย (มีใบรับรอง)", "ลาป่วย (ไม่มีใบรับรอง)", "ลากิจ (BL)"], [s.AL, doc, sick.length - doc, s.BL]];
      pie = new Chart($("aiCanvas"), { type: "pie", plugins: [sliceText], data: { labels, datasets: [{ data: values, backgroundColor: COLORS, borderColor: "#fff" }] }, options: { maintainAspectRatio: false, plugins: { legend: { position: "bottom", labels: { usePointStyle: true } } } } });
    };
    const stat = [["ทั้งหมดเดือนนี้", s.total], ["อนุมัติแล้ว", s.approved], ["รออนุมัติ", s.waitN1 + s.waitN2 + s.waitN3], ["ไม่อนุมัติ", s.rejected]];
    Swal.fire({ width: 600, showConfirmButton: false, showCloseButton: true, customClass: { popup: "ai-chart" },
      html: `<h3>📊 กราฟสรุปการลา เดือน${name}</h3><p>คัดกรองเฉพาะข้อมูลในเดือน${name} (รวมทั้งสิ้น ${s.total} รายการ)</p>
      <div class="ai-tabs"><button data-chart="type">🏷️ ประเภทการลา</button><button data-chart="status">⏳ สถานะอนุมัติ</button><button data-chart="top">🏆 ลามากสุด</button></div>
      <div id="aiPie"><canvas id="aiCanvas"></canvas></div><div id="aiTop"></div>
      <div class="ai-stats">${stat.map(([l, v]) => `<div>${l}<b>${v}</b></div>`).join("")}</div>`,
      didOpen: (p) => { p.querySelectorAll("[data-chart]").forEach((b) => (b.onclick = () => draw(b.dataset.chart))); draw(mode); },
      willClose: () => pie?.destroy() });
  };

  const token = async (renew) => {
    const saved = JSON.parse(sessionStorage.getItem(KEY) || "null");
    if (!renew && saved && saved.empId === me().empId && saved.expiresAt > Date.now()) return saved.token;
    if (!((window.liff?.getDecodedIDToken()?.exp || 0) * 1000 > Date.now() + 60000)) throw new Error("IdToken expired");
    const idToken = window.liff.getIDToken();
    if (!idToken) throw new Error("ไม่ได้รับ LINE ID Token (ตรวจ scope openid ของ LIFF)");
    const out = await (await fetch(AI_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "createSession", idToken }) })).json();
    const t = out.sessionToken || out.token || out.data?.sessionToken;
    if (!t) throw new Error(out.message || out.error?.message || "สร้าง AI Session ไม่สำเร็จ");
    const exp = new Date(out.expiresAt || out.data?.expiresAt || 0).getTime();
    sessionStorage.setItem(KEY, JSON.stringify({ token: t, empId: me().empId, expiresAt: exp > Date.now() ? exp : Date.now() + 8 * 3600e3 }));
    return t;
  };

  const ask = async () => {
    const rows = data().leave.filter((x) => !person || x.name === person).sort((a, b) => day(b.raw[5]).localeCompare(day(a.raw[5]))).slice(0, 30).map((x) => ({ id: x.empCode, name: x.name, type: x.type, start: day(x.raw[5]), end: day(x.raw[7]), reason: x.raw[12], hasDoc: x.raw[14], queue: nextStep(x.raw) }));
    const systemPrompt = `คุณคือผู้ช่วยของ BUS EasyLeave+ ที่เป็นกันเอง ผู้ใช้คือแอดมินที่มีหน้าที่อนุมัติคำขอ ไม่ใช่ผู้พัฒนาโปรแกรม
ห้ามพูดหรือเสนอเรื่องเขียนโค้ด แก้บั๊ก Apps Script ฐานข้อมูล API การตั้งค่าระบบ หรือออกแบบ Workflow ถ้าถูกถาม ให้บอกสั้นๆ ว่าเรื่องนี้ให้ติดต่อผู้ดูแลเว็บ
งานที่ช่วยได้ในระบบมีเท่านี้: ดูว่าใครลา งานรออนุมัติ ช่วยอนุมัติใบลา สรุปตัวเลขและกราฟการลา พิมพ์ใบลา และตอบคำถามเรื่องการลา OT การลืมบันทึกเวลา ห้ามอ้างความสามารถอื่นของระบบ
คุยเรื่องทั่วไปอื่นๆ ได้ตามปกติ เช่น ข่าว ความรู้ อาหาร ท่องเที่ยว สุขภาพทั่วไป แปลภาษา ช่วยเขียนข้อความ หรือคุยเล่น
คุณไม่มีอินเทอร์เน็ต ถ้าถามข่าว ราคา หรืออากาศล่าสุด ให้บอกตรงๆ ว่าดูข้อมูลล่าสุดไม่ได้ ห้ามแต่งข่าว แล้วชวนคุยจากความรู้ทั่วไปแทน
ถ้าถามว่าคุยเรื่องอะไรดี ให้เสนอ 3 หัวข้อสั้นๆ ที่คนทั่วไปสนใจ
ตอบภาษาเดียวกับผู้ใช้ สั้นกระชับ ปกติไม่เกิน 5 บรรทัด ไม่ใช้ Markdown
เรื่องข้อมูลพนักงานและการลา ให้ใช้เฉพาะข้อมูลด้านล่าง ห้ามแต่งขึ้นเอง
ห้ามเปิดเผยรหัสผ่าน token หรือรายละเอียดระบบหลังบ้าน
วันนี้ ${today()} ผู้ใช้ ${me().name} ระดับ ${me().role}
ใบลาที่ตรงกับวันนี้: ${JSON.stringify(onLeave(today()).map((x) => ({ name: x.name, type: x.type, queue: nextStep(x.raw) })))}
สถิติเดือนนี้: ${JSON.stringify(stats())}
ใบลาที่โหลดอยู่ (สูงสุด 30): ${JSON.stringify(rows)}
ถ้าผู้ใช้สั่งควบคุมหน้าเว็บ ให้ตอบเป็น JSON อย่างเดียว:
{"action":"fetch","employeeName":"","startDate":"YYYY-MM-DD","endDate":"YYYY-MM-DD"} (ถ้าถามหาคนแต่ไม่บอกช่วงเวลา ให้ถามกลับก่อน)
{"action":"filter","type":"AL|SL|BL|","status":"pending|approved|rejected|","search":""}
{"action":"tab","name":"leave|ot|time|summary|employees"}
{"action":"summary"} {"action":"reset"}
{"action":"chart","mode":"type|status|top"} {"action":"queue","queue":"MY|N1|N2|N3|"} {"action":"sort","order":"desc|asc"}
{"action":"ask_date_range","employeeName":""}
ใช้ JSON เฉพาะตอนที่ผู้ใช้สั่งชัดเจน คำถามและการคุยทั่วไปให้ตอบเป็นข้อความปกติ`;
    const call = async (sessionToken) => (await fetch(AI_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "chatAI", sessionToken, sessionID: session, systemPrompt, chatHistory: history }) })).json();
    let out = await call(await token());
    if (/session|token|หมดอายุ/i.test(out.message || out.error?.message || "")) out = await call(await token(true));
    if (out.status === "error" || out.error) throw new Error(out.message || out.error?.message);
    return out.choices[0].message.content.trim();
  };

  const run = async (c) => {
    if (c.action === "summary") return summary();
    if (c.action === "tab") { tab(c.name); return say("เปิดหน้าให้แล้วครับ"); }
    if (c.action === "reset") { $("btnResetFilter").click(); return say("ล้างตัวกรองแล้วครับ"); }
    if (c.action === "chart") return chart(c.mode);
    if (c.action === "queue") return showQueue(c.queue);
    if (c.action === "ask_date_range") return say(`ต้องการดูข้อมูลของ ${c.employeeName} ช่วงไหนครับ`, false, ["เดือนนี้", "เดือนที่แล้ว", "ต้นปี - วันนี้"].map((r) => `ดูข้อมูล ${c.employeeName} ${r}`));
    if (c.action === "sort") {
      if (window.PortalState.sortDesc !== (c.order !== "asc")) $("btnSortOrder").click();
      return say("จัดเรียงแล้วครับ");
    }
    tab("leave");
    if (c.action === "fetch") {
      setField("startDate", c.startDate || "");
      setField("endDate", c.endDate || "");
      await reload();
      setField("searchName", c.employeeName || "");
    } else if (c.action === "filter") {
      setField("filterType", c.type || "");
      setField("filterStatus", c.status || "");
      setField("searchName", c.search || "");
    } else return say("ยังทำคำสั่งนี้ไม่ได้ครับ");
    say("กรองตารางให้แล้วครับ");
  };

  let busy = false, person = "";
  async function send(text) {
    if (!text || busy) return;
    say(text, true);
    if (!me()) return say("กรุณาเข้าสู่ระบบ LINE ก่อนครับ");
    busy = true;
    let wait;
    try {
      const m = text.match(/^พิมพ์ (\S+) ชุด (\S+)$/), q = text.match(/รอ\s*(n[123])/i);
      const found = data().leave.find((x) => text.includes(x.name.split(" ")[0]));
      if (found) person = found.name; else if (/ทุกคน|ใครบ้าง|ทั้งหมด/.test(text)) person = "";
      if (text === "อนุมัติทั้งหมด") await approveAll();
      else if (KIND[text]) await approveAll(KIND[text]);
      else if (/^(ช่วย)?อนุมัติ(หน่อย)?$/.test(text)) say("อนุมัติกลุ่มไหนครับ", false, ["อนุมัติทั้งหมด", ...Object.keys(KIND), "ยกเลิก"]);
      else if (text === "ยกเลิก") say("ยกเลิกแล้วครับ");
      else if (text === "เข้าสู่ระบบ LINE ใหม่") { liff.logout(); liff.login({ redirectUri: location.href }); }
      else if (text === "ล้างแชท") { $("aiLog").textContent = ""; history.length = 0; person = ""; }
      else if (m) await print(m[1], m[2]);
      else if (PRINT[text.replace("พิมพ์ ", "")]) await print(text.replace("พิมพ์ ", ""));
      else if (/^(ช่วย)?(ปริ้น|พิมพ์)(หน่อย)?$/.test(text)) say("พิมพ์ใบลากลุ่มไหนครับ", false, Object.keys(PRINT).map((k) => `พิมพ์ ${k}`));
      else if (/กราฟ|ชาร์ต|แผนภูมิ|chart|ลามากสุด/i.test(text)) {
        await chart(/มากสุด|อันดับ/.test(text) ? "top" : /สถานะ|คิว/.test(text) ? "status" : "type");
        say("📊 เปิดกราฟสรุปข้อมูลเดือนปัจจุบันให้แล้วครับ");
      }
      else if (/^(วันนี้|พรุ่งนี้)?\s*(มี)?\s*(ใคร|คน|กี่คน)\s*(ที่)?\s*ลา[^\d]{0,12}$|^(มี)?(ใคร|คน)ลา(บ้าง)?(ไหม|มั้ย)?\s*(วันนี้|พรุ่งนี้)/.test(text)) {
        if (text.includes("พรุ่งนี้")) sayOnLeave("พรุ่งนี้", tomorrow()); else sayOnLeave("วันนี้", today());
      }
      else if (/^สรุป/.test(text)) summary();
      else if (/รีเฟรช|โหลดใหม่/.test(text)) { await reload(); say("โหลดข้อมูลล่าสุดแล้วครับ"); }
      else if (/รีเซ็ต|ล้างค่า|แสดงทั้งหมด/.test(text)) { person = ""; await run({ action: "reset" }); }
      else if (/ส่งออก|excel/i.test(text)) { tab("leave"); $("btnSync").click(); }
      else if (/อนุมัติเอง|กรองงานฉัน/.test(text)) showQueue("MY");
      else if (q) showQueue(q[1].toUpperCase());
      else if (/^(OT|ลืมเวลา)\s*รออนุมัติ$/.test(text)) { tab(text.startsWith("OT") ? "ot" : "time"); setField("filterStatus", "pending"); say(`เปิดรายการ${text.startsWith("OT") ? " OT " : "ลืมบันทึกเวลา"}ที่รออนุมัติแล้วครับ`); }
      else if (/งานของฉัน|คิวของฉัน|รอฉัน/.test(text)) {
        const list = mine(), s = stats();
        say(`ใบลารอคุณ ${list.length} รายการ\n${list.slice(0, 8).map((x) => `• ${x.name} (${x.type})`).join("\n")}\nOT รอ ${s.otPending} · ลืมเวลารอ ${s.timePending}`, false, ["อนุมัติทั้งหมด", "อนุมัติเอง", "OT รออนุมัติ", "ลืมเวลา รออนุมัติ"]);
      }
      else if (/^(สวัสดี|วัสดี|หวัดดี|ดีครับ|ดีค่ะ|hello|hi)\s*(ครับ|ค่ะ|คับ|จ้า)?[!.\s]*$/i.test(text)) say("สวัสดีครับ ให้ช่วยอะไรดีครับ ถามเรื่องงานหรือคุยเรื่องอื่นก็ได้ครับ");
      else {
        history.push({ role: "user", content: text });
        history.splice(0, history.length - 10);
        wait = say("กำลังประมวลผล...");
        const reply = await ask();
        history.push({ role: "assistant", content: reply });
        let cmd = null;
        try { cmd = JSON.parse(reply.match(/\{[\s\S]*\}/)[0]); } catch {}
        wait.remove();
        sessionStorage.removeItem("aiRelogin");
        if (cmd?.action) await run(cmd); else {
          say(reply.replace(/\*\*|^#+ /gm, "").replace(/^\s*\* /gm, "• ").replace(/\n{3,}/g, "\n\n").trim());
        }
      }
    } catch (err) {
      wait?.remove();
      if (/IdToken|ID Token/i.test(err.message)) {
        sessionStorage.setItem("aiPending", text);
        // ต่ออายุให้เองหนึ่งครั้ง ถ้ายังไม่ผ่านค่อยให้กดปุ่ม
        if (!sessionStorage.getItem("aiRelogin")) {
          sessionStorage.setItem("aiRelogin", "1");
          say("กำลังต่ออายุการเข้าสู่ระบบ LINE สักครู่ครับ...");
          liff.logout();
          liff.login({ redirectUri: location.href });
          return;
        }
        say("การยืนยันตัวตน LINE หมดอายุ กดปุ่มเพื่อเข้าใหม่ครับ", false, ["เข้าสู่ระบบ LINE ใหม่"]);
      } else say(`ทำรายการไม่สำเร็จ: ${err.message}`);
    } finally {
      busy = false;
    }
  }

  $("aiFab").onclick = () => {
    $("aiBox").hidden = !$("aiBox").hidden;
    if (!$("aiBox").hidden && !$("aiLog").children.length)
      {
      const l = mine(), names = l.slice(0, 8).map((x) => `• ${x.name} (${x.type})${x.raw[14] === "มี" ? " 📎" : ""}`);
      if (l.length > 8) names.push(`...และอีก ${l.length - 8} รายการ`);
      if (l.length) say(`คุณ${me().name.split(" ")[0]}\nมีรายการรออนุมัติในคิวของคุณ ${l.length} รายการ:\n\n${names.join("\n")}`, false, ["อนุมัติทั้งหมด", "เดี๋ยวฉันอนุมัติเอง"]);
      else say("สวัสดีครับ! มีข้อมูลการลาส่วนไหนให้ช่วยดูหรือสรุปไหมครับ? 😊");
    }
    $("aiBadge").hidden = true;
  };
  $("aiChips").onclick = (e) => {
    const b = e.target.closest("button");
    if (b) send(b.textContent.replace(/^\S+ /, ""));
  };
  $("aiClear").onclick = () => send("ล้างแชท");
  $("aiClose").onclick = () => ($("aiBox").hidden = true);
  $("aiForm").onsubmit = (e) => {
    e.preventDefault();
    const text = $("aiInput").value.trim();
    $("aiInput").value = "";
    send(text);
  };

  // แจ้งเตือนคิวใหม่ (มีเสียง) และรีเฟรชอัตโนมัติเมื่อชีตเปลี่ยน
  const seen = new Set();
  const notify = () => {
    const list = mine(), fresh = list.filter((x) => !seen.has(x.id + nextStep(x.raw)));
    fresh.forEach((x) => seen.add(x.id + nextStep(x.raw)));
    $("aiBadge").textContent = list.length;
    if (!fresh.length || !$("aiBox").hidden) return;
    $("aiBadge").hidden = false;
    try {
      const a = new AudioContext(), o = a.createOscillator(), g = a.createGain();
      o.frequency.value = 880; g.gain.value = 0.06;
      o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + 0.3);
    } catch {}
  };
  document.head.insertAdjacentHTML("beforeend", "<style>body.quiet #loading-overlay{display:none!important}</style>");
  let print0 = "";
  window.PortalAuth.ready.then(() => {
    const pending = sessionStorage.getItem("aiPending");
    // สร้าง AI Session ไว้เลยตอนที่ Token ยังใหม่ (ใช้ได้ต่อเนื่องหลายชั่วโมง)
    token().catch(() => {}).then(() => {
      if (!pending) return;
      sessionStorage.removeItem("aiPending");
      $("aiBox").hidden = false;
      send(pending);
    });
    setInterval(async () => {
      try {
        const now = await (await fetch(`${LEAVE_API}?action=checkFingerprint&_t=${Date.now()}`, { cache: "no-store" })).text();
        if (print0 && now !== print0 && !busy && !window.Swal.isVisible()) {
          document.body.classList.add("quiet");
          try { await reload(); } finally { document.body.classList.remove("quiet"); }
        }
        print0 = now;
      } catch (err) { console.warn(err); }
      notify();
    }, 8000);
  });
})();
