// พิมพ์ใบลา PDF
window.formatDateThailand = (v) => {
  if (!v) return "";
  const d = new Date(v);
  return isNaN(d) ? v : d.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok" });
};

window.printLeave = async (rowData) => {
  if (typeof drawSingleLeavePage !== "function") throw new Error("ยังไม่ได้วางฟังก์ชัน drawSingleLeavePage ใน js/leave-print.js");
  const doc = new window.jspdf.jsPDF();
  await drawSingleLeavePage(doc, rowData);
  if (!window.open(URL.createObjectURL(doc.output("blob")), "_blank")) doc.save(`ใบลา_${rowData[1]}.pdf`);
};

// ===== วาดใบลา (จัดวางตามแบบฟอร์มหน้าเดิม) =====
const COMPANIES = {
  M: ["ห้างหุ้นส่วนจำกัด แม่รำพึง ดี แอนด์ ที บีสชิเนส", "89 หมู่ 5 ต.แม่รำพึง อ.บางสะพาน จ.ประจวบคีรีขันธ์ 77140 โทร. 0-3289-2264, 0-3254-8267"],
  P: ["ห้างหุ้นส่วนจำกัด พชรพล บางสะพาน", "35/6 หมู่ 6 ต.แม่รำพึง อ.บางสะพาน จ.ประจวบคีรีขันธ์ 77140 โทร. 087-9063162, 032-692447"],
  I: ["บริษัท ทัศนพงศ์ ธุรกิจ จำกัด", "121 หมู่ 5 ต.กำเนิดนพคุณ อ.บางสะพาน จ.ประจวบคีรีขันธ์ 77140 โทร. 032-693326"],
  T: ["ห้างหุ่นส่วนจำกัด ทองหลาง กรุ๊ป", "115/15 หมู่ 6 ต.แม่รำพึง อ.บางสะพาน จ.ประจวบคีรีขันธ์ 77140 โทร. 086-1711018"],
  K: ["ห้างหุ้นส่วนจำกัด เขาสีเสียดซัพพลายกรุ๊ป", "115/15 หมู่ที่ 6, ตำบลแม่รำพึง อำเภอบางสะพาน จังหวัดประจวบคีรีขันธ์ 77140"]
};
const IMAGE_API = "https://script.google.com/macros/s/AKfycbzfMQdmiwDMNo34oa5UPzo8vZRw_d3t3rcuwS_HnxBIfxutlgo9jCOpBW4JN5di3YObgQ/exec";

// ดึงรูปจาก Drive เป็น Base64 (ถ้าไม่ได้คืนค่าว่าง)
async function driveImage(url) {
  const id = String(url || "").match(/[-\w]{25,}/)?.[0];
  if (!id) return "";
  try {
    const data = await (await fetch(`${IMAGE_API}?id=${id}`)).text();
    return data.startsWith("data:image") ? data : "";
  } catch (err) {
    console.error("โหลดรูปไม่ได้:", err);
    return "";
  }
}

async function drawSingleLeavePage(doc, row) {
  const v = (i) => String(row[i] ?? "");
  const font = window.FONT_BASE64;
  if (!font || font.length < 100) throw new Error("ยังไม่มีฟอนต์ใน js/font.js");
  doc.addFileToVFS("Sarabun-Regular.ttf", font.replace(/^data:.*?,/, "").replace(/\s/g, ""));
  doc.addFont("Sarabun-Regular.ttf", "Sarabun", "normal");
  doc.setFont("Sarabun");

  const center = { align: "center" }, right = { align: "right" };
  const text = (t, x, y, o) => doc.text(String(t), x, y, o);
  const size = (n) => doc.setFontSize(n);
  const line2 = ".......................", line4 = ".....................................", lineL = "...........................................";
  const field = (label, labelX, y, x, dots, value) => {
    text(label, labelX, y, right);
    text(dots, x, y + 2);
    text(value, x + doc.getTextWidth(dots) / 2, y, center);
  };
  const box = (x, y, checked) => {
    doc.rect(x, y, 5, 5, "S");
    if (!checked) return;
    const old = doc.getFontSize();
    doc.setFont("ZapfDingbats");
    size(17);
    text("3", x + 0.8, y + 4.6);
    doc.setFont("Sarabun");
    size(old);
  };

  const name = v(1), empId = v(0), type = v(4).slice(0, 2), paper = v(14);
  const start = formatDateThailand(row[5]), end = formatDateThailand(row[7]), created = formatDateThailand(row[11]);
  const pageWidth = doc.internal.pageSize.getWidth();
  const [company, address] = COMPANIES[empId[0]] || ["", ""];

  size(20); text(company, pageWidth / 2, 15, center);
  size(12); text(address, pageWidth / 2, 20, center);
  size(16); text("ใบลาหยุดงาน ( LEAVE APPLICATION )", pageWidth / 2, 38, center);
  size(14);
  doc.rect(15, 42, 180, 30, "S");
  field("ชื่อ - สกุล", 33, 52, 34, lineL, name);
  text("(พนักงาน)", 70, 52);
  field("รหัสพนักงาน", 163, 52, 164, line2, empId);
  field("ตำแหน่ง", 33, 64, 34, lineL, v(2));
  field("ฝ่าย", 100, 64, 101, line2, v(3));
  field("กะ", 163, 64, 164, line2, "Day");

  text("ประเภทการลา", 40, 82, right);
  size(12);
  [["ลาป่วย(SL)", type === "SL"], ["ลาป่วยอุบัติเหตุจากการทำงาน(AW/L)"], ["ลากิจ Business Leave(BL)", type === "BL"], ["ลาคลอด(MT/L)"]]
    .forEach(([label, on], i) => { box(50, 85 + i * 12, on); text(label, 57, 88.5 + i * 12); });
  [["ลาพักร้อนประจำปี (AL)", type === "AL"], ["ลาอุปสมบท/ประกอบพิธีฮัจย์(PR/L)"], ["ลาเพื่อรับราชการทหาร(ML/L)"], ["ลาอื่นๆ Other"]]
    .forEach(([label, on], i) => { box(125, 85 + i * 12, on); text(label, 132, 88.5 + i * 12); });

  size(14);
  text("เหตุผลที่ขอลา", 40, 135, right);
  text(v(12), 43, 135);
  text(".".repeat(175), 41, 137);
  field("ลาตั้งแต่วันที่", 40, 147, 42, line4, start);
  field("เวลา", 80, 147, 82, line2, v(6));
  field("ถึงวันที่", 120, 147, 122, line4, end);
  field("เวลา", 160, 147, 162, line2, v(8));

  const parts = (m) => {
    m = Number(m) || 0;
    return [Math.floor(m / 480), Math.floor((m % 480) / 60), Math.round(m % 60)];
  };
  const total = parts(row[9]).map((n, i) => (n ? `${n} ${["วัน", "ชั่วโมง", "นาที"][i]}` : "")).filter(Boolean).join(" ");
  field("จำนวนวันลา", 40, 159, 42, line4, total);
  text("เอกสารประกอบ", 137, 159, right);
  box(147, 155.5, paper === "มี");
  box(167, 155.5, paper === "ไม่มี");
  size(12); text("มี", 157, 159, right); text("ไม่มี", 180, 159, right);

  // ตารางสิทธิการลา
  const top = 170, h = 6, bottom = top + h * 8;
  const cols = [40, 47, 54, 61, 68, 75, 82, 89, 96], mid = (15 + cols[0]) / 2, half = (mid + cols[0]) / 2;
  for (let i = 0; i <= 8; i++) {
    if ([3, 4, 6, 7].includes(i)) { size(10); text(".".repeat(132), mid, top + i * h + 1); }
    else doc.line(15, top + i * h, 103, top + i * h);
  }
  doc.line(15, top, 15, bottom);
  doc.line(103, top, 103, bottom);
  cols.forEach((x) => doc.line(x, top + h, x, bottom));
  doc.line(mid, top + h * 2, mid, bottom);
  size(11);
  text("สิทธิลาที่ใช้/สิทธิลาคงเหลือ", 59, top + h - 2, center);
  text("รายการ", 27.5, top + h * 2 - 2, center);
  ["SL", "AL", "AW/L", "PR/L", "BL", "ML/L", "MT/L", "OTH", "Total"].forEach((t, i) =>
    text(t, (cols[i] + (cols[i + 1] ?? 103)) / 2, top + h * 2 - 2, center));
  text("ลาสะสม", 17, top + h * 3.5);
  text("คงเหลือ", 17, top + h * 6.5);
  const rowY = [h * 3 - 2, h * 4 - 1.2, h * 5 - 2, h * 6 - 2, h * 7 - 1.2, h * 8 - 2].map((n) => top + n);
  ["วัน", "ชั่วโมง", "นาที", "วัน", "ชั่วโมง", "นาที"].forEach((t, i) => text(t, half, rowY[i], center));
  // [คอลัมน์ในชีต, ตำแหน่ง x, แถวเริ่ม]
  [[16, 43.5, 0], [15, 50.5, 0], [17, 71.5, 0], [18, 99.5, 0], [21, 43.5, 3], [20, 50.5, 3], [22, 71.5, 3], [23, 99.5, 3]]
    .forEach(([col, x, first]) => parts(row[col]).forEach((n, i) => n > 0 && text(n, x, rowY[first + i], center)));

  // กรอบความเห็น N2 / N3
  const info = (raw) => {
    const [main, comment] = String(raw || "").split("|").map((s) => s.trim());
    const m = main.match(/^(Approved|Rejected)\s*\((.+)\)$/i);
    return { name: m ? m[2].trim() : main, comment: comment || (m && m[1].toLowerCase() === "rejected" ? "ไม่เห็นสมควร" : "เห็นสมควร") };
  };
  size(14);
  doc.rect(15, 225, 180, 55, "S");
  doc.line(15, 235, 195, 235);
  doc.line(105, 225, 105, 280);
  [[0, "ความเห็นผู้บังคับบัญชา", 45, "(รับทราบ)", info(row[26])], [90, "ความเห็นผู้มีอํานาจอนุมัติระดับส่วน/ฝ่าย", 33, "(อนุมัติ)", info(row[27])]]
    .forEach(([dx, title, titleX, word, a]) => {
      text(title, dx + titleX, 231);
      text("ความเห็น .............................................................................", dx + 20, 245);
      text(`ลงชื่อ ............................................................. ${word}`, dx + 25, 253);
      text("(                                              )", dx + 32, 261);
      text("วันที่ .............................................................", dx + 26, 269);
      if (!a.name) return;
      text(a.comment, dx + 60, 244, center);
      text(a.name, dx + 57, 252, center);
      text(a.name, dx + 57, 260.5, center);
      text(created, dx + 57, 268, center);
    });

  // ลายเซ็นพนักงาน
  const signMid = 131 + doc.getTextWidth(lineL) / 2;
  text("ลงชื่อ", 130, 183.5, right);
  text(lineL, 131, 185.5);
  text("(พนักงาน)", 180, 183.5, right);
  text(`( ${name} )`, signMid, 190.5, center);
  text(`วันที่ ${created}`, signMid, 197.5, center);
  const sign = await driveImage(row[13]);
  if (sign) doc.addImage(sign, "JPEG", signMid - 12.5, 177, 25, 10);

  // แผ่นที่ 2: เอกสารแนบ
  const attached = paper === "มี" ? await driveImage(row[24]) : "";
  if (!attached) return;
  doc.addPage();
  size(16); text(`เอกสารประกอบการลา - ${name} (${empId})`, pageWidth / 2, 18, center);
  size(12); text(`วันที่ลา: ${start} ถึง ${end}`, pageWidth / 2, 25, center);
  const img = doc.getImageProperties(attached);
  const scale = Math.min(180 / img.width, 245 / img.height);
  const w = img.width * scale;
  doc.addImage(attached, attached.includes("image/png") ? "PNG" : "JPEG", (pageWidth - w) / 2, 32, w, img.height * scale);
}
