(function () {
  const AI_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzm0zfIV6wrYiKljhPFgrENrJcieu7uMwuAURGWkLWqwmuhkFILAVkMi_UNSXG1RLer/exec';
  const SESSION_KEY = 'easyLeaveAILoginSession';
  const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

  const state = {
    history: [],
    memory: { employee: null, leaveType: null, queueStep: null },
    sessionID: sessionStorage.getItem('easyLeaveAISessionID') || (() => {
      const id = crypto.randomUUID ? crypto.randomUUID() : 'S_' + Date.now();
      sessionStorage.setItem('easyLeaveAISessionID', id);
      return id;
    })(),
    sessionPromise: null
  };

  function getAdmin() {
    return window.PortalAuth?.user || window.PortalState?.user || { isLoggedIn: false, name: 'ผู้เยี่ยมชม', role: 'GUEST', empId: '' };
  }

  function getLeaveRows() {
    return window.PortalState?.data?.leave || window.PortalState?.leaveRows || window.PortalState?.allData || [];
  }

  function getSavedSessionToken() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
      if (saved && saved.token && Date.now() < Number(saved.expiresAt)) return saved.token;
    } catch (_) {}
    return null;
  }

  async function ensureAISession(forceRenew = false) {
    if (typeof liff === 'undefined' || !liff.isLoggedIn()) {
      throw new Error('กรุณาเข้าสู่ระบบ LINE ก่อนใช้งาน AI');
    }
    if (!forceRenew) {
      const token = getSavedSessionToken();
      if (token) return token;
    }
    if (state.sessionPromise) return state.sessionPromise;

    state.sessionPromise = (async () => {
      const idToken = liff.getIDToken();
      if (!idToken) throw new Error('ไม่พบ LINE ID Token');
      const res = await fetch(AI_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'createSession', idToken })
      });
      const json = await res.json();
      const token = json.sessionToken || json.token || json.data?.sessionToken || '';
      if (!res.ok || json.status === 'error' || !token) {
        throw new Error(json.message || 'ไม่สามารถสร้าง AI Session ได้');
      }
      const exp = json.expiresAt ? new Date(json.expiresAt).getTime() : Date.now() + SESSION_TTL_MS;
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token, expiresAt: exp }));
      return token;
    })();

    try {
      return await state.sessionPromise;
    } finally {
      state.sessionPromise = null;
    }
  }

  function appendMessage(text, type = 'ai', options = []) {
    const box = document.getElementById('ai-chat-messages');
    if (!box) return null;
    const msg = document.createElement('div');
    msg.className = `ai-msg ai-msg-${type}`;
    const textEl = document.createElement('div');
    textEl.style.whiteSpace = 'pre-line';
    textEl.textContent = text;
    msg.appendChild(textEl);

    if (options.length > 0) {
      const wrap = document.createElement('div');
      wrap.className = 'ai-msg-options';
      options.forEach(opt => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = opt.label;
        btn.addEventListener('click', () => {
          const input = document.getElementById('ai-chat-input');
          if (input) input.value = opt.value;
          handleSend();
        });
        wrap.appendChild(btn);
      });
      msg.appendChild(wrap);
    }

    box.appendChild(msg);
    box.scrollTop = box.scrollHeight;
    return msg;
  }

  async function callAI(systemPrompt) {
    let token = await ensureAISession(false);
    const send = async (tkn) => {
      const res = await fetch(AI_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'chatAI',
          sessionToken: tkn,
          sessionID: state.sessionID,
          systemPrompt,
          chatHistory: state.history
        })
      });
      return res.json();
    };

    let data = await send(token);
    const errText = data.message || data.error?.message || '';
    if ((data.status === 'error' || data.error) && /(session|token).*(expired|invalid|หมดอายุ|ไม่ถูกต้อง)/i.test(errText)) {
      token = await ensureAISession(true);
      data = await send(token);
    }
    if (data.status === 'error' || data.error) throw new Error(data.message || data.error?.message || 'AI ขัดข้อง');
    return String(data?.choices?.[0]?.message?.content || '').replace(/```json/gi, '').replace(/```/g, '').trim();
  }

  function applyQueueFilter(queueVal) {
    const sel = document.getElementById('roleQueueFilter');
    if (sel) {
      sel.value = queueVal;
      sel.dispatchEvent(new Event('change'));
      return;
    }
    const admin = getAdmin();
    const statusEl = document.getElementById('filterStatus');
    if (statusEl) {
      statusEl.value = queueVal === 'ALL' ? '' : 'pending';
      statusEl.dispatchEvent(new Event('input'));
    }
    if (admin.role && window.PortalRender?.renderAll) {
      window.PortalRender.renderAll();
    }
  }

  function runLocalCommand(text) {
    const t = text.toLowerCase();
    if (/รีเฟรช|refresh|โหลดใหม่/.test(t)) {
      (document.getElementById('btn-refresh') || document.getElementById('btnLoadData'))?.click();
      appendMessage('รีเฟรชข้อมูลล่าสุดให้เรียบร้อยแล้วครับ 🔄');
      return true;
    }
    if (/รีเซ็ต|ล้างค่า|เริ่มใหม่/.test(t)) {
      state.memory = { employee: null, leaveType: null, queueStep: null };
      state.history = [];
      (document.getElementById('btn-reset') || document.getElementById('btnResetFilter'))?.click();
      appendMessage('ล้างตัวกรองและความจำแชตให้แล้วครับ 🧹');
      return true;
    }
    if (/สรุปข้อมูล|ภาพรวม/.test(t)) {
      const rows = getLeaveRows();
      const pending = rows.filter(r => String(r.status || '').toLowerCase() === 'pending').length;
      const approved = rows.filter(r => String(r.status || '').toLowerCase() === 'approved').length;
      const rejected = rows.filter(r => String(r.status || '').toLowerCase() === 'rejected').length;
      appendMessage(
        `📊 สรุปใบลาที่โหลดอยู่ (${rows.length} รายการ)\n• รออนุมัติ: ${pending}\n• อนุมัติแล้ว: ${approved}\n• ไม่อนุมัติ: ${rejected}`,
        'ai',
        [{ label: '⚡ งานรอฉัน', value: 'ขอดูงานของฉัน' }]
      );
      return true;
    }
    if (/ขอดูงานของฉัน|รอฉันอนุมัติ|งานของฉัน/.test(t)) {
      applyQueueFilter('MY_TURN');
      appendMessage('กรองเฉพาะรายการในคิวที่รอคุณอนุมัติให้แล้วครับ ⚡');
      return true;
    }
    if (/^อนุมัติ$/.test(t)) {
      appendMessage('เลือกกลุ่มที่ต้องการจัดการได้เลยครับ (การอนุมัติจริงแนะนำให้กดทีละรายการในตารางเพื่อตรวจรายละเอียด)', 'ai', [
        { label: '⚡ ดูงานรอฉัน', value: 'ขอดูงานของฉัน' },
        { label: '📊 สรุปข้อมูล', value: 'สรุปข้อมูล' },
        { label: 'ยกเลิก', value: 'ยกเลิก' }
      ]);
      return true;
    }
    if (/^ยกเลิก$/.test(t)) {
      appendMessage('ยกเลิกคำสั่งให้เรียบร้อยครับ');
      return true;
    }
    return false;
  }

  async function handleSend() {
    const input = document.getElementById('ai-chat-input');
    const text = input?.value.trim();
    if (!text) return;
    input.value = '';
    appendMessage(text, 'user');

    if (runLocalCommand(text)) return;

    const typing = appendMessage('กำลังประมวลผล...', 'ai');
    state.history.push({ role: 'user', content: text });
    if (state.history.length > 10) state.history.shift();

    const admin = getAdmin();
    const rows = getLeaveRows();
    const systemPrompt = `คุณคือ AI ผู้ช่วยระบบ EasyLeave
แอดมินปัจจุบัน: ${admin.name} (สิทธิ์: ${admin.role})
จำนวนรายการในระบบที่โหลดอยู่: ${rows.length} รายการ
ถ้าผู้ใช้ต้องการควบคุมหน้าเว็บ ให้ตอบเป็น JSON เท่านั้น:
- {"action":"search","keyword":"ชื่อ"}
- {"action":"filter_queue","queue":"ALL|MY_TURN|WAIT_N1|WAIT_N2|WAIT_N3"}
- {"action":"filter_status","status":"Approved|pending|Rejected|"}
- {"action":"reset"}
ถ้าเป็นการพูดคุยทั่วไปให้ตอบเป็นข้อความปกติกระชับ`;

    try {
      const reply = await callAI(systemPrompt);
      typing?.remove();
      const jsonMatch = reply.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const cmd = JSON.parse(jsonMatch[0]);
        if (cmd.action === 'search') {
          const el = document.getElementById('searchName');
          if (el) { el.value = cmd.keyword || ''; el.dispatchEvent(new Event('input')); }
          appendMessage(`ค้นหา "${cmd.keyword}" บนตารางให้แล้วครับ 🔍`);
          return;
        }
        if (cmd.action === 'filter_queue') {
          applyQueueFilter(cmd.queue || 'ALL');
          appendMessage(`กรองคิว (${cmd.queue}) ให้แล้วครับ ⚡`);
          return;
        }
        if (cmd.action === 'filter_status') {
          const el = document.getElementById('filterStatus');
          if (el) { el.value = cmd.status || ''; el.dispatchEvent(new Event('input')); }
          appendMessage(`กรองสถานะ (${cmd.status || 'ทั้งหมด'}) ให้แล้วครับ 📌`);
          return;
        }
        if (cmd.action === 'reset') {
          (document.getElementById('btn-reset') || document.getElementById('btnResetFilter'))?.click();
          appendMessage('ล้างตัวกรองทั้งหมดให้แล้วครับ 🧹');
          return;
        }
      }
      appendMessage(reply, 'ai');
      state.history.push({ role: 'assistant', content: reply });
    } catch (err) {
      typing?.remove();
      state.history.pop();
      appendMessage(`⚠️ AI ขัดข้องชั่วคราว: ${err.message}`, 'ai');
    }
  }

  function init() {
    const win = document.getElementById('ai-chat-window');
    const fab = document.getElementById('ai-fab-btn');
    if (!win || !fab) return;

    fab.addEventListener('click', () => {
      win.classList.toggle('hidden');
      const badge = document.getElementById('ai-fab-badge');
      if (badge) badge.hidden = true;
    });
    document.getElementById('ai-close-btn')?.addEventListener('click', () => win.classList.add('hidden'));
    document.getElementById('ai-clear-btn')?.addEventListener('click', () => {
      state.history = [];
      const box = document.getElementById('ai-chat-messages');
      if (box) box.innerHTML = '';
      appendMessage('ล้างแชตเรียบร้อยครับ มีอะไรให้ช่วยพิมพ์ถามได้เลย 😊');
    });
    document.getElementById('ai-send-btn')?.addEventListener('click', handleSend);
    document.getElementById('ai-chat-input')?.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') handleSend();
    });
    document.querySelectorAll('[data-ai-cmd]').forEach(btn => {
      btn.addEventListener('click', () => {
        const input = document.getElementById('ai-chat-input');
        if (input) input.value = btn.dataset.aiCmd;
        handleSend();
      });
    });

    if (document.getElementById('ai-chat-messages')?.children.length === 0) {
      appendMessage('สวัสดีครับ มีอะไรให้ช่วยจัดการใบลาไหมครับ 😊');
    }
  }

  window.AIAssistant = { init, appendMessage, ensureAISession };
  document.addEventListener('DOMContentLoaded', init);
})();