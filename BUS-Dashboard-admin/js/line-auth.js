// ล็อกอิน LINE (LIFF) และตรวจสิทธิ์แอดมิน
(() => {
  const LIFF_ID = "2007956727-8wnqDNYN";
  const API = "https://script.google.com/macros/s/AKfycbyRBD6tYLbk3LoGQNOVbSt3djBYypVDQwo0udwJLEIjtuKnGZVqv2wN6CmnrXjjBpYn/exec";
  const $ = (id) => document.getElementById(id);
  let done;
  // โมดูลอื่นรอ ready ก่อนค่อยดึงข้อมูล
  const auth = (window.PortalAuth = { user: null, ready: new Promise((r) => (done = r)) });

  const gate = (text, button) => {
    $("authText").textContent = text;
    $("btnLineLogin").hidden = button !== "login";
    $("btnLineSwitch").hidden = button !== "switch";
    $("btnRegister").hidden = button !== "switch";
  };
  const logout = () => {
    if (window.liff?.isLoggedIn()) liff.logout();
    location.reload();
  };

  const start = async () => {
    if (location.protocol === "file:") return gate("ล็อกอิน LINE ใช้ไม่ได้เมื่อเปิดจากไฟล์ในเครื่อง กรุณาเปิดผ่านลิงก์ https ของเว็บ");
    try {
      await liff.init({ liffId: LIFF_ID });
      if (!liff.isLoggedIn()) {
        // มาจาก bus-portal ให้ล็อกอินต่อเลย ไม่ต้องกดซ้ำ
        if (new URLSearchParams(location.search).has("from")) return liff.login({ redirectUri: location.origin + location.pathname });
        return gate("เข้าสู่ระบบด้วย LINE เพื่อตรวจสอบสิทธิ์ผู้อนุมัติ", "login");
      }
      const profile = await liff.getProfile();
      sessionStorage.setItem("lineUserId", profile.userId); // ให้หน้าลงทะเบียนแอดมินใช้
      const res = await fetch(`${API}?${new URLSearchParams({ action: "checkAdmin", lineUserId: profile.userId, empId: "", _t: Date.now() })}`);
      const data = await res.json();
      if (data.status !== "success") return gate(`บัญชี ${profile.displayName} ยังไม่มีสิทธิ์แอดมิน`, "switch");
      auth.user = { empId: data.empId, name: data.name, role: String(data.role).toUpperCase() };
      $("adminName").textContent = auth.user.name;
      document.querySelector(".role-chip").textContent = `ระดับ ${auth.user.role}`;
      $("authGate").hidden = true;
      done(auth.user);
    } catch (err) {
      console.error(err);
      gate(`เชื่อมต่อ LINE ไม่สำเร็จ (${err.message}) กรุณารีเฟรชหน้า`);
    }
  };

  $("btnLineLogin").addEventListener("click", () => liff.login({ redirectUri: location.href }));
  $("btnLineSwitch").addEventListener("click", logout);
  $("btnRegister").addEventListener("click", () => (location.href = "ลงทะเบียนแอดมิน.html"));
  $("btnLogout").addEventListener("click", logout);
  start();
})();
