window.BUS_TABLE_STATE = window.BUS_TABLE_STATE || { allRows: [], filteredRows: [], page: 1, pageSize: 15, requestTypeFilter: "ALL" };
function bindRequestTypeFilter() {
    const sel = document.getElementById("requestTypeFilter");
    if (!sel || sel.dataset.bound) return;
    sel.dataset.bound = "1";
    sel.addEventListener("change", () => {
        window.BUS_TABLE_STATE.requestTypeFilter = sel.value || "ALL";
        window.BUS_TABLE_STATE.page = 1;
        applyRequestTypeAndRender();
    });
}
function applyRequestTypeAndRender(rows) {
    if (Array.isArray(rows)) window.BUS_TABLE_STATE.allRows = rows;
    const typeFilter = window.BUS_TABLE_STATE.requestTypeFilter || "ALL";
    window.BUS_TABLE_STATE.filteredRows = (window.BUS_TABLE_STATE.allRows || []).filter((row) => typeFilter === "ALL" || normalizeRequestType(row) === typeFilter);
    renderDataTable();
}
function renderStatusCell(row) {
    const status = String(row?.status || "รออนุมัติ");
    const lower = status.toLowerCase();
    const cls = lower.includes("อนุมัติแล้ว") || lower.includes("approved") ? "status-approved" : lower.includes("ไม่อนุมัติ") || lower.includes("rejected") ? "status-rejected" : "status-pending";
    return `<span class="${cls}">${status}</span>`;
}
function renderActionCell(row) {
    const reqType = normalizeRequestType(row);
    if (reqType === "OT" || reqType === "TIME_MISS") return renderSingleStepActionButtons(row);
    const rowId = encodeURIComponent(String(row?.id ?? row?.rowId ?? row?.timestamp ?? ""));
    return `<div class="multi-action-group">
        <button type="button" class="btn-step-approve" onclick="window.approveLeaveStep?.('${rowId}','APPROVE')">อนุมัติ</button>
        <button type="button" class="btn-step-reject" onclick="window.approveLeaveStep?.('${rowId}','REJECT')">ไม่อนุมัติ</button>
    </div>`;
}
function renderDataTable() {
    bindRequestTypeFilter();
    const tbody = document.querySelector("#dataTable tbody");
    if (!tbody) return;
    const { filteredRows, page, pageSize } = window.BUS_TABLE_STATE;
    const slice = filteredRows.slice((page - 1) * pageSize, page * pageSize);
    if (!slice.length) { tbody.innerHTML = `<tr><td colspan="7">ไม่พบข้อมูลตามเงื่อนไข</td></tr>`; return; }
    tbody.innerHTML = slice.map((row) => {
        const reqType = normalizeRequestType(row);
        return `<tr>
            <td data-label="ประเภท">${renderRequestTypeBadge(reqType)}</td>
            <td data-label="ชื่อ-สกุล">${row?.name || row?.employeeName || "-"}</td>
            <td data-label="วันที่">${row?.date || row?.leaveDate || row?.timestamp || "-"}</td>
            <td data-label="รายละเอียด">${row?.reason || row?.detail || row?.note || "-"}</td>
            <td data-label="สถานะ"><div class="status-cell-content">${renderStatusCell(row)}</div></td>
            <td data-label="ดำเนินการ"><div class="action-cell-content">${renderActionCell(row)}</div></td>
            <td class="delete-col-cell" data-label="ลบ"><button type="button" class="btn-delete-record" onclick="window.deleteRecord?.('${encodeURIComponent(String(row?.id ?? ""))}')">ลบ</button></td>
        </tr>`;
    }).join("");
}
window.renderDataTable = renderDataTable;
window.applyRequestTypeAndRender = applyRequestTypeAndRender;
