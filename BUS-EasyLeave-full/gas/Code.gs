function doPost(e) {
  const body = JSON.parse(e.postData.contents || "{}");
  if (body.action === "singleStepApprove") return handleSingleStepApprove(body);
  return jsonOut({ ok: false, message: "Unsupported action" });
}
function handleSingleStepApprove(body) {
  const role = String(body.approverRole || "").toUpperCase();
  const type = String(body.requestType || "").toUpperCase();
  const requiredRole = type === "OT" ? "N2" : type === "TIME_MISS" ? "N1" : "";
  if (!requiredRole || role !== requiredRole) {
    return jsonOut({ ok: false, message: `สิทธิ์ไม่ตรง: ${type} ต้องเป็นระดับ ${requiredRole} เท่านั้น` });
  }
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheetName = type === "OT" ? "OT_Requests" : "TimeMiss_Requests";
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return jsonOut({ ok: false, message: `ไม่พบชีต ${sheetName}` });
  const lastRow = sheet.getLastRow();
  const ids = sheet.getRange(2, 1, Math.max(0, lastRow - 1), 1).getValues().flat();
  const idx = ids.findIndex((v) => String(v) === String(body.id));
  if (idx === -1) return jsonOut({ ok: false, message: "ไม่พบรายการที่ต้องการอัปเดต" });
  const rowNum = idx + 2;
  const statusText = body.decision === "APPROVE" ? "อนุมัติแล้ว" : "ไม่อนุมัติ";
  sheet.getRange(rowNum, 6).setValue(statusText);
  sheet.getRange(rowNum, 7).setValue(`${body.approverName || role} (${role})`);
  sheet.getRange(rowNum, 8).setValue(new Date());
  return jsonOut({ ok: true, status: statusText });
}
function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
