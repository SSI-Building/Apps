// จำกัดการยื่นคำขอย้อนหลัง (ลา / โอที / ลืมบันทึกเวลา) ไม่เกิน 3 วัน
(() => {
  const ENABLED = false; // เปิดใช้: เปลี่ยนเป็น true / ปิดใช้: false
  if (!ENABLED) return;
  const MAX_BACK_DAYS = 3;
  const FIELDS = ['leaveStart', 'otDate', 'timeDate'];
  const MESSAGE = `ไม่สามารถยื่นคำขอย้อนหลังเกิน ${MAX_BACK_DAYS} วัน`;

  // วันแรกที่ยังยื่นได้ (ตามเวลาไทย) รูปแบบ YYYY-MM-DD
  const earliest = () => {
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
    const d = new Date(`${today}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - MAX_BACK_DAYS);
    return d.toISOString().slice(0, 10);
  };
  // ปีต่ำกว่า 2000 คือยังพิมพ์ปีไม่ครบ
  const tooOld = input => input && input.value >= '2000' && input.value < earliest();

  const warn = input => {
    const first = earliest().split('-').reverse().join('/');
    input.value = '';
    if (input.id === 'leaveStart' && typeof calcLeaveDuration === 'function') calcLeaveDuration();
    Swal.fire('แจ้งเตือน', `${MESSAGE} (เลือกได้ตั้งแต่ ${first} เป็นต้นไป)`, 'warning');
  };

  // แจ้งทันทีที่เลือกวันที่
  document.addEventListener('change', e => {
    if (FIELDS.includes(e.target.id) && tooOld(e.target)) warn(e.target);
  });

  // ตรวจซ้ำตอนกดส่ง เผื่อเปิดหน้าค้างไว้ข้ามวัน
  document.addEventListener('submit', e => {
    const input = [...e.target.querySelectorAll('input[type="date"]')].find(i => FIELDS.includes(i.id) && tooOld(i));
    if (!input) return;
    e.preventDefault();
    e.stopPropagation();
    warn(input);
  }, true);

  // ข้อความแจ้งใต้ช่องวันที่
  FIELDS.forEach(id => {
    const label = document.getElementById(id)?.closest('label');
    label?.insertAdjacentHTML('beforeend', `<small style="display:block;margin-top:4px;opacity:.8">ยื่นย้อนหลังได้ไม่เกิน ${MAX_BACK_DAYS} วัน</small>`);
  });
})();
