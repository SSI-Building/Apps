// request-types-approval.js
window.APPROVAL_WEB_APP_URL = window.APPROVAL_WEB_APP_URL || "";

const REQUEST_TYPE_RULES = Object.freeze({
  LEAVE: { code: "LEAVE", label: "การลา", approverRoles: ["N1", "N2", "N3", "VIP"], singleStep: false },
  OT: { code: "OT", label: "ขอโอที", approverRoles: ["N2"], singleStep: true },
  TIME_MISS: { code: "TIME_MISS", label: "ลืมบันทึกเวลา", approverRoles: ["N1"], singleStep: true }
});

function canApproveRow(row, currentRole) {
  const role = String(currentRole || "").trim().toUpperCase();
  if (row.type === "OT") return role === "N2";
  if (row.type === "TIME_MISS") return role === "N1";
  return REQUEST_TYPE_RULES.LEAVE.approverRoles.includes(role);
}

function requiredRoleText(row) {
  if (row.type === "OT") return "N2";
  if (row.type === "TIME_MISS") return "N1";
  return "N1-N3";
}

async function submitApprovalToGAS(payload) {
  const url = window.APPROVAL_WEB_APP_URL;
  if (!url) return { ok: true, demo: true };
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload)
  });
  return res.json();
}
