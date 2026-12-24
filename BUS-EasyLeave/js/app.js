// app.js — แยก 3 การ์ดเมนู (ไม่มีแท็บทั้งหมด) + รองรับดูเอกสารรับรองการลา
let currentRole = "VIP";
let currentTab = "LEAVE";
let currentPage = 1;
const pageSize = 8;

let records = [
  {
    id: "L-01", empId: "KSG0290", name: "สุวิมล พรมเล็น", type: "LEAVE",
    subtype: "ลาป่วย (SL)", detail: "ปวดศีรษะ เป็นไข้",
    date: "2026-12-24", time: "08:00 - 17:00", amount: "1 วัน",
    docLabel: "ดูใบรับรองแพทย์",
    docUrl: "https://placehold.co/600x400/e0f2fe/0369a1?text=Medical+Certificate+(Demo)",
    status: "PENDING", steps: { N1: "ok", N2: "wait", N3: "wait" }
  },
  {
    id: "L-02", empId: "KSG0291", name: "เจษฎา สืบสาย", type: "LEAVE",
    subtype: "ลาป่วย (SL)", detail: "พบแพทย์ตามนัด",
    date: "2026-12-24", time: "08:00 - 17:00", amount: "1 วัน",
    docLabel: "ดูใบรับรองแพทย์",
    docUrl: "https://placehold.co/600x400/e0f2fe/0369a1?text=Medical+Certificate+(Demo)",
    status: "PENDING", steps: { N1: "ok", N2: "wait", N3: "wait" }
  },
  {
    id: "L-03", empId: "IO132", name: "เนตรนภา หินศรี", type: "LEAVE",
    subtype: "ลากิจ (BL)", detail: "ติดต่อราชการต่างจังหวัด",
    date: "2026-12-23", time: "08:00 - 17:00", amount: "1 วัน",
    docLabel: "ดูเอกสารแนบ",
    docUrl: "https://placehold.co/600x400/f1f5f9/334155?text=Attachment+Document+(Demo)",
    status: "PENDING", steps: { N1: "wait", N2: "wait", N3: "wait" }
  },
  {
    id: "L-04", empId: "PO0884", name: "ณิชาภัทร พูดเพราะ", type: "LEAVE",
    subtype: "ลาพักร้อน (AL)", detail: "พักผ่อนประจำปี",
    date: "2026-12-23", time: "08:00 - 17:00", amount: "1 วัน",
    docLabel: "", docUrl: "",
    status: "APPROVED", steps: { N1: "ok", N2: "ok", N3: "ok" }
  },
  {
    id: "O-01", empId: "S3309", name: "พนัดดา คำทะเนตร", type: "OT",
    subtype: "ขอโอที (OT)", detail: "ปฏิบัติงานคลังสินค้า",
    date: "2026-12-24", time: "17:30 - 20:30", amount: "3.0 ชม.",
    docLabel: "", docUrl: "",
    status: "PENDING", steps: { N2: "wait" }
  },
  {
    id: "T-01", empId: "IO132", name: "เนตรนภา หินศรี", type: "TIME_MISS",
    subtype: "ลืมสแกนเข้างาน", detail: "ลืมสแกนนิ้วมือตอนเข้ากะเช้า",
    date: "2026-12-23", time: "08:02 (เข้า)", amount: "-",
    docLabel: "", docUrl: "",
    status: "PENDING", steps: { N1: "wait" }
  }
];

function formatDateTH(iso) {
  if (!iso || !iso.includes("-")) return iso || "-";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function changeRole(role) {
  currentRole = role;
  document.getElementById("roleBadge").textContent = `ระดับ ${role}`;
  renderAll();
}

function switchTab(tab) {
  currentTab = tab;
  currentPage = 1;
  document.querySelectorAll(".tab-card").forEach(el => {
    el.classList.toggle("active", el.dataset.tab === currentTab);
  });
  renderAll();
}

function resetFilters() {
  document.getElementById("searchInput").value = "";
  document.getElementById("statusFilter").value = "PENDING";
  document.getElementById("sortOrder").value = "NEWEST";
  renderAll();
}

function loadData() {
  renderAll();
  Swal.fire({ toast: true, position: "top-end", icon: "success", title: "อัปเดตข้อมูลล่าสุดแล้ว", showConfirmButton: false, timer: 1400 });
}

function handleLogout() {
  Swal.fire("ออกจากระบบ", "เชื่อมกับ liff.logout() ของระบบจริง", "info");
}

function goPage(target) {
  Swal.fire("เปิดหน้าย่อย", `ลิงก์ไปยัง ${target}`, "info");
}

function openDocModal(title, url) {
  document.getElementById("docModalTitle").textContent = title || "เอกสารรับรอง / ไฟล์แนบ";
  document.getElementById("docModalBody").innerHTML = `
    <img src="${url}" alt="${title}" />
    <div style="margin-top:12px;">
      <a href="${url}" target="_blank" rel="noopener" class="btn btn-primary" style="text-decoration:none;display:inline-flex;">
        เปิดไฟล์เต็มในแท็บใหม่
      </a>
    </div>
  `;
  document.getElementById("docModal").classList.add("open");
}

function closeDocModal() {
  document.getElementById("docModal").classList.remove("open");
}

function updatePendingCounts() {
  ["LEAVE", "OT", "TIME_MISS"].forEach(type => {
    const count = records.filter(r => r.type === type && r.status === "PENDING").length;
    document.getElementById(`cnt-${type}`).textContent = count;
  });
}

async function handleDecision(id, decision) {
  const row = records.find(r => r.id === id);
  if (!row) return;
  if (!canApproveRow(row, currentRole)) {
    Swal.fire("ไม่มีสิทธิ์อนุมัติ", `รายการ "${row.subtype}" ต้องเป็นระดับ ${requiredRoleText(row)} เท่านั้น`, "warning");
    return;
  }
  const actionText = decision === "APPROVE" ? "อนุมัติ" : "ไม่อนุมัติ";
  const ok = await Swal.fire({
    title: `ยืนยัน${actionText}?`,
    text: `${row.name} (${row.subtype})`,
    icon: decision === "APPROVE" ? "question" : "warning",
    showCancelButton: true,
    confirmButtonText: "ยืนยัน",
    cancelButtonText: "ยกเลิก"
  });
  if (!ok.isConfirmed) return;

  const res = await submitApprovalToGAS({
    action: "singleStepApprove",
    requestType: row.type,
    approverRole: currentRole,
    decision,
    id: row.id
  });
  if (!res.ok) {
    Swal.fire("ผิดพลาด", res.message || "อัปเดตไม่สำเร็จ", "error");
    return;
  }

  if (row.type === "OT") row.steps.N2 = decision === "APPROVE" ? "ok" : "wait";
  if (row.type === "TIME_MISS") row.steps.N1 = decision === "APPROVE" ? "ok" : "wait";
  if (row.type === "LEAVE" && decision === "APPROVE") {
    row.steps.N1 = "ok"; row.steps.N2 = "ok"; row.steps.N3 = "ok";
  }
  row.status = decision === "APPROVE" ? "APPROVED" : "REJECTED";
  renderAll();
  Swal.fire("สำเร็จ", `${actionText}รายการของ ${row.name} เรียบร้อย`, "success");
}

function renderTableHead() {
  const thead = document.getElementById("tableHead");
  if (currentTab === "LEAVE") {
    thead.innerHTML = `<tr>
      <th>รหัสพนักงาน</th><th>ชื่อ-สกุล</th><th>ประเภทการลา</th><th>เหตุผล / รายละเอียด</th>
      <th>เอกสารแนบ</th><th>วันที่ลา</th><th>เวลา</th><th>จำนวน</th>
      <th>สถานะคำขอ</th><th>ระดับผู้อนุมัติ</th><th>ดำเนินการ</th>
    </tr>`;
  } else {
    thead.innerHTML = `<tr>
      <th>รหัสพนักงาน</th><th>ชื่อ-สกุล</th><th>ประเภทรายการ</th><th>รายละเอียด</th>
      <th>วันที่</th><th>เวลา</th><th>จำนวน/ยอด</th>
      <th>สถานะคำขอ</th><th>ระดับผู้อนุมัติ</th><th>ดำเนินการ</th>
    </tr>`;
  }
}

function renderSteps(row) {
  if (row.type === "LEAVE") {
    return `<div class="step-row">
      <span class="step-tag ${row.steps.N1 === "ok" ? "ok" : "wait"}">${row.steps.N1 === "ok" ? "✓" : "รอ"} N1</span>
      <span class="step-tag ${row.steps.N2 === "ok" ? "ok" : "wait"}">${row.steps.N2 === "ok" ? "✓" : "รอ"} N2</span>
      <span class="step-tag ${row.steps.N3 === "ok" ? "ok" : "wait"}">${row.steps.N3 === "ok" ? "✓" : "รอ"} N3</span>
    </div>`;
  }
  const req = requiredRoleText(row);
  return `<span class="step-tag ${row.status === "APPROVED" ? "ok" : "wait"}">${row.status === "APPROVED" ? `✓ ${req} อนุมัติแล้ว` : `รอ ${req} คนเดียว`}</span>`;
}

function renderDesktopActions(row) {
  if (row.status === "APPROVED") return `<span class="lock-note">อนุมัติครบถ้วน</span>`;
  if (row.status === "REJECTED") return `<span class="status-pill st-rejected">ไม่อนุมัติ</span>`;
  const req = requiredRoleText(row);
  if (!canApproveRow(row, currentRole)) return `<span class="lock-note">เฉพาะระดับ ${req}</span>`;
  return `<div class="step-row">
    <button type="button" class="btn-approve-sm" onclick="handleDecision('${row.id}','APPROVE')">✓ อนุมัติ (${currentRole})</button>
    <button type="button" class="btn-reject-sm" onclick="handleDecision('${row.id}','REJECT')">✕ ไม่อนุมัติ</button>
  </div>`;
}

function renderMobileActions(row) {
  if (row.status !== "PENDING") {
    return `<div class="lock-note">สถานะ: ${row.status === "APPROVED" ? "อนุมัติแล้ว" : "ไม่อนุมัติ"}</div>`;
  }
  if (!canApproveRow(row, currentRole)) {
    return `<div class="step-tag wait" style="text-align:center;">รอระดับ ${requiredRoleText(row)} อนุมัติ</div>`;
  }
  return `<div class="m-card-actions">
    <button type="button" class="btn-reject-lg" onclick="handleDecision('${row.id}','REJECT')">✕ ไม่อนุมัติ</button>
    <button type="button" class="btn-approve-lg" onclick="handleDecision('${row.id}','APPROVE')">✓ อนุมัติ (${currentRole})</button>
  </div>`;
}

function renderAll() {
  updatePendingCounts();
  renderTableHead();

  const labelMap = { LEAVE: "การลา (LEAVE)", OT: "ขอโอที (OT)", TIME_MISS: "ลืมบันทึกเวลา (TIME_MISS)" };
  document.getElementById("mobileListTitle").textContent = `รายการ ${labelMap[currentTab]}`;

  const q = document.getElementById("searchInput").value.trim().toLowerCase();
  const st = document.getElementById("statusFilter").value;
  const sort = document.getElementById("sortOrder").value;

  let filtered = records.filter(r => {
    const matchTab = r.type === currentTab;
    const matchSt = st === "ALL" || r.status === st;
    const matchQ = !q || r.name.toLowerCase().includes(q) || r.empId.toLowerCase().includes(q);
    return matchTab && matchSt && matchQ;
  });

  filtered.sort((a, b) => sort === "NEWEST" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date));

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  if (currentPage > totalPages) currentPage = totalPages;
  const slice = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const colSpan = currentTab === "LEAVE" ? 11 : 10;
  const tbody = document.getElementById("tableBody");
  const mCards = document.getElementById("mobileCards");

  if (!slice.length) {
    tbody.innerHTML = `<tr><td colspan="${colSpan}" style="padding:28px;color:var(--muted);">ไม่พบรายการตามตัวกรอง</td></tr>`;
    mCards.innerHTML = `<div style="text-align:center;padding:24px;color:var(--muted);">ไม่พบรายการตามตัวกรอง</div>`;
  } else {
    tbody.innerHTML = slice.map(r => {
      const stCls = r.status === "APPROVED" ? "st-approved" : r.status === "REJECTED" ? "st-rejected" : "st-pending";
      const stTxt = r.status === "APPROVED" ? "อนุมัติแล้ว" : r.status === "REJECTED" ? "ไม่อนุมัติ" : "รออนุมัติ";
      const docCell = currentTab === "LEAVE"
        ? `<td>${r.docUrl ? `<button type="button" class="btn-doc" onclick="openDocModal('${r.docLabel} - ${r.name}','${r.docUrl}')"><i class="fa-solid fa-paperclip"></i> ${r.docLabel}</button>` : `<span class="no-doc">— ไม่มี</span>`}</td>`
        : "";
      return `<tr>
        <td><strong>${r.empId}</strong></td>
        <td>${r.name}</td>
        <td>${r.subtype}</td>
        <td>${r.detail}</td>
        ${docCell}
        <td>${formatDateTH(r.date)}</td>
        <td>${r.time}</td>
        <td>${r.amount}</td>
        <td><span class="status-pill ${stCls}">${stTxt}</span></td>
        <td>${renderSteps(r)}</td>
        <td>${renderDesktopActions(r)}</td>
      </tr>`;
    }).join("");

    mCards.innerHTML = slice.map(r => {
      const docBtn = (r.type === "LEAVE" && r.docUrl)
        ? `<div><button type="button" class="btn-doc" onclick="openDocModal('${r.docLabel} - ${r.name}','${r.docUrl}')"><i class="fa-solid fa-paperclip"></i> ${r.docLabel}</button></div>`
        : "";
      return `<article class="m-card">
        <div class="m-card-title">${r.name} (${r.empId})</div>
        <div class="m-card-sub">${r.subtype} • ${r.amount}</div>
        <div class="m-card-sub">${formatDateTH(r.date)} • ${r.time}</div>
        <div class="m-card-sub">${r.detail}</div>
        ${docBtn}
        <div>${renderSteps(r)}</div>
        ${renderMobileActions(r)}
      </article>`;
    }).join("");
  }

  document.getElementById("pagination").innerHTML = Array.from({ length: totalPages }, (_, i) => i + 1)
    .map(p => `<button type="button" class="page-btn ${p === currentPage ? "active" : ""}" onclick="currentPage=${p};renderAll();">${p}</button>`)
    .join("");
}

window.addEventListener("DOMContentLoaded", renderAll);
