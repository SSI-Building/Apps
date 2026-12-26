// เพิ่ม แก้ไข ลบ รายชื่อพนักงาน (เชื่อม Google Sheets ผ่าน Apps Script)
(() => {
  const API_URL = "https://script.google.com/macros/s/AKfycbxugz12niWboiiUoDsPNcY8kT0DpTJuNSn-Kxcqz2CRkyJaQHgOTenHbs8KWMSCePBN1Q/exec";
  const $ = (id) => document.getElementById(id);
  const { esc } = window.PortalUtils;
  let list = [], message = "กำลังโหลดข้อมูล...", editingId = null, deletingId = null, toastTimer;

  const toast = (text, type = "success") => {
    $("toast").textContent = text;
    $("toast").className = `toast show ${type}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("toast").classList.remove("show"), 3500);
  };

  // วันที่ -> YYYY-MM-DD
  const iso = (v) => {
    const s = String(v || "").trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const th = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (th) return `${th[3]}-${th[2].padStart(2, "0")}-${th[1].padStart(2, "0")}`;
    const d = new Date(s);
    return s && !isNaN(d) ? d.toLocaleDateString("sv-SE") : "";
  };
  const showDate = (v) => (iso(v) ? iso(v).split("-").reverse().join("/") : v || "-");
  const days = (minutes) => {
    const d = Number(minutes || 0) / 480;
    return Number.isFinite(d) ? +d.toFixed(1) : 0;
  };
  const annual = (e) => {
    if (Number(e.AL) > 0) return days(e.AL);
    const s = iso(e.startDate);
    return s && (Date.now() - new Date(s + "T00:00")) / 86400000 >= 365 ? 6 : 0;
  };
  const tenure = (v) => {
    const s = iso(v);
    const start = new Date(s + "T00:00"), now = new Date();
    if (!s || start > now) return "-";
    let y = now.getFullYear() - start.getFullYear(), m = now.getMonth() - start.getMonth(), d = now.getDate() - start.getDate();
    if (d < 0) { m--; d += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
    if (m < 0) { y--; m += 12; }
    return [y && `${y} ปี`, m && `${m} เดือน`, d && `${d} วัน`].filter(Boolean).join(" ") || "0 วัน";
  };

  const draw = () => {
    const q = $("empSearch").value.trim().toLowerCase();
    const rows = list.filter((e) => `${e.empId} ${e.fullname} ${e.position}`.toLowerCase().includes(q));
    $("empCount").textContent = list.length;
    $("tbody-employees").innerHTML = rows.length
      ? rows.map((e) => `<tr><td>${esc(e.empId)}</td><td>${esc(e.fullname)}</td><td>${esc(e.position || "-")}</td><td>${esc(showDate(e.startDate))}</td><td>${annual(e)}</td><td>${days(e.SL)}</td><td>${days(e.BL)}</td><td>${tenure(e.startDate)}</td><td><div class="row-actions"><button type="button" class="btn-sm" data-edit="${esc(e.empId)}"><i class="fas fa-pen"></i> แก้ไข</button><button type="button" class="btn-sm danger" data-delete="${esc(e.empId)}"><i class="fas fa-trash"></i> ลบ</button></div></td></tr>`).join("")
      : `<tr><td colspan="9">${esc(message || "ไม่พบรายชื่อพนักงาน")}</td></tr>`;
  };
  window.PortalRender.renderEmployeesView = draw;

  const load = async () => {
    try {
      const res = await fetch(API_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error("รูปแบบข้อมูลไม่ตรง");
      list = data.reverse();
      message = "";
    } catch (err) {
      console.error(err);
      message = "โหลดข้อมูลไม่สำเร็จ กรุณารีเฟรชหน้า";
      if (list.length) toast(message, "error");
    }
    draw();
  };

  // ส่งคำสั่ง add / edit / delete
  const send = async (body, button, done) => {
    button.disabled = true;
    try {
      const res = await fetch(API_URL, { method: "POST", body: JSON.stringify(body) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      if (!/สำเร็จ|เรียบร้อย/.test(text)) throw new Error(text);
      toast(text);
      done();
      await load();
      window.reloadSummary?.();
    } catch (err) {
      toast(`เกิดข้อผิดพลาด: ${err.message}`, "error");
    } finally {
      button.disabled = false;
    }
  };

  const read = (ids) => {
    const [empId, startDate, fullname, position, sl, bl] = ids.map((id) => $(id).value.trim());
    if (!empId || !startDate || !fullname || !position) return toast("กรุณากรอกช่องที่มี * ให้ครบ", "error");
    return { empId, startDate, fullname, position, SL: Number(sl) * 480, BL: Number(bl) * 480 };
  };
  const taken = (id, except) => id !== except && list.some((e) => String(e.empId) === id);

  // ฟอร์มเพิ่ม
  const form = $("employeeForm");
  const position = $("empPositionInput");
  const chips = [...form.querySelectorAll(".chip")];
  const mark = () => chips.forEach((c) => c.setAttribute("aria-pressed", String(c.textContent === position.value)));
  chips.forEach((c) => c.addEventListener("click", () => { position.value = c.textContent; mark(); }));
  position.addEventListener("input", mark);
  form.addEventListener("reset", () => setTimeout(mark));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = read(["empCodeInput", "empStartInput", "empNameInput", "empPositionInput", "empSlInput", "empBlInput"]);
    if (!data) return;
    if (taken(data.empId)) return toast(`มีรหัส ${data.empId} อยู่แล้ว`, "error");
    send({ action: "add", ...data }, form.querySelector('[type="submit"]'), () => form.reset());
  });

  // แก้ไข และลบ
  $("tbody-employees").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-edit], [data-delete]");
    if (!btn) return;
    const id = btn.dataset.edit ?? btn.dataset.delete;
    const emp = list.find((x) => String(x.empId) === id);
    if (!emp) return;
    if (btn.dataset.delete !== undefined) {
      deletingId = emp.empId;
      $("deleteText").textContent = `ลบ ${emp.empId} - ${emp.fullname} ใช่หรือไม่? ข้อมูลใน Entitlement, Records และ Balance จะถูกลบทั้งหมด`;
      $("deletePassword").value = ""; // ต้องป้อนรหัสใหม่ทุกครั้ง
      $("deleteModal").hidden = false;
      $("deletePassword").focus();
      return;
    }
    editingId = String(emp.empId);
    $("editCode").value = emp.empId;
    $("editStart").value = iso(emp.startDate);
    $("editName").value = emp.fullname || "";
    $("editPosition").value = emp.position || "";
    $("editSl").value = Number(emp.SL || 0) / 480;
    $("editBl").value = Number(emp.BL || 0) / 480;
    $("editModal").hidden = false;
  });

  $("editForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const data = read(["editCode", "editStart", "editName", "editPosition", "editSl", "editBl"]);
    if (!data) return;
    if (taken(data.empId, editingId)) return toast(`มีรหัส ${data.empId} อยู่แล้ว`, "error");
    send({ action: "edit", oldEmpId: editingId, ...data }, $("saveEdit"), () => ($("editModal").hidden = true));
  });
  $("confirmDelete").addEventListener("click", () => {
    const password = $("deletePassword").value.trim();
    if (!password) return toast("กรุณาป้อนรหัสผ่าน", "error");
    send({ action: "delete", empId: deletingId, password }, $("confirmDelete"), () => {
      $("deletePassword").value = "";
      $("deleteModal").hidden = true;
    });
  });
  $("deletePassword").addEventListener("keydown", (e) => { if (e.key === "Enter") $("confirmDelete").click(); });

  document.querySelectorAll("[data-close]").forEach((b) =>
    b.addEventListener("click", () => ($(b.dataset.close).hidden = true)));
  $("empSearch").addEventListener("input", draw);
  window.PortalAuth.ready.then(load);
})();
