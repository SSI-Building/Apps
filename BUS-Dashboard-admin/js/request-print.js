// พิมพ์ใบ OT / ใบลืมบันทึกเวลา ที่อนุมัติแล้ว (ใช้ฟอนต์จาก font.js และชื่อบริษัทจาก leave-print.js)
window.printRequest = (kind, r) => {
  const font = window.FONT_BASE64;
  if (!font) throw new Error("ยังไม่มีฟอนต์ใน js/font.js");
  const doc = new window.jspdf.jsPDF();
  doc.addFileToVFS("Sarabun-Regular.ttf", font);
  doc.addFont("Sarabun-Regular.ttf", "Sarabun", "normal");
  doc.setFont("Sarabun");
  const center = { align: "center" };
  const text = (t, x, y, o) => doc.text(String(t || "-"), x, y, o);
  const thaiDate = (v) => formatDateThailand(String(v || "").replace(" ", "T"));

  const [company, address] = COMPANIES[String(r.empCode)[0]] || ["", ""];
  if (company) {
    doc.setFontSize(20); text(company, 105, 16, center);
    doc.setFontSize(11); text(address, 105, 22, center);
  }
  doc.setFontSize(18);
  text(kind === "ot" ? "ใบขออนุมัติทำงานล่วงเวลา (OT)" : "ใบขอปรับปรุงเวลา (ลืมบันทึกเวลา)", 105, 36, center);

  const rows = [
    ["เลขที่คำขอ", r.id], ["ชื่อ - สกุล", r.name], ["รหัสพนักงาน", r.empCode], ["แผนก / ฝ่าย", r.dept],
    ["วันที่ยื่นคำขอ", thaiDate(r.created)],
    ...(kind === "ot"
      ? [["วันที่ทำ OT", thaiDate(r.date)], ["เวลา", `${r.start || "-"} - ${r.end || "-"}`], ["รวมชั่วโมง", `${r.hours} ชั่วโมง`]]
      : [["วันที่เกิดเหตุ", thaiDate(r.date)], ["ประเภทรอบ", r.type], ["เวลาที่ขอปรับ", r.time]]),
    [kind === "ot" ? "รายละเอียดงาน" : "เหตุผล", r.reason], ["ความเห็นผู้อนุมัติ", r.remark]
  ];
  doc.setFontSize(14);
  let y = 50;
  rows.forEach(([label, value]) => {
    const lines = doc.splitTextToSize(String(value || "-"), 125);
    const height = 4 + lines.length * 7;
    doc.rect(15, y, 50, height);
    doc.rect(65, y, 130, height);
    text(label, 19, y + 7.5);
    doc.text(lines, 68, y + 7.5);
    y += height;
  });

  // ช่องลงชื่อ
  y += 25;
  const sign = (x, name, role, date) => {
    text("ลงชื่อ ..................................................", x, y, center);
    text(`( ${name || "-"} )`, x, y + 9, center);
    text(role, x, y + 17, center);
    text(`วันที่ ${date || "........................"}`, x, y + 25, center);
  };
  sign(55, r.name, "ผู้ขออนุมัติ", thaiDate(r.created));
  sign(155, r.approver, `ผู้อนุมัติ (${kind === "ot" ? "N2" : "N1"})`, thaiDate(r.approvedAt));

  if (!window.open(URL.createObjectURL(doc.output("blob")), "_blank")) doc.save(`${r.id}.pdf`);
};
