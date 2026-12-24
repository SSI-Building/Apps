// ==================== 0. EasyLeave Logo Base64 ====================
        const EASYLEAVE_LOGO_BASE64 = "../assets/asset-2.png";
        document.getElementById("appBrandLogo").src = EASYLEAVE_LOGO_BASE64;


        // ==================== 1. Particle Background Animation ====================
        const canvas = document.getElementById('particle-bg');
        const ctx = canvas.getContext('2d');
        let width = canvas.width = window.innerWidth;
        let height = canvas.height = window.innerHeight;
        window.addEventListener('resize', () => {
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
        });
        const particles = [];
        const numParticles = 120;
        class Particle {
            constructor() { this.reset(); }
            reset() {
                this.x = Math.random() * width;
                this.y = Math.random() * height;
                this.vx = (Math.random() - 0.5) * 0.5;
                this.vy = (Math.random() - 0.5) * 0.5;
                this.radius = Math.random() * 3 + 1;
                this.color = `rgba(${Math.floor(Math.random()*255)},${Math.floor(Math.random()*255)},${Math.floor(Math.random()*255)},0.7)`;
            }
            draw() {
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.radius, 0, Math.PI*2);
                ctx.fillStyle = this.color;
                ctx.fill();
            }
            update() {
                this.x += this.vx;
                this.y += this.vy;
                if(this.x < 0 || this.x > width || this.y < 0 || this.y > height) { this.reset(); }
            }
        }
        for(let i=0; i<numParticles; i++) { particles.push(new Particle()); }
        function animateParticles() {
            ctx.clearRect(0, 0, width, height);
            for(let p of particles) { p.update(); p.draw(); }
            requestAnimationFrame(animateParticles);
        }
        animateParticles();

        // ==================== 2. Global Variables & Navigation ====================
        let allData = []; 
        let filteredAndSortedData = []; 
        let sortOrder = 'desc'; 
        let currentPage = 1; 
        

        // จำนวนแถวข้อมูลต่อหน้า (คำนวณตามพื้นที่ตารางจริงของแต่ละหน้าจอ)
        let rowsPerPage = 12;

        function calculateDynamicRowsPerPage() {
            const tableBox = document.querySelector('.table-scroll-box');
            const table = document.getElementById('dataTable');

            // กรณี DOM ยังไม่พร้อม ให้ใช้ค่าเริ่มต้นชั่วคราว
            if (!tableBox || !table) return rowsPerPage || 12;

            const boxHeight = tableBox.clientHeight;
            const header = table.querySelector('thead');
            const headerHeight = header ? header.getBoundingClientRect().height : 0;
            const availableHeight = boxHeight - headerHeight - 4;

            if (availableHeight <= 0) return 1;

            // ใช้ความสูงแถวจริงเมื่อมีข้อมูลอยู่แล้ว เพื่อรองรับข้อความ/ปุ่มที่มีความสูงต่างกัน
            const firstRow = table.querySelector('tbody tr');
            let rowHeight = firstRow ? firstRow.getBoundingClientRect().height : 0;

            // ก่อนโหลดข้อมูล ใช้ค่าคำนวณจาก CSS ของเซลล์เป็นค่าประมาณ
            if (!rowHeight || rowHeight < 10) {
                const cell = table.querySelector('tbody td') || table.querySelector('thead th');
                if (cell) {
                    const style = window.getComputedStyle(cell);
                    const lineHeight = parseFloat(style.lineHeight) || (parseFloat(style.fontSize) * 1.5);
                    const paddingTop = parseFloat(style.paddingTop) || 0;
                    const paddingBottom = parseFloat(style.paddingBottom) || 0;
                    rowHeight = lineHeight + paddingTop + paddingBottom + 1;
                }
            }

            // ค่าเผื่อกรณีมีปุ่มหรือข้อความในบางแถวสูงกว่าแถวแรก
            rowHeight = Math.max(rowHeight || 42, 38);
            return Math.max(1, Math.floor(availableHeight / rowHeight));
        }

        function syncTableRowsWithScreen() {
            const optimalRows = calculateDynamicRowsPerPage();

            if (optimalRows !== rowsPerPage) {
                rowsPerPage = optimalRows;

                const maxPage = Math.max(
                    1,
                    Math.ceil((filteredAndSortedData || []).length / rowsPerPage)
                );

                if (currentPage > maxPage) {
                    currentPage = maxPage;
                }

                if (typeof window.displayTableData === 'function') {
                    window.displayTableData();
                }
            }
        }

        // เริ่มต้นและปรับตารางเมื่อโหลดหน้าเว็บ
        window.addEventListener('DOMContentLoaded', () => {
            syncTableRowsWithScreen();
        });

        // ตรวจสอบเมื่อเปลี่ยนขนาดหน้าต่าง
        window.addEventListener('resize', syncTableRowsWithScreen);

        // รองรับกรณีพื้นที่ตารางเปลี่ยนจากการจัดวางหน้าเว็บ แม้ขนาดหน้าต่างไม่เปลี่ยน
        window.addEventListener('DOMContentLoaded', () => {
            const tableBox = document.querySelector('.table-scroll-box');
            if (tableBox && 'ResizeObserver' in window) {
                const tableResizeObserver = new ResizeObserver(() => {
                    syncTableRowsWithScreen();
                });
                tableResizeObserver.observe(tableBox);
            }
        });


        const webAppUrl = 'https://script.google.com/macros/s/AKfycbyRBD6tYLbk3LoGQNOVbSt3djBYypVDQwo0udwJLEIjtuKnGZVqv2wN6CmnrXjjBpYn/exec';
        const EXPORT_URL = "https://script.google.com/macros/s/AKfycbw9FGCNCI2nkv1mHcANpFjYIniaTO_tdLYx5LGD9xuDcbw0pnc9wd7D0yUtROUCAYsW/exec?action=exportHistory";
        const aiWebAppUrl = 'https://script.google.com/macros/s/AKfycbzm0zfIV6wrYiKljhPFgrENrJcieu7uMwuAURGWkLWqwmuhkFILAVkMi_UNSXG1RLer/exec';

        // ตัวแปรสำหรับคุมระบบตรวจสอบเรียลไทม์ (Real-time Live Sync)
        let lastSheetFingerprint = ""; 
        let liveSyncIntervalId = null;

        document.getElementById("summaryButton").addEventListener("click", () => { window.location.href = "SummaryTable.html"; });
        document.getElementById("summaryButton2").addEventListener("click", () => { window.location.href = "Admin-desktop.html"; });
        document.getElementById("AddButton").addEventListener("click", () => { window.location.href = "add.html"; });


        // ==================== 9. ระบบตรวจสอบรหัสผ่าน + ส่งต่อด่านล็อกอิน LINE ====================
        function checkFirstTimeWebAccess() {
            const isUnlocked = localStorage.getItem("adminPageUnlocked");
            const gateOverlay = document.getElementById("password-gate-overlay");
            
            if (isUnlocked !== "true" && gateOverlay) {
                // ด่านที่ 1: ยังไม่เคยใส่รหัสผ่าน -> เปิดหน้าต่างรหัสผ่าน
                gateOverlay.classList.remove("hidden");
                setTimeout(() => {
                    const inputEl = document.getElementById("webAccessPasswordInput");
                    if (inputEl) inputEl.focus();
                }, 100);
            } else {
                // ผ่านด่านที่ 1 แล้ว -> เรียกตรวจสอบด่านที่ 2 (ล็อกอิน LINE) ทันที
                enforceLineLoginGate();
            }
        }

        async function verifyFirstTimePassword() {
            const inputEl = document.getElementById("webAccessPasswordInput");
            const btnEl = document.getElementById("btnVerifyWebPass");
            const errEl = document.getElementById("webPassErrorMsg");
            const password = inputEl ? inputEl.value.trim() : "";

            if (!password) {
                errEl.textContent = "⚠️ กรุณากรอกรหัสผ่านก่อนกดยืนยัน";
                return;
            }

            btnEl.disabled = true;
            btnEl.innerHTML = `<i class="fas fa-spinner fa-spin"></i> กำลังตรวจสอบ...`;
            errEl.textContent = "";

            try {
                const res = await fetch(`${webAppUrl}?action=verifyWebPassword&password=${encodeURIComponent(password)}&_t=${Date.now()}`, { cache: "no-store" });
                const result = await res.json();

                if (result.status === "success") {
                    localStorage.setItem("adminPageUnlocked", "true");
                    document.getElementById("password-gate-overlay").classList.add("hidden");
                    
                    // ✅ รหัสผ่านถูกต้อง -> เปิดด่านบังคับล็อกอิน LINE ต่อทันที
                    enforceLineLoginGate();
                } else {
                    errEl.textContent = "❌ " + (result.message || "รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่");
                    inputEl.value = "";
                    inputEl.focus();
                }
            } catch (err) {
                console.error("Password check error:", err);
                errEl.textContent = "⚠️ เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์ กรุณาลองใหม่";
            } finally {
                btnEl.disabled = false;
                btnEl.innerHTML = `<i class="fas fa-unlock-alt"></i> ยืนยันรหัสผ่าน`;
            }
        }

        // เรียกตรวจสอบทันทีที่โหลดหน้าเว็บ
        document.addEventListener("DOMContentLoaded", checkFirstTimeWebAccess);

        // ==================== 3. Core App Initialization ====================
        document.addEventListener('DOMContentLoaded', function() {
            const startDateInput = document.getElementById('startDate');
            const endDateInput = document.getElementById('endDate');
            const loadDataButton = document.getElementById('loadDataButton');
            const resetButton = document.getElementById('resetButton');
            const dataTable = document.getElementById('dataTable');
            const searchNameInput = document.getElementById('searchName');
            const filterTypeSelect = document.getElementById('filterType');
            const filterStatusSelect = document.getElementById('filterStatus');
            const sortButton = document.getElementById('sortButton');
            const loadingOverlay = document.getElementById('loading-overlay');

            function showLoading() { loadingOverlay.classList.add('visible'); }
            function hideLoading() { loadingOverlay.classList.remove('visible'); }

            function formatMinutes(totalMinutes) {
                const workDayMinutes = 8 * 60;
                const days = Math.floor(totalMinutes / workDayMinutes);
                const remainingMinutes = totalMinutes % workDayMinutes;
                const hours = Math.floor(remainingMinutes / 60);
                const minutes = remainingMinutes % 60;
                let result = "";
                if (days > 0) result += `${days} วัน `;
                if (hours > 0) result += `${hours} ชั่วโมง `;
                if (minutes > 0) result += `${minutes} นาที`;
                return result.trim() || "0 นาที";
            }

            function setInitialDates() {
                const today = new Date();
                const fortyDaysBefore = new Date();
                fortyDaysBefore.setDate(today.getDate() - 40);
                startDateInput.value = formatDateForInput(fortyDaysBefore);
                endDateInput.value = formatDateForInput(today);
            }

            function formatDateForInput(date) {
                return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
            }

            function formatDateForDisplay(dateString) {
                if (!dateString) return '';
                const date = new Date(dateString);
                return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
            }

            window.formatDateThailand = function(dateString) {
                if (!dateString) return "";
                const d = new Date(dateString);
                if (isNaN(d)) return dateString;
                return d.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok" });
            };

            window.filterAndSortData = function(keepCurrentPage = false) {
                let currentData = [...allData];
                
                const rawSearchText = searchNameInput.value.trim(); 
                if (rawSearchText) {
                    const searchText = rawSearchText.toLowerCase().replace(/\s+/g, '');
                    currentData = currentData.filter(row => {
                        const fullName = String(row[1] || '').toLowerCase().replace(/\s+/g, '');
                        return fullName.includes(searchText);
                    });
                }
                const filterType = filterTypeSelect.value;
                if (filterType) {
                    currentData = currentData.filter(row => (row[4] || '') === filterType);
                }
                
                const filterStatus = filterStatusSelect.value;
                if (filterStatus) {
                    currentData = currentData.filter(row => String(row[10] || '').toLowerCase() === filterStatus.toLowerCase());
                }

                // ตัวกรองสิทธิ์คิวรอการอนุมัติแอดมิน N1 / N2 / N3
                const queueFilterEl = document.getElementById('roleQueueFilter');
                if (queueFilterEl && queueFilterEl.value !== 'ALL') {
                    const qVal = queueFilterEl.value;
                    currentData = currentData.filter(row => {
                        const st = getApprovalStepStatus(row);
                        if (qVal === 'MY_TURN') {
                            if (currentAdminUser.role === 'VIP') return st.nextStep === 'N1' || st.nextStep === 'N2' || st.nextStep === 'N3';
                            return st.nextStep === currentAdminUser.role;
                        }
                        if (qVal === 'WAIT_N1') return st.nextStep === 'N1';
                        if (qVal === 'WAIT_N2') return st.nextStep === 'N2';
                        if (qVal === 'WAIT_N3') return st.nextStep === 'N3';
                        return true;
                    });
                }
                currentData.sort((a, b) => {
                    const dateA = new Date(a[11]);
                    const dateB = new Date(b[11]);
                    if (isNaN(dateA)) return 1; 
                    if (isNaN(dateB)) return -1;
                    return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
                });
                
                filteredAndSortedData = currentData;

                // ถ้าเป็นการอัปเดตเรียลไทม์ ให้คงอยู่หน้าเดิมไม่เด้งกลับหน้า 1
                if (!keepCurrentPage) {
                    currentPage = 1;
                } else {
                    const maxPage = Math.max(1, Math.ceil(filteredAndSortedData.length / rowsPerPage));
                    if (currentPage > maxPage) currentPage = maxPage;
                }
                displayTableData();
            };

            async function fetchData(startDate, endDate, isLiveUpdate = false) {
                if (!isLiveUpdate) showLoading();
                try {
                    const response = await fetch(`${webAppUrl}?action=read&startDate=${startDate}&endDate=${endDate}&_t=${Date.now()}`, { cache: "no-store" });
                    if (!response.ok) throw new Error('Network response was not ok');
                    const data = await response.json();
                    
                    if (data.status === 'success' && data.data) {
                        allData = data.data;
                        filterAndSortData(isLiveUpdate);
                    } else {
                        allData = []; filteredAndSortedData = [];
                        displayTableData();
                    }
                } catch (error) {
                    console.error('Error fetching data:', error);
                    allData = []; filteredAndSortedData = [];
                    displayTableData();
                } finally {
                    if (!isLiveUpdate) hideLoading();
                }
            }

            function displayTableData() {
                rowsPerPage = calculateDynamicRowsPerPage();
                const data = filteredAndSortedData; 
                const tableBody = dataTable.querySelector('tbody');
                tableBody.innerHTML = '';
                if (data.length === 0) {
                    tableBody.innerHTML = `<tr><td colspan='13' style='text-align:center; padding:20px;'>ไม่พบข้อมูลที่ตรงกับเงื่อนไข</td></tr>`;
                    renderPaginationControls(0);
                    return;
                }
                const start = (currentPage - 1) * rowsPerPage;
                const pageData = data.slice(start, start + rowsPerPage); 
                pageData.forEach(rowData => {
                    const tr = document.createElement('tr');
                    const headers = ["รหัสพนักงาน", "ชื่อ-สกุล", "ประเภทการลา", "เอกสารประกอบ", "ลาตั้งแต่วันที่", "เวลา(เริ่ม)", "ถึงวันที่", "เวลา(สิ้นสุด)", "จำนวนวันลา", "สถานะ", "วันที่ยื่นคำร้อง", "ดำเนินการ"];
                    
                    const docLink = rowData[24] || ''; 
                    const hasDocValue = rowData[14] || 'ไม่มี';
                    const displayData = [
                        rowData[0] || '',
                        rowData[1] || '',
                        getLeaveTypeDisplay(rowData[4]),
                        { hasDoc: hasDocValue, link: docLink }, 
                        formatDateForDisplay(rowData[5]) || '',
                        rowData[6] || '',
                        formatDateForDisplay(rowData[7]) || '',
                        rowData[8] || '',
                        rowData[9] ? formatMinutes(Number(rowData[9])) : '',
                        getStatusDisplay(rowData[10]),
                        formatDateForDisplay(rowData[11]) || ''
                    ];
                    displayData.forEach((item, index) => {
                        const td = document.createElement('td');
                        td.setAttribute('data-label', headers[index]);
                        
                        if (headers[index] === "สถานะ") {
                            const statusContent = document.createElement('div');
                            statusContent.classList.add('status-cell-content');
                            const status = String(rowData[10] || '').trim();
                            const statusSpan = document.createElement('span');
                            statusSpan.textContent = item;
                            if (status.toLowerCase() === 'approved') statusSpan.classList.add('status-approved');
                            else if (status.toLowerCase() === 'rejected') statusSpan.classList.add('status-rejected');
                            else statusSpan.classList.add('status-pending');
                            statusContent.appendChild(statusSpan);
                            td.appendChild(statusContent);
                            
                        } else if (headers[index] === "เอกสารประกอบ") {
                            const docContent = document.createElement('div');
                            docContent.classList.add('doc-attach-cell');
                            const btnDoc = document.createElement('a');
                            btnDoc.classList.add('btn-view-doc');
                            
                            if (item.hasDoc === 'มี' && item.link && item.link.startsWith('http')) {
                                btnDoc.classList.add('has-file');
                                btnDoc.href = item.link;
                                btnDoc.target = '_blank';
                                btnDoc.title = "คลิกเพื่อตรวจสอบรูปภาพเอกสารแนบ";
                                btnDoc.innerHTML = `<i class="fas fa-paperclip"></i> ดูรูปภาพ`;
                            } else {
                                btnDoc.classList.add('no-file');
                                btnDoc.innerHTML = `<i class="fas fa-ban"></i> ไม่มี`;
                            }
                            docContent.appendChild(btnDoc);
                            td.appendChild(docContent);
                            
                        } else {
                            td.textContent = item;
                        }
                        tr.appendChild(td);
                    });
                    const actionTd = document.createElement('td');
                    actionTd.setAttribute('data-label', 'ดำเนินการ');
                    renderMultiLevelActionCell(actionTd, rowData);
                    tr.appendChild(actionTd);

                    // ช่องคอลัมน์สำหรับลบรายการซ้ำ (แสดงเมื่อกดรูปเฟือง)
                    const deleteTd = document.createElement('td');
                    deleteTd.classList.add('delete-col-cell');
                    deleteTd.setAttribute('data-label', 'ลบรายการซ้ำ');
                    renderDeleteActionCell(deleteTd, rowData);
                    tr.appendChild(deleteTd);

                    tableBody.appendChild(tr);
                });
                renderPaginationControls(data.length); 
            }
            window.displayTableData = displayTableData;
            window.fetchData = fetchData;

            function renderPaginationControls(totalRows) {
                let paginationDiv = document.getElementById('pagination-controls');
                if (!paginationDiv) {
                    paginationDiv = document.createElement('div');
                    paginationDiv.id = 'pagination-controls';
                    paginationDiv.style.marginTop = '15px';
                    paginationDiv.style.textAlign = 'center';
                    document.getElementById('pagination').appendChild(paginationDiv); 
                }
                paginationDiv.innerHTML = '';
                const totalPages = Math.ceil(totalRows / rowsPerPage);
                if (totalPages <= 1) return;
                for (let i = 1; i <= totalPages; i++) {
                    const btn = document.createElement('button');
                    btn.textContent = i;
                    btn.classList.add('pagination-button'); 
                    if (i === currentPage) btn.classList.add('active'); 
                    btn.addEventListener('click', () => { currentPage = i; displayTableData(); });
                    paginationDiv.appendChild(btn);
                }
            }

            setInitialDates();

            // ✅ สร้างฟังก์ชันรอไว้ ให้ด่านล็อกอิน LINE เป็นคนสั่งเปิดใช้งานเมื่อล็อกอินผ่านแล้ว
            window.startAppDataAfterAuth = function() {
                fetchData(startDateInput.value, endDateInput.value);
                startLiveSyncWatcher();
            };

            loadDataButton.addEventListener('click', () => fetchData(startDateInput.value, endDateInput.value));
            resetButton.addEventListener('click', () => {
                setInitialDates();
                searchNameInput.value = ''; filterTypeSelect.value = ''; filterStatusSelect.value = '';
                const qEl = document.getElementById('roleQueueFilter');
                if (qEl) qEl.value = 'ALL';
                sortOrder = 'desc'; sortButton.innerHTML = `<i class="fas fa-sort-amount-down"></i> เรียงลำดับ <span class="sort-dir-tag">ล่าสุดก่อน</span>`;
                fetchData(startDateInput.value, endDateInput.value);
            });

            searchNameInput.addEventListener('input', () => filterAndSortData(false));
            filterTypeSelect.addEventListener('change', () => filterAndSortData(false));
            filterStatusSelect.addEventListener('change', () => filterAndSortData(false));

            sortButton.addEventListener('click', () => {
                sortOrder = sortOrder === 'desc' ? 'asc' : 'desc';
                sortButton.innerHTML = sortOrder === 'desc'
                ? `<i class="fas fa-sort-amount-down"></i> เรียงลำดับ <span class="sort-dir-tag">ล่าสุดก่อน</span>`
                : `<i class="fas fa-sort-amount-up"></i> เรียงลำดับ <span class="sort-dir-tag">เก่าสุดก่อน</span>`;
                filterAndSortData(false);
            });
        });

        // ==================== 4. Export History Function ====================
        document.getElementById("exportHistoryButton").addEventListener("click", exportHistory);
        async function exportHistory() {
            if (!filteredAndSortedData || filteredAndSortedData.length === 0) {
                Swal.fire({
                    icon: 'warning',
                    title: 'ไม่มีข้อมูล',
                    text: 'ไม่มีข้อมูลบนตารางให้ดาวน์โหลดครับ',
                    confirmButtonText: 'ตกลง',
                    confirmButtonColor: '#1D6F42'
                });
                return;
            }
            const totalPages = Math.ceil(filteredAndSortedData.length / rowsPerPage);
            let optionsHtml = `
                <div class="export-swal-subtitle">เลือกหน้าของข้อมูลที่ต้องการส่งออกเป็น Excel</div>
                <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; padding:0 2px;">
                    <div style="font-family:'Kanit',sans-serif; font-size:.82rem; color:#64748b;">ทั้งหมด ${totalPages} หน้า</div>
                    <div id="selectedPageBadge" class="export-selected-count">0 หน้า</div>
                </div>
                <div class="export-options-container" id="exportOptionsList">
                    <label class="export-option-label" id="checkAllLabel" style="background: #e2e8f0; border-color:#cbd5e1;">
                        <input type="checkbox" id="checkAllPages">
                        <div class="checkbox-custom"></div>
                        <div><span style="font-size:1rem;">📥</span> เลือก/ยกเลิกทั้งหมด</div>
                    </label>
            `;
            for (let i = 1; i <= totalPages; i++) {
                optionsHtml += `
                    <label class="export-option-label page-label">
                        <input type="checkbox" class="page-checkbox" value="${i}">
                        <div class="checkbox-custom"></div>
                        <div><span style="font-size:.95rem;">📄</span> ข้อมูลหน้า ${i}</div>
                    </label>
                `;
            }
            optionsHtml += `</div>`;
            const { value: selectedPages } = await Swal.fire({
                title: 'ส่งออกประวัติเป็น Excel',
                html: optionsHtml,
                focusConfirm: false,
                showCancelButton: true,
                confirmButtonText: '<i class="fas fa-file-excel"></i>&nbsp; ดาวน์โหลด Excel',
                cancelButtonText: 'ยกเลิก',
                confirmButtonColor: '#1D6F42',
                cancelButtonColor: '#64748b',
                reverseButtons: true,
                customClass: { popup: 'export-swal-popup', title: 'export-swal-title' },
                buttonsStyling: true,
                didOpen: () => {
                    const checkAll = document.getElementById('checkAllPages');
                    const pageChecks = document.querySelectorAll('.page-checkbox');
                    const selectedBadge = document.getElementById('selectedPageBadge');
                    const pageLabels = document.querySelectorAll('.page-label');
                    const updateSelectedUI = () => {
                        const checked = document.querySelectorAll('.page-checkbox:checked');
                        const count = checked.length;
                        selectedBadge.textContent = `${count} หน้า`;
                        pageChecks.forEach((cb, index) => {
                            if (cb.checked) {
                                pageLabels[index].style.borderColor = '#1D6F42';
                                pageLabels[index].style.background = '#eafbf0';
                            } else {
                                pageLabels[index].style.borderColor = '#cbd5e1';
                                pageLabels[index].style.background = '#ffffff';
                            }
                        });
                        checkAll.checked = (count === pageChecks.length && count > 0);
                        checkAll.indeterminate = count > 0 && count < pageChecks.length;
                    };
                    checkAll.addEventListener('change', (e) => {
                        pageChecks.forEach(cb => { cb.checked = e.target.checked; });
                        updateSelectedUI();
                    });
                    pageChecks.forEach(cb => cb.addEventListener('change', updateSelectedUI));
                    updateSelectedUI();
                },
                preConfirm: () => {
                    const checkedBoxes = document.querySelectorAll('.page-checkbox:checked');
                    if (checkedBoxes.length === 0) {
                        Swal.showValidationMessage('⚠️ กรุณาเลือกอย่างน้อย 1 หน้าครับ');
                        return false;
                    }
                    return Array.from(checkedBoxes).map(cb => parseInt(cb.value));
                }
            });
            if (!selectedPages) return;
            let dataToExport = [];
            selectedPages.forEach(pageNum => {
                const start = (pageNum - 1) * rowsPerPage;
                const pageData = filteredAndSortedData.slice(start, start + rowsPerPage);
                dataToExport = dataToExport.concat(pageData);
            });
            document.getElementById("loading-overlay").classList.add("visible");
            document.querySelector(".loading-text").textContent = `กำลังรวมข้อมูล ${selectedPages.length} หน้า และสร้างไฟล์ Excel...`;
            try {
                const cleanUrl = EXPORT_URL.split('?')[0];
                const response = await fetch(cleanUrl, {
                    method: "POST",
                    headers: { "Content-Type": "text/plain;charset=utf-8" },
                    body: JSON.stringify({ action: "exportHistory", data: dataToExport })
                });
                const responseText = await response.text();
                let result;
                try {
                    result = JSON.parse(responseText);
                } catch (err) {
                    throw new Error("เซิร์ฟเวอร์ตอบสนองขัดข้อง (ข้อมูลที่เลือกอาจมีขนาดใหญ่เกินไป กรุณาลดจำนวนหน้าลงครับ)");
                }
                if (result.error) throw new Error(result.error);
                const fileResponse = await fetch(`data:${result.mimeType};base64,${result.data}`);
                const blob = await fileResponse.blob();
                const isAllSelected = selectedPages.length === totalPages;
                const pageLabel = isAllSelected ? 'All' : `Pages-${selectedPages.join('-')}`;
                const fileName = `BUS-LeaveSystem-${pageLabel}.xlsx`;
                const downloadUrl = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.style.display = "none";
                a.href = downloadUrl;
                a.download = fileName;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(downloadUrl);
                document.querySelector(".loading-text").textContent = "ดาวน์โหลดเสร็จสิ้น! กำลังเปิดหน้าอัปโหลด...";
                setTimeout(() => {
                    document.getElementById("loading-overlay").classList.remove("visible");
                    window.open("http://192.168.115.62/leave", "_blank");
                }, 1500);
            } catch (error) {
                console.error("Export error:", error);
                document.getElementById("loading-overlay").classList.remove("visible");
                Swal.fire({ icon: 'error', title: 'ดาวน์โหลดไม่สำเร็จ', text: error.message, confirmButtonText: 'ตกลง', confirmButtonColor: '#1D6F42' });
            }
        }

        function getLeaveTypeDisplay(leaveType) {
            if (leaveType === 'AL1' || leaveType === 'AL') return 'ลาพักร้อน (AL)';
            if (leaveType === 'SL1' || leaveType === 'SL2' || leaveType === 'SL') return 'ลาป่วย (SL)';
            if (leaveType === 'BL1' || leaveType === 'BL2' || leaveType === 'BL') return 'ลากิจ (BL)';
            return leaveType;
        }
        function getPayStatus(leaveType, hasDocument) {
            if (leaveType === 'AL1' || leaveType === 'AL') return 'Paid';
            return (hasDocument === 'มี') ? 'Paid' : 'Unpaid';
        }
        function getStatusDisplay(status) {
            const s = String(status || '').trim().toLowerCase();
            if (s === 'approved') return 'อนุมัติแล้ว';
            if (s === 'rejected') return 'ไม่อนุมัติ';
            if (s === 'pending') return 'รออนุมัติ';
            return status;
        }

        // ==========================================
        // 📄 5. ฟังก์ชันวาดหน้ากระดาษใบลา PDF (Total อยู่ขวาสุด + ชื่อ/ความเห็น N2, N3 + รูปแนบแผ่น 2)
        // ==========================================
        function drawSingleLeavePage(doc, rowData) {
            return new Promise(async (resolve) => {
                try {

                    // ⚠️ สำคัญ: นำ Base64 ฟอนต์ Sarabun ของคุณมาวางตรงนี้เหมือนเดิมครับ
                  
                    /* FONT_BASE64 moved to js/font.js */ 
                    const fullName = rowData[1] || '';
                    const empId = rowData[0] || '';
                    const position = rowData[2] || '';
                    const department = rowData[3] || '';
                    const Shift = "Day";
                    const leaveType = rowData[4] || '';
                    const startDate = rowData[5] || '';
                    const startTime = rowData[6] || '';
                    const endDate = rowData[7] || '';
                    const endTime = rowData[8] || '';
                    const sumDate = rowData[9] || '';
                    const createDate = rowData[11] || '';
                    const reason = rowData[12] || '';
                    const Parper = rowData[14] || '';
                    const sumAL = rowData[15] == 0 ? '-' : rowData[15] || '';
                    const sumSL = rowData[16] == 0 ? '-' : rowData[16] || '';
                    const sumBL = rowData[17] == 0 ? '-' : rowData[17] || '';
                    const totalLeave = rowData[18] == 0 ? '-' : rowData[18] || '';
                    const balAL = rowData[20] == 0 ? '-' : rowData[20] || '';
                    const balSL = rowData[21] == 0 ? '-' : rowData[21] || '';
                    const balBL = rowData[22] == 0 ? '-' : rowData[22] || '';
                    const balanceTotal = rowData[23] == 0 ? '-' : rowData[23] || '';
                    const Signature = rowData[13] || '';
                    if (FONT_BASE64 && FONT_BASE64.length > 100) {
                        doc.addFileToVFS("Sarabun-Regular.ttf", FONT_BASE64);
                        doc.addFont("Sarabun-Regular.ttf", "Sarabun", "normal");
                        doc.setFont("Sarabun");
                    }
                    doc.setFontSize(14);
                    const boxX = 15, boxY = 42, boxWidth = 180, boxHeight = 30;
                    doc.rect(boxX, boxY, boxWidth, boxHeight, 'S');
                    const pageWidth = doc.internal.pageSize.getWidth();   
                    const firstChar = empId.charAt(0);
                    const companyMap = {
                        "M": "ห้างหุ้นส่วนจำกัด แม่รำพึง ดี แอนด์ ที บีสชิเนส",
                        "P": "ห้างหุ้นส่วนจำกัด พชรพล บางสะพาน",
                        "I": "บริษัท ทัศนพงศ์ ธุรกิจ จำกัด",
                        "T": "ห้างหุ่นส่วนจำกัด ทองหลาง กรุ๊ป",
                        "K": "ห้างหุ้นส่วนจำกัด เขาสีเสียดซัพพลายกรุ๊ป"
                    };
                    const addressMap = {
                        "M": "89 หมู่ 5 ต.แม่รำพึง อ.บางสะพาน จ.ประจวบคีรีขันธ์ 77140 โทร. 0-3289-2264, 0-3254-8267",
                        "P": "35/6 หมู่ 6 ต.แม่รำพึง อ.บางสะพาน จ.ประจวบคีรีขันธ์ 77140 โทร. 087-9063162, 032-692447",
                        "I": "121 หมู่ 5 ต.กำเนิดนพคุณ อ.บางสะพาน จ.ประจวบคีรีขันธ์ 77140 โทร. 032-693326",
                        "T": "115/15 หมู่ 6 ต.แม่รำพึง อ.บางสะพาน จ.ประจวบคีรีขันธ์ 77140 โทร. 086-1711018",
                        "K": "115/15 หมู่ที่ 6, ตำบลแม่รำพึง อำเภอบางสะพาน จังหวัดประจวบคีรีขันธ์ 77140"
                    };
                    const company1 = companyMap[firstChar] || "";
                    const address1 = addressMap[firstChar] || "";
                    
                    const dots = "...........................................";
                    const dotsWidth = doc.getTextWidth(dots);
                    const nameWidth = doc.getTextWidth(fullName);
                    const centerX = 34 + (dotsWidth / 2) - (nameWidth / 2);
                    const lineText_02 = ".......................";
                    const dotsWidth2 = doc.getTextWidth(lineText_02);
                    const empIdWidth = doc.getTextWidth(empId);
                    const centerX_empId = 164 + (dotsWidth2 / 2) - (empIdWidth / 2);
                    const lineText_01 = "...........................................";
                    const lineText_03 = "...............................................................................................................................................................................";
                    const lineText_04 = ".....................................";
                
                    const dotsWidth1 = doc.getTextWidth(lineText_01);
                    const positionWidth = doc.getTextWidth(position);
                    const centerX_position = 34 + (dotsWidth1 / 2) - (positionWidth / 2);
                    const dotsWidthDept = doc.getTextWidth(lineText_02);
                    const deptWidth = doc.getTextWidth(department);
                    const centerX_department = 101 + (dotsWidthDept / 2) - (deptWidth / 2);
                    const dotsWidthShift = doc.getTextWidth(lineText_02);
                    const shiftWidth = doc.getTextWidth(Shift);
                    const centerX_shift = 164 + (dotsWidthShift / 2) - (shiftWidth / 2);
                    const formattedStartDate = typeof formatDateThailand === 'function' ? formatDateThailand(startDate) : startDate;
                    const dotsWidthStartDate = doc.getTextWidth(lineText_04);
                    const startDateWidth = doc.getTextWidth(formattedStartDate);
                    const centerX_startDate = 42 + (dotsWidthStartDate / 2) - (startDateWidth / 2);
                    const dotsWidthStartTime = doc.getTextWidth(lineText_02);
                    const startTimeWidth = doc.getTextWidth(startTime);
                    const centerX_startTime = 82 + (dotsWidthStartTime / 2) - (startTimeWidth / 2);
                    const formattedendDate = typeof formatDateThailand === 'function' ? formatDateThailand(endDate) : endDate;
                    const dotsWidthEndDate = doc.getTextWidth(lineText_04);
                    const endDateWidth = doc.getTextWidth(formattedendDate);
                    const centerX_endDate = 122 + (dotsWidthEndDate / 2) - (endDateWidth / 2);
                    const dotsWidthEndTime = doc.getTextWidth(lineText_02);
                    const endTimeWidth = doc.getTextWidth(endTime);
                    const centerX_endTime = 162 + (dotsWidthEndTime / 2) - (endTimeWidth / 2);
                    
                    function formatMinutesLocal(totalMinutes) {
                        if (!totalMinutes || isNaN(totalMinutes)) return "";
                        const workDayMinutes = 8 * 60;
                        const days = Math.floor(totalMinutes / workDayMinutes);
                        const remainingMinutes = totalMinutes % workDayMinutes;
                        const hours = Math.floor(remainingMinutes / 60);
                        const minutes = remainingMinutes % 60;
                        let result = "";
                        if (days > 0) result += `${days} วัน `;
                        if (hours > 0) result += `${hours} ชั่วโมง `;
                        if (minutes > 0) result += `${minutes} นาที`;
                        return result.trim();
                    }
                    
                    const sumDateStr = formatMinutesLocal(sumDate);
                    const dotsWidthSumDate = doc.getTextWidth(lineText_04);
                    const sumDateWidth = doc.getTextWidth(sumDateStr);
                    const centerX_sumDate = 42 + (dotsWidthSumDate / 2) - (sumDateWidth / 2);
                    doc.setFontSize(20);
                    doc.text(company1, pageWidth / 2, 15, { align: 'center' });
                    doc.setFontSize(12);
                    doc.text(address1, pageWidth / 2, 20, { align: 'center' });
                    doc.setFontSize(16);
                    doc.text("ใบลาหยุดงาน ( LEAVE APPLICATION )", pageWidth / 2, 38, { align: 'center' });
                    doc.setFontSize(14);
                    doc.text(`ชื่อ - สกุล`, 33, 52, { align: "right" });
                    doc.text(dots, 34, 54);
                    doc.text(fullName, centerX, 52);
                    doc.text(`(พนักงาน)`, 70, 52);
                
                    doc.text(`รหัสพนักงาน`, 163, 52, { align: "right" });
                    doc.text(lineText_02, 164, 54);
                    doc.text(empId, centerX_empId, 52);
                    doc.text(`ตำแหน่ง`, 33, 64, { align: "right" });
                    doc.text(lineText_01, 34, 66);
                    doc.text(position, centerX_position, 64);
                    doc.text(`ฝ่าย`, 100, 64, { align: "right" });
                    doc.text(lineText_02, 101, 66);
                    doc.text(department, centerX_department, 64);
                    doc.text(`กะ`, 163, 64, { align: "right" });
                    doc.text(lineText_02, 164, 66);
                    doc.text(Shift, centerX_shift, 64);
                    doc.text(`ประเภทการลา`, 40, 82, { align: "right" });
                    let x, y, size = 5;
                    x = 50; y = 85;
                    doc.rect(x, y, size, size, 'S'); 
                    if (leaveType === "SL1" || leaveType === "SL2" || leaveType === "SL") {
                        doc.setFont("ZapfDingbats"); doc.setFontSize(size + 12); 
                        doc.text("3", x + size / 2 - 1.5, y + size - 0.5); doc.setFont("Sarabun"); 
                    }
                    doc.setFontSize(12); doc.text("ลาป่วย(SL)", x + size + 2, 88.5);
                    y = 97; doc.rect(x, y, size, size, 'S');
                    doc.text("ลาป่วยอุบัติเหตุจากการทำงาน(AW/L)", x + size + 2, 100.5);
                    y = 109; doc.rect(x, y, size, size, 'S'); 
                    if (leaveType === "BL1" || leaveType === "BL2" || leaveType === "BL"){
                        doc.setFont("ZapfDingbats"); doc.setFontSize(size + 12); 
                        doc.text("3", x + 0.7, y + size - 0.3); doc.setFont("Sarabun"); 
                    }
                    doc.setFontSize(12); doc.text("ลากิจ Business Leave(BL)", x + size + 2, 112.5);
                    y = 121; doc.rect(x, y, size, size, 'S');
                    doc.text("ลาคลอด(MT/L)", x + size + 2, 124.5);
                    x = 125; y = 85; doc.rect(x, y, size, size, 'S'); 
                    if (leaveType === "AL1" || leaveType === "AL") {
                        doc.setFont("ZapfDingbats"); doc.setFontSize(size + 12); 
                        doc.text("3", x + 0.7, y + size - 0.3); doc.setFont("Sarabun"); 
                    }
                    doc.setFontSize(12); doc.text("ลาพักร้อนประจำปี (AL)", x + size + 2, 88.5);
                    y = 97; doc.rect(x, y, size, size, 'S');
                    doc.text("ลาอุปสมบท/ประกอบพิธีฮัจย์(PR/L)", x + size + 2, 100.5);
                    y = 109; doc.rect(x, y, size, size, 'S');
                    doc.text("ลาเพื่อรับราชการทหาร(ML/L)", x + size + 2, 112.5);
                    y = 121; doc.rect(x, y, size, size, 'S');
                    doc.text("ลาอื่นๆ Other", x + size + 2, 124.5);
                    doc.setFontSize(14);
                    doc.text(`เหตุผลที่ขอลา`, 40, 135, { align: "right" });
                    doc.text(`${reason}`, 43, 135);
                    doc.text(lineText_03, 41, 137);
                    doc.text(`ลาตั้งแต่วันที่`, 40, 147, { align: "right" });
                    doc.text(lineText_04, 42, 149);
                    doc.text(formattedStartDate, centerX_startDate, 147);
                    doc.text(`เวลา`, 80, 147, { align: "right" });
                    doc.text(lineText_02, 82, 149);
                    doc.text(startTime, centerX_startTime, 147);
                    doc.text(`ถึงวันที่วันที่`, 120, 147, { align: "right" });
                    doc.text(lineText_04, 122, 149);
                    doc.text(formattedendDate, centerX_endDate, 147);
                    doc.text(`เวลา`, 160, 147, { align: "right" });
                    doc.text(lineText_02, 162, 149);
                    doc.text(endTime, centerX_endTime, 147);
                    
                    doc.text(`จำนวนวันลา`, 40, 159, { align: "right" });
                    doc.text(lineText_04, 42, 161);
                    doc.text(sumDateStr, centerX_sumDate, 159);
                    
                    const xdocuments = 137, ydocuments = 159;
                    doc.text(`เอกสารประกอบ`, xdocuments, ydocuments, { align: "right" });
                    
                    doc.rect(xdocuments + 10, ydocuments - 3.5, size, size, 'S'); 
                    if (Parper === "มี") {
                        doc.setFont("ZapfDingbats"); doc.setFontSize(size + 12); 
                        doc.text("3", xdocuments + 10 + 0.7, ydocuments - 3.5 + size - 0.3); doc.setFont("Sarabun");
                    }
                    doc.setFontSize(12); doc.text(`มี`, xdocuments + 20, ydocuments, { align: "right" });
                    
                    doc.rect(xdocuments + 30, ydocuments - 3.5, size, size, 'S'); 
                    if (Parper === "ไม่มี") {
                        doc.setFont("ZapfDingbats"); doc.setFontSize(size + 12); 
                        doc.text("3", xdocuments + 30 + 0.7, ydocuments - 3.5 + size - 0.3); doc.setFont("Sarabun");
                    }
                    doc.setFontSize(12); doc.text(`ไม่มี`, xdocuments + 43, ydocuments, { align: "right" });

                    // ตารางสิทธิการลา
                    const tby1 = 170, rowHeight = 6, tby2 = tby1 + rowHeight * 8; 
                    const tbx1 = 15, tbx2 = 103;
                    const colXs = [40, 47, 54, 61, 68, 75, 82, 89, 96];
                    const col1Mid = (tbx1 + colXs[0]) / 2;

                    for (let i = 0; i <= (tby2 - tby1) / rowHeight; i++) {
                        let yLine = tby1 + i * rowHeight;
                        if (i === 3 || i === 4 || i === 6 || i === 7) {
                            doc.setFontSize(10);
                            doc.text(".".repeat(132), col1Mid, yLine + 1);
                        } else {
                            doc.line(tbx1, yLine, tbx2, yLine);
                        }
                    }

                    doc.line(tbx1, tby1, tbx1, tby2);
                    colXs.forEach(cx => doc.line(cx, tby1 + rowHeight, cx, tby2));
                    doc.line(tbx2, tby1, tbx2, tby2);
                    doc.line(col1Mid, tby1 + rowHeight * 2, col1Mid, tby2);

                    doc.setFontSize(11);
                    doc.text("สิทธิลาที่ใช้/สิทธิลาคงเหลือ", (tbx1 + tbx2) / 2, tby1 + rowHeight - 2, { align: "center" });
                    doc.text("รายการ", (15 + 40) / 2, tby1 + rowHeight + rowHeight - 2, { align: "center" });
                
                    // 🌟 จัดเรียงคอลัมน์ใหม่ย้าย Total ไปขวาสุดตามเงื่อนไขสากล
                    const headersList = ["SL", "AL", "AW/L", "PR/L", "BL", "ML/L", "MT/L", "OTH", "Total"];
                    colXs.forEach((cx, idx) => {
                        if (idx < headersList.length) {
                            const nextX = colXs[idx + 1] ?? tbx2;
                            const centerColX = (cx + nextX) / 2;
                            doc.text(headersList[idx], centerColX, tby1 + rowHeight + rowHeight - 2, { align: "center" });
                        }
                    });
                
                    doc.text("ลาสะสม", tbx1 + 2, tby1 + rowHeight * 3.5); 
                    doc.text("คงเหลือ", tbx1 + 2, tby1 + rowHeight * 6.5); 

                    const halfColCenterX = (col1Mid + colXs[0]) / 2;
                    doc.text("วัน", halfColCenterX, tby1 + rowHeight*3 - 2, { align: "center" });
                    doc.text("ชั่วโมง", halfColCenterX, tby1 + rowHeight*4 - 1.3, { align: "center" });
                    doc.text("นาที", halfColCenterX, tby1 + rowHeight*5 - 2, { align: "center" });
                    doc.text("วัน", halfColCenterX, tby1 + rowHeight*6 - 2, { align: "center" });
                    doc.text("ชั่วโมง", halfColCenterX, tby1 + rowHeight*7 - 1.3, { align: "center" });
                    doc.text("นาที", halfColCenterX, tby1 + rowHeight*8 - 2, { align: "center" });
                
                    function getFullDays(tM) { const d = Math.floor((tM / 60) / 8); return d > 0 ? d : ""; }
                    function getRemainingHours(tM) { const h = Math.floor((tM / 60) % 8); return h > 0 ? h : ""; }
                    function getRemainingMinutes(tM) { const m = Math.round(tM % 60); return m > 0 ? m : ""; }
                
                    // พิมพ์ตัวเลขลงคอลัมน์ SL (43.5), AL (50.5), BL (71.5), Total (99.5)
                    doc.text(`${getFullDays(sumSL)}`, 43.5, tby1 + rowHeight*3 - 2, { align: "center" });
                    doc.text(`${getFullDays(sumAL)}`, 50.5, tby1 + rowHeight*3 - 2, { align: "center" });
                    doc.text(`${getFullDays(sumBL)}`, 71.5, tby1 + rowHeight*3 - 2, { align: "center" });
                    doc.text(`${getFullDays(totalLeave)}`, 99.5, tby1 + rowHeight*3 - 2, { align: "center" });

                    doc.text(`${getRemainingHours(sumSL)}`, 43.5, tby1 + rowHeight*4 - 1.2, { align: "center" });
                    doc.text(`${getRemainingHours(sumAL)}`, 50.5, tby1 + rowHeight*4 - 1.2, { align: "center" });
                    doc.text(`${getRemainingHours(sumBL)}`, 71.5, tby1 + rowHeight*4 - 1.2, { align: "center" });
                    doc.text(`${getRemainingHours(totalLeave)}`, 99.5, tby1 + rowHeight*4 - 1.2, { align: "center" });

                    doc.text(`${getRemainingMinutes(sumSL)}`, 43.5, tby1 + rowHeight*5 - 2, { align: "center" });
                    doc.text(`${getRemainingMinutes(sumAL)}`, 50.5, tby1 + rowHeight*5 - 2, { align: "center" });
                    doc.text(`${getRemainingMinutes(sumBL)}`, 71.5, tby1 + rowHeight*5 - 2, { align: "center" });
                    doc.text(`${getRemainingMinutes(totalLeave)}`, 99.5, tby1 + rowHeight*5 - 2, { align: "center" });

                    doc.text(`${getFullDays(balSL)}`, 43.5, tby1 + rowHeight*6 - 2, { align: "center" });
                    doc.text(`${getFullDays(balAL)}`, 50.5, tby1 + rowHeight*6 - 2, { align: "center" });
                    doc.text(`${getFullDays(balBL)}`, 71.5, tby1 + rowHeight*6 - 2, { align: "center" });
                    doc.text(`${getFullDays(balanceTotal)}`, 99.5, tby1 + rowHeight*6 - 2, { align: "center" });

                    doc.text(`${getRemainingHours(balSL)}`, 43.5, tby1 + rowHeight*7 - 1.2, { align: "center" });
                    doc.text(`${getRemainingHours(balAL)}`, 50.5, tby1 + rowHeight*7 - 1.2, { align: "center" });
                    doc.text(`${getRemainingHours(balBL)}`, 71.5, tby1 + rowHeight*7 - 1.2, { align: "center" });
                    doc.text(`${getRemainingHours(balanceTotal)}`, 99.5, tby1 + rowHeight*7 - 1.2, { align: "center" });

                    doc.text(`${getRemainingMinutes(balSL)}`, 43.5, tby1 + rowHeight*8 - 2, { align: "center" });
                    doc.text(`${getRemainingMinutes(balAL)}`, 50.5, tby1 + rowHeight*8 - 2, { align: "center" });
                    doc.text(`${getRemainingMinutes(balBL)}`, 71.5, tby1 + rowHeight*8 - 2, { align: "center" });
                    doc.text(`${getRemainingMinutes(balanceTotal)}`, 99.5, tby1 + rowHeight*8 - 2, { align: "center" });

                    // กรอบผู้อนุมัติ N2 (คอลัมน์ AA) และ N3 (คอลัมน์ AB)
                    function extractApproverInfo(rawVal) {
                        const str = String(rawVal || '').trim();
                        if (!str) return { status: '', name: '', comment: '' };
                        const parts = str.split('|');
                        const mainPart = parts[0].trim();
                        const customComment = parts[1] ? parts[1].trim() : '';
                        const m = mainPart.match(/^(Approved|Rejected)\s*\((.+)\)$/i);
                        if (m) {
                            const status = m[1];
                            const defaultComment = status.toLowerCase() === 'rejected' ? 'ไม่เห็นสมควร' : 'เห็นสมควร';
                            return { status: status, name: m[2].trim(), comment: customComment || defaultComment };
                        }
                        return { status: 'Approved', name: mainPart, comment: customComment || 'เห็นสมควร' };
                    }
                    const n2Info = extractApproverInfo(rowData[26]);
                    const n3Info = extractApproverInfo(rowData[27]);
                    const formattedCreateDate = formatDateThailand(createDate);
                    const offsetY = 20; 
                    doc.setFontSize(14);
                    doc.rect(15, 205 + offsetY, 180, 55, 'S');
                    doc.line(15, 215 + offsetY, 195, 215 + offsetY);
                    doc.line(105, 205 + offsetY, 105, 260 + offsetY);

                    doc.text("ความเห็นผู้บังคับบัญชา", 45, 211 + offsetY);
                    doc.text("ความเห็น .............................................................................", 20, 225 + offsetY);
                    doc.text("ลงชื่อ ............................................................. (รับทราบ)", 25, 233 + offsetY);
                    doc.text("(                                              )", 32, 241 + offsetY);
                    doc.text("วันที่ .............................................................", 26, 249 + offsetY);
                    if (n2Info.name) {
                        doc.text(n2Info.comment, 60, 224 + offsetY, { align: "center" });
                        doc.text(n2Info.name, 57, 232 + offsetY, { align: "center" });
                        doc.text(n2Info.name, 57, 240.5 + offsetY, { align: "center" });
                        doc.text(formattedCreateDate, 57, 248 + offsetY, { align: "center" });
                    }

                    doc.text("ความเห็นผู้มีอํานาจอนุมัติระดับส่วน/ฝ่าย", 123, 211 + offsetY);
                    doc.text("ความเห็น .............................................................................", 110, 225 + offsetY);
                    doc.text("ลงชื่อ ............................................................. (อนุมัติ)", 115, 233 + offsetY);
                    doc.text("(                                              )", 122, 241 + offsetY);
                    doc.text("วันที่ .............................................................", 116, 249 + offsetY);
                    if (n3Info.name) {
                        doc.text(n3Info.comment, 150, 224 + offsetY, { align: "center" });
                        doc.text(n3Info.name, 147, 232 + offsetY, { align: "center" });
                        doc.text(n3Info.name, 147, 240.5 + offsetY, { align: "center" });
                        doc.text(formattedCreateDate, 147, 248 + offsetY, { align: "center" });
                    }

                    // ส่วนลายเซ็นพนักงาน
                    doc.setFontSize(14);
                    doc.text("ลงชื่อ", 130, 183.5, { align: "right" });
                    const lineText = "............................................";
                    const lineX = 131, lineY = 185.5;
                    doc.text(lineText, lineX, lineY);
                    doc.text("(พนักงาน)", 180, 183.5, { align: "right" });
                    const nameText = `( ${fullName} )`;
                    const lineWidth = doc.getTextWidth(lineText);
                    const nameWidth_sig = doc.getTextWidth(nameText);
                    doc.text(nameText, lineX + (lineWidth - nameWidth_sig) / 2, 190.5);
                    const dateText = `วันที่ ${formattedCreateDate}`;
                    doc.text(dateText, lineX + (lineWidth - doc.getTextWidth(dateText)) / 2, 197.5);
                    const match = Signature.match(/[-\w]{25,}/);
                    if (match) {
                        const fileId = match[0];
                        const signatureApiUrl = `https://script.google.com/macros/s/AKfycbzfMQdmiwDMNo34oa5UPzo8vZRw_d3t3rcuwS_HnxBIfxutlgo9jCOpBW4JN5di3YObgQ/exec?id=${fileId}`;
                        const imgWidth = 25, imgHeight = 10;
                        const centerXImg = lineX + (lineWidth / 2) - (imgWidth / 2);
                        try {
                            const res = await fetch(signatureApiUrl);
                            const base64 = await res.text();
                            if (base64 && base64.startsWith("data:image")) {
                                doc.addImage(base64, "JPEG", centerXImg, 187 - imgHeight, imgWidth, imgHeight);
                            }
                        } catch (err) {
                            console.error("โหลดลายเซ็นไม่ได้:", err);
                        }
                    }

                    // แผ่นที่ 2 สำหรับรูปเอกสารแนบ
                    const docUrl = String(rowData[24] || '');
                    if (Parper === "มี" && docUrl) {
                        const docMatch = docUrl.match(/[-\w]{25,}/);
                        if (docMatch) {
                            const docFileId = docMatch[0];
                            const docApiUrl = `https://script.google.com/macros/s/AKfycbzfMQdmiwDMNo34oa5UPzo8vZRw_d3t3rcuwS_HnxBIfxutlgo9jCOpBW4JN5di3YObgQ/exec?id=${docFileId}`;
                            try {
                                const resDoc = await fetch(docApiUrl);
                                const base64Doc = await resDoc.text();
                                if (base64Doc && base64Doc.startsWith("data:image")) {
                                    doc.addPage();
                                    doc.setFontSize(16);
                                    doc.text(`เอกสารประกอบการลา - ${fullName} (${empId})`, pageWidth / 2, 18, { align: 'center' });
                                    doc.setFontSize(12);
                                    doc.text(`วันที่ลา: ${formattedStartDate} ถึง ${formattedendDate}`, pageWidth / 2, 25, { align: 'center' });
                                    const imgProps = doc.getImageProperties(base64Doc);
                                    const maxW = 180, maxH = 245;
                                    const imgRatio = imgProps.width / imgProps.height;
                                    let finalW = maxW;
                                    let finalH = finalW / imgRatio;
                                    if (finalH > maxH) {
                                        finalH = maxH;
                                        finalW = finalH * imgRatio;
                                    }
                                    const xPos = (pageWidth - finalW) / 2;
                                    const yPos = 32;
                                    const imgFormat = base64Doc.includes("image/png") ? "PNG" : "JPEG";
                                    doc.addImage(base64Doc, imgFormat, xPos, yPos, finalW, finalH);
                                }
                            } catch (err) {
                                console.error("โหลดรูปเอกสารแนบไม่ได้:", err);
                            }
                        }
                    }
                } catch (e) {
                    console.error("เกิดข้อผิดพลาดในการวาดหน้ากระดาษ:", e);
                } finally {
                    resolve();
                }
            });
        }

        async function printRow(rowData) {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();
            await drawSingleLeavePage(doc, rowData);
            const blob = doc.output('blob');
            const url = URL.createObjectURL(blob);
            const win = window.open(url, '_blank');
            if (!win) { doc.save(`ใบลา_${rowData[1]}.pdf`); }
        }

        // ==================== 6. AI Chat Bot & Commands ====================
        const chatToggleBtn = document.getElementById('chat-toggle-btn');
        const chatWindow = document.getElementById('ai-chat-window');
        const closeChatBtn = document.getElementById('close-chat-btn');
        const sendChatBtn = document.getElementById('send-chat-btn');
        const chatInput = document.getElementById('chat-input');
        const chatMessages = document.getElementById('chat-messages');

        const aiMemory = { employee: null, leaveType: null, status: null, queueStep: null };
        const chatHistory = [];

        // Session ID ใช้แยก Memory ของแต่ละรอบการใช้งาน ไม่ใช่ข้อมูลยืนยันตัวตน
        const aiSessionID = (() => {
            let id = sessionStorage.getItem('easyLeaveAISessionID');

            if (!id) {
                id = (crypto.randomUUID)
                    ? crypto.randomUUID()
                    : 'SESSION_' + Date.now() + '_' + Math.random().toString(36).slice(2);

                sessionStorage.setItem('easyLeaveAISessionID', id);
            }

            return id;
        })();

        // AI Login Session: สร้างหลัง LIFF/Admin ผ่านการตรวจสอบแล้ว และใช้ซ้ำตลอดอายุ Session
        const AI_LOGIN_SESSION_KEY = 'easyLeaveAILoginSession';
        const AI_LOGIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000;
        let aiSessionCreationPromise = null;

        function readStoredAILoginSession() {
            try {
                const saved = JSON.parse(sessionStorage.getItem(AI_LOGIN_SESSION_KEY) || 'null');
                if (!saved || !saved.token || !saved.expiresAt || Date.now() >= Number(saved.expiresAt)) return null;
                return saved;
            } catch (_) {
                return null;
            }
        }

        async function ensureAILoginSession(forceRenew = false) {
            if (typeof liff === 'undefined' || !isLiffReady || !liff.isLoggedIn()) {
                throw new Error('กรุณาเข้าสู่ระบบ LINE ก่อนใช้งาน AI');
            }
            if (!currentAdminUser || !currentAdminUser.isLoggedIn || !currentAdminUser.role || currentAdminUser.role === 'GUEST') {
                throw new Error('ไม่พบสิทธิ์แอดมินสำหรับเปิดใช้งาน AI');
            }

            if (!forceRenew) {
                const saved = readStoredAILoginSession();
                if (saved) return saved.token;
            }
            if (aiSessionCreationPromise) return aiSessionCreationPromise;

            aiSessionCreationPromise = (async () => {
                const idToken = liff.getIDToken();
                if (!idToken) throw new Error('ไม่สามารถรับ LINE ID Token ได้ กรุณาเปิดหน้าเว็บผ่าน LINE อีกครั้ง');

                const response = await fetch(aiWebAppUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: JSON.stringify({ action: 'createSession', idToken: idToken })
                });
                const result = await response.json();
                const token = result.sessionToken || result.token || result.data?.sessionToken || '';
                if (!response.ok || result.status === 'error' || result.error || !token) {
                    throw new Error(result.message || result.error?.message || 'AI Backend ไม่สามารถสร้าง Login Session ได้');
                }

                const expiresValue = result.expiresAt || result.expireAt || result.data?.expiresAt;
                let expiresAt = expiresValue ? new Date(expiresValue).getTime() : NaN;
                if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) expiresAt = Date.now() + AI_LOGIN_SESSION_TTL_MS;
                sessionStorage.setItem(AI_LOGIN_SESSION_KEY, JSON.stringify({ token: token, expiresAt: expiresAt }));
                return token;
            })();

            try {
                return await aiSessionCreationPromise;
            } finally {
                aiSessionCreationPromise = null;
            }
        }

        let pendingQueueAlertItems = [];

        let floatingPieChartInstance = null;
        let currentChartMode = 'type'; // 'type' | 'status' | 'top'

        function openFloatingPieChart(mode = 'type') {
            const stats = buildCurrentMonthSummaryStats(allData);
            const overlay = document.getElementById('ai-chart-overlay');
            const titleEl = document.getElementById('aiChartTitle');
            const subEl = document.getElementById('aiChartSubtitle');

            if (!overlay) return;
            titleEl.textContent = `📊 กราฟสรุปการลา เดือน${stats.monthLabel}`;
            subEl.textContent = `คัดกรองเฉพาะข้อมูลในเดือน${stats.monthLabel} (รวมทั้งสิ้น ${stats.total} รายการ)`;

            overlay.classList.add('visible');
            switchFloatingChartMode(mode);
        }

        function closeFloatingPieChart() {
            const overlay = document.getElementById('ai-chart-overlay');
            if (overlay) overlay.classList.remove('visible');
        }

        // ตัวช่วยแปลงวันที่ของใบลาให้แม่นยำ (รองรับทั้ง ISO และ dd/mm/yyyy พ.ศ./ค.ศ.)
        function parseSafeLeaveDate(rawVal) {
            if (!rawVal) return null;
            if (rawVal instanceof Date && !isNaN(rawVal.getTime())) return rawVal;
            const str = String(rawVal).trim();

            const dmyMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
            if (dmyMatch) {
                const day = parseInt(dmyMatch[1], 10);
                const month = parseInt(dmyMatch[2], 10) - 1;
                let year = parseInt(dmyMatch[3], 10);
                if (year > 2400) year -= 543;
                return new Date(year, month, day);
            }

            const parsed = new Date(str);
            return isNaN(parsed.getTime()) ? null : parsed;
        }

        // คัดกรองเฉพาะรายการที่ "วันที่เริ่มลา (row[5])" อยู่ในเดือนและปีปัจจุบันเท่านั้น
        function getCurrentMonthOnlyRows(sourceDataset) {
            const now = new Date();
            const thNow = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Bangkok' }));
            const currentYear = thNow.getFullYear();
            const currentMonth = thNow.getMonth();

            return (sourceDataset || []).filter(row => {
                const leaveStartDate = parseSafeLeaveDate(row[5]);
                if (!leaveStartDate) return false;
                return leaveStartDate.getFullYear() === currentYear && leaveStartDate.getMonth() === currentMonth;
            });
        }

        // ฟังก์ชันคำนวณอันดับพนักงานที่ลามากที่สุดเฉพาะเดือนปัจจุบัน (ชื่อ-นามสกุล + รายละเอียดเจาะลึก)
        function buildCurrentMonthTopLeavers(sourceDataset) {
            const currentMonthRows = getCurrentMonthOnlyRows(sourceDataset);
            const personMap = {};

            currentMonthRows.forEach(row => {
                const rawName = String(row[1] || 'ไม่ระบุชื่อ').trim();
                const cleanName = rawName.replace(/^[A-Z]\d+\s*[-:]?\s*/i, '').trim();

                if (!personMap[cleanName]) {
                    personMap[cleanName] = {
                        name: cleanName,
                        totalCount: 0,
                        counts: { AL: 0, SL_Paid: 0, SL_Unpaid: 0, BL: 0 },
                        records: []
                    };
                }

                const p = personMap[cleanName];
                p.totalCount++;

                const lType = String(row[4] || '');
                const hasDoc = String(row[14] || '') === 'มี';
                let typeLabel = getLeaveTypeDisplay(lType);

                if (lType.startsWith('AL')) {
                    p.counts.AL++;
                } else if (lType.startsWith('SL')) {
                    if (hasDoc) {
                        p.counts.SL_Paid++;
                        typeLabel = 'ลาป่วย (มีใบรับรอง)';
                    } else {
                        p.counts.SL_Unpaid++;
                        typeLabel = 'ลาป่วย (ไม่มีใบรับรอง)';
                    }
                } else if (lType.startsWith('BL')) {
                    p.counts.BL++;
                }

                const startStr = typeof formatDateThailand === 'function' ? formatDateThailand(row[5]) : (row[5] || '');
                const reasonStr = String(row[12] || '-').trim();
                p.records.push({
                    typeLabel,
                    date: startStr,
                    reason: reasonStr
                });
            });

            return Object.values(personMap).sort((a, b) => b.totalCount - a.totalCount);
        }


        function toggleTopLeaveDetail(idx) {
            const item = document.getElementById(`topLeaveItem_${idx}`);
            if (item) item.classList.toggle('open');
        }

        function switchFloatingChartMode(mode) {
            currentChartMode = mode;
            const tabType = document.getElementById('tabChartType');
            const tabStatus = document.getElementById('tabChartStatus');
            const tabTop = document.getElementById('tabChartTop');
            if (tabType) tabType.classList.toggle('active', mode === 'type');
            if (tabStatus) tabStatus.classList.toggle('active', mode === 'status');
            if (tabTop) tabTop.classList.toggle('active', mode === 'top');

            const stats = buildCurrentMonthSummaryStats(allData);
            const canvasContainer = document.getElementById('chartCanvasContainer');
            const topRankContainer = document.getElementById('topLeaveRankContainer');
            const canvas = document.getElementById('floatingPieCanvas');
            const footerStats = document.getElementById('aiChartFooterStats');

            if (footerStats) {
                footerStats.innerHTML = `
                    <div class="chart-stat-box"><span>ทั้งหมดเดือนนี้</span><strong>${stats.total}</strong></div>
                    <div class="chart-stat-box"><span>อนุมัติแล้ว</span><strong style="color:#27ae60;">${stats.approved}</strong></div>
                    <div class="chart-stat-box"><span>รออนุมัติ</span><strong style="color:#f39c12;">${stats.pendingTotal}</strong></div>
                    <div class="chart-stat-box"><span>ไม่อนุมัติ</span><strong style="color:#e74c3c;">${stats.rejected}</strong></div>
                `;
            }

            // กรณีเลือกแท็บ "🏆 ลามากสุด"
            if (mode === 'top') {
                canvasContainer.style.display = 'none';
                topRankContainer.style.display = 'block';

                const ranking = buildCurrentMonthTopLeavers(allData);
                if (ranking.length === 0) {
                    topRankContainer.innerHTML = `<div style="text-align:center; padding:40px 10px; color:#64748b;">ยังไม่มีประวัติการลาในเดือนนี้ครับ</div>`;
                    return;
                }

                let html = `<div style="font-size:0.8rem; color:#64748b; margin-bottom:8px; text-align:left;">💡 คลิกที่ชื่อพนักงานเพื่อเจาะลึกรายละเอียดประเภทและวันที่ลา</div>`;
                html += `<div class="top-leave-list">`;

                ranking.forEach((person, index) => {
                    const rankNum = index + 1;
                    const badgeClass = rankNum === 1 ? 'top-1' : rankNum === 2 ? 'top-2' : rankNum === 3 ? 'top-3' : '';
                    const medal = rankNum === 1 ? '🥇' : rankNum === 2 ? '🥈' : rankNum === 3 ? '🥉' : rankNum;

                    // สร้างป้ายสรุปประเภทการลาของคนนี้
                    let chipsHtml = '';
                    if (person.counts.AL > 0) chipsHtml += `<span class="detail-chip chip-al">พักร้อน ${person.counts.AL} ครั้ง</span>`;
                    if (person.counts.SL_Paid > 0) chipsHtml += `<span class="detail-chip chip-sl-paid">ป่วยมีใบรับรอง ${person.counts.SL_Paid} ครั้ง</span>`;
                    if (person.counts.SL_Unpaid > 0) chipsHtml += `<span class="detail-chip chip-sl-unpaid">ป่วยไม่มีใบรับรอง ${person.counts.SL_Unpaid} ครั้ง</span>`;
                    if (person.counts.BL > 0) chipsHtml += `<span class="detail-chip chip-bl">ลากิจ ${person.counts.BL} ครั้ง</span>`;

                    // รายการวันที่และเหตุผลแบบเจาะลึก
                    const historyItems = person.records.map(r => 
                        `<li><b>${r.typeLabel}</b> • วันที่ ${r.date} <span style="color:#64748b;">(${r.reason})</span></li>`
                    ).join('');

                    html += `
                        <div class="top-leave-item" id="topLeaveItem_${index}">
                            <div class="top-leave-row" onclick="toggleTopLeaveDetail(${index})">
                                <div class="top-rank-left">
                                    <span class="rank-badge ${badgeClass}">${medal}</span>
                                    <span class="emp-clean-name">${person.name}</span>
                                </div>
                                <div class="top-rank-right">
                                    <span class="leave-count-pill">ลา ${person.totalCount} ครั้ง</span>
                                    <i class="fas fa-chevron-down drill-arrow"></i>
                                </div>
                            </div>
                            <div class="top-leave-detail">
                                <div class="detail-type-chips">${chipsHtml}</div>
                                <ul class="detail-history-list">${historyItems}</ul>
                            </div>
                        </div>
                    `;
                });

                html += `</div>`;
                topRankContainer.innerHTML = html;
                return;
            }

            // กรณีเลือกแท็บกราฟวงกลม ('type' หรือ 'status')
            topRankContainer.style.display = 'none';
            canvasContainer.style.display = 'flex';

            if (floatingPieChartInstance) {
                floatingPieChartInstance.destroy();
            }

            let labels = [];
            let dataValues = [];
            let bgColors = [];

            if (mode === 'type') {
                labels = ['ลาพักร้อน (AL)', 'ลาป่วย (มีใบรับรอง)', 'ลาป่วย (ไม่มีใบรับรอง)', 'ลากิจ (BL)'];
                dataValues = [stats.byType.AL, stats.byType.SL_Paid, stats.byType.SL_Unpaid, stats.byType.BL];
                bgColors = ['#3498db', '#2ecc71', '#f39c12', '#9b59b6'];
            } else {
                labels = ['อนุมัติครบแล้ว', 'รอคิว N1', 'รอคิว N2', 'รอคิว N3', 'ไม่อนุมัติ'];
                dataValues = [stats.approved, stats.waitN1, stats.waitN2, stats.waitN3, stats.rejected];
                bgColors = ['#27ae60', '#3498db', '#f39c12', '#8e44ad', '#e74c3c'];
            }

            const totalSum = dataValues.reduce((a, b) => a + b, 0);

            if (typeof ChartDataLabels !== 'undefined') {
                Chart.register(ChartDataLabels);
            }

            floatingPieChartInstance = new Chart(canvas.getContext('2d'), {
                type: 'pie',
                data: {
                    labels: labels,
                    datasets: [{
                        data: totalSum === 0 ? [1] : dataValues,
                        backgroundColor: totalSum === 0 ? ['#e2e8f0'] : bgColors,
                        borderWidth: 2,
                        borderColor: '#ffffff',
                        hoverOffset: 10
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                font: { family: 'Kanit', size: 12 },
                                padding: 14,
                                usePointStyle: true
                            }
                        },
                        tooltip: {
                            enabled: totalSum > 0,
                            titleFont: { family: 'Kanit', size: 13 },
                            bodyFont: { family: 'Kanit', size: 13 },
                            callbacks: {
                                label: (ctx) => {
                                    const val = ctx.raw;
                                    const pct = totalSum > 0 ? ((val / totalSum) * 100).toFixed(1) : 0;
                                    return ` ${ctx.label}: ${val} รายการ (${pct}%)`;
                                }
                            }
                        },
                        datalabels: {
                            display: totalSum > 0,
                            color: '#ffffff',
                            font: { family: 'Kanit', weight: 'bold', size: 12 },
                            formatter: (value) => {
                                if (value === 0) return '';
                                const pct = ((value / totalSum) * 100).toFixed(0);
                                return `${value}\n(${pct}%)`;
                            }
                        }
                    }
                }
            });
        }

        function triggerQuickChip(cmdText) {
            chatInput.value = cmdText;
            handleSendMessage();
        }

        function clearChatWindow() {
            chatMessages.innerHTML = '';
            chatHistory.length = 0;
            appendMessage('ล้างหน้าจอแชทเรียบร้อยครับ มีอะไรให้ช่วยเพิ่มเติมพิมพ์ถามได้เลยครับ 😊', 'ai-message');
        }

        chatToggleBtn.addEventListener('click', () => {
            chatWindow.classList.remove('hidden');
            const badgeEl = document.getElementById('chatBadge');
            if (badgeEl) badgeEl.style.display = 'none';

            if (pendingQueueAlertItems.length > 0) {
                const firstName = String(currentAdminUser.name || "").split(" ")[0] || currentAdminUser.name;
                const maxShow = 8;
                const nameLines = pendingQueueAlertItems.slice(0, maxShow).map(item => {
                    const empName = item.row[1] || "ไม่ระบุชื่อ";
                    const leaveLabel = getLeaveTypeDisplay(item.row[4]);
                    const docTag = String(item.row[14] || "") === "มี" ? " • 📎มีเอกสาร" : "";
                    return `• ${empName} (${leaveLabel}${docTag})`;
                });

                if (pendingQueueAlertItems.length > maxShow) {
                    nameLines.push(`...และอีก ${pendingQueueAlertItems.length - maxShow} รายการ`);
                }

                const notifyMessage = `คุณ${firstName}\n`
                    + `มีรายการรออนุมัติในคิวของคุณ (${pendingQueueAlertItems.length} รายการ):\n\n`
                    + `${nameLines.join("\n")}\n\n`
                    + `ให้ฉันอนุมัติแทนทั้งหมดเลยไหมครับ?`;

                appendMessage(notifyMessage, "ai-message", [
                    { label: "✅ อนุมัติทั้งหมด", value: "อนุมัติทั้งหมดทุกรายการ" },
                    { label: "👀 เดี๋ยวฉันอนุมัติเอง", value: "เดี๋ยวฉันอนุมัติเอง" }
                ]);

                pendingQueueAlertItems = [];
            }
        });

        closeChatBtn.addEventListener('click', () => chatWindow.classList.add('hidden'));
        sendChatBtn.addEventListener('click', handleSendMessage);
        chatInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') handleSendMessage(); });

        function getThailandTodayStr() {
            const now = new Date();
            const thTime = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Bangkok' }));
            const yyyy = thTime.getFullYear();
            const mm = String(thTime.getMonth() + 1).padStart(2, '0');
            const dd = String(thTime.getDate()).padStart(2, '0');
            return `${yyyy}-${mm}-${dd}`;
        }
        // คำนวณช่วงวันที่อัตโนมัติ (เดือนนี้ / เดือนที่แล้ว / ต้นปี-วันนี้)
        function getDateRangeByPreset(preset) {
            const now = new Date();
            const thNow = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Bangkok' }));
            const yyyy = thNow.getFullYear();
            const mm = thNow.getMonth();
            const pad = (n) => String(n).padStart(2, '0');
            const todayStr = `${yyyy}-${pad(mm + 1)}-${pad(thNow.getDate())}`;

            if (preset === 'this_month') {
                return { start: `${yyyy}-${pad(mm + 1)}-01`, end: todayStr, label: 'เดือนนี้' };
            }
            if (preset === 'last_month') {
                const firstDayLastMonth = new Date(yyyy, mm - 1, 1);
                const lastDayLastMonth = new Date(yyyy, mm, 0);
                return {
                    start: `${firstDayLastMonth.getFullYear()}-${pad(firstDayLastMonth.getMonth() + 1)}-01`,
                    end: `${lastDayLastMonth.getFullYear()}-${pad(lastDayLastMonth.getMonth() + 1)}-${pad(lastDayLastMonth.getDate())}`,
                    label: 'เดือนที่แล้ว'
                };
            }
            if (preset === 'year_to_date') {
                return { start: `${yyyy}-01-01`, end: todayStr, label: 'ต้นปี - วันนี้' };
            }
            return null;
        }

        // ฟังก์ชันให้ AI สั่งเปลี่ยนวันที่ -> โหลดข้อมูลใหม่จากชีต -> กรองชื่อพนักงานทันที
        async function executeSmartEmployeeSearch(employeeName, startDateStr, endDateStr) {
            const startInput = document.getElementById('startDate');
            const endInput = document.getElementById('endDate');
            const searchInput = document.getElementById('searchName');

            if (startInput && startDateStr) startInput.value = startDateStr;
            if (endInput && endDateStr) endInput.value = endDateStr;
            if (searchInput) searchInput.value = employeeName || '';

            if (employeeName) aiMemory.employee = employeeName;

            if (typeof window.fetchData === 'function' && startInput && endInput) {
                await window.fetchData(startInput.value, endInput.value, false);
            }
        }

        function normalizeDateToISO(dateVal) {
            if (!dateVal) return '';
            const d = new Date(dateVal);
            if (isNaN(d.getTime())) return String(dateVal);
            const yyyy = d.getFullYear();
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            return `${yyyy}-${mm}-${dd}`;
        }

        function buildCurrentMonthSummaryStats(sourceDataset) {
            const now = new Date();
            const thNow = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Bangkok' }));
            const currentYear = thNow.getFullYear();
            const currentMonth = thNow.getMonth(); 

            const thaiMonths = [
                "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
                "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
            ];
            const monthLabel = `${thaiMonths[currentMonth]} ${currentYear + 543}`;

            // ดึงเฉพาะใบลาที่ลาในเดือนปัจจุบันจริงๆ
            const currentMonthRows = getCurrentMonthOnlyRows(sourceDataset);

            const stats = {
                monthLabel: monthLabel,
                total: currentMonthRows.length,
                approved: 0,
                rejected: 0,
                pendingTotal: 0,
                waitN1: 0,
                waitN2: 0,
                waitN3: 0,
                byType: { AL: 0, SL_Paid: 0, SL_Unpaid: 0, BL: 0 }
            };

            currentMonthRows.forEach(row => {
                const st = getApprovalStepStatus(row);
                if (st.nextStep === 'DONE') stats.approved++;
                else if (st.nextStep === 'REJECTED') stats.rejected++;
                else {
                    stats.pendingTotal++;
                    if (st.nextStep === 'N1') stats.waitN1++;
                    if (st.nextStep === 'N2') stats.waitN2++;
                    if (st.nextStep === 'N3') stats.waitN3++;
                }

                const lType = String(row[4] || '');
                const hasDoc = String(row[14] || '') === 'มี';
                if (lType.startsWith('AL')) stats.byType.AL++;
                else if (lType.startsWith('SL')) {
                    if (hasDoc) stats.byType.SL_Paid++;
                    else stats.byType.SL_Unpaid++;
                } else if (lType.startsWith('BL')) stats.byType.BL++;
            });

            return stats;
        }

        async function handleSendMessage() {
            let text = chatInput.value.trim();
            if (!text) return;
            appendMessage(text, 'user-message');
            chatInput.value = '';
            const typingMsg = appendMessage('กำลังประมวลผล...', 'ai-message');
            const t = text.toLowerCase();
            const localCommands = [
                { 
                    regex: /กราฟ|pie|ชาร์ต|chart|แผนภูมิ/i, 
                    action: () => {
                        const mode = /ลามากสุด|ใครลาเยอะ|อันดับ/i.test(t) ? 'top' : (/สถานะ|อนุมัติ|คิว|n1|n2|n3/i.test(t) ? 'status' : 'type');
                        openFloatingPieChart(mode);
                    }, 
                    reply: "📊 เปิดกราฟสรุปข้อมูลเดือนปัจจุบันให้แล้วครับ" 
                },
                { regex: /รีเฟรช|refresh|โหลดใหม่/, action: () => document.getElementById('loadDataButton').click(), reply: "รีเฟรชข้อมูลล่าสุดจากชีตให้เรียบร้อยแล้วครับ 🔄" },
                { 
                    regex: /รีเซ็ต|ล้างค่า|เริ่มใหม่|แสดงทั้งหมด/, 
                    action: () => { 
                        document.getElementById('resetButton').click(); 
                        aiMemory.employee = null; aiMemory.leaveType = null; aiMemory.status = null; aiMemory.queueStep = null;
                        chatHistory.length = 0; 
                    }, 
                    reply: "ล้างค่าตัวกรอง ประวัติแชท และสถิติให้กลับไปเป็นค่าเริ่มต้นเรียบร้อยครับ 🧹" 
                },
                { 
                    regex: /^มีกี่คน|ทั้งหมดกี่คน|จำนวนพนักงาน|สรุปภาพรวมใบลา|สรุปข้อมูล/, 
                    action: () => {
                        const s = buildCurrentMonthSummaryStats(allData);
                        const queueHtml = s.pendingTotal > 0 
                            ? `<div class="chat-queue-bar">⏳ คิวรออนุมัติ: <b>N1</b> (${s.waitN1}) • <b>N2</b> (${s.waitN2}) • <b>N3</b> (${s.waitN3})</div>`
                            : '';

                        const cardHtml = `
                            <div class="chat-summary-card">
                                <div class="chat-summary-header">
                                    <span>📊 เดือน${s.monthLabel}</span>
                                    <span class="chat-summary-total-badge">รวม ${s.total} รายการ</span>
                                </div>
                                <div class="chat-stat-grid">
                                    <div class="chat-stat-mini">
                                        <span>อนุมัติครบ</span>
                                        <strong style="color:#16a34a;">${s.approved}</strong>
                                    </div>
                                    <div class="chat-stat-mini">
                                        <span>รออนุมัติ</span>
                                        <strong style="color:#d97706;">${s.pendingTotal}</strong>
                                    </div>
                                    <div class="chat-stat-mini">
                                        <span>ไม่อนุมัติ</span>
                                        <strong style="color:#dc2626;">${s.rejected}</strong>
                                    </div>
                                </div>
                                ${queueHtml}
                                <div class="chat-type-list">
                                    <div class="chat-type-item"><span>🌴 พักร้อน</span><b>${s.byType.AL}</b></div>
                                    <div class="chat-type-item"><span>💼 ลากิจ</span><b>${s.byType.BL}</b></div>
                                    <div class="chat-type-item"><span>🏥 ป่วย (มีใบฯ)</span><b>${s.byType.SL_Paid}</b></div>
                                    <div class="chat-type-item"><span>🤒 ป่วย (ไม่มีใบฯ)</span><b>${s.byType.SL_Unpaid}</b></div>
                                </div>
                            </div>
                        `;

                        const msgDiv = document.createElement('div');
                        msgDiv.classList.add('message', 'ai-message');
                        msgDiv.style.width = '90%';
                        msgDiv.innerHTML = cardHtml;

                        // แสดงเฉพาะปุ่มที่เกี่ยวข้องจริงๆ
                        const smartOptions = [{ label: '📈 เปิดกราฟวงกลม', value: 'ขอสรุปเป็นกราฟวงกลม' }];
                        if (s.pendingTotal > 0) {
                            smartOptions.push({ label: '⚡ งานรอฉันอนุมัติ', value: 'ขอดูงานของฉัน' });
                        }

                        const optionsDiv = document.createElement('div');
                        optionsDiv.style.cssText = 'display:flex; gap:6px; margin-top:8px; flex-wrap:wrap;';
                        smartOptions.forEach(opt => {
                            const btn = document.createElement('button');
                            btn.textContent = opt.label;
                            btn.style.cssText = 'padding:5px 12px; border:1px solid #3498db; background:#fff; color:#3498db; border-radius:15px; cursor:pointer; font-size:0.8em; font-family:Kanit,sans-serif;';
                            btn.onclick = () => { chatInput.value = opt.value; handleSendMessage(); };
                            optionsDiv.appendChild(btn);
                        });
                        msgDiv.appendChild(optionsDiv);

                        chatMessages.appendChild(msgDiv);
                        chatMessages.scrollTop = chatMessages.scrollHeight;
                    }, 
                    reply: null
                },
                { 
                    regex: /^เดี๋ยวฉันอนุมัติเอง$/i, 
                    action: () => {
                        const filterSelect = document.getElementById('roleQueueFilter');
                        if (filterSelect) {
                            filterSelect.style.display = 'inline-block';
                            filterSelect.value = 'MY_TURN';
                            applyRoleQueueFilter();
                        }
                    }, 
                    reply: "รับทราบครับ ผมกรองตารางแสดงเฉพาะรายการที่รอคุณอนุมัติไว้ให้แล้ว สามารถตรวจและกดอนุมัติทีละรายการได้เลยครับ 👍" 
                },
                {
                    regex: /ขอดูงานของฉัน|รอฉันอนุมัติ|งานของฉัน|คิวของฉัน|กรองงานฉัน/,
                    action: () => {
                        const filterSelect = document.getElementById('roleQueueFilter');
                        if (filterSelect) {
                            filterSelect.style.display = 'inline-block';
                            filterSelect.value = 'MY_TURN';
                            applyRoleQueueFilter();
                        }
                    },
                    reply: currentAdminUser.isLoggedIn && currentAdminUser.role !== 'GUEST'
                        ? `กรองตารางแสดงเฉพาะใบลาในคิวระดับ [${currentAdminUser.role}] ที่รอคุณอนุมัติเรียบร้อยแล้วครับ ⚡`
                        : `คุณยังไม่ได้เข้าสู่ระบบ LINE ครับ กรุณากรอกรหัสพนักงานด้านบนก่อนครับ 🔒`
                },
                {
                    regex: /ขอดูงานรอ\s*n1|งานค้าง\s*n1|รอ\s*n1/,
                    action: () => {
                        const filterSelect = document.getElementById('roleQueueFilter');
                        if (filterSelect) { filterSelect.style.display = 'inline-block'; filterSelect.value = 'WAIT_N1'; applyRoleQueueFilter(); }
                    },
                    reply: "กรองตารางแสดงเฉพาะใบลาที่รอคิว N1 อนุมัติเรียบร้อยครับ ⏳"
                },
                {
                    regex: /ขอดูงานรอ\s*n2|งานค้าง\s*n2|รอ\s*n2/,
                    action: () => {
                        const filterSelect = document.getElementById('roleQueueFilter');
                        if (filterSelect) { filterSelect.style.display = 'inline-block'; filterSelect.value = 'WAIT_N2'; applyRoleQueueFilter(); }
                    },
                    reply: "กรองตารางแสดงเฉพาะใบลาที่ N1 ผ่านแล้วและรอคิว N2 อนุมัติเรียบร้อยครับ ⏳"
                },
                {
                    regex: /ขอดูงานรอ\s*n3|งานค้าง\s*n3|รอ\s*n3/,
                    action: () => {
                        const filterSelect = document.getElementById('roleQueueFilter');
                        if (filterSelect) { filterSelect.style.display = 'inline-block'; filterSelect.value = 'WAIT_N3'; applyRoleQueueFilter(); }
                    },
                    reply: "กรองตารางแสดงเฉพาะใบลาที่ N2 ผ่านแล้วและรอคิว N3 อนุมัติขั้นสุดท้ายเรียบร้อยครับ ⏳"
                },
                { 
                    regex: /^ปริ้น$|^พิมพ์$|^ช่วยปริ้นหน่อย$/, 
                    action: () => null, 
                    reply: "ต้องการพิมพ์ใบลาของกลุ่มที่มีสถานะ อนุมัติสมบูรณ์แล้ว หรือกลุ่มที่ยัง รออนุมัติ ครับ?",
                    options: [
                        { label: "✅ อนุมัติแล้ว", value: "ปริ้นที่อนุมัติแล้ว" }, 
                        { label: "⏳ รออนุมัติ", value: "ปริ้นที่รออนุมัติ" }
                    ]
                },
                { 
                    regex: /^ปริ้นที่รออนุมัติ$/, 
                    action: () => null, 
                    reply: "ต้องการพิมพ์เอกสารที่รออนุมัติในหมวดหมู่ใดครับ?",
                    options: [
                        { label: "📄 ทั้งหมด", value: "รออนุมัติ ทั้งหมด" }, 
                        { label: "💰 แบบรับค่าจ้าง (มีเอกสาร/AL)", value: "รออนุมัติ แบบรับค่าจ้าง" }, 
                        { label: "🚫 แบบไม่รับค่าจ้าง", value: "รออนุมัติ แบบไม่รับค่าจ้าง" }
                    ]
                },
                { 
                    regex: /^(ปริ้นที่อนุมัติแล้ว|รออนุมัติ ทั้งหมด|รออนุมัติ แบบรับค่าจ้าง|รออนุมัติ แบบไม่รับค่าจ้าง)$/, 
                    action: () => null, 
                    reply: "กรุณาเลือกหน้าที่ต้องการสร้างไฟล์ PDF (หน้าละ 7 รายการ) หรือเลือกปริ้นทั้งหมดครับ:",
                    options: [
                        { label: "📄 หน้า 1", value: `หน้า 1 (${text})` }, 
                        { label: "📄 หน้า 2", value: `หน้า 2 (${text})` }, 
                        { label: "📄 หน้า 3", value: `หน้า 3 (${text})` },
                        { label: "📚 ปริ้นทุกหน้า", value: `ทุกหน้า (${text})` },
                        { label: "❌ ยกเลิก", value: "ยกเลิก" }
                    ]
                },
                { regex: /^ยกเลิก$/, action: () => null, reply: "ยกเลิกคำสั่งให้เรียบร้อยครับ มีขั้นตอนไหนให้ช่วยเพิ่มเติมอีกไหมครับ? 😊" },
                { regex: /^หน้า (\d+) \(ปริ้นที่อนุมัติแล้ว\)$/i, action: () => executePrintByAI("Approved", "page", parseInt(t.match(/^หน้า (\d+)/)[1]), "all") },
                { regex: /^ทุกหน้า \(ปริ้นที่อนุมัติแล้ว\)$/i, action: () => executePrintByAI("Approved", "all", null, "all") },
                { regex: /^หน้า (\d+) \(รออนุมัติ ทั้งหมด\)$/i, action: () => executePrintByAI("pending", "page", parseInt(t.match(/^หน้า (\d+)/)[1]), "all") },
                { regex: /^ทุกหน้า \(รออนุมัติ ทั้งหมด\)$/i, action: () => executePrintByAI("pending", "all", null, "all") },
                { regex: /^หน้า (\d+) \(รออนุมัติ แบบรับค่าจ้าง\)$/i, action: () => executePrintByAI("pending", "page", parseInt(t.match(/^หน้า (\d+)/)[1]), "paid") },
                { regex: /^ทุกหน้า \(รออนุมัติ แบบรับค่าจ้าง\)$/i, action: () => executePrintByAI("pending", "all", null, "paid") },
                { regex: /^หน้า (\d+) \(รออนุมัติ แบบไม่รับค่าจ้าง\)$/i, action: () => executePrintByAI("pending", "page", parseInt(t.match(/^หน้า (\d+)/)[1]), "unpaid") },
                { regex: /^ทุกหน้า \(รออนุมัติ แบบไม่รับค่าจ้าง\)$/i, action: () => executePrintByAI("pending", "all", null, "unpaid") },
                { 
                    regex: /^อนุมัติ$|^ช่วยอนุมัติหน่อย$/, 
                    action: () => null, 
                    reply: "ต้องการอนุมัติกลุ่มเอกสารที่ค้างในคิวของคุณแบบใดดีครับ?",
                    options: [
                        { label: "✅ อนุมัติทั้งหมดทุกรายการ", value: "อนุมัติทั้งหมดทุกรายการ" }, 
                        { label: "💼 อนุมัติลากิจทั้งหมด", value: "อนุมัติลากิจทั้งหมด" }, 
                        { label: "🌴 อนุมัติลาพักร้อนทั้งหมด", value: "อนุมัติลาพักร้อนทั้งหมด" }, 
                        { label: "🤒 อนุมัติลาป่วยรับเงินทั้งหมด", value: "อนุมัติลาป่วยรับเงินทั้งหมด" },
                        { label: "🚫 อนุมัติลาป่วยไม่รับเงินทั้งหมด", value: "อนุมัติลาป่วยไม่รับเงินทั้งหมด" },
                        { label: "❌ ยกเลิก", value: "ยกเลิก" }
                    ]
                },
                { regex: /^อนุมัติทั้งหมดทุกรายการ$/i, action: () => executeApproveAllByAI("all") },
                { regex: /^อนุมัติลากิจทั้งหมด$/i, action: () => executeApproveAllByAI("business") },
                { regex: /^อนุมัติลาพักร้อนทั้งหมด$/i, action: () => executeApproveAllByAI("vacation") },
                { regex: /^อนุมัติลาป่วยรับเงินทั้งหมด$/i, action: () => executeApproveAllByAI("sick_paid") },
                { regex: /^อนุมัติลาป่วยไม่รับเงินทั้งหมด$/i, action: () => executeApproveAllByAI("sick_unpaid") }
            ];

            for (const cmd of localCommands) {
                if (cmd.regex.test(t)) {
                    chatMessages.removeChild(typingMsg);
                    if (cmd.reply) appendMessage(cmd.reply, 'ai-message', cmd.options || []);
                    if (cmd.action) cmd.action();
                    return;
                }
            }

            const allNames = [...new Set(allData.map(r => r[1]).filter(Boolean))];
            const foundName = allNames.find(fullName => {
                const firstName = String(fullName).split(" ")[0].trim().toLowerCase(); 
                return (firstName && t.includes(firstName)) || t.includes(String(fullName).toLowerCase());
            });
            
            if (foundName) aiMemory.employee = foundName; 
            else if (t.includes("ทุกคน") || t.includes("ใครบ้าง") || t.includes("ลืมชื่อ") || t.includes("ทั้งหมด")) aiMemory.employee = null; 

            if (t.includes("ลาป่วย")) aiMemory.leaveType = "SL";
            else if (t.includes("ลากิจ")) aiMemory.leaveType = "BL";
            else if (t.includes("ลาพักร้อน") || t.includes("พักร้อน")) aiMemory.leaveType = "AL";
            else if (t.includes("ทุกประเภท") || t.includes("ลาอะไรบ้าง")) aiMemory.leaveType = null;

            if (t.includes("n1")) aiMemory.queueStep = "N1";
            else if (t.includes("n2")) aiMemory.queueStep = "N2";
            else if (t.includes("n3")) aiMemory.queueStep = "N3";
            else if (t.includes("ทุกระดับ") || t.includes("ทุกคิว")) aiMemory.queueStep = null;

            const todayStr = getThailandTodayStr();
            const currentMonthStats = buildCurrentMonthSummaryStats(allData);

            let relevantData = [...filteredAndSortedData];
            if (aiMemory.employee) relevantData = relevantData.filter(r => String(r[1] || '').includes(aiMemory.employee));
            if (aiMemory.leaveType) relevantData = relevantData.filter(r => String(r[4] || '').includes(aiMemory.leaveType));
            if (aiMemory.queueStep) {
                relevantData = relevantData.filter(r => getApprovalStepStatus(r).nextStep === aiMemory.queueStep);
            }
            if (t.includes("วันนี้")) {
                relevantData = relevantData.filter(r => normalizeDateToISO(r[5]) === todayStr || normalizeDateToISO(r[11]) === todayStr);
            }
            if (t.includes("ไม่มีเอกสาร") || t.includes("ไม่แนบ")) {
                relevantData = relevantData.filter(r => String(r[14] || '') !== 'มี');
            } else if (t.includes("มีเอกสาร") || t.includes("แนบเอกสาร") || t.includes("ใบรับรอง")) {
                relevantData = relevantData.filter(r => String(r[14] || '') === 'มี');
            }

            const compactRows = relevantData.slice(0, 20).map(row => {
                const st = getApprovalStepStatus(row);
                return {
                    id: row[0] || '',
                    name: row[1] || '',
                    type: getLeaveTypeDisplay(row[4]),
                    start: normalizeDateToISO(row[5]),
                    end: normalizeDateToISO(row[7]),
                    mins: row[9] || 0,
                    reason: row[12] || '-',
                    hasDoc: row[14] || 'ไม่มี',
                    status: row[10] || 'pending',
                    queueTurn: st.nextStep,
                    n1: st.colZ || '-',
                    n2: st.colAA || '-',
                    n3: st.colAB || '-'
                };
            });

            const dataContext = JSON.stringify({
                currentMonthSummary: currentMonthStats,
                matchedRowsCount: relevantData.length,
                sampleRows: compactRows
            });

            const memoryText = `[MEMORY STATE] employee=${aiMemory.employee || 'ทั้งหมด'}, leaveType=${aiMemory.leaveType || 'ทั้งหมด'}, queueStep=${aiMemory.queueStep || 'ทั้งหมด'}`;
            const adminStateText = `[CURRENT ADMIN] Name=${currentAdminUser.name}, Role=${currentAdminUser.role}, LoggedIn=${currentAdminUser.isLoggedIn}`;

            const SYSTEM_RULES = `คุณคือ AI HR Assistant อัจฉริยะประจำระบบอนุมัติใบลา EasyLeave (วันนี้: ${todayStr})
${adminStateText}
${memoryText}
ข้อมูลสถิติเดือนปัจจุบันและรายการในตาราง: ${dataContext}

กฎการคิดวิเคราะห์และโต้ตอบ (สำคัญมาก):
1. หากผู้ใช้ต้องการค้นหา/ดูข้อมูลของพนักงานคนใดคนหนึ่ง (เช่น "ค้นหาวรรณนิภา", "ขอดูการลาของสมชาย") แต่ **ยังไม่ได้ระบุช่วงเวลา** และใน [MEMORY STATE] ยังไม่เคยตกลงช่วงเวลากันมาก่อน ให้คุณ **ถามกลับเพื่อขอช่วงเวลา** พร้อมแนบปุ่มตัวเลือกให้กดง่ายๆ ด้วย Tool "ask_date_range" ทันที (ห้ามเดาช่วงเวลาเอง)
2. หากผู้ใช้ระบุช่วงเวลามาแล้ว (เช่น "เดือนนี้", "เดือนที่แล้ว", "ตั้งแต่ต้นปี", หรือระบุวันที่เจาะจง เช่น "15/10/2026 ถึง 24/11/2026") ให้แปลงวันที่เป็นรูปแบบ YYYY-MM-DD และสั่งใช้ Tool "fetch_and_filter_employee" เพื่อเปลี่ยนช่องวันที่บนหน้าเว็บ โหลดข้อมูลใหม่จากฐานข้อมูล และกรองชื่อพนักงานคนนั้นทันที
3. หากผู้ใช้ถามภาพรวมหรือจำนวนสรุป ให้อ้างอิงจาก currentMonthSummary (เฉพาะเดือนปัจจุบัน) เสมอ
4. ระบบอนุมัติมี 3 ขั้น: N1 -> N2 -> N3 (และ VIP อนุมัติได้ทุกระดับ) ดูคิวได้จาก queueTurn
5. เมื่อต้องการสั่งงานหน้าเว็บ ให้ตอบกลับเป็น JSON Object ตามรูปแบบ AVAILABLE TOOLS เท่านั้น (ห้ามมีข้อความอื่นปนเด็ดขาด หากเป็นการพูดคุยทั่วไปให้ตอบเป็นข้อความปกติ)`;

            const TOOL_REGISTRY = [
                { 
                    action: "ask_date_range", 
                    employeeName: "ชื่อพนักงานที่ผู้ใช้ถามถึง", 
                    questionText: "ข้อความถามผู้ใช้ว่าต้องการดูข้อมูลตั้งแต่ช่วงไหน" 
                },
                { 
                    action: "fetch_and_filter_employee", 
                    employeeName: "ชื่อพนักงาน (หรือค่าว่างถ้าไม่ระบุชื่อ)", 
                    startDate: "YYYY-MM-DD", 
                    endDate: "YYYY-MM-DD",
                    rangeLabel: "คำอธิบายช่วงเวลา เช่น เดือนนี้, ต้นปี - วันนี้, หรือ 15/10/2026 - 24/11/2026"
                },
                { action: "show_pie_chart", chartMode: "type (แยกประเภทการลา) หรือ status (แยกสถานะอนุมัติ) หรือ top (อันดับลามากสุด)" },
                { action: "search", keyword: "ชื่อพนักงานที่ต้องการค้นหาในข้อมูลที่โหลดอยู่แล้ว" },
                { action: "filter_type", type: "SL1 หรือ AL1 หรือ BL1 หรือ ค่าว่างเพื่อดูทั้งหมด" },
                { action: "filter_status", status: "Approved หรือ pending หรือ Rejected หรือ ค่าว่าง" },
                { action: "filter_queue", queue: "ALL หรือ MY_TURN หรือ WAIT_N1 หรือ WAIT_N2 หรือ WAIT_N3" },
                { action: "sort", order: "desc (ล่าสุดไปเก่าสุด) หรือ asc (เก่าสุดไปล่าสุด)" },
                { action: "summary", description: "เปิดหน้าตารางสรุปทั้งหมด" },
                { action: "reset", description: "ล้างตัวกรองทั้งหมด" }
            ];

            const finalSystemPrompt = `${SYSTEM_RULES}\n\nAVAILABLE TOOLS (ตอบเป็น JSON เฉพาะเมื่อผู้ใช้สั่งควบคุมหน้าเว็บ):\n${JSON.stringify(TOOL_REGISTRY)}`;

            chatHistory.push({ role: "user", content: text });
            if (chatHistory.length > 10) chatHistory.shift();

            let data, success = false, lastErrorMsg = "";
            try {
                // ใช้ AI Login Session ที่สร้างไว้หลังตรวจสอบ LINE/Admin แล้ว
                // ID Token จะถูกส่งเฉพาะตอนสร้าง/ต่ออายุ Session ไม่ส่งซ้ำทุกข้อความ
                let sessionToken = await ensureAILoginSession(false);
                let response = await fetch(aiWebAppUrl, {
                    method: "POST",
                    headers: { "Content-Type": "text/plain;charset=utf-8" },
                    body: JSON.stringify({
                        action: "chatAI",
                        sessionToken: sessionToken,
                        sessionID: aiSessionID,
                        systemPrompt: finalSystemPrompt,
                        chatHistory: chatHistory
                    })
                });
                data = await response.json();

                // หาก Session ฝั่ง Backend หมดอายุ/ถูกยกเลิก ให้ต่ออายุเงียบ ๆ แล้วลองคำถามเดิมอีกครั้ง
                let firstError = data.message || data.error?.message || '';
                if (data.status === "error" || data.error) {
                    if (/((session|token).*(expired|invalid|หมดอายุ|ไม่ถูกต้อง))|((expired|invalid|หมดอายุ|ไม่ถูกต้อง).*(session|token))/i.test(firstError)) {
                        sessionToken = await ensureAILoginSession(true);
                        response = await fetch(aiWebAppUrl, {
                            method: "POST",
                            headers: { "Content-Type": "text/plain;charset=utf-8" },
                            body: JSON.stringify({
                                action: "chatAI",
                                sessionToken: sessionToken,
                                sessionID: aiSessionID,
                                systemPrompt: finalSystemPrompt,
                                chatHistory: chatHistory
                            })
                        });
                        data = await response.json();
                    }
                }

                if (data.status === "error" || data.error) {
                    lastErrorMsg = data.message || data.error?.message || "เกิดข้อผิดพลาดจากฝั่ง Server";
                } else {
                    success = true;
                }

            } catch (error) {
                lastErrorMsg = error.message;
            }

            chatMessages.removeChild(typingMsg);
            if (!success) {
                // ไม่ logout LINE จากความผิดพลาดของ AI Session; ให้ผู้ใช้ลองใหม่หลังตรวจสอบการเชื่อมต่อ
                if (/IdToken expired|Token.*หมดอายุ|LINE Token ไม่ถูกต้องหรือหมดอายุ/i.test(lastErrorMsg)) {
                    sessionStorage.removeItem(AI_LOGIN_SESSION_KEY);
                    try {
                        sessionStorage.setItem("easyLeaveAIPendingQuestion", text);
                        appendMessage("🔄 การยืนยันตัวตนกับ AI ต้องต่ออายุ กรุณากดส่งข้อความเดิมอีกครั้ง โดยไม่จำเป็นต้องออกจากระบบ LINE", 'ai-message');
                        return;
                    } catch (reauthError) {
                        console.error("LINE re-authentication error:", reauthError);
                    }
                }

                chatHistory.pop();
                return appendMessage(`⚠️ AI ขัดข้องชั่วคราว: ${lastErrorMsg}`, 'ai-message');
            }

            let aiResponse = data.choices[0].message.content.trim().replace(/```json/gi, '').replace(/```/g, '').trim();

            try {
                const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
                if (!jsonMatch) throw new Error("Not a JSON tool response");

                const command = JSON.parse(jsonMatch[0]);
                const validActions = [
                    "ask_date_range", 
                    "fetch_and_filter_employee", 
                    "show_pie_chart", 
                    "search", 
                    "summary", 
                    "filter_type", 
                    "filter_status", 
                    "filter_queue", 
                    "sort", 
                    "reset"
                ];
                if (!validActions.includes(command.action)) throw new Error("Invalid Tool");

                if (command.action === "ask_date_range") {
                    const emp = command.employeeName || "";
                    if (emp) aiMemory.employee = emp;
                    const qText = command.questionText || `ต้องการดูข้อมูลการลาของคุณ "${emp}" ตั้งแต่ช่วงไหนดีครับ?`;
                    appendMessage(qText, 'ai-message', [
                        { label: '📅 เดือนนี้', value: `ขอดูข้อมูล ${emp} เดือนนี้` },
                        { label: '⏪ เดือนที่แล้ว', value: `ขอดูข้อมูล ${emp} เดือนที่แล้ว` },
                        { label: '📆 ต้นปี - วันนี้', value: `ขอดูข้อมูล ${emp} ตั้งแต่ต้นปีถึงวันนี้` }
                    ]);
                    chatHistory.push({ role: "assistant", content: qText });
                } else if (command.action === "fetch_and_filter_employee") {
                    const emp = command.employeeName || aiMemory.employee || "";
                    const sDate = command.startDate;
                    const eDate = command.endDate;
                    const rLabel = command.rangeLabel || `${sDate} ถึง ${eDate}`;

                    appendMessage(`⏳ กำลังดึงข้อมูลช่วง "${rLabel}" และกรองเฉพาะคุณ "${emp}" บนตารางให้ครับ...`, 'ai-message');
                    await executeSmartEmployeeSearch(emp, sDate, eDate);
                    appendMessage(`✅ แสดงข้อมูลของคุณ "${emp}" (${rLabel}) บนตารางเรียบร้อยแล้วครับ พบทั้งหมด ${filteredAndSortedData.length} รายการ`, 'ai-message');
                } else if (command.action === "show_pie_chart") {
                    const mode = ['status', 'top'].includes(command.chartMode) ? command.chartMode : 'type';
                    openFloatingPieChart(mode);
                    appendMessage('📊 เปิดกราฟสรุปข้อมูลเดือนปัจจุบันให้แล้วครับ', 'ai-message');
                } else if (command.action === "search") {
                    appendMessage(`กำลังค้นหารายชื่อที่มีคำว่า "${command.keyword}" บนตารางให้ครับ 🔍`, 'ai-message');
                    document.getElementById('searchName').value = command.keyword || '';
                    document.getElementById('searchName').dispatchEvent(new Event('input'));
                } else if (command.action === "summary") {
                    appendMessage('กำลังเปิดหน้าตารางสรุปภาพรวมให้ครับ 📊', 'ai-message');
                    document.getElementById('summaryButton').click();
                } else if (command.action === "filter_type") {
                    appendMessage(`กำลังกรองประเภทการลา (${command.type || 'ทั้งหมด'}) ให้ครับ 🏷️`, 'ai-message');
                    document.getElementById('filterType').value = command.type || '';
                    document.getElementById('filterType').dispatchEvent(new Event('change'));
                } else if (command.action === "filter_status") {
                    appendMessage(`กำลังกรองสถานะใบลา (${command.status || 'ทั้งหมด'}) ให้ครับ 📌`, 'ai-message');
                    document.getElementById('filterStatus').value = command.status || '';
                    document.getElementById('filterStatus').dispatchEvent(new Event('change'));
                } else if (command.action === "filter_queue") {
                    const qSelect = document.getElementById('roleQueueFilter');
                    if (qSelect) {
                        qSelect.style.display = 'inline-block';
                        qSelect.value = command.queue || 'ALL';
                        applyRoleQueueFilter();
                    }
                    appendMessage(`กำลังกรองคิวการอนุมัติ (${command.queue}) บนตารางให้ครับ ⚡`, 'ai-message');
                } else if (command.action === "sort") {
                    const targetOrder = command.order === 'asc' ? 'asc' : 'desc';
                    if (sortOrder !== targetOrder) {
                        document.getElementById('sortButton').click();
                    }
                    appendMessage(`จัดเรียงตารางแบบ ${targetOrder === 'desc' ? 'ล่าสุด → เก่าสุด' : 'เก่าสุด → ล่าสุด'} ให้เรียบร้อยครับ 🔃`, 'ai-message');
                } else if (command.action === "reset") {
                    document.getElementById('resetButton').click();
                    appendMessage('ล้างตัวกรองทั้งหมดให้เรียบร้อยครับ 🧹', 'ai-message');
                }
            } catch (e) {
                appendMessage(aiResponse, 'ai-message');
                chatHistory.push({ role: "assistant", content: aiResponse });
                if (chatHistory.length > 10) chatHistory.shift();
            } 
            
        }

        function appendMessage(text, className, options = []) {
            const msgDiv = document.createElement('div');
            msgDiv.classList.add('message', className);
            const textSpan = document.createElement('div');
            textSpan.style.whiteSpace = 'pre-line';
            textSpan.textContent = text;
            msgDiv.appendChild(textSpan);

            if (options && options.length > 0) {
                const optionsDiv = document.createElement('div');
                optionsDiv.style.display = 'flex';
                optionsDiv.style.gap = '6px';
                optionsDiv.style.marginTop = '8px';
                optionsDiv.style.flexWrap = 'wrap';
                options.forEach(opt => {
                    const btn = document.createElement('button');
                    btn.textContent = opt.label;
                    btn.style.padding = '5px 12px';
                    btn.style.border = '1px solid #3498db';
                    btn.style.background = '#fff';
                    btn.style.color = '#3498db';
                    btn.style.borderRadius = '15px';
                    btn.style.cursor = 'pointer';
                    btn.style.fontSize = '0.85em';
                    btn.style.fontFamily = 'Kanit, sans-serif';
                    btn.style.transition = 'all 0.2s';
                    btn.onmouseover = () => { btn.style.background = '#3498db'; btn.style.color = '#fff'; };
                    btn.onmouseout = () => { btn.style.background = '#fff'; btn.style.color = '#3498db'; };
                    btn.onclick = () => { chatInput.value = opt.value; handleSendMessage(); };
                    optionsDiv.appendChild(btn);
                });
                msgDiv.appendChild(optionsDiv);
            }
            chatMessages.appendChild(msgDiv);
            chatMessages.scrollTop = chatMessages.scrollHeight;
            return msgDiv;
        }

        async function executePrintByAI(status, type, pageNum, payType = "all") {
            let itemsToPrint = filteredAndSortedData.filter(row => row[10] && String(row[10]).toLowerCase() === status.toLowerCase());

            if (payType === "paid") {
                itemsToPrint = itemsToPrint.filter(row => {
                    const lType = String(row[4] || '');
                    const hasDoc = String(row[14] || '') === 'มี';
                    return lType.startsWith('AL') || lType === 'SL1' || lType === 'BL1' || hasDoc;
                });
            } else if (payType === "unpaid") {
                itemsToPrint = itemsToPrint.filter(row => {
                    const lType = String(row[4] || '');
                    const hasDoc = String(row[14] || '') === 'มี';
                    return !lType.startsWith('AL') && !hasDoc && lType !== 'SL1' && lType !== 'BL1';
                });
            }

            if (itemsToPrint.length === 0) {
                let msg = `ไม่พบรายการสถานะ "${status}"`;
                if (payType === "paid") msg += " แบบรับค่าจ้าง";
                if (payType === "unpaid") msg += " แบบไม่รับค่าจ้าง";
                return appendMessage(msg + ' ในตารางขณะนี้เลยครับ', 'ai-message');
            }

            if (type === "page" && pageNum) {
                const start = (pageNum - 1) * rowsPerPage;
                const end = start + rowsPerPage;
                itemsToPrint = itemsToPrint.slice(start, end);
                if (itemsToPrint.length === 0) return appendMessage(`หน้า ${pageNum} ไม่มีข้อมูลให้ปริ้นแล้วครับ`, 'ai-message');
            }

            const loadingOverlay = document.getElementById('loading-overlay');
            const loadingText = document.querySelector('.loading-text');
            if (loadingText) loadingText.textContent = `กำลังสร้างเอกสาร PDF ${itemsToPrint.length} รายการ...`;
            loadingOverlay.classList.add('visible'); 
            appendMessage(`กำลังสร้างไฟล์ PDF จำนวน ${itemsToPrint.length} รายการ กรุณารอสักครู่ครับ... 🖨️`, 'ai-message');
            
            try {
                const { jsPDF } = window.jspdf;
                const doc = new jsPDF();
                for (let i = 0; i < itemsToPrint.length; i++) {
                    if (i > 0) doc.addPage();
                    await drawSingleLeavePage(doc, itemsToPrint[i]);
                }
                const fileName = type === 'page' ? `ใบลา_${status}_หน้า_${pageNum}.pdf` : `ใบลา_${status}_ทั้งหมด.pdf`;
                doc.save(fileName);
                appendMessage(`ดาวน์โหลดไฟล์ ${fileName} สำเร็จเรียบร้อยครับ! 🎉`, 'ai-message');
            } catch (error) {
                console.error(error);
                appendMessage('เกิดข้อผิดพลาดในการสร้างไฟล์ PDF กรุณาลองใหม่อีกครั้งครับ', 'ai-message');
            } finally {
                loadingOverlay.classList.remove('visible');
                if (loadingText) loadingText.textContent = 'กำลังโหลดข้อมูล...'; 
            }
        }

        async function executeApproveAllByAI(approveType = "all") {
            if (!currentAdminUser.isLoggedIn || currentAdminUser.role === "GUEST") {
                appendMessage("⚠️ กรุณาเข้าสู่ระบบด้วย LINE ด้านบนตารางก่อนใช้คำสั่งอนุมัติแบบกลุ่มครับ", "ai-message");
                return;
            }

            let pendingItems = allData.filter(row => {
                const st = getApprovalStepStatus(row);
                if (currentAdminUser.role === "VIP") {
                    return st.nextStep === "N1" || st.nextStep === "N2" || st.nextStep === "N3";
                }
                return st.nextStep === currentAdminUser.role;
            });

            if (approveType === "business") {
                pendingItems = pendingItems.filter(row => ['BL', 'BL1', 'BL2'].includes(String(row[4] || '')));
            } else if (approveType === "vacation") {
                pendingItems = pendingItems.filter(row => ['AL', 'AL1'].includes(String(row[4] || '')));
            } else if (approveType === "sick_paid") {
                pendingItems = pendingItems.filter(row => ['SL', 'SL1', 'SL2'].includes(String(row[4] || '')) && String(row[14] || '') === 'มี');
            } else if (approveType === "sick_unpaid") {
                pendingItems = pendingItems.filter(row => ['SL', 'SL1', 'SL2'].includes(String(row[4] || '')) && String(row[14] || '') !== 'มี');
            }

            let typeLabel = "ทั้งหมดทุกรายการ";
            if (approveType === "business") typeLabel = "ลากิจทั้งหมด";
            if (approveType === "vacation") typeLabel = "ลาพักร้อนทั้งหมด";
            if (approveType === "sick_paid") typeLabel = "ลาป่วยรับเงินทั้งหมด (มีเอกสารแนบ)";
            if (approveType === "sick_unpaid") typeLabel = "ลาป่วยไม่รับเงินทั้งหมด (ไม่มีเอกสารแนบ)";

            if (pendingItems.length === 0) {
                appendMessage(`❌ ไม่พบรายการที่รอคิวอนุมัติระดับ [${currentAdminUser.role}] ในหมวดหมู่ "${typeLabel}" ในขณะนี้ครับ`, 'ai-message');
                return;
            }

            appendMessage(`⏳ กำลังดำเนินการอนุมัติหมวดหมู่ "${typeLabel}" ในคิวระดับ [${currentAdminUser.role}] จำนวน ${pendingItems.length} รายการ...`, "ai-message");

            const loadingOverlay = document.getElementById('loading-overlay');
            loadingOverlay.classList.add('visible');
            
            try {
                const isVip = currentAdminUser.role === "VIP";
                const defaultComment = "เห็นสมควร";

                const updatePromises = pendingItems.map(item => {
                    const uuid = item[19];
                    const st = getApprovalStepStatus(item);
                    const stepToUse = isVip ? "N3" : st.nextStep;
                    const reqUrl = `${webAppUrl}?action=multiStepApprove`
                        + `&uuid=${encodeURIComponent(uuid)}`
                        + `&step=${encodeURIComponent(stepToUse)}`
                        + `&status=Approved`
                        + `&adminName=${encodeURIComponent(currentAdminUser.name)}`
                        + `&adminRole=${encodeURIComponent(currentAdminUser.role)}`
                        + `&vipApproveAll=${isVip}`
                        + `&comment=${encodeURIComponent(defaultComment)}`;
                    return fetch(reqUrl);
                });
                
                await Promise.all(updatePromises);
                appendMessage(`✅ อนุมัติหมวดหมู่ "${typeLabel}" สำเร็จครบทั้ง ${pendingItems.length} รายการเรียบร้อยแล้วครับ! 🎉`, 'ai-message');

                const startDateInput = document.getElementById('startDate');
                const endDateInput = document.getElementById('endDate');
                if (startDateInput && endDateInput && typeof window.fetchData === "function") {
                    await window.fetchData(startDateInput.value, endDateInput.value, true);
                }
            } catch(err) {
                console.error(err);
                appendMessage('⚠️ เกิดข้อผิดพลาดระหว่างส่งอนุมัติกลุ่ม กรุณาลองใหม่อีกครั้งครับ', 'ai-message');
            } finally {
                loadingOverlay.classList.remove('visible');
            }
        }

                // ============================================================================
        // 🌟 [แก้ไขสมบูรณ์] ระบบ LINE LIFF Authentication & การอนุมัติลำดับขั้น (N1 -> N2 -> N3 -> VIP)
        // ============================================================================
        const LIFF_ID_ADMIN = "2007956727-rbZz9a0z";
        const FALLBACK_ADMIN_LIST = [
            { empId: "S3309", name: "พนัดดา คำทะเนตร", lineUid: "U8c0b01f75527c50232ee1ff613363af9", role: "VIP" },
            { empId: "S2727", name: "วีระวิทย์ วงษ์รักษา", lineUid: "U45330c9ffafc5be3cf463d4d06a54ce3", role: "N3" },
            { empId: "S2867", name: "ภูริทัต งามดี", lineUid: "U37a465e8e34026398a605c0381b27836", role: "N2" },
            { empId: "S3120", name: "มาลิสา ผลยะลา", lineUid: "U6dc1468b31617893b5b80dfaf5b1337c", role: "N1" },
            { empId: "S2860", name: "วันเฉลิม รุ่งโรจน์รัตน์", lineUid: "U4793d3bd1103575556723bf51147d3b0", role: "N2" }
        ];

        // 🌟 ประสานชื่อตัวแปรแอดมินให้เป็นตัวเดียวกันทั้งหมดทั่วทั้งไฟล์
        let currentAdminUser = {
            isLoggedIn: false,
            empId: "",
            name: "ผู้เยี่ยมชม",
            lineUid: "",
            role: "GUEST",
            pictureUrl: ""
        };

        function getGasEndpointUrl() {
            if (typeof webAppUrl !== "undefined") return webAppUrl;
            return "";
        }

        let isLiffReady = false;
        let hasAppDataStarted = false;
        let isAuthInitializing = false;

        // ใช้หน้าจอโหลดเดิมระหว่างตรวจสอบ LINE และสิทธิ์แอดมิน
        function setAuthLoading(show, message = "กำลังตรวจสอบบัญชี LINE และสิทธิ์การใช้งาน") {
            const overlay = document.getElementById("loading-overlay");
            const label = document.querySelector("#loading-overlay .loading-label");
            if (label) label.textContent = message;
            if (overlay) overlay.classList.toggle("visible", !!show);
        }

        // ตรวจสอบสถานะทั้งสองด่าน และเริ่มโหลดข้อมูลเพียงครั้งเดียว
        function enforceLineLoginGate() {
            if (localStorage.getItem("adminPageUnlocked") !== "true") {
                setAuthLoading(false);
                return;
            }

            const lineGate = document.getElementById("line-login-gate-overlay");
            if (!lineGate || !isLiffReady || typeof liff === "undefined") return;

            if (!liff.isLoggedIn()) {
                lineGate.classList.remove("hidden");
                setAuthLoading(false);
                return;
            }

            lineGate.classList.add("hidden");
            if (!hasAppDataStarted && typeof window.startAppDataAfterAuth === "function") {
                hasAppDataStarted = true;
                setAuthLoading(true, "เข้าสู่ระบบสำเร็จ กำลังโหลดข้อมูลการลา");
                window.startAppDataAfterAuth();
            }
        }

        async function initAdminLiff() {
            if (isAuthInitializing) return;
            isAuthInitializing = true;
            const webAccessGranted = localStorage.getItem("adminPageUnlocked") === "true";
            if (webAccessGranted) setAuthLoading(true, "กำลังเชื่อมต่อ LINE และตรวจสอบสิทธิ์");

            try {
                // แสดงข้อมูลเดิมได้ทันทีระหว่างรอ LIFF แต่ข้อมูลนี้ไม่ถือเป็นการยืนยันตัวตน
                const savedAdminData = localStorage.getItem("persistentAdminUser");
                if (savedAdminData) {
                    try {
                        const parsed = JSON.parse(savedAdminData);
                        if (parsed && parsed.isLoggedIn) {
                            currentAdminUser = parsed;
                            updateAdminAuthBarUI(parsed);
                        }
                    } catch (_) {}
                }

                await liff.init({ liffId: LIFF_ID_ADMIN });
                isLiffReady = true;

                // คืนคำถามที่ผู้ใช้พิมพ์ไว้ หลังจากต้องเข้าสู่ระบบ LINE ใหม่
                const pendingAIQuestion = sessionStorage.getItem("easyLeaveAIPendingQuestion");
                if (pendingAIQuestion) {
                    const pendingInput = document.getElementById("chat-input");
                    if (pendingInput) pendingInput.value = pendingAIQuestion;
                    sessionStorage.removeItem("easyLeaveAIPendingQuestion");
                    appendMessage("✅ กลับเข้าสู่ระบบแล้วครับ ข้อความเดิมถูกใส่กลับในช่องแชตแล้ว กรุณากดส่งอีกครั้ง", "ai-message");
                }

                // LIFF จะคืน session ที่ยังใช้งานได้ให้อัตโนมัติ ไม่ต้องกดปุ่ม Login ซ้ำ
                if (liff.isLoggedIn()) {
                    setAuthLoading(webAccessGranted, "กำลังดึงโปรไฟล์ LINE และตรวจสอบสิทธิ์แอดมิน");
                    const profile = await liff.getProfile();
                    await matchAdminPermission(profile);
                    enforceLineLoginGate();
                } else {
                    localStorage.removeItem("persistentAdminUser");
                    currentAdminUser = { isLoggedIn: false, empId: "", name: "ผู้เยี่ยมชม", lineUid: "", role: "GUEST", pictureUrl: "" };
                    enforceLineLoginGate();
                }
            } catch (error) {
                console.error("LIFF Init Error:", error);
                setAuthLoading(false);
                const lineGate = document.getElementById("line-login-gate-overlay");
                if (lineGate && webAccessGranted) lineGate.classList.remove("hidden");
                Swal.fire({
                    icon: "error",
                    title: "เชื่อมต่อ LINE ไม่สำเร็จ",
                    text: "กรุณาตรวจสอบอินเทอร์เน็ต แล้วกดเข้าสู่ระบบ LINE อีกครั้ง",
                    confirmButtonText: "ตกลง",
                    confirmButtonColor: "#06C755"
                });
            } finally {
                isAuthInitializing = false;
            }
        }

        function loginWithLine() {
            if (typeof liff === "undefined") {
                alert("ไม่พบโมดูล LINE LIFF กรุณารีเฟรชหน้าเว็บ");
                return;
            }
            if (!liff.isLoggedIn()) {
                setAuthLoading(true, "กำลังเปิดหน้าต่างเข้าสู่ระบบ LINE");
                liff.login({ redirectUri: window.location.href });
            }
        }

        function logoutFromLine() {
            sessionStorage.removeItem(AI_LOGIN_SESSION_KEY);
            if (typeof liff !== "undefined" && liff.isLoggedIn()) {
                liff.logout();
            }
            localStorage.removeItem("linkedAdminEmpId");
            localStorage.removeItem("persistentAdminUser");
            window.location.reload();
        }

        async function matchAdminPermission(profile) {
            const lineUid = profile.userId;
            let savedEmpId = localStorage.getItem("linkedAdminEmpId") || "";
            let adminInfo = null;

            let localMatch = FALLBACK_ADMIN_LIST.find(a => a.lineUid === lineUid);
            if (localMatch) {
                adminInfo = localMatch;
            }

            const gasUrl = getGasEndpointUrl();
            if (gasUrl) {
                try {
                    const checkUrl = `${gasUrl}?action=checkAdmin&lineUserId=${encodeURIComponent(lineUid)}&empId=${encodeURIComponent(savedEmpId)}`;
                    const res = await fetch(checkUrl);
                    const data = await res.json();
                    if (data && data.status === "success") {
                        adminInfo = {
                            empId: data.empId,
                            name: data.name,
                            lineUid: data.lineUserId,
                            role: data.role
                        };
                    }
                } catch (err) {
                    console.warn("เช็กสิทธิ์ผ่าน Backend ไม่สำเร็จ ใช้ข้อมูลสำรองแทน:", err);
                }
            }

            if (!adminInfo) {
                const inputEmpId = prompt(
                    `สวัสดีคุณ ${profile.displayName}\nระบบยังไม่พบรหัส LINE UID ของคุณในหน้า AdminID\n\nหากคุณเป็นแอดมิน (เช่น S2867, S3120) กรุณากรอก "รหัสพนักงาน" เพื่อยืนยันสิทธิ์และผูกบัญชี LINE อัตโนมัติ:`
                );
                if (inputEmpId) {
                    const cleanEmpId = inputEmpId.trim().toUpperCase();
                    const foundByEmp = FALLBACK_ADMIN_LIST.find(a => a.empId.toUpperCase() === cleanEmpId);
                    if (foundByEmp) {
                        localStorage.setItem("linkedAdminEmpId", cleanEmpId);
                        adminInfo = foundByEmp;
                        if (gasUrl) {
                            fetch(`${gasUrl}?action=checkAdmin&lineUserId=${encodeURIComponent(lineUid)}&empId=${encodeURIComponent(cleanEmpId)}`).catch(() => {});
                        }
                    } else {
                        alert("ไม่พบรหัสพนักงานนี้ในรายชื่อแอดมิน คุณสามารถใช้งานในโหมดดูข้อมูลได้ตามปกติครับ");
                    }
                }
            }

            const avatarEl = document.getElementById("adminAvatar");
            const btnLogin = document.getElementById("btnLineLogin");
            const btnLogout = document.getElementById("btnLineLogout");
            const btnRegister = document.getElementById("btnAdminRegister");

            if (avatarEl && profile.pictureUrl) avatarEl.src = profile.pictureUrl;
            if (btnLogin) btnLogin.style.display = "none";
            if (btnLogout) btnLogout.style.display = "inline-block";

            if (adminInfo) {
                if (btnRegister) btnRegister.style.display = "none";

                currentAdminUser = {
                    isLoggedIn: true,
                    empId: adminInfo.empId,
                    name: adminInfo.name,
                    lineUid: lineUid,
                    role: adminInfo.role.toUpperCase(),
                    pictureUrl: profile.pictureUrl || ""
                };
                localStorage.setItem("persistentAdminUser", JSON.stringify(currentAdminUser));
                updateAdminAuthBarUI(currentAdminUser);

                // เตรียม AI Login Session หนึ่งครั้งหลังตรวจสอบสิทธิ์แอดมินสำเร็จ
                // หาก AI Backend ไม่พร้อม จะลองสร้างใหม่เมื่อผู้ใช้ส่งข้อความครั้งถัดไป
                ensureAILoginSession(false).catch(err => console.warn('AI Login Session initialization:', err));
                
                // สั่งประมวลผลเช็กงานทันทีหลังจากตรวจสอบสิทธิ์ล็อกอินสำเร็จ
                setTimeout(() => checkAndNotifyAdminQueue(), 1200);
                } else {
                // ป้องกันไม่ให้ enforceLineLoginGate() สั่งโหลดข้อมูลตาราง
                hasAppDataStarted = true; 

                Swal.fire({
                    icon: 'error',
                    title: 'ไม่มีสิทธิ์เข้าถึงระบบ',
                    html: `บัญชี LINE <b>${profile.displayName}</b> ยังไม่ได้รับสิทธิ์แอดมิน<br>กรุณาลงทะเบียนแอดมิน หรือติดต่อผู้ดูแลระบบ`,
                    confirmButtonText: '<i class="fas fa-user-plus"></i> ไปหน้าลงทะเบียนแอดมิน',
                    showCancelButton: true,
                    cancelButtonText: 'ออกจากระบบ LINE',
                    confirmButtonColor: '#3498db',
                    cancelButtonColor: '#e74c3c',
                    allowOutsideClick: false,
                    allowEscapeKey: false
                }).then((res) => {
                    if (res.isConfirmed) {
                        window.location.href = 'ลงทะเบียนแอดมิน.html';
                    } else {
                        logoutFromLine();
                    }
                });
                return;
            }

            if (typeof window.displayTableData === "function") {
                window.displayTableData();
            }
        }

        function updateAdminAuthBarUI(adminObj) {
            const avatarEl = document.getElementById("adminAvatar");
            const nameEl = document.getElementById("adminDisplayName");
            const badgeEl = document.getElementById("adminRoleBadge");
            const subTextEl = document.getElementById("adminSubText");
            const filterEl = document.getElementById("roleQueueFilter");
            const btnRegister = document.getElementById("btnAdminRegister");
            const btnLogin = document.getElementById("btnLineLogin");
            const btnLogout = document.getElementById("btnLineLogout");

            if (adminObj.pictureUrl && avatarEl) avatarEl.src = adminObj.pictureUrl;
            
            if (adminObj.role !== "GUEST") {
                if (btnRegister) btnRegister.style.display = "none";
                if (btnLogin) btnLogin.style.display = "none";
                if (btnLogout) btnLogout.style.display = "inline-block";
                if (nameEl) nameEl.textContent = `${adminObj.name} (${adminObj.empId})`;
                if (badgeEl) {
                    badgeEl.textContent = `ระดับ ${adminObj.role}`;
                    badgeEl.className = `role-badge role-${adminObj.role}`;
                }
                if (subTextEl) {
                    subTextEl.textContent = adminObj.role === "VIP"
                        ? "👑 สิทธิ์ VIP: คุณสามารถอนุมัติได้ทุกระดับ (N1, N2, N3) หรือกดอนุมัติด่วนจบในคลิกเดียว"
                        : `✅ คุณได้รับสิทธิ์อนุมัติใบลาในลำดับขั้น ${adminObj.role}`;
                }
                if (filterEl) filterEl.style.display = "inline-block";
            } else {
                if (nameEl) nameEl.textContent = `${adminObj.name} (ผู้ใช้งานทั่วไป)`;
                if (badgeEl) {
                    badgeEl.textContent = "ไม่มีสิทธิ์อนุมัติ";
                    badgeEl.className = "role-badge role-GUEST";
                }
                if (subTextEl) subTextEl.textContent = `LINE UID: ${adminObj.lineUid || '-'} (เข้าชมข้อมูลได้ แต่ไม่สามารถกดอนุมัติได้)`;
            }
        }

        function getApprovalStepStatus(rowData) {
            const colK  = String(rowData[10] || "pending").trim();
            const colZ  = String(rowData[25] || "").trim();
            const colAA = String(rowData[26] || "").trim();
            const colAB = String(rowData[27] || "").trim();

            if (colK.toLowerCase() === "rejected" || colZ.includes("Rejected") || colAA.includes("Rejected") || colAB.includes("Rejected")) {
                return { nextStep: "REJECTED", colK: "Rejected", colZ, colAA, colAB };
            }
            if (colK.toLowerCase() === "approved" || (colZ && colAA && colAB)) {
                return { nextStep: "DONE", colK: "Approved", colZ, colAA, colAB };
            }

            if (!colZ)  return { nextStep: "N1", colK: "pending", colZ, colAA, colAB };
            if (!colAA) return { nextStep: "N2", colK: "pending", colZ, colAA, colAB };
            return { nextStep: "N3", colK: "pending", colZ, colAA, colAB };
        }

        function renderMultiLevelActionCell(actionTd, rowData) {
            actionTd.innerHTML = "";
            const stepInfo = getApprovalStepStatus(rowData);

            const trackerDiv = document.createElement("div");
            trackerDiv.className = "step-tracker";

            const buildBadge = (stepName, stepVal, isCurrentTurn) => {
                const pill = document.createElement("span");
                pill.className = "step-pill";
                if (stepVal && stepVal.includes("Rejected")) {
                    pill.classList.add("rejected");
                    pill.innerHTML = `<i class="fas fa-times"></i> ${stepName}`;
                    pill.title = stepVal;
                } else if (stepVal) {
                    pill.classList.add("done");
                    pill.innerHTML = `<i class="fas fa-check"></i> ${stepName}`;
                    pill.title = stepVal;
                } else if (isCurrentTurn) {
                    pill.classList.add("active-turn");
                    pill.innerHTML = `<i class="fas fa-clock"></i> รอ ${stepName}`;
                } else {
                    pill.textContent = stepName;
                }
                return pill;
            };

            trackerDiv.appendChild(buildBadge("N1", stepInfo.colZ, stepInfo.nextStep === "N1"));
            trackerDiv.appendChild(buildBadge("N2", stepInfo.colAA, stepInfo.nextStep === "N2"));
            trackerDiv.appendChild(buildBadge("N3", stepInfo.colAB, stepInfo.nextStep === "N3"));
            actionTd.appendChild(trackerDiv);

            const btnWrap = document.createElement("div");
            btnWrap.className = "multi-action-group";

            if (stepInfo.nextStep === "DONE") {
                const doneText = document.createElement("span");
                doneText.style.cssText = "font-size: 0.78em; color: #27ae60; font-weight: 600;";
                doneText.innerHTML = `<i class="fas fa-check-double"></i> อนุมัติครบ`;
                btnWrap.appendChild(doneText);
            } else if (stepInfo.nextStep === "REJECTED") {
                const rejText = document.createElement("span");
                rejText.style.cssText = "font-size: 0.78em; color: #e74c3c; font-weight: 600;";
                rejText.innerHTML = `<i class="fas fa-ban"></i> ไม่อนุมัติ`;
                btnWrap.appendChild(rejText);
            } else if (!currentAdminUser.isLoggedIn || currentAdminUser.role === "GUEST") {
                const lockInfo = document.createElement("span");
                lockInfo.style.cssText = "font-size: 0.75em; color: #888;";
                lockInfo.innerHTML = `<i class="fas fa-lock"></i> รอ ${stepInfo.nextStep}`;
                btnWrap.appendChild(lockInfo);
            } else {
                const isMyTurn = (currentAdminUser.role === stepInfo.nextStep) || (currentAdminUser.role === "VIP");
                if (isMyTurn) {
                    const btnApprove = document.createElement("button");
                    btnApprove.className = "btn-step-approve";
                    btnApprove.innerHTML = `<i class="fas fa-check"></i> อนุมัติ (${stepInfo.nextStep})`;
                    btnApprove.onclick = () => executeMultiStepApproval(rowData, stepInfo.nextStep, "Approved", false, btnWrap);
                    btnWrap.appendChild(btnApprove);

                    if (currentAdminUser.role === "VIP" && stepInfo.nextStep !== "N3") {
                        const btnVipAll = document.createElement("button");
                        btnVipAll.className = "btn-step-vip";
                        btnVipAll.innerHTML = `<i class="fas fa-bolt"></i> VIP จบ`;
                        btnVipAll.title = "อนุมัติรวบทุกขั้นและเปลี่ยนสถานะหลักเป็น Approved ทันที";
                        btnVipAll.onclick = () => executeMultiStepApproval(rowData, "N3", "Approved", true, btnWrap);
                        btnWrap.appendChild(btnVipAll);
                    }

                    const btnReject = document.createElement("button");
                    btnReject.className = "btn-step-reject";
                    btnReject.innerHTML = `<i class="fas fa-times"></i>`;
                    btnReject.title = "ไม่อนุมัติ";
                    btnReject.onclick = () => executeMultiStepApproval(rowData, stepInfo.nextStep, "Rejected", false, btnWrap);
                    btnWrap.appendChild(btnReject);
                } else {
                    const waitInfo = document.createElement("span");
                    waitInfo.style.cssText = "font-size: 0.75em; color: #7f8c8d;";
                    waitInfo.textContent = `⏳ รอคิว ${stepInfo.nextStep}`;
                    btnWrap.appendChild(waitInfo);
                }
            }

            const printBtn = document.createElement("button");
            printBtn.className = "print-button";
            printBtn.innerHTML = `<i class="fas fa-print"></i>`;
            printBtn.title = "พิมพ์ใบลา PDF";
            printBtn.onclick = () => printRow(rowData);
            btnWrap.appendChild(printBtn);

            actionTd.appendChild(btnWrap);
        }

        async function executeMultiStepApproval(rowData, step, statusAction, vipApproveAll, btnContainer) {
            const uuid = rowData[19];
            const empName = rowData[1] || "พนักงาน";

            if (!uuid) {
                alert("ไม่พบรหัสอ้างอิงใบลา (UUID ในคอลัมน์ T) กรุณาตรวจสอบข้อมูลในชีต");
                return;
            }

            const isApprove = statusAction === "Approved";
            const actionText = isApprove ? "อนุมัติ" : "ไม่อนุมัติ";
            let selectedComment = "";

            if (step === "N2" || step === "N3" || vipApproveAll || !isApprove) {
                const presetOptions = isApprove
                    ? ["เห็นสมควร", "เห็นสมควรอนุมัติ", "อนุมัติตามเสนอ", "รับทราบและเห็นสมควร", "อนุญาตให้ลาได้"]
                    : ["ไม่เห็นสมควร", "งานเร่งด่วน ไม่สามารถอนุมัติได้", "เอกสารประกอบไม่ครบถ้วน", "เกินสิทธิ์การลา"];
                const defaultComment = isApprove ? "เห็นสมควร" : "ไม่เห็นสมควร";
                const chipsHtml = presetOptions.map(opt => `
                    <button type="button" class="preset-comment-chip" 
                        onclick="document.getElementById('swalCommentInput').value='${opt}'; document.querySelectorAll('.preset-comment-chip').forEach(b=>{b.style.background='#f1f5f9';b.style.color='#334155';b.style.borderColor='#cbd5e1';}); this.style.background='#e8f4fd'; this.style.color='#1d8cf8'; this.style.borderColor='#1d8cf8';"
                        style="margin: 3px; padding: 6px 12px; border-radius: 20px; border: 1px solid #cbd5e1; background: #f1f5f9; color: #334155; font-family: 'Kanit', sans-serif; font-size: 0.85rem; cursor: pointer; transition: all 0.15s;">
                        💬 ${opt}
                    </button>
                `).join("");
                const { value: formComment, isConfirmed } = await Swal.fire({
                    title: vipApproveAll ? `👑 VIP อนุมัติจบทุกขั้นตอน` : `ยืนยันการ${actionText} (${step})`,
                    html: `
                        <div style="font-family: 'Kanit', sans-serif; text-align: left;">
                            <div style="margin-bottom: 10px; font-size: 0.95rem; color: #475569; text-align: center;">
                                พนักงาน: <b style="color: #1e293b;">${empName}</b>
                            </div>
                            <label style="font-size: 0.85rem; font-weight: 600; color: #334155;">
                                1. คลิกเลือกความเห็นด่วน (ไม่ต้องพิมพ์เอง):
                            </label>
                            <div style="margin: 8px 0 14px 0; display: flex; flex-wrap: wrap; gap: 4px;">
                                ${chipsHtml}
                            </div>
                            <label style="font-size: 0.85rem; font-weight: 600; color: #334155;">
                                2. หรือพิมพ์/แก้ไขความเห็นเพิ่มเติม:
                            </label>
                            <input id="swalCommentInput" class="swal2-input" value="${defaultComment}" placeholder="ระบุความเห็น..." 
                                style="margin: 8px 0 0 0; width: 100%; box-sizing: border-box; font-family: 'Kanit', sans-serif; font-size: 0.95rem; height: 42px;">
                        </div>
                    `,
                    showCancelButton: true,
                    confirmButtonText: `<i class="fas fa-check"></i> ยืนยัน${actionText}`,
                    cancelButtonText: "ยกเลิก",
                    confirmButtonColor: isApprove ? "#2ecc71" : "#e74c3c",
                    cancelButtonColor: "#94a3b8",
                    reverseButtons: true,
                    preConfirm: () => {
                        return document.getElementById("swalCommentInput").value.trim() || defaultComment;
                    }
                });
                if (!isConfirmed) return;
                selectedComment = formComment;
            } else {
                if (!confirm(`ยืนยันการ "${actionText}" ในลำดับขั้น [N1] ของ "${empName}" ใช่หรือไม่?`)) return;
            }

            if (btnContainer) {
                btnContainer.querySelectorAll("button").forEach(b => b.disabled = true);
            }

            const gasUrl = getGasEndpointUrl();
            const requestUrl = `${gasUrl}?action=multiStepApprove`
                + `&uuid=${encodeURIComponent(uuid)}`
                + `&step=${encodeURIComponent(step)}`
                + `&status=${encodeURIComponent(statusAction)}`
                + `&adminName=${encodeURIComponent(currentAdminUser.name)}`
                + `&adminRole=${encodeURIComponent(currentAdminUser.role)}`
                + `&vipApproveAll=${vipApproveAll}`
                + `&comment=${encodeURIComponent(selectedComment)}`;

            try {
                const response = await fetch(requestUrl);
                const result = await response.json();

                if (result.status === "success") {
                    const stampBase = `${statusAction} (${currentAdminUser.name})`;
                    const stamp = result.stamp || (selectedComment ? `${stampBase} | ${selectedComment}` : stampBase);

                    if (statusAction === "Rejected") {
                        if (step === "N1") rowData[25] = stamp;
                        if (step === "N2") rowData[26] = stamp;
                        if (step === "N3") rowData[27] = stamp;
                        rowData[10] = "Rejected";
                    } else if (vipApproveAll) {
                        if (!rowData[25]) rowData[25] = stampBase;
                        if (!rowData[26]) rowData[26] = stamp;
                        rowData[27] = stamp;
                        rowData[10] = "Approved";
                    } else {
                        if (step === "N1") {
                            rowData[25] = stampBase;
                            rowData[10] = "pending";
                        } else if (step === "N2") {
                            rowData[26] = stamp;
                            rowData[10] = "pending";
                        } else if (step === "N3") {
                            rowData[27] = stamp;
                            rowData[10] = "Approved";
                        }
                    }

                    if (typeof window.displayTableData === "function") {
                        window.displayTableData();
                    }
                } else {
                    alert("ไม่สามารถบันทึกการอนุมัติได้: " + (result.message || "เกิดข้อผิดพลาด"));
                    if (btnContainer) btnContainer.querySelectorAll("button").forEach(b => b.disabled = false);
                }
            } catch (error) {
                console.error("Approval Error:", error);
                alert("เกิดข้อผิดพลาดในการเชื่อมต่อกับ Google Sheets กรุณาลองใหม่อีกครั้ง");
                if (btnContainer) btnContainer.querySelectorAll("button").forEach(b => b.disabled = false);
            }
        }

        function applyRoleQueueFilter() {
            if (typeof window.filterAndSortData === "function") {
                window.filterAndSortData(false);
            }
        }

        // ============================================================================
        // 🔔 8. [แก้ไขสมบูรณ์] ระบบ AI แจ้งเตือนคิวงานเชิงรุก และ Real-time Live Sync
        // ============================================================================
        function checkAndNotifyAdminQueue() {
            // 🌟 แก้จุดที่ 1: ตรวจเช็กสถานะการล็อกอิน LINE ของแอดมินจริง ๆ ทั่วหน้าจอ
            if (!currentAdminUser || !currentAdminUser.isLoggedIn || currentAdminUser.role === "GUEST") {
                return;
            }

            // 🌟 แก้จุดที่ 2: ดักจับและแชร์ตัวแปรตารางข้อมูล allData ให้ถูกต้อง 100%
            if (typeof allData === "undefined" || !Array.isArray(allData) || allData.length === 0) {
                return;
            }

            let savedNotifiedKeys = [];
            try {
                const rawKeys = localStorage.getItem(`notified_leaves_${currentAdminUser.empId}`);
                if (rawKeys) savedNotifiedKeys = JSON.parse(rawKeys);
            } catch (e) {
                console.warn("อ่านความจำแจ้งเตือนไม่ได้:", e);
            }
            const notifiedSet = new Set(savedNotifiedKeys);

            const newlyArrivedItems = [];
            const currentTurnKeys = [];

            allData.forEach(row => {
                const uuid = String(row[19] || "").trim();
                if (!uuid) return;

                const st = getApprovalStepStatus(row);
                const isMyTurn = (currentAdminUser.role === "VIP")
                    ? (st.nextStep === "N1" || st.nextStep === "N2" || st.nextStep === "N3")
                    : (st.nextStep === currentAdminUser.role);

                if (isMyTurn) {
                    const uniqueKey = `${uuid}_${st.nextStep}`;
                    currentTurnKeys.push(uniqueKey);

                    if (!notifiedSet.has(uniqueKey)) {
                        notifiedSet.add(uniqueKey);
                        newlyArrivedItems.push({ row, step: st.nextStep });
                    }
                }
            });

            // ปรับปรุงคีย์สิทธิ์ความจำในเครื่อง
            const updatedKeysArray = Array.from(notifiedSet).filter(key => currentTurnKeys.includes(key));
            localStorage.setItem(`notified_leaves_${currentAdminUser.empId}`, JSON.stringify(updatedKeysArray));

            if (newlyArrivedItems.length === 0) return;

            // ส่งข้อมูลรวบรวมค้างรอเข้าคิวแจ้งเตือนสะสมไว้
            pendingQueueAlertItems = pendingQueueAlertItems.concat(newlyArrivedItems);

            // 🔴 แสดงจุดแดงและเพิ่มจำนวนตัวเลขแจ้งเตือนบนปุ่มแชท
            const badgeEl = document.getElementById('chatBadge');
            if (badgeEl) {
                badgeEl.textContent = pendingQueueAlertItems.length > 99 ? '99+' : pendingQueueAlertItems.length;
                badgeEl.style.display = 'block';
            }

            // เล่นเสียงเตือนนุ่ม ๆ
            playNotificationChime();
        }

        function playNotificationChime() {
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                const ctx = new AudioCtx();
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = "sine";
                osc.frequency.setValueAtTime(587.33, ctx.currentTime);
                osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12);
                gain.gain.setValueAtTime(0.08, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start();
                osc.stop(ctx.currentTime + 0.45);
            } catch (_) {}
        }

        function startLiveSyncWatcher() {
            if (liveSyncIntervalId) clearInterval(liveSyncIntervalId);

            // เช็กคิวงานเมื่อเปิดจอครั้งแรกหลังโหลดเสร็จ 2.5 วินาที
            setTimeout(() => {
                checkAndNotifyAdminQueue();
            }, 2500);

            liveSyncIntervalId = setInterval(async () => {
                const gasUrl = getGasEndpointUrl();
                if (!gasUrl) return;

                try {
                    const checkUrl = `${gasUrl}?action=checkFingerprint&_t=${Date.now()}`;
                    const res = await fetch(checkUrl, { cache: "no-store" });
                    const currentFingerprint = await res.text();

                    if (!lastSheetFingerprint) {
                        lastSheetFingerprint = currentFingerprint;
                        return;
                    }

                    if (currentFingerprint !== lastSheetFingerprint) {
                        lastSheetFingerprint = currentFingerprint;

                        const startDateInput = document.getElementById('startDate');
                        const endDateInput = document.getElementById('endDate');
                        
                        if (startDateInput && endDateInput && typeof window.fetchData === "function") {
                            // สั่งดึงข้อมูลสด เรียบเนียน ไม่บังหน้าจอโหลด
                            await window.fetchData(startDateInput.value, endDateInput.value, true);
                            
                            // 🌟 ตรวจสอบและสแกนคิวงานเพื่อเด้งป้ายจุดแดงแจ้งเตือนหลังซิงก์ตารางข้อมูลเสร็จ
                            setTimeout(() => checkAndNotifyAdminQueue(), 600);
                        }
                    }
                } catch (err) {
                    console.warn("Live Sync retry:", err);
                }
            }, 8000);
        }


        // ==================== 11. ระบบเปิดโหมดลบรายการซ้ำ & ยืนยันรหัสผ่าน ====================
        let isDeleteColumnVisible = false;

            function toggleDeleteColumnMode() {
                        isDeleteColumnVisible = !isDeleteColumnVisible;
                        const tableEl = document.getElementById('dataTable');
                        const gearBtn = document.getElementById('toggleDeleteColBtn');
                        const cardBtn = document.getElementById('cardModeDeleteToggle');

                        if (tableEl) tableEl.classList.toggle('show-delete-col', isDeleteColumnVisible);
                        if (gearBtn) gearBtn.classList.toggle('active', isDeleteColumnVisible);
                        if (cardBtn) {
                            cardBtn.style.background = isDeleteColumnVisible ? '#ef4444' : '#64748b';
                        }
                    }

        // ตรวจสอบว่ารายการนี้ซ้ำกับแถวอื่นในตารางหรือไม่ (เช็กจาก รหัสพนักงาน + ประเภทการลา + วันที่เริ่มลา)
        function isDuplicateLeaveRow(targetRow) {
            const empId = String(targetRow[0] || '').trim();
            const lType = String(targetRow[4] || '').trim();
            const startD = normalizeDateToISO(targetRow[5]);
            if (!empId || !startD) return false;

            let matchCount = 0;
            for (const r of allData) {
                if (
                    String(r[0] || '').trim() === empId &&
                    String(r[4] || '').trim() === lType &&
                    normalizeDateToISO(r[5]) === startD
                ) {
                    matchCount++;
                    if (matchCount > 1) return true;
                }
            }
            return false;
        }

        function renderDeleteActionCell(td, rowData) {
            td.innerHTML = '';
            const wrap = document.createElement('div');
            wrap.style.cssText = 'display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px;';

            if (isDuplicateLeaveRow(rowData)) {
                const badge = document.createElement('span');
                badge.className = 'dup-badge';
                badge.innerHTML = `<i class="fas fa-exclamation-triangle"></i> ข้อมูลซ้ำ`;
                wrap.appendChild(badge);
            }

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'btn-delete-record';
            delBtn.innerHTML = `<i class="fas fa-trash-alt"></i> ลบ`;
            delBtn.title = 'ลบรายการนี้ออกจากระบบ';
            delBtn.onclick = () => confirmAndDeleteLeaveRecord(rowData);
            wrap.appendChild(delBtn);

            td.appendChild(wrap);
        }

        async function confirmAndDeleteLeaveRecord(rowData) {
            const uuid = String(rowData[19] || '').trim();
            const empId = rowData[0] || '-';
            const empName = rowData[1] || 'ไม่ระบุชื่อ';
            const leaveTypeLabel = getLeaveTypeDisplay(rowData[4]);
            const startDateLabel = typeof formatDateThailand === 'function' ? formatDateThailand(rowData[5]) : (rowData[5] || '-');

            if (!uuid) {
                Swal.fire({
                    icon: 'error',
                    title: 'ไม่พบรหัสอ้างอิง (UUID)',
                    text: 'รายการนี้ไม่มีรหัส UUID ในคอลัมน์ T จึงไม่สามารถสั่งลบอัตโนมัติได้ครับ',
                    confirmButtonColor: '#ef4444'
                });
                return;
            }

            const { value: enteredPassword, isConfirmed } = await Swal.fire({
                title: '🗑️ ยืนยันการลบรายการลา',
                html: `
                    <div style="font-family:'Kanit',sans-serif; text-align:left; font-size:0.92rem; line-height:1.6;">
                        <div style="background:#fef2f2; border:1px solid #fecaca; border-radius:10px; padding:10px 12px; margin-bottom:14px; color:#991b1b;">
                            <div><b>พนักงาน:</b> ${empName} (${empId})</div>
                            <div><b>ประเภท:</b> ${leaveTypeLabel}</div>
                            <div><b>วันที่ลา:</b> ${startDateLabel}</div>
                        </div>
                        <label style="font-weight:600; color:#1e293b; display:block; margin-bottom:6px;">
                            🔒 กรุณากรอกรหัสผ่านเข้าหน้าเว็บเพื่อยืนยันการลบ:
                        </label>
                        <input type="password" id="swalDeleteWebPass" class="swal2-input" placeholder="กรอกรหัสผ่าน..." 
                            style="margin:0; width:100%; box-sizing:border-box; font-family:'Kanit',sans-serif; text-align:center;">
                    </div>
                `,
                showCancelButton: true,
                confirmButtonText: '<i class="fas fa-trash-alt"></i> ยืนยันการลบ',
                cancelButtonText: 'ยกเลิก',
                confirmButtonColor: '#ef4444',
                cancelButtonColor: '#64748b',
                reverseButtons: true,
                didOpen: () => {
                    const inp = document.getElementById('swalDeleteWebPass');
                    if (inp) {
                        inp.focus();
                        inp.addEventListener('keypress', (e) => {
                            if (e.key === 'Enter') Swal.clickConfirm();
                        });
                    }
                },
                preConfirm: () => {
                    const pwd = document.getElementById('swalDeleteWebPass').value.trim();
                    if (!pwd) {
                        Swal.showValidationMessage('⚠️ กรุณากรอกรหัสผ่านก่อนกดยืนยันครับ');
                        return false;
                    }
                    return pwd;
                }
            });

            if (!isConfirmed || !enteredPassword) return;

            const loadingOverlay = document.getElementById('loading-overlay');
            const loadingText = document.querySelector('.loading-text');
            if (loadingText) loadingText.textContent = 'กำลังตรวจสอบรหัสผ่านและลบข้อมูล...';
            loadingOverlay.classList.add('visible');

            try {
                // 1. ตรวจสอบรหัสผ่านเข้าหน้าเว็บผ่านเซิร์ฟเวอร์
                const verifyRes = await fetch(`${webAppUrl}?action=verifyWebPassword&password=${encodeURIComponent(enteredPassword)}&_t=${Date.now()}`, { cache: 'no-store' });
                const verifyJson = await verifyRes.json();

                if (verifyJson.status !== 'success') {
                    loadingOverlay.classList.remove('visible');
                    Swal.fire({
                        icon: 'error',
                        title: 'รหัสผ่านไม่ถูกต้อง',
                        text: verifyJson.message || 'รหัสผ่านเข้าใช้งานเว็บไม่ถูกต้อง ยกเลิกการลบรายการแล้วครับ',
                        confirmButtonColor: '#ef4444'
                    });
                    return;
                }

                // 2. ส่งคำสั่งลบแถวข้อมูลไปยัง Google Apps Script
                const delUrl = `${webAppUrl}?action=deleteLeaveRecord`
                    + `&uuid=${encodeURIComponent(uuid)}`
                    + `&adminName=${encodeURIComponent(currentAdminUser.name || 'Admin')}`
                    + `&_t=${Date.now()}`;

                const delRes = await fetch(delUrl, { cache: 'no-store' });
                const delJson = await delRes.json();

                if (delJson.status === 'success') {
                    // ลบออกจากตัวแปรในหน้าเว็บทันทีและอัปเดตตาราง
                    allData = allData.filter(r => String(r[19] || '').trim() !== uuid);
                    if (typeof window.filterAndSortData === 'function') {
                        window.filterAndSortData(true);
                    }
                    Swal.fire({
                        icon: 'success',
                        title: 'ลบรายการสำเร็จ',
                        text: `ลบข้อมูลการลาของ "${empName}" เรียบร้อยแล้วครับ`,
                        timer: 1800,
                        showConfirmButton: false
                    });
                } else {
                    throw new Error(delJson.message || 'ไม่สามารถลบข้อมูลใน Google Sheets ได้');
                }
            } catch (err) {
                console.error('Delete Record Error:', err);
                Swal.fire({
                    icon: 'error',
                    title: 'เกิดข้อผิดพลาด',
                    text: err.message,
                    confirmButtonColor: '#ef4444'
                });
            } finally {
                loadingOverlay.classList.remove('visible');
                if (loadingText) loadingText.textContent = 'กำลังโหลดข้อมูล...';
            }
        }


        window.addEventListener("DOMContentLoaded", () => {
            initAdminLiff();
        });
        // ==================== 10. ระบบเปลี่ยนธีมสี (Avatar Theme Switcher) ====================
const APP_THEMES = {
            default: {
                // ค่าเริ่มต้น = สีเดิมของเว็บ 100%
                primary: '#2c3e50',
                gradient: 'linear-gradient(45deg, #3498db, #2c3e50)',
                bg: '#ecf0f1',
                cardBg: '#ffffff',
                surfaceMuted: '#f8fafc',
                textColor: '#34495e',
                borderColor: '#bdc3c7',
                sortBtn: '#3498db',
                resetBtn: '#7f8c8d',
                exportBtn: '#1D6F42',
                approveBtn: '#2ecc71',
                rejectBtn: '#e74c3c',
                statusApproved: '#27ae60',
                statusPending: '#f39c12',
                statusRejected: '#c0392b',
                paginationActive: '#0056b3'
            },
            midnight: {
                // ธีมมืดพรีเมียม (Dark Slate + Cyan/Indigo Accent)
                primary: '#38bdf8',
                gradient: 'linear-gradient(45deg, #0284c7, #1e293b)',
                bg: '#0b1120',
                cardBg: '#111827',
                surfaceMuted: '#1e293b',
                textColor: '#e2e8f0',
                borderColor: '#334155',
                sortBtn: '#0369a1',
                resetBtn: '#475569',
                exportBtn: '#0d9488',
                approveBtn: '#059669',
                rejectBtn: '#e11d48',
                statusApproved: '#059669',
                statusPending: '#d97706',
                statusRejected: '#be123c',
                paginationActive: '#0284c7'
            },
            emerald: {
                // ธีมเขียวมรกตสดชื่นทั้งหน้า
                primary: '#065f46',
                gradient: 'linear-gradient(45deg, #10b981, #064e3b)',
                bg: '#d1fae5',
                cardBg: '#ffffff',
                surfaceMuted: '#ecfdf5',
                textColor: '#064e3b',
                borderColor: '#a7f3d0',
                sortBtn: '#059669',
                resetBtn: '#4b7c6b',
                exportBtn: '#047857',
                approveBtn: '#10b981',
                rejectBtn: '#e11d48',
                statusApproved: '#059669',
                statusPending: '#d97706',
                statusRejected: '#be123c',
                paginationActive: '#047857'
            },
            royal: {
                // ธีมม่วงรอยัลหรูหราทั้งหน้า
                primary: '#3730a3',
                gradient: 'linear-gradient(45deg, #8b5cf6, #312e81)',
                bg: '#ede9fe',
                cardBg: '#ffffff',
                surfaceMuted: '#f5f3ff',
                textColor: '#1e1b4b',
                borderColor: '#ddd6fe',
                sortBtn: '#7c3aed',
                resetBtn: '#6b648b',
                exportBtn: '#4338ca',
                approveBtn: '#6d28d9',
                rejectBtn: '#db2777',
                statusApproved: '#7c3aed',
                statusPending: '#f59e0b',
                statusRejected: '#be185d',
                paginationActive: '#4c1d95'
            },
            rose: {
                // ธีมชมพูโรสละมุนทั้งหน้า
                primary: '#9f1239',
                gradient: 'linear-gradient(45deg, #f43f5e, #881337)',
                bg: '#ffe4e6',
                cardBg: '#ffffff',
                surfaceMuted: '#fff1f2',
                textColor: '#4c0519',
                borderColor: '#fecdd3',
                sortBtn: '#e11d48',
                resetBtn: '#886470',
                exportBtn: '#9f1239',
                approveBtn: '#ec4899',
                rejectBtn: '#991b1b',
                statusApproved: '#db2777',
                statusPending: '#f59e0b',
                statusRejected: '#9f1239',
                paginationActive: '#be123c'
            },
            sunset: {
                // ธีมส้มซันเซ็ตอบอุ่นทั้งหน้า
                primary: '#9a3412',
                gradient: 'linear-gradient(45deg, #f97316, #7c2d12)',
                bg: '#ffedd5',
                cardBg: '#ffffff',
                surfaceMuted: '#fff7ed',
                textColor: '#431407',
                borderColor: '#fed7aa',
                sortBtn: '#ea580c',
                resetBtn: '#7c6a5e',
                exportBtn: '#b45309',
                approveBtn: '#d97706',
                rejectBtn: '#dc2626',
                statusApproved: '#ea580c',
                statusPending: '#ca8a04',
                statusRejected: '#b91c1c',
                paginationActive: '#9a3412'
            }
        };


        // Theme application: one source of truth for every theme-aware surface.
        function toggleThemeMenu(event) {
            if (event) event.stopPropagation();
            const popover = document.getElementById('themePickerPopover');
            if (!popover) return;
            const opening = !popover.classList.contains('open');
            popover.classList.toggle('open', opening);
            const trigger = document.querySelector('.avatar-theme-trigger');
            if (trigger) trigger.setAttribute('aria-expanded', String(opening));
        }

        function applyAppTheme(themeKey) {
            const selectedKey = Object.prototype.hasOwnProperty.call(APP_THEMES, themeKey) ? themeKey : 'default';
            const theme = APP_THEMES[selectedKey];
            const root = document.documentElement;

            const variables = {
                '--primary-color': theme.primary,
                '--primary-gradient': theme.gradient,
                '--background-color': theme.bg,
                '--card-background': theme.cardBg,
                '--surface-muted': theme.surfaceMuted,
                '--text-color': theme.textColor,
                '--border-color': theme.borderColor,
                '--sort-btn-bg': theme.sortBtn,
                '--reset-btn-bg': theme.resetBtn,
                '--export-btn-bg': theme.exportBtn,
                '--approve-btn-bg': theme.approveBtn,
                '--reject-btn-bg': theme.rejectBtn,
                '--approved-color': theme.statusApproved,
                '--pending-color': theme.statusPending,
                '--rejected-color': theme.statusRejected,
                '--pagination-active-bg': theme.paginationActive
            };
            Object.entries(variables).forEach(([name, value]) => root.style.setProperty(name, value));

            // Explicitly update the page and main container as well.
            document.body.style.backgroundColor = theme.bg;
            document.body.style.color = theme.textColor;
            const container = document.querySelector('.container');
            if (container) {
                container.style.backgroundColor = theme.cardBg;
                container.style.color = theme.textColor;
                container.style.borderColor = theme.borderColor;
            }

            document.querySelectorAll('.theme-swatch-btn').forEach(btn => {
                const active = btn.dataset.theme === selectedKey;
                btn.classList.toggle('active', active);
                btn.setAttribute('aria-pressed', String(active));
            });

            try {
                localStorage.setItem('bus_easyleave_theme', selectedKey);
            } catch (error) {
                console.warn('ไม่สามารถบันทึกธีมได้:', error);
            }

            const paletteBadge = document.querySelector('.avatar-palette-badge');
            if (paletteBadge) paletteBadge.title = 'ธีมปัจจุบัน: ' + selectedKey;

            const popover = document.getElementById('themePickerPopover');
            if (popover) popover.classList.remove('open');
            const trigger = document.querySelector('.avatar-theme-trigger');
            if (trigger) trigger.setAttribute('aria-expanded', 'false');
        }

        function initAppTheme() {
            let savedTheme = 'default';
            try {
                savedTheme = localStorage.getItem('bus_easyleave_theme') || 'default';
            } catch (error) {
                console.warn('อ่านค่าธีมที่บันทึกไว้ไม่ได้:', error);
            }
            applyAppTheme(savedTheme);
        }

        // Restore the saved palette and close the picker with outside click / Escape.
        document.addEventListener('DOMContentLoaded', () => {
            initAppTheme();

            document.addEventListener('click', event => {
                const popover = document.getElementById('themePickerPopover');
                const trigger = document.querySelector('.avatar-theme-trigger');
                if (popover && popover.classList.contains('open') &&
                    !popover.contains(event.target) && !(trigger && trigger.contains(event.target))) {
                    popover.classList.remove('open');
                    if (trigger) trigger.setAttribute('aria-expanded', 'false');
                }
            });

            document.addEventListener('keydown', event => {
                if (event.key === 'Escape') {
                    const popover = document.getElementById('themePickerPopover');
                    const trigger = document.querySelector('.avatar-theme-trigger');
                    if (popover) popover.classList.remove('open');
                    if (trigger) trigger.setAttribute('aria-expanded', 'false');
                }
            });
        });

        // ==================== ตัวควบคุมรูปแบบ UI 3 สไตล์ ====================
const _origCalcRows = typeof calculateDynamicRowsPerPage === 'function' ? calculateDynamicRowsPerPage : () => 12;
window.calculateDynamicRowsPerPage = function() {
    if (document.body.getAttribute('data-ui-layout') === 'cards') {
        const box = document.querySelector('.table-scroll-box');
        if (!box) return 9;
        const cols = Math.max(1, Math.floor(box.clientWidth / 345));
        const rows = Math.max(1, Math.floor(box.clientHeight / 340));
        return Math.max(3, cols * rows);
    }
    return _origCalcRows();
};

window.applyUiLayout = function(layoutKey) {
    const valid = ['classic', 'sidebar', 'cards'];
    const target = valid.includes(layoutKey) ? layoutKey : 'classic';
    document.body.setAttribute('data-ui-layout', target);
    localStorage.setItem('busEasyLeaveLayout', target);

    if (target === 'sidebar') {
        document.body.classList.remove('sidebar-expanded'); // เริ่มต้นแบบย่อเห็นแต่ไอคอนเสมอ
        const textEl = document.querySelector('#sidebarToggleBtn .sidebar-toggle-text');
        if (textEl) textEl.textContent = 'ขยายเมนู';
    }

    document.querySelectorAll('.layout-style-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-layout') === target);
    });

    if (typeof window.displayTableData === 'function') {
        setTimeout(() => {
            rowsPerPage = window.calculateDynamicRowsPerPage();
            const maxPage = Math.max(1, Math.ceil((filteredAndSortedData || []).length / rowsPerPage));
            if (currentPage > maxPage) currentPage = maxPage;
            window.displayTableData();
        }, 50);
    }
    if (target !== 'cards' && typeof isDeleteColumnVisible !== 'undefined' && isDeleteColumnVisible) {
    toggleDeleteColumnMode();
    }
};

window.toggleSidebarExpand = function() {
    const isExpanded = document.body.classList.toggle('sidebar-expanded');
    const textEl = document.querySelector('#sidebarToggleBtn .sidebar-toggle-text');
    if (textEl) textEl.textContent = isExpanded ? 'ย่อแถบเมนู' : 'ขยายเมนู';
    if (typeof syncTableRowsWithScreen === 'function') {
        setTimeout(syncTableRowsWithScreen, 260);
    }
};

document.addEventListener('DOMContentLoaded', () => {
    const savedLayout = localStorage.getItem('busEasyLeaveLayout') || 'classic';
    window.applyUiLayout(savedLayout);
});

function setLoadingText(msg) {
            const cleanMsg = String(msg || "กำลังโหลดข้อมูล").replace(/\.+$/, "").trim();
            const labelEl = document.querySelector("#loading-overlay .loading-label");
            const textEl = document.querySelector("#loading-overlay .loading-text");
            if (labelEl) {
                labelEl.textContent = cleanMsg;
            } else if (textEl) {
                textEl.textContent = cleanMsg;
            }
        }
