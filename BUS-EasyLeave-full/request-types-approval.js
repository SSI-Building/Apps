const REQUEST_TYPE_RULES = Object.freeze({
    LEAVE: { code: "LEAVE", label: "ใบลา", approverRoles: ["N1", "N2", "N3", "VIP"], singleStep: false },
    OT: { code: "OT", label: "โอที", approverRoles: ["N2"], singleStep: true },
    TIME_MISS: { code: "TIME_MISS", label: "ลืมบันทึกเวลา", approverRoles: ["N1"], singleStep: true }
});
function normalizeRequestType(row) {
    const raw = String(row?.requestType || row?.docType || row?.type || row?.category || "LEAVE").trim().toUpperCase();
    if (raw === "OT" || raw.includes("โอที") || raw.includes("OVERTIME")) return "OT";
    if (raw === "TIME_MISS" || raw === "TIMEMISS" || raw.includes("ลืมบันทึกเวลา") || raw.includes("บันทึกเวลา")) return "TIME_MISS";
    return "LEAVE";
}
function getCurrentUserRole() {
    const state = window.ADMIN_AUTH_STATE || window.adminAuthState || {};
    return String(state.role || state.userRole || "GUEST").trim().toUpperCase();
}
function canApproveRequestType(requestType, role = getCurrentUserRole()) {
    const rule = REQUEST_TYPE_RULES[requestType] || REQUEST_TYPE_RULES.LEAVE;
    return rule.approverRoles.includes(String(role || "").toUpperCase());
}
function renderRequestTypeBadge(requestType) {
    const rule = REQUEST_TYPE_RULES[requestType] || REQUEST_TYPE_RULES.LEAVE;
    return `<span class="req-type-badge req-type-${rule.code}">${rule.label}</span>`;
}
function renderSingleStepActionButtons(row) {
    const reqType = normalizeRequestType(row);
    if (reqType === "LEAVE") return null;
    const rule = REQUEST_TYPE_RULES[reqType];
    const role = getCurrentUserRole();
    const allowed = canApproveRequestType(reqType, role);
    const statusText = String(row?.status || "").trim().toLowerCase();
    const isFinal = ["อนุมัติแล้ว", "ไม่อนุมัติ", "approved", "rejected"].some((k) => statusText.includes(k));
    const rowId = encodeURIComponent(String(row?.id ?? row?.rowId ?? row?.timestamp ?? ""));
    if (isFinal) return `<span class="step-pill done">${rule.label}: ปิดงานแล้ว</span>`;
    if (!allowed) return `<span class="step-pill">รอ ${rule.approverRoles[0]} อนุมัติ (${rule.label})</span>`;
    return `<div class="multi-action-group">
        <button type="button" class="btn-step-approve" onclick="handleSingleStepDecision('${reqType}','${rowId}','APPROVE')">อนุมัติ${rule.label}</button>
        <button type="button" class="btn-step-reject" onclick="handleSingleStepDecision('${reqType}','${rowId}','REJECT')">ไม่อนุมัติ</button>
    </div>`;
}
async function handleSingleStepDecision(requestType, encodedId, decision) {
    const rule = REQUEST_TYPE_RULES[requestType];
    const role = getCurrentUserRole();
    if (!rule || !canApproveRequestType(requestType, role)) {
        if (window.Swal) Swal.fire("ไม่มีสิทธิ์อนุมัติ", `รายการ "${rule?.label || requestType}" ต้องเป็นระดับ ${rule?.approverRoles?.join("/")}`, "warning");
        return;
    }
    const state = window.ADMIN_AUTH_STATE || window.adminAuthState || {};
    const targetUrl = window.APPROVAL_WEB_APP_URL || window.GAS_WEB_APP_URL || window.webAppUrl || "";
    if (!targetUrl) { if (window.Swal) Swal.fire("ตั้งค่าไม่ครบ", "ไม่พบ URL ของ Web App", "error"); return; }
    const id = decodeURIComponent(encodedId);
    const res = await fetch(targetUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "singleStepApprove", requestType, approverRole: role, decision, id, approverUid: state.lineUid || "", approverName: state.displayName || "" })
    });
    const data = await res.json();
    if (!data?.ok && !data?.success) throw new Error(data?.message || "อัปเดตสถานะไม่สำเร็จ");
    if (typeof window.loadData === "function") window.loadData();
    if (window.Swal) Swal.fire("สำเร็จ", `บันทึกผลการพิจารณา${rule.label}เรียบร้อย`, "success");
}
