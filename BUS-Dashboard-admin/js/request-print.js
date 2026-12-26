// พิมพ์ใบ OT / ใบลืมบันทึกเวลา ที่อนุมัติแล้ว (ใช้ฟอนต์จาก font.js)
const LOGO_SRC = window.SSI_LOGO_BASE64 || "./assets/LogoSSI.svg";

async function loadLogoImage(src) {
  if (!src) return null;
  if (src.startsWith("data:image/svg+xml")) {
    const svgText = decodeURIComponent(src.split(",")[1] || "");
    const blob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    try {
      return await loadLogoImage(url);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || 512;
      canvas.height = img.naturalHeight || 512;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

window.printRequest = async (kind, r) => {
  const font = window.FONT_BASE64;
  if (!font) throw new Error("ยังไม่มีฟอนต์ใน js/font.js");

  const logoPng = await loadLogoImage(LOGO_SRC);

  const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
  doc.addFileToVFS("Sarabun-Regular.ttf", font);
  doc.addFont("Sarabun-Regular.ttf", "Sarabun", "normal");
  doc.setFont("Sarabun");

  const isOt = kind === "ot";
  const prefix = String(r.empCode || "").trim().charAt(0).toUpperCase();
  const [company, address] = COMPANIES[prefix] || ["", ""];
  const orgName = company || "-";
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

  const logoSize = 18;
  const logoX = left + 4;
  const logoY = headerTop + (headerH - logoSize) / 2;
  if (logoPng) {
    doc.addImage(logoPng, "PNG", logoX, logoY, logoSize, logoSize);
  }

  const textLeftX = logoPng ? logoX + logoSize + 4 : left + 4;
  const textMaxW = companyW - (textLeftX - left) - 4;

  doc.setFontSize(12.5);
  const companyLines = doc.splitTextToSize(orgName, textMaxW);
  drawText(companyLines, textLeftX, headerTop + 8);

  if (address) {
    doc.setFontSize(8.2);
    doc.setTextColor(70, 70, 70);
    const addrLines = doc.splitTextToSize(address, textMaxW);
    doc.text(addrLines, textLeftX, headerTop + 8 + companyLines.length * 4.8 + 1);
    doc.setTextColor(0, 0, 0);
  }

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

  // 5. การลงนามและอนุมัติ (กึ่งกลางทุกบรรทัด)
  y += 10;
  doc.setFontSize(12);
  drawText("การลงนามและอนุมัติ", left, y);
  y += 3;

  const signBoxH = 38;
  doc.rect(left, y, width, signBoxH);

  doc.setFontSize(11.5);
  drawText("ลงชื่อ ...................................................... ผู้ขออนุมัติ", centerX, y + 10.5, { align: "center" });
  drawText(`( ${safe(r.name)} )`, centerX, y + 17.5, { align: "center" });
  drawText("ตำแหน่ง: พนักงาน", centerX, y + 24.5, { align: "center" });
  drawText(`วันที่: ${thaiDate(r.created)}`, centerX, y + 31.5, { align: "center" });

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

  if (!window.open(URL.createObjectURL(doc.output("blob")), "_blank")) {
    doc.save(`${r.id}.pdf`);
  }
};
