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
  </style>
  <button type="button" id="aiFab" aria-label="AI ผู้ช่วย"><i class="fas fa-robot"></i></button>
  <section id="aiBox" hidden aria-label="AI ผู้ช่วย">
    <header><strong>AI ผู้ช่วย</strong><button type="button" id="aiClose" aria-label="ปิด"><i class="fas fa-xmark"></i></button></header>
    <div id="aiLog" aria-live="polite"></div>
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
    const s = nextStep(x.raw);
    return s.startsWith("N") && (me()?.role === "VIP" || me()?.role === s);
  });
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
    const s = stats(), bar = (n) => "█".repeat(s.total ? Math.round((n / s.total) * 12) : 0);
    say(`เดือน ${s.month} (ตามข้อมูลที่โหลดอยู่) รวม ${s.total} รายการ\nพักร้อน ${bar(s.AL)} ${s.AL}\nลาป่วย ${bar(s.SL)} ${s.SL}\nลากิจ ${bar(s.BL)} ${s.BL}\nอนุมัติ ${s.approved} · ไม่อนุมัติ ${s.rejected}\nรอ N1 ${s.waitN1} · N2 ${s.waitN2} · N3 ${s.waitN3}\nOT รอ ${s.otPending} · ลืมเวลารอ ${s.timePending}\n\nลามากสุด\n${s.top.map(([n, c], i) => `${i + 1}. ${n} (${c})`).join("\n") || "-"}`);
  };

  const approveAll = async () => {
    const list = mine().filter((x) => x.id);
    if (!list.length) return say("ไม่มีใบลาที่รอคิวของคุณครับ");
    const ok = await Swal.fire({ icon: "warning", title: `อนุมัติใบลา ${list.length} รายการ?`, text: list.slice(0, 8).map((x) => x.name).join(", ") + (list.length > 8 ? " ..." : ""), showCancelButton: true, confirmButtonText: "อนุมัติทั้งหมด", cancelButtonText: "ยกเลิก" });
    if (!ok.isConfirmed) return say("ยกเลิกแล้วครับ");
    const u = me(), vip = u.role === "VIP";
    let done = 0;
    for (const x of list) {
      try {
        const q = new URLSearchParams({ action: "multiStepApprove", uuid: x.id, step: vip ? "N3" : nextStep(x.raw), status: "Approved", adminName: u.name, adminRole: u.role, vipApproveAll: vip, comment: "เห็นสมควร", _t: Date.now() });
        if ((await (await fetch(`${LEAVE_API}?${q}`)).json()).status === "success") done++;
      } catch (err) { console.error(err); }
    }
    say(`อนุมัติสำเร็จ ${done}/${list.length} รายการ`);
    await reload();
  };

  const print = async (status) => {
    const list = data().leave.filter((x) => x.status === status);
    if (!list.length) return say("ไม่มีรายการให้พิมพ์ครับ");
    const doc = new window.jspdf.jsPDF();
    for (const [i, x] of list.entries()) {
      if (i) doc.addPage();
      await drawSingleLeavePage(doc, x.raw);
    }
    doc.save(`ใบลา_${status}.pdf`);
    say(`สร้าง PDF ${list.length} รายการแล้วครับ`);
  };

  const token = async (renew) => {
    const saved = JSON.parse(sessionStorage.getItem(KEY) || "null");
    if (!renew && saved && saved.empId === me().empId && saved.expiresAt > Date.now()) return saved.token;
    const idToken = window.liff?.getIDToken();
    if (!idToken) throw new Error("ไม่ได้รับ LINE ID Token (ตรวจ scope openid ของ LIFF)");
    const out = await (await fetch(AI_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "createSession", idToken }) })).json();
    const t = out.sessionToken || out.token || out.data?.sessionToken;
    if (!t) throw new Error(out.message || out.error?.message || "สร้าง AI Session ไม่สำเร็จ");
    const exp = new Date(out.expiresAt || out.data?.expiresAt || 0).getTime();
    sessionStorage.setItem(KEY, JSON.stringify({ token: t, empId: me().empId, expiresAt: exp > Date.now() ? exp : Date.now() + 8 * 3600e3 }));
    return t;
  };

  const ask = async () => {
    const rows = data().leave.slice(0, 30).map((x) => ({ id: x.empCode, name: x.name, type: x.type, start: day(x.raw[5]), end: day(x.raw[7]), reason: x.raw[12], hasDoc: x.raw[14], queue: nextStep(x.raw) }));
    const systemPrompt = `คุณคือ AI HR Assistant ของ BUS EasyLeave วันนี้ ${today()} ผู้ใช้ ${me().name} ระดับ ${me().role}
สถิติเดือนนี้: ${JSON.stringify(stats())}
ใบลาที่โหลดอยู่ (สูงสุด 30): ${JSON.stringify(rows)}
ถ้าผู้ใช้สั่งควบคุมหน้าเว็บ ให้ตอบเป็น JSON อย่างเดียว:
{"action":"fetch","employeeName":"","startDate":"YYYY-MM-DD","endDate":"YYYY-MM-DD"} (ถ้าถามหาคนแต่ไม่บอกช่วงเวลา ให้ถามกลับก่อน)
{"action":"filter","type":"AL|SL|BL|","status":"pending|approved|rejected|","search":""}
{"action":"tab","name":"leave|ot|time|summary|employees"}
{"action":"summary"} {"action":"reset"}
คำถามทั่วไปให้ตอบเป็นข้อความปกติ`;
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

  let busy = false;
  async function send(text) {
    if (!text || busy) return;
    say(text, true);
    if (!me()) return say("กรุณาเข้าสู่ระบบ LINE ก่อนครับ");
    busy = true;
    let wait;
    try {
      if (/^อนุมัติทั้งหมด/.test(text)) await approveAll();
      else if (/กราฟ|สรุป/.test(text)) summary();
      else if (/งานของฉัน|คิวของฉัน|รอฉัน/.test(text)) {
        const list = mine();
        say(list.length ? list.map((x) => `• ${x.name} (${x.type}) ${day(x.date)}`).join("\n") : "ไม่มีงานค้างในคิวครับ", false, list.length ? ["อนุมัติทั้งหมด"] : []);
      } else if (/^(ปริ้น|พิมพ์)$/.test(text)) say("พิมพ์ใบลากลุ่มไหนครับ", false, ["พิมพ์ที่อนุมัติแล้ว", "พิมพ์ที่รออนุมัติ"]);
      else if (/^พิมพ์ที่/.test(text)) await print(text.includes("รอ") ? "pending" : "approved");
      else {
        history.push({ role: "user", content: text });
        history.splice(0, history.length - 10);
        wait = say("กำลังประมวลผล...");
        const reply = await ask();
        history.push({ role: "assistant", content: reply });
        let cmd = null;
        try { cmd = JSON.parse(reply.match(/\{[\s\S]*\}/)[0]); } catch {}
        wait.remove();
        if (cmd?.action) await run(cmd); else say(reply);
      }
    } catch (err) {
      wait?.remove();
      say(`ทำรายการไม่สำเร็จ: ${err.message}`);
    } finally {
      busy = false;
    }
  }

  $("aiFab").onclick = () => {
    $("aiBox").hidden = !$("aiBox").hidden;
    if (!$("aiBox").hidden && !$("aiLog").children.length)
      say(`สวัสดีครับ มีใบลารอคิวคุณ ${mine().length} รายการ`, false, ["งานของฉัน", "สรุปเดือนนี้", "พิมพ์"]);
  };
  $("aiClose").onclick = () => ($("aiBox").hidden = true);
  $("aiForm").onsubmit = (e) => {
    e.preventDefault();
    const text = $("aiInput").value.trim();
    $("aiInput").value = "";
    send(text);
  };
})();
