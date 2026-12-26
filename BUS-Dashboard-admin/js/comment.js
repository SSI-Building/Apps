// หน้าต่างความเห็นด่วน ใช้ร่วมกันทั้งการลา OT และลืมบันทึกเวลา (คืน null ถ้ากดยกเลิก)
window.askComment = async (approve, title, kind = "leave") => {
  const presets = approve
    ? ["เห็นสมควร", "เห็นสมควรอนุมัติ", "อนุมัติตามเสนอ", "รับทราบและเห็นสมควร", kind === "leave" ? "อนุญาตให้ลาได้" : "อนุญาตตามคำขอ"]
    : ["ไม่เห็นสมควร", "งานเร่งด่วน ไม่สามารถอนุมัติได้", "เอกสารประกอบไม่ครบถ้วน", kind === "leave" ? "เกินสิทธิ์การลา" : "ข้อมูลไม่ถูกต้อง"];
  const chips = presets.map((t) => `<button type="button" class="chip">💬 ${t}</button>`).join("");
  const result = await Swal.fire({
    title: window.PortalUtils.esc(title),
    html: `<div class="quick-comment">
      <label>1. คลิกเลือกความเห็นด่วน (ไม่ต้องพิมพ์เอง):</label>
      <div class="chips">${chips}</div>
      <label for="quickText">2. หรือพิมพ์/แก้ไขความเห็นเพิ่มเติม:</label>
      <input type="text" id="quickText" autocomplete="off" value="${presets[0]}">
    </div>`,
    showCancelButton: true,
    confirmButtonText: approve ? "ยืนยันอนุมัติ" : "ยืนยันไม่อนุมัติ",
    cancelButtonText: "ยกเลิก",
    confirmButtonColor: approve ? "#0f9f6e" : "#d6294a",
    didOpen: (popup) => popup.querySelectorAll(".quick-comment .chip").forEach((chip, i) =>
      chip.addEventListener("click", () => (popup.querySelector("#quickText").value = presets[i]))),
    preConfirm: () => document.getElementById("quickText").value.trim() || presets[0]
  });
  return result.isConfirmed ? result.value : null;
};
