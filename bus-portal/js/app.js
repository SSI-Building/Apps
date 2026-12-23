// ===== ตั้งค่า LIFF & Google Apps Script URLs =====
const AUTH_CONFIG = {
  LIFF_ID: "2007956727-6V7DrnMD",
  USER_CHECK_URL: "https://script.google.com/macros/s/AKfycbwSxcMHSXrDnhvE8XeL4PElr_3P2fCj27_hkXRgBqh8npe0emiLUuubiUWBPezeLrp6_g/exec",
  USER_REG_URL: "https://script.google.com/macros/s/AKfycbwMq4Q9FzB3lMWbRe5nf9sALQzd7Of_Aig6y1UeRNqkGG0fiHH4ZKHotuS__ilr5dEl_A/exec",
  ADMIN_CHECK_URL: "https://script.google.com/macros/s/AKfycbwZdaR0GvIhfCTJBAlOFg7JjmPos84fZCcFGRmGG2iwsOfbzFsDooNn0eX_JU6w6P4vYQ/exec",
  ADMIN_REG_URL: "https://script.google.com/macros/s/AKfycbzyaJ59p3ftHgGh9IWj625cJ5t6AamOGuSJG_Lf0VfHiYeDeIlpCiPz5DWnCbOR2bLuYw/exec"
};

const SESSION_KEY = 'portal-session';
let pendingLineUserId = '';
let MOCK_USER = { empId: "-", name: "พนักงาน", position: "-", dept: "-", role: "user" };

// ===== Helper พื้นฐาน =====
const $ = id => document.getElementById(id);
const val = id => $(id).value;
const thaiDate = (d=new Date(), o={day:'numeric',month:'short',year:'numeric'}) => new Intl.DateTimeFormat('th-TH',o).format(d);
const svg = p => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const ICONS = {
  leave: svg('<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M16 2v4M8 2v4M3 10h18m-12 5 2 2 4-4"/>'),
  ot: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>'),
  time: svg('<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>')
};

const escapeHtml = s => String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
function formatDate(d){ if(!d) return '-'; const dt=new Date(d); return isNaN(dt)?d:`${String(dt.getDate()).padStart(2,'0')}/${String(dt.getMonth()+1).padStart(2,'0')}/${dt.getFullYear()}`; }
function formatMinutes(m){
  const n=Number(m)||0, d=Math.floor(n/480), r=n%480, h=Math.floor(r/60), mm=r%60;
  return [d?`${d} วัน`:'', h?`${h} ชม.`:'', mm?`${mm} นาที`:''].filter(Boolean).join(' ') || '0 นาที';
}

// ===== ระบบ Auth (Login / Register / Logout) =====
function switchAuthView(viewId){
  ['authLoginView','authRegUserView','authRegAdminView'].forEach(id => {
    const el = $(id);
    if (el) el.hidden = (id !== viewId);
  });
}

function showAuthTab(id){
  document.querySelectorAll('[data-atab]').forEach(b=>{
    const on = b.dataset.atab === id;
    b.setAttribute('aria-pressed', on);
    $(b.dataset.atab).hidden = !on;
  });
}

function showLoading(show, text='กำลังดำเนินการ...'){
  if ($('loadingText')) $('loadingText').textContent = text;
  if ($('loading-screen')) $('loading-screen').classList.toggle('hidden', !show);
}

function enterApp(user){
  MOCK_USER = { ...user };
  $('employeeName').textContent = user.name || user.empId || 'พนักงาน';
  
  // จัดการข้อความใต้ชื่อ ไม่ให้มีจุดห้อยท้ายถ้าไม่มี empId
  const roleLabel = user.role === 'admin' ? 'Admin' : 'Employee';
  $('employeeMeta').textContent = user.empId ? `${roleLabel} · ${user.empId}` : roleLabel;

  // แสดงรูปโปรไฟล์ LINE ถ้ามี (ถ้าไม่มีจะแสดงไอคอนเดิม)
  const avatarEl = $('userAvatar');
  if (avatarEl) {
    if (user.pictureUrl) {
      avatarEl.innerHTML = `<img src="${user.pictureUrl}" alt="Profile" style="width:100%;height:100%;object-fit:cover;display:block">`;
    } else {
      avatarEl.innerHTML = `<span aria-hidden="true"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></span>`;
    }
  }

  $('authScreen').classList.add('hidden');
  $('mainApp').classList.remove('hidden');
  openPage('homePage');
}

// 1. ล็อคอินด้วย LINE LIFF (ใช้ร่วมกันทั้ง User และ Admin)
async function loginWithLine(role){
  showLoading(true, role === 'admin' ? 'กำลังตรวจสอบสิทธิ์ Admin...' : 'กำลังเชื่อมต่อ LINE...');
  try {
    await liff.init({ liffId: AUTH_CONFIG.LIFF_ID });
    if (!liff.isLoggedIn()) {
      liff.login();
      return;
    }

    const profile = await liff.getProfile();
    const lineUserId = profile.userId;
    pendingLineUserId = lineUserId;
    sessionStorage.setItem('lineUserId', lineUserId);

    if (role === 'user') {
      const res = await fetch(AUTH_CONFIG.USER_CHECK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `lineUserId=${encodeURIComponent(lineUserId)}`
      });
      const result = await res.json();

      if (result.result === "success") {
        const user = {
          empId: result.empId || result.employeeId || '',
          name: result.name || profile.displayName || 'พนักงาน',
          position: result.position || '-',
          dept: result.dept || '-',
          pictureUrl: profile.pictureUrl || '',
          lineUserId,
          role: 'user'
        };
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
        enterApp(user);
        showToast(`ยินดีต้อนรับ ${user.name}`);
      } else {
        switchAuthView('authRegUserView');
        showToast('ไม่พบข้อมูล กรุณาลงทะเบียน');
      }
    } else {
      const res = await fetch(`${AUTH_CONFIG.ADMIN_CHECK_URL}?lineUserId=${encodeURIComponent(lineUserId)}`);
      const result = await res.json();

      if (result.result === "success") {
        const admin = {
          empId: result.empId || 'ADMIN',
          name: result.name || profile.displayName || 'Admin',
          position: 'ผู้ดูแลระบบ',
          dept: 'Admin',
          pictureUrl: profile.pictureUrl || '',
          lineUserId,
          role: 'admin'
        };
        sessionStorage.setItem("adminName", admin.name);
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(admin));
        enterApp(admin);
        // หากต้องการให้เด้งไปไฟล์ Admin.html เดิม ให้เอาคอมเมนต์บรรทัดล่างออก:
        // window.location.href = "Admin.html";
      } else {
        switchAuthView('authRegAdminView');
        showToast('ไม่พบสิทธิ์ Admin กรุณาลงทะเบียน');
      }
    }
  } catch (e) {
    console.error(e);
    Swal.fire('เกิดข้อผิดพลาด', `ไม่สามารถเชื่อมต่อ LINE Login (${role}) ได้`, 'error');
  } finally {
    showLoading(false);
  }
}

// 2. Admin ล็อคอินด้วย Username / Password
function handleAdminPasswordLogin(e){
  e.preventDefault();
  const username = val('adminUsername').trim();
  const password = val('adminPassword').trim();
  showLoading(true, 'กำลังตรวจสอบรหัสผ่าน...');

  setTimeout(() => {
    showLoading(false);
    if (username === "adminbus" && password === "abc@12345") {
      const admin = { empId: 'ADMIN', name: 'Admin BUS', position: 'ผู้ดูแลระบบ', dept: 'Admin', role: 'admin' };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(admin));
      enterApp(admin);
      // หรือเปิดหน้าเดิม: window.location.href = "Addmin.html";
    } else {
      showToast('รหัสผ่านหรือชื่อผู้ใช้ไม่ถูกต้อง');
    }
  }, 400);
}

// 3. ลงทะเบียน User / Admin
async function submitRegister(e, role){
  e.preventDefault();
  const empId = val(role === 'admin' ? 'regAdminEmpId' : 'regUserEmpId').trim();
  const lineUserId = pendingLineUserId || sessionStorage.getItem('lineUserId') || '';

  if (!empId || !lineUserId) {
    return showToast('ไม่พบ Employee ID หรือ LineUserID');
  }

  const url = role === 'admin' ? AUTH_CONFIG.ADMIN_REG_URL : AUTH_CONFIG.USER_REG_URL;
  showLoading(true, 'กำลังส่งข้อมูลลงทะเบียน...');

  try {
    const formData = new URLSearchParams();
    formData.append("employeeId", empId);
    formData.append("lineUserId", lineUserId);

    const res = await fetch(url, { method: "POST", body: formData });
    const result = await res.json();

    if (result.result === "success") {
      Swal.fire('สำเร็จ', role === 'admin' ? 'ลงทะเบียน Admin สำเร็จ!' : 'ลงทะเบียนพนักงานสำเร็จ!', 'success');
      e.target.reset();
      switchAuthView('authLoginView');
    } else {
      Swal.fire('ลงทะเบียนไม่สำเร็จ', result.message || 'กรุณาตรวจสอบรหัสพนักงานอีกครั้ง', 'error');
    }
  } catch (err) {
    console.error(err);
    Swal.fire('เกิดข้อผิดพลาด', 'ไม่สามารถส่งข้อมูลลงทะเบียนได้', 'error');
  } finally {
    showLoading(false);
  }
}

// 4. ออกจากระบบ
function handleLogout(){
  Swal.fire({
    title: 'ออกจากระบบ?',
    showCancelButton: true,
    confirmButtonText: 'ออกจากระบบ',
    cancelButtonText: 'ยกเลิก',
    confirmButtonColor: '#ef4444'
  }).then(res => {
    if (!res.isConfirmed) return;
    sessionStorage.removeItem(SESSION_KEY);
    if (typeof liff !== 'undefined' && liff.isLoggedIn && liff.isLoggedIn()) {
      liff.logout();
    }
    $('mainApp').classList.add('hidden');
    $('authScreen').classList.remove('hidden');
    switchAuthView('authLoginView');
    showToast('ออกจากระบบเรียบร้อย');
  });
}

// ตรวจสอบ Session ตอนเปิดเว็บ
function checkAuthSession(){
  try {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved) {
      enterApp(JSON.parse(saved));
      return;
    }
  } catch(e){}
  $('mainApp').classList.add('hidden');
  $('authScreen').classList.remove('hidden');
  switchAuthView('authLoginView');
}

// ===== ระบบเวลา, Toast และการสลับหน้า =====
function tick(){
  const now = new Date();
  $('clock').textContent = now.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
  $('todayText').textContent = thaiDate(now,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
}
let toastTimer;
function showToast(msg){
  $('toast').textContent = msg; $('toast').classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(()=>$('toast').classList.remove('show'),2500);
}

function openPage(id){
  ['homePage','leavePage','otPage','timePage','profilePage'].forEach(p=>$(p).classList.toggle('hidden',p!==id));
  document.querySelectorAll('[data-nav]').forEach(n=>n.classList.toggle('active',n.dataset.nav===id));
  window.scrollTo(0,0);
  if(id==='homePage') renderRecentAll();
}
function openLeaveHub(tabId='leaveTabQuota'){ openPage('leavePage'); showLeaveTab(tabId); }
function openOtHub(tabId='otTabForm'){ openPage('otPage'); showOtTab(tabId); }
function openTimeHub(tabId='timeTabForm'){ openPage('timePage'); showTimeTab(tabId); }
const goHome = () => openPage('homePage');

function showTab(id){
  document.querySelectorAll('[data-tab]').forEach(b=>{
    const on=b.dataset.tab===id; b.setAttribute('aria-pressed',on); $(b.dataset.tab).hidden=!on;
  });
}

// หน้าหลัก: รวมทุกคำขอแบบย่อ แตะแล้วเด้งไปที่ประวัติของระบบนั้นๆ
function renderRecentAll(){
  const stBadge = s => s==='approved'?['อนุมัติแล้ว','approved']:s==='rejected'?['ไม่อนุมัติ','rejected']:['รออนุมัติ','pending'];
  const combined = [];

  leaveHistoryRows.forEach(r => combined.push({
    kind: 'leave', date: r[11]||r[5], title: leaveTypeName(r[4]),
    sub: `${formatDate(r[5])} · ${formatMinutes(r[9])}`, status: String(r[10]||'pending').toLowerCase(),
    go: "openLeaveHub('leaveTabHistory')"
  }));
  otHistoryRows.forEach(r => combined.push({
    kind: 'ot', date: r.created||r.date, title: 'ขอทำโอที',
    sub: `${formatDate(r.date)} · ${r.start}-${r.end} น.`, status: r.status,
    go: "openOtHub('otTabHistory')"
  }));
  timeHistoryRows.forEach(r => combined.push({
    kind: 'time', date: r.created||r.date, title: r.type,
    sub: `${formatDate(r.date)} เวลา ${r.time} น.`, status: r.status,
    go: "openTimeHub('timeTabHistory')"
  }));

  combined.sort((a,b) => String(b.date).localeCompare(String(a.date)));

  $('recentList').innerHTML = combined.map(item => {
    const [stText, stCls] = stBadge(item.status);
    return `<div class="card item ${item.kind} clickable" onclick="${item.go}">
      <div class="top">
        <span class="ico">${ICONS[item.kind]}</span>
        <span class="grow"><b>${escapeHtml(item.title)}</b><small>${item.sub}</small></span>
        <span class="status ${stCls}">${stText}</span>
      </div>
    </div>`;
  }).join('') || '<div class="card empty">ยังไม่มีคำขอ</div>';
}

// เมนูหลัก Bento
$('menu').innerHTML = [
  ['leave','ลางาน','สิทธิ์ลา · ยื่นใบลา · ประวัติ',"openLeaveHub('leaveTabQuota')"],
  ['ot','ขอทำโอที','ยื่นคำขอ · ประวัติ',"openOtHub('otTabForm')"],
  ['time','ลืมบันทึกเวลา','แจ้งแก้ไข · ประวัติ',"openTimeHub('timeTabForm')"]
].map(([t,n,d,fn]) => `<button type="button" class="row ${t}" onclick="${fn}"><span class="ico">${ICONS[t]}</span><span class="grow"><b>${n}</b><small>${d}</small></span></button>`).join('');

// ===== ระบบ Theme & Background (ต้นแบบ Glass) =====
const BG_KEY='portal-bg',THEME_KEY='portal-theme',AUTO_THEME_KEY='portal-auto-theme';
const DEFAULT={accent:'#3ddc97',accent2:'#c6f36b',tone:0,bg:'#0c1210',card:'#17211d',see:12};
const ACCENTS=[['#3ddc97','เขียว'],['#60a5fa','ฟ้า'],['#a78bfa','ม่วง'],['#f472b6','ชมพู'],['#fb923c','ส้ม'],['#facc15','เหลือง']];
const TONES=[['#0c1210','#17211d','เขียวเข้ม'],['#0b1020','#171e33','กรมท่า'],['#140f1c','#231a30','ม่วงเข้ม'],['#101010','#1d1d1d','ดำ'],
  ['#f3f6f4','#ffffff','ขาว'],['#fbf4e8','#fffdf8','ครีม'],['#eaf4fd','#ffffff','ฟ้าอ่อน'],['#0c1210','#17211d','โปร่งใส']];
let theme={...DEFAULT};
let autoThemeEnabled = true;
try {
  const savedAuto = localStorage.getItem(AUTO_THEME_KEY);
  if (savedAuto !== null) autoThemeEnabled = savedAuto === '1';
} catch (e) {}
if ($('autoThemeToggle')) $('autoThemeToggle').checked = autoThemeEnabled;

const isHex=s=>/^#[0-9a-f]{6}$/i.test(s);
const toHex=(...c)=>'#'+c.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(h,t,target=255)=>{const to=Array.isArray(target)?target:[target,target,target];return toHex(...rgb(h).map((v,i)=>v+(to[i]-v)*t))};
const lum=h=>rgb(h).map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));

function rgbToHsl(r,g,b){
  r/=255;g/=255;b/=255;
  const max=Math.max(r,g,b),min=Math.min(r,g,b),l=(max+min)/2;
  if(max===min)return [0,0,l];
  const d=max-min,s=l>.5?d/(2-max-min):d/(max+min);
  const h=(max===r?(g-b)/d+(g<b?6:0):max===g?(b-r)/d+2:(r-g)/d+4)*60;
  return [h,s,l];
}
function hslToHex(h,s,l){
  const f=n=>{const k=(n+(((h%360)+360)%360)/30)%12;return 255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)))};
  return toHex(f(0),f(8),f(4));
}

function extractColorsFromCanvas(canvasOrImg){
  const mini=document.createElement('canvas');
  mini.width=mini.height=48;
  const ctx=mini.getContext('2d');
  ctx.drawImage(canvasOrImg,0,0,48,48);
  const data=ctx.getImageData(0,0,48,48).data;
  const sum=[0,0,0];let count=0;
  const buckets=Array.from({length:24},(_,i)=>({i,score:0,r:0,g:0,b:0,w:0}));
  for(let i=0;i<data.length;i+=4){
    const [r,g,b,a]=data.slice(i,i+4);
    if(a<128)continue;
    sum[0]+=r;sum[1]+=g;sum[2]+=b;count++;
    const [hue,sat,light]=rgbToHsl(r,g,b);
    if(sat>.18&&light>.14&&light<.88){
      const k=buckets[Math.floor(hue/15)%24],w=sat*(1-Math.abs(light-.52)*1.2);
      k.score+=w;k.r+=r*w;k.g+=g*w;k.b+=b*w;k.w+=w;
    }
  }
  const [hue,sat]=rgbToHsl(...(count?sum.map(v=>v/count):[18,28,24]));
  const bgSat=clamp(sat*.7,.12,.42);
  const sorted=buckets.filter(k=>k.w>0).sort((x,y)=>y.score-x.score);
  let accent=DEFAULT.accent,accent2=DEFAULT.accent2;
  if(sorted.length){
    const top=sorted[0];
    const [h1,s1,l1]=rgbToHsl(top.r/top.w,top.g/top.w,top.b/top.w);
    accent=hslToHex(h1,clamp(s1,.58,.9),clamp(l1,.54,.7));
    const second=sorted.find(k=>Math.min(Math.abs(k.i-top.i),24-Math.abs(k.i-top.i))>=3);
    if(second){
      const [h2,s2,l2]=rgbToHsl(second.r/second.w,second.g/second.w,second.b/second.w);
      accent2=hslToHex(h2,clamp(s2,.55,.92),clamp(l2,.62,.78));
    }else accent2=hslToHex(h1+36,Math.max(.6,s1),.72);
  }
  return {accent,accent2,tone:-1,bg:hslToHex(hue,bgSat,.08),card:hslToHex(hue,Math.min(.45,bgSat+.04),.14)};
}

function applyExtractedColors(colors){
  if(theme.tone===7){delete colors.tone;delete colors.bg;delete colors.card}
  else if(lum(theme.bg)>.42){colors.bg=mix(colors.accent,.9);colors.card='#ffffff'}
  setTheme(colors);
}

function setTheme(change){
  theme={...theme,...change};
  if(TONES[theme.tone])[theme.bg,theme.card]=TONES[theme.tone];
  if(!isHex(theme.accent))theme.accent=DEFAULT.accent;
  if(!isHex(theme.accent2))theme.accent2=mix(theme.accent,.48);
  if(!isHex(theme.bg))theme.bg=DEFAULT.bg;
  if(!isHex(theme.card))theme.card=DEFAULT.card;
  let a=theme.accent,a2=theme.accent2;
  while(lum(a)<.22)a=mix(a,.12);
  while(lum(a2)<.22)a2=mix(a2,.12);
  const light=lum(theme.bg)>.42;
  theme.see=Number.isFinite(theme.see)?clamp(theme.see,0,100):DEFAULT.see;
  $('seeThrough').value=theme.see;
  $('seeText').textContent=theme.see+'%';
  const alpha=Math.round((100-theme.see)*2.55).toString(16).padStart(2,'0');
  const clear=theme.tone===7;
  const faded=theme.see>35;
  const root=document.documentElement.style;
  document.documentElement.classList.toggle('clear',clear);
  root.colorScheme=light?'light':'dark';
  root.setProperty('--brand-text',light?mix(a,.55,0):a);
  const veil=(c,max)=>c+Math.round(max*(1-theme.see/100)).toString(16).padStart(2,'0');
  root.setProperty('--veil1',clear?'#0000':light?veil('#ffffff',150):veil('#000000',155));
  root.setProperty('--veil2',clear?'#0000':light?veil('#ffffff',190):veil('#000000',210));
  Object.entries({
    '--brand':a,'--brand2':a2,'--brand-ink':lum(a)>.36?'#06281c':'#ffffff',
    '--bg':theme.bg,'--card':theme.card,'--glass':theme.card+alpha,
    '--when1':a+alpha,'--when2':a2+alpha,
    '--when-ink':faded?(light?'#10231d':'#ffffff'):lum(a)>.36?'#06281c':'#ffffff',
    '--when-shadow':faded?(light?'0 1px 6px #fffc':'0 1px 6px #000c'):'none',
    '--ink':light?'#10231d':'#eef7f2','--muted':light?'#4c635a':'#93aba0',
    '--line':light?mix(theme.card,.18,[16,35,29]):mix(theme.card,.14)
  }).forEach(([k,v])=>root.setProperty(k,v));
  for(const k of ['accent','accent2','bg','card']){
    $(k+'Pick').value=theme[k];
    $(k+'Hex').value=theme[k].toUpperCase();
  }
  document.querySelectorAll('#accents button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v.toLowerCase()===theme.accent.toLowerCase()));
  document.querySelectorAll('#tones button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===theme.tone));
  try{localStorage.setItem(THEME_KEY,JSON.stringify(theme))}catch(e){}
}

function toggleAutoTheme(on) {
  autoThemeEnabled = !!on;
  try { localStorage.setItem(AUTO_THEME_KEY, autoThemeEnabled ? '1' : '0'); } catch (e) {}
  if (autoThemeEnabled) {
    const savedBg = (() => { try { return localStorage.getItem(BG_KEY); } catch (e) { return null; } })();
    if (savedBg) {
      const img = new Image();
      img.onload = () => {
        applyExtractedColors(extractColorsFromCanvas(img));
        showToast('เปิดดูดสีอัตโนมัติและปรับสีตามรูปแล้ว');
      };
      img.src = savedBg;
    } else {
      showToast('เปิดเลือกสีธีมอัตโนมัติแล้ว');
    }
  } else {
    showToast('ปิดเลือกสีธีมอัตโนมัติแล้ว');
  }
}

function applyHex(key,raw){
  let v=raw.trim();
  if(!v.startsWith('#'))v='#'+v;
  if(!isHex(v)){setTheme({});return showToast('รหัสสีไม่ถูกต้อง (ตัวอย่าง #3DDC97)')}
  const patch={[key]:v.toLowerCase()};
  if(key==='bg'||key==='card')patch.tone=-1;
  setTheme(patch);
}
const resetTheme=()=>setTheme({...DEFAULT});
function setBg(url){
  $('wall').style.backgroundImage=url?`linear-gradient(var(--veil1),var(--veil2)),url("${url}")`:'';
  $('bgRemove').hidden=!url;
}
let cropImg=null,cropX=0,cropY=0,drag=null;
function pickBg(input){
  const file=input.files[0];
  input.value='';
  if(!file)return;
  const src=URL.createObjectURL(file),img=new Image();
  img.onerror=()=>{URL.revokeObjectURL(src);showToast('เปิดรูปนี้ไม่ได้ กรุณาเลือกรูปอื่น')};
  img.onload=()=>{
    cropImg=img;cropX=img.width/2;cropY=img.height/2;
    const ratio=Math.min(480,innerWidth)/innerHeight,c=$('cropView');
    c.width=Math.round(ratio>1?1280:1280*ratio);
    c.height=Math.round(ratio>1?1280/ratio:1280);
    $('cropZoom').value=1;
    $('crop').hidden=false;
    drawCrop();
  };
  img.src=src;
}
const cropScale=()=>Math.max($('cropView').width/cropImg.width,$('cropView').height/cropImg.height)*$('cropZoom').value;
function drawCrop(){
  if(!cropImg)return;
  const c=$('cropView'),k=cropScale(),w=c.width/k,h=c.height/k;
  cropX=clamp(cropX,w/2,cropImg.width-w/2);
  cropY=clamp(cropY,h/2,cropImg.height-h/2);
  c.getContext('2d').drawImage(cropImg,cropX-w/2,cropY-h/2,w,h,0,0,c.width,c.height);
}
$('cropView').onpointerdown=e=>{drag={x:e.clientX,y:e.clientY};e.target.setPointerCapture(e.pointerId)};
$('cropView').onpointermove=e=>{
  if(!drag||!cropImg)return;
  const c=e.target,r=c.getBoundingClientRect();
  const unit=Math.max(c.width/r.width,c.height/r.height)/cropScale();
  cropX-=(e.clientX-drag.x)*unit;
  cropY-=(e.clientY-drag.y)*unit;
  drag={x:e.clientX,y:e.clientY};
  drawCrop();
};
$('cropView').onpointerup=$('cropView').onpointercancel=()=>drag=null;
function closeCrop(){
  if(cropImg)URL.revokeObjectURL(cropImg.src);
  cropImg=drag=null;
  $('crop').hidden=true;
}
function applyCrop(){
  const c=$('cropView');
  if(autoThemeEnabled){
    applyExtractedColors(extractColorsFromCanvas(c));
  }
  const url=c.toDataURL('image/jpeg',.8);
  setBg(url);
  closeCrop();
  try{
    localStorage.setItem(BG_KEY,url);
    showToast(autoThemeEnabled?'เปลี่ยนพื้นหลังและปรับสีตามรูปภาพแล้ว':'เปลี่ยนพื้นหลังเรียบร้อยแล้ว');
  }catch(e){showToast('ปรับสีแล้ว แต่บันทึกรูปไว้ไม่ได้')}
}
function removeBg(){
  setBg('');
  try{localStorage.removeItem(BG_KEY)}catch(e){}
}
try{setBg(localStorage.getItem(BG_KEY))}catch(e){}
const swatch=(v,color,name,call)=>`<button type="button" data-v="${v}" style="--s:${color}" aria-label="${name}" onclick="setTheme(${call})"></button>`;
$('accents').innerHTML=ACCENTS.map(([c,n])=>swatch(c,c,n,`{accent:'${c}',accent2:mix('${c}',.48)}`)).join('');
$('tones').innerHTML=TONES.map(([,card,n],i)=>swatch(i,i<4?card:TONES[i][0],n,i===7?'{tone:7,see:70}':`{tone:${i}}`)).join('');
try{theme={...DEFAULT,...JSON.parse(localStorage.getItem(THEME_KEY))}}catch(e){}
setTheme({});

// Init
tick(); setInterval(tick, 1000);
initSignaturePad();
initReuploadListener();
renderLeave();
renderOt();
renderTime();
renderRecentAll();
checkAuthSession();