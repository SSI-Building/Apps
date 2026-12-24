function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || "{}");
    if (body.action === "singleStepApprove") return handleSingleStepApprove(body);
    return jsonOut({ ok: false, message: "Unsupported action" });
  } catch (err) {
    return jsonOut({ ok: false, message: String(err) });
  }
}

function handleSingleStepApprove(body) {
  const type = String(body.requestType || "").trim().toUpperCase();
  const role = String(body.approverRole || "").trim().toUpperCase();
  const decision = String(body.decision || "").trim().toUpperCase();
  const requiredRole = type === "OT" ? "N2" : type === "TIME_MISS" ? "N1" : "";

  if (requiredRole && role !== requiredRole) {
    return jsonOut({ ok: false, message: `ไม่มีสิทธิ์อนุมัติ: ${type} ต้องเป็นระดับ ${requiredRole} เท่านั้น` });
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheetName = type === "OT" ? "OT_Requests" : type === "TIME_MISS" ? "TimeMiss_Requests" : "Leave_Requests";
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return jsonOut({ ok: false, message: `ไม่พบชีต ${sheetName}` });

  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return jsonOut({ ok: false, message: "ยังไม่มีข้อมูลในชีต" });

  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues().flat();
  const idx = ids.findIndex(v => String(v) === String(body.id));
  if (idx === -1) return jsonOut({ ok: false, message: "ไม่พบรายการ ID: " + body.id });

  const rowNum = idx + 2;
  const statusText = decision === "APPROVE" ? "อนุมัติแล้ว" : "ไม่อนุมัติ";
  sheet.getRange(rowNum, 6).setValue(statusText);
  sheet.getRange(rowNum, 7).setValue(`${body.approverName || role} (${role})`);
  sheet.getRange(rowNum, 8).setValue(new Date());

  return jsonOut({ ok: true, status: statusText });
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
