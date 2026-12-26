// พิมพ์ใบ OT / ใบลืมบันทึกเวลา ที่อนุมัติแล้ว (ใช้ฟอนต์จาก font.js)
// หัวกระดาษ (โลโก้อยู่ใน js/logo.js)
const HEAD_TH = "บริษัท สหวิริยาสตีลอินดัสตรี จำกัด (มหาชน)";
const HEAD_EN = "SAHAVIRIYA STEEL INDUSTRIES PUBLIC COMPANY LIMITED";

function loadLogoImage(src) {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || 512;
      canvas.height = img.naturalHeight || 512;
      canvas.getContext("2d").drawImage(img, 0, 0);
      resolve({ data: canvas.toDataURL("image/png"), ratio: canvas.width / canvas.height });
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

window.printRequest = async (kind, r) => {
  const font = window.FONT_BASE64;
  if (!font) throw new Error("ยังไม่มีฟอนต์ใน js/font.js");

  // เปิดหน้าต่างไว้ก่อน เบราว์เซอร์จะได้ไม่บล็อกหลังรอโหลดโลโก้
  const preview = window.open("", "_blank");
  const logo = await loadLogoImage(window.SSI_LOGO_BASE64);

  const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
  doc.addFileToVFS("Sarabun-Regular.ttf", font);
  doc.addFont("Sarabun-Regular.ttf", "Sarabun", "normal");
  doc.setFont("Sarabun");

  const isOt = kind === "ot";
  const prefix = String(r.empCode || "").trim().charAt(0).toUpperCase();
  const orgName = COMPANIES[prefix]?.[0] || "-";
  const thaiDate = (v) => formatDateThailand(String(v || "").replace(" ", "T"));
  const safe = (v) => String(v || "-");

  const left = 15;
  const right = 195;
  const width = right - left;
  const centerX = (left + right) / 2;

  const drawText = (val, x, y, opts) => doc.text(safe(val), x, y, opts);

  // 1. กล่องหัวกระดาษด้านบน (ซ้าย: โลโก้ + ชื่อบริษัท/ที่อยู่, ขวา: เลขที่เอกสาร/วันที่/สถานะ)
  const headerTop = 12;
  const headerH = 26;
  const metaW = 58;
  const companyW = width - metaW;

  doc.setDrawColor(40, 40, 40);
  doc.setLineWidth(0.35);
  doc.rect(left, headerTop, companyW, headerH);
  doc.rect(left + companyW, headerTop, metaW, headerH);

  // โลโก้จัดให้อยู่ในกรอบ 18x18 มม. โดยคงสัดส่วน
  if (logo) {
    const w = Math.min(18, 18 * logo.ratio), h = w / logo.ratio;
    doc.addImage(logo.data, "PNG", left + 4 + (18 - w) / 2, headerTop + (headerH - h) / 2, w, h);
  }

  const textLeftX = logo ? left + 26 : left + 4;
  const textMaxW = companyW - (textLeftX - left) - 3;
  const fit = (val, size, y) => {
    doc.setFontSize(size);
    const w = doc.getTextWidth(val);
    if (w > textMaxW) doc.setFontSize((size * textMaxW) / w);
    doc.text(val, textLeftX, y);
  };
  fit(HEAD_TH, 13.5, headerTop + 12);
  fit(HEAD_EN, 9, headerTop + 18.5);

  const metaX = left + companyW + 3;
  doc.setFontSize(9.5);
  drawText(`เลขที่เอกสาร: ${safe(r.id)}`, metaX, headerTop + 7.5);
  drawText(`วันที่ยื่นคำขอ: ${thaiDate(r.created)}`, metaX, headerTop + 14.5);
  const statusText = r.status === "approved" ? "อนุมัติแล้ว / Approved" : safe(r.status);
  drawText(`สถานะ: ${statusText}`, metaX, headerTop + 21.5);

  // 2. ชื่อฟอร์ม
  let y = 49;
  doc.setFontSize(17);
  drawText(isOt ? "ใบขออนุมัติทำงานล่วงเวลา (OT)" : "ใบขอปรับปรุงเวลา (ลืมบันทึกเวลา)", centerX, y, { align: "center" });

  y += 6.5;
  doc.setFontSize(10);
  doc.setTextColor(80, 80, 80);
  drawText(
    isOt ? "OVERTIME REQUEST FORM" : "TIME ADJUSTMENT REQUEST FORM (FORGOT TO CLOCK IN/OUT)",
    centerX,
    y,
    { align: "center" }
  );
  doc.setTextColor(0, 0, 0);

  // ฟังก์ชันวาดตารางแต่ละหมวด
  const labelW = 48;
  const valueW = width - labelW;

  const drawSectionTable = (title, rows) => {
    y += 10;
    doc.setFontSize(12);
    drawText(title, left, y);
    y += 3;

    rows.forEach(([label, value]) => {
      doc.setFontSize(11.5);
      const lines = doc.splitTextToSize(safe(value), valueW - 8);
      const rowH = Math.max(9.5, lines.length * 5.8 + 4);

      doc.setFillColor(244, 246, 249);
      doc.rect(left, y, labelW, rowH, "FD");
      doc.setFillColor(255, 255, 255);
      doc.rect(left + labelW, y, valueW, rowH, "FD");

      drawText(label, left + 4, y + 6.5);
      doc.text(lines, left + labelW + 4, y + 6.5);
      y += rowH;
    });
  };

  // 3. หมวดข้อมูลผู้ขออนุมัติ
  drawSectionTable(isOt ? "ข้อมูลผู้ขออนุมัติ" : "ข้อมูลผู้ขอปรับปรุงเวลา", [
    ["เลขที่คำขอ", r.id],
    ["ชื่อ - สกุล", r.name],
    ["รหัสพนักงาน", r.empCode],
    ["สังกัด", orgName]
  ]);

  // 4. หมวดรายละเอียด
  drawSectionTable(
    isOt ? "รายละเอียดการทำงานล่วงเวลา" : "รายละเอียดการขอปรับปรุงเวลา",
    isOt
      ? [
          ["วันที่ยื่นคำขอ", thaiDate(r.created)],
          ["วันที่ปฏิบัติงาน OT", thaiDate(r.date)],
          ["เวลาปฏิบัติงาน", `${safe(r.start)} - ${safe(r.end)}`],
          ["รวมจำนวนชั่วโมง", `${safe(r.hours)} ชั่วโมง`],
          ["รายละเอียดงาน", r.reason],
          ["ความเห็นผู้อนุมัติ / ข้อเสนอแนะ", r.remark]
        ]
      : [
          ["วันที่ยื่นคำขอ", thaiDate(r.created)],
          ["วันที่เกิดเหตุ", thaiDate(r.date)],
          ["ประเภทรอบ", r.type],
          ["เวลาที่ขอปรับ", r.time],
          ["เหตุผล", r.reason],
          ["ความเห็นผู้อนุมัติ / ข้อเสนอแนะ", r.remark]
        ]
  );

// 5. การลงนามและอนุมัติ (1 คน / กึ่งกลางทุกบรรทัด)
  y += 10;
  doc.setFontSize(12);
  drawText("การลงนามและอนุมัติ", left, y);
  y += 3;

  const signBoxH = 35;
  doc.rect(left, y, width, signBoxH);

  const approverName = safe(r.approver);
  const approveDate = thaiDate(r.approvedAt);
  const signLine = ".............................................";
  const suffix = "(ผู้อนุมัติ)";

  doc.setFontSize(11.5);

  // วาดบรรทัดหลักให้กึ่งกลางกล่อง แล้ววางชื่อผู้อนุมัติไว้กลางเส้นประ
  const prefixText = "ลงชื่อ ";
  const lineBlock = `${prefixText}${signLine} ${suffix}`;
  const totalW = doc.getTextWidth(lineBlock);
  const blockStartX = centerX - totalW / 2;

  doc.text(prefixText, blockStartX, y + 12);
  doc.text(signLine, blockStartX + doc.getTextWidth(prefixText), y + 12);
  doc.text(suffix, blockStartX + doc.getTextWidth(`${prefixText}${signLine} `), y + 12);

  const lineMidX =
    blockStartX +
    doc.getTextWidth(prefixText) +
    doc.getTextWidth(signLine) / 2;
  drawText(approverName, lineMidX, y + 10.5, { align: "center" });

  drawText(`( ${approverName} )`, centerX, y + 20.5, { align: "center" });
  drawText(`วันที่: ${approveDate}`, centerX, y + 29, { align: "center" });

  // 6. ฟุตเตอร์
  const footerY = 282;
  doc.setFontSize(9.5);
  doc.setTextColor(80, 80, 80);
  drawText(isOt ? "FM-HR-OT-001 Rev.02" : "FM-HR-TM-002 Rev.02", left, footerY);
  drawText(
    isOt ? "แบบฟอร์มใบขออนุมัติทำงานล่วงเวลา (OT)" : "แบบฟอร์มใบขอปรับปรุงเวลา (ลืมบันทึกเวลา)",
    right,
    footerY,
    { align: "right" }
  );
  doc.setTextColor(0, 0, 0);

  if (preview) preview.location = URL.createObjectURL(doc.output("blob"));
  else doc.save(`${r.id}.pdf`);
};
