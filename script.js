// ==================== [JS 1A: CẤU HÌNH, DỮ LIỆU MẶC ĐỊNH, ĐỒNG HỒ & DROPDOWN] ====================
const GAS_WEBAPP_URL ="https://script.google.com/macros/s/AKfycbxEWsjoqYh_zFK0sGTnsd14PDTxIpBTnF2whWpITden_RhhqHXidEi6j8pVYL6ebrZl/exec";
localStorage.removeItem("saved_gas_webapp_url");
localStorage.removeItem("GAS_BI_URL");

const REPORT_DESCRIPTIONS = {
  "DailyReport_ProductionNumbers_RT": "Sản lượng & phế phẩm theo tuần (Thứ 2 -> Thứ 2)",
  "TC_01_ProductionReporting_Live": "Nhập kho thành phẩm Live (Đầu năm -> Hôm nay)",
  "TC_01_ProductionReporting": "Lịch sử nhập kho chuẩn FG / Menge (Đầu năm -> Hôm nay)",
  "8-000_Customer_Deliveries": "Giao hàng khách hàng (Thứ 2 -> Thứ 2)",
  "OpenWorkOrders_8000": "Lệnh sản xuất đang mở (WO-8000)",
  "WiP_Workcycles": "Bán thành phẩm trên chuyền (WIP)",
  "StockOnHand_8000": "Tồn kho thực tế tại kho 8000"
};

const CARD_GUIDES = {
  total: {
    title: "📊 Tổng báo cáo quản lý (7 files)",
    html: `<p>Hệ thống tự động kéo và ghi đè nguyên bản <b>7 file Excel</b> vào thư mục OneDrive: <code>...\\Morning report\\load data</code>.</p>
           <ul style="margin-top:8px; padding-left:18px; line-height:1.6;">
             <li><b>WEEKLY (2 file):</b> Lấy dữ liệu tuần hiện tại (Thứ 2 → Thứ 2) hoặc khoảng ngày bạn chỉ định (tự chia 1 ngày/luồng và chạy lần lượt).</li>
             <li><b>YEARLY (2 file):</b> Luôn lấy trọn dữ liệu cả năm hiện tại (01/01 → Hôm nay).</li>
             <li><b>SNAPSHOT (3 file):</b> Chụp dữ liệu tồn kho/lệnh mở tức thời tại thời điểm chạy.</li>
           </ul>`
  },
  dates: {
    title: "📅 Khoảng ngày đang chờ (Kéo bù dữ liệu)",
    html: `<p>Hiển thị số lượng khoảng ngày tùy chỉnh bạn vừa thêm cho nhóm báo cáo <b>WEEKLY / DAILY</b>.</p>
           <p style="margin-top:8px;">Ngay sau khi máy tính công ty tải thành công file đó, khoảng ngày này sẽ <b>tự động được xóa khỏi hàng đợi</b>.</p>`
  },
  queue: {
    title: "⏳ Hàng đợi chờ Python thực thi",
    html: `<p>Cho biết số lượng báo cáo đang ở trạng thái <b>Chờ PC nhận (PENDING)</b> hoặc <b>Đang tải (RUNNING)</b>.</p>
           <p style="margin-top:8px;"><b>Lưu ý:</b> Nút trạng thái trên cùng phải hiện màu xanh <b>RUN • Python</b> thì lệnh mới được xử lý. Nếu đang màu đỏ <b>STOP</b>, hãy bấm <b>▶️ Start Python</b>.</p>`
  },
  schedule: {
    title: "⏰ Lịch chạy tự động theo giờ cài đặt",
    html: `<p>Khi công tắc ở trạng thái <b>BẬT</b>, máy tính công ty sẽ tự động chạy <b>Full Sync toàn bộ 7 file + Macro GET_WIP, GET_DATA</b> đúng vào các khung giờ đã cài đặt.</p>`
  },
  progress: {
    title: "🎯 Tiến độ đồng bộ OneDrive",
    html: `<p>Thể hiện tỷ lệ phần trăm số lượng file đã hoàn tất đồng bộ thành công lên OneDrive và tổng thời gian thực hiện cả đợt.</p>`
  }
};

let reports = [
  { id: "DailyReport_ProductionNumbers_RT", mode: "WEEKLY", status: "OK", lastSync: "Sẵn sàng", customDates: [], workerPc: "", progressText: "" },
  { id: "TC_01_ProductionReporting_Live", mode: "YEARLY", status: "OK", lastSync: "Sẵn sàng", customDates: [], workerPc: "", progressText: "" },
  { id: "TC_01_ProductionReporting", mode: "YEARLY", status: "OK", lastSync: "Sẵn sàng", customDates: [], workerPc: "", progressText: "" },
  { id: "8-000_Customer_Deliveries", mode: "WEEKLY", status: "OK", lastSync: "Sẵn sàng", customDates: [], workerPc: "", progressText: "" },
  { id: "OpenWorkOrders_8000", mode: "SNAPSHOT", status: "OK", lastSync: "Sẵn sàng", customDates: [], workerPc: "", progressText: "" },
  { id: "WiP_Workcycles", mode: "SNAPSHOT", status: "OK", lastSync: "Sẵn sàng", customDates: [], workerPc: "", progressText: "" },
  { id: "StockOnHand_8000", mode: "SNAPSHOT", status: "OK", lastSync: "Sẵn sàng", customDates: [], workerPc: "", progressText: "" }
];

let scheduleConfig = { enabled: true, times: ["07:30", "13:30"] };
let selectedIndices = new Set([0, 1, 2, 3, 4, 5, 6]);

function updateClock() {
  const el = document.getElementById("lastClock");
  if (el) el.textContent = new Date().toLocaleTimeString("vi-VN");
}
setInterval(updateClock, 1000);
updateClock();

function formatVNDate(isoStr) {
  if (!isoStr) return "";
  const [y, m, d] = isoStr.split("-");
  return `${d}/${m}/${y}`;
}

function formatSyncTime(val) {
  if (!val || val === "Chưa chạy" || val === "Chưa kết nối") return val || "Chưa chạy";
  const d = new Date(val);
  if (!isNaN(d.getTime()) && String(val).includes("T")) {
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    return `${dd}/${mm} ${hh}:${min}`;
  }
  return val;
}

function showCompletionToast(msg) {
  const box = document.getElementById("toastContainer");
  if (!box) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => { if (el.parentElement) el.remove(); }, 5500);
}

window.promptGasUrl = function() {
  showCompletionToast("✅ Đang sử dụng kết nối Google Apps Script cố định!");
  loadFromServer(false);
};

window.toggleMultiMenu = function(e) {
  if (e) e.stopPropagation();
  const menu = document.getElementById("multiMenu");
  if (menu) menu.classList.toggle("open");
};

document.addEventListener("click", (e) => {
  const dd = document.getElementById("multiDropdown");
  const menu = document.getElementById("multiMenu");
  if (dd && menu && !dd.contains(e.target)) {
    menu.classList.remove("open");
  }
});

function renderMultiFilter() {
  const menu = document.getElementById("multiMenu");
  const countBadge = document.getElementById("selectedCountBadge");
  const trig = document.getElementById("multiTriggerText");
  if (!menu || !countBadge || !trig) return;

  menu.innerHTML = "";
  reports.forEach((rep, idx) => {
    const label = document.createElement("label");
    label.className = "multi-item";
    label.onclick = (e) => e.stopPropagation();
    const checked = selectedIndices.has(idx) ? "checked" : "";
    label.innerHTML = `
      <input type="checkbox" ${checked} onchange="toggleReportCheck(${idx}, this.checked)" />
      <span style="flex:1; font-weight:600;">${rep.id}.xlsx</span>
      <span class="mode-badge mode-${rep.mode}">${rep.mode}</span>
    `;
    menu.appendChild(label);
  });

  const cnt = selectedIndices.size;
  countBadge.textContent = `Đã chọn: ${cnt}/7`;
  if (cnt === 7) trig.textContent = "⚡ Tất cả 7 báo cáo (Full Sync)";
  else if (cnt === 0) trig.textContent = "⚠️ Chưa chọn báo cáo nào";
  else if (cnt === 1) trig.textContent = `📄 ${reports[[...selectedIndices][0]].id}.xlsx`;
  else trig.textContent = `📑 Đã chọn ${cnt} báo cáo`;
}

window.toggleReportCheck = function(idx, isChecked) {
  if (isChecked) selectedIndices.add(idx);
  else selectedIndices.delete(idx);
  renderMultiFilter();
  renderDateTags();
};

window.selectAllReports = function() {
  selectedIndices = new Set([0, 1, 2, 3, 4, 5, 6]);
  renderMultiFilter();
  renderDateTags();
};

window.clearReportSelection = function() {
  selectedIndices.clear();
  renderMultiFilter();
  renderDateTags();
};
// ==================== [HẾT JS 1A] ========================================================================
// ==================== [JS 1B: GỢI Ý XỬ LÝ LỖI, MODAL PYTHON STOP & CẨM NANG VẬN HÀNH] ====================
function getTroubleshootingAdvice(errText) {
  const txt = String(errText || "").toLowerCase();
  if (txt.includes("đang bị mở") || txt.includes("locked") || txt.includes("permission")) {
    return `<b>Nguyên nhân:</b> Có người đang mở trực tiếp file Excel này trên OneDrive/SharePoint nên không thể ghi đè.<br>
            <b>Cách xử lý:</b> Nhờ người đang mở file (tên hiển thị trong ngoặc vuông) đóng file Excel lại, sau đó bấm nút <b>Sync ngay</b> trên thẻ này.`;
  }
  if (txt.includes("timeout") || txt.includes("kết nối") || txt.includes("cổng bi")) {
    return `<b>Nguyên nhân:</b> Cổng BI nội bộ (<code>eudca-xeis01</code>) phản hồi chậm hoặc máy công ty tạm rớt mạng LAN/VPN.<br>
            <b>Cách xử lý:</b> Đợi 1–2 phút cho cổng BI ổn định rồi bấm <b>Sync ngay</b> (hoặc bấm <b>🧹 Reset sạch</b> nếu thẻ bị treo quá lâu).`;
  }
  if (txt.includes("macro") || txt.includes("xlsm")) {
    return `<b>Nguyên nhân:</b> File <code>Daily_Report_ver 8.51.xlsm</code> đang bị khóa chỉnh sửa hoặc hộp thoại Excel chưa đóng.<br>
            <b>Cách xử lý:</b> Kiểm tra trên máy công ty xem Excel có đang hiện thông báo pop-up nào không, đóng lại rồi bấm chạy lại Macro.`;
  }
  return `<b>Cách xử lý đề xuất:</b><br>
          1. Kiểm tra nút trên cùng xem Python có đang màu xanh <b>RUN</b> không.<br>
          2. Bấm <b>Sync ngay</b> trên thẻ bị lỗi để tải lại riêng file này, hoặc bấm <b>🧹 Reset sạch</b> để làm mới hàng đợi.`;
}

window.showPythonNotRunningGuide = function(isOfflineCompletely = false) {
  const modal = document.getElementById("infoModal");
  const title = document.getElementById("modalTitle");
  const body = document.getElementById("modalBody");
  const foot = document.getElementById("modalFoot");
  if (!modal || !title || !body) return;

  title.textContent = isOfflineCompletely
    ? "🔴 Máy công ty đang Offline (Chưa bật Watchdog)"
    : "⚠️ Lệnh đã xếp hàng nhưng Python Worker đang DỪNG (STOP)";

  body.innerHTML = `
    <div style="background:#fff1f2; border:1px solid #fda4af; border-radius:12px; padding:12px; color:#9f1239; margin-bottom:12px;">
      <b>Tình trạng hiện tại:</b> Lệnh tải dữ liệu của bạn đã được lưu vào hàng đợi trên Google Sheet, nhưng <b>sẽ chưa chạy</b> cho đến khi Python trên máy công ty hoạt động.
    </div>
    <p style="font-weight:700; color:#1e3a5f; margin-bottom:6px;">👉 Cách kích hoạt chạy dữ liệu ngay:</p>
    <ol style="padding-left:20px; line-height:1.7; color:#334155;">
      <li><b>Cách 1 (Nhanh nhất trên Web):</b> Bấm nút <b style="color:#059669;">▶️ Bật Python ngay</b> bên dưới (hoặc trên thanh công cụ) và đợi khoảng <b>8–10 giây</b> để Watchdog khởi động Worker.</li>
      <li><b>Cách 2 (Nếu sau 15 giây vẫn báo Offline):</b> Trên máy tính công ty, vào thư mục chứa code và nhấp đúp chạy file <code>Khoi_Dong_Lai_Sach_Python.bat</code> (hoặc <code>Cai_Dat_Khong_Can_Admin.bat</code>).</li>
      <li>Khi chip trạng thái chuyển sang màu xanh <b>RUN • Python</b>, hệ thống sẽ tự động kéo dữ liệu trong hàng đợi ngay lập tức.</li>
    </ol>
  `;

  if (foot) {
    foot.innerHTML = `
      <button type="button" class="btn btn-green btn-sm" onclick="sendPythonControlCmd('START'); closeInfoModal();">▶️ Bật Python ngay</button>
      <button type="button" class="btn btn-glass btn-sm" onclick="closeInfoModal()">Đóng</button>
    `;
  }
  modal.classList.add("open");
};

window.openOperatorHandbook = function() {
  const modal = document.getElementById("infoModal");
  const title = document.getElementById("modalTitle");
  const body = document.getElementById("modalBody");
  const foot = document.getElementById("modalFoot");
  if (!modal || !title || !body) return;

  title.textContent = "📖 Cẩm nang vận hành & Xử lý sự cố nhanh";
  body.innerHTML = `
    <div style="display:flex; flex-direction:column; gap:12px; max-height:62vh; overflow-y:auto; padding-right:4px;">
      <div style="background:#f0fdf4; border:1px solid #86efac; border-radius:12px; padding:11px;">
        <div style="font-weight:800; color:#166534; margin-bottom:4px;">1. Quy trình kéo dữ liệu chuẩn</div>
        <div style="font-size:0.81rem; color:#14532d; line-height:1.55;">
          • <b>Bước 1:</b> Đảm bảo nút trạng thái trên cùng đang màu xanh <b>RUN • Python</b> (nếu màu đỏ <b>STOP</b>, bấm <b>▶️ Start Python</b>).<br>
          • <b>Bước 2:</b> Bấm <b>⚡ Full Sync (7)</b> để cập nhật cả 7 file, hoặc bấm <b>Sync ngay</b> trên từng thẻ lẻ.<br>
          • <b>Bước 3:</b> Muốn tự động chạy cả Macro sau khi tải xong 7 file, bấm nút <b>🚀 Tải 7 file + Tự chạy GET_WIP &amp; GET_DATA</b>.
        </div>
      </div>

      <div style="background:#eff6ff; border:1px solid #93c5fd; border-radius:12px; padding:11px;">
        <div style="font-weight:800; color:#1e40af; margin-bottom:4px;">2. Cách kéo bù dữ liệu theo khoảng ngày</div>
        <div style="font-size:0.81rem; color:#1e3a8a; line-height:1.55;">
          • Chọn báo cáo nhóm <b>WEEKLY</b> (<code>DailyReport</code> hoặc <code>8-000_Customer_Deliveries</code>) ở mục <b>Chọn báo cáo</b>.<br>
          • Chọn <b>Từ ngày</b> → <b>Đến ngày</b> rồi bấm <b>+ Gửi lệnh &amp; Thêm ngày</b>.<br>
          • Hệ thống sẽ tự động chia <b>1 ngày / 1 luồng</b>, bỏ qua ngày tương lai và chạy lần lượt từng ngày để tránh nghẽn cổng BI.
        </div>
      </div>

      <div style="background:#fff1f2; border:1px solid #fda4af; border-radius:12px; padding:11px;">
        <div style="font-weight:800; color:#9f1239; margin-bottom:4px;">3. Xử lý khi gặp lỗi hoặc treo lệnh</div>
        <div style="font-size:0.81rem; color:#881337; line-height:1.55;">
          • <b>Thẻ báo lỗi "đang bị mở bởi [User]":</b> Nhờ người đó đóng file Excel trên OneDrive rồi bấm <b>Sync ngay</b>.<br>
          • <b>Muốn hủy toàn bộ lệnh đang chạy/đang lỗi:</b> Bấm <b>🧹 Reset sạch</b> (lệnh đang chạy sẽ dừng, toàn bộ thẻ về <i>Sẵn sàng</i> và <b>giữ nguyên lịch tự động</b>).<br>
          • <b>Python báo Offline hoàn toàn:</b> Trên máy công ty, chạy file <code>Khoi_Dong_Lai_Sach_Python.bat</code>.
        </div>
      </div>
    </div>
  `;
  if (foot) {
    foot.innerHTML = `<button type="button" class="btn btn-blue btn-sm" onclick="closeInfoModal()">Đã hiểu</button>`;
  }
  modal.classList.add("open");
};
// ==================== [HẾT JS 1B] ========================================================================
// ==================== [JS 1C: BANNER CẢNH BÁO TỰ ĐỘNG & MODAL CHI TIẾT THẺ] ====================
function updateSmartAlertBanner(pendingCount, runningCount, errorCount) {
  const banner = document.getElementById("smartAlertBanner");
  const titleEl = document.getElementById("smartAlertTitle");
  const bodyEl = document.getElementById("smartAlertBody");
  const actEl = document.getElementById("smartAlertActions");
  if (!banner || !titleEl || !bodyEl || !actEl) return;

  const hasQueuedWork = (pendingCount + runningCount) > 0;
  const pyHealth = window.currentPythonHealth || "OFFLINE";

  if (hasQueuedWork && (pyHealth === "STOPPED" || pyHealth === "OFFLINE" || pyHealth === "WARNING")) {
    banner.style.display = "block";
    banner.style.background = "#fff1f2";
    banner.style.borderColor = "#fda4af";
    titleEl.style.color = "#be123c";
    bodyEl.style.color = "#881337";

    if (pyHealth === "STOPPED") {
      titleEl.textContent = "⚠️ Có lệnh đang chờ trong hàng đợi nhưng Python Worker đang TẮT (STOP)!";
      bodyEl.innerHTML = "Dữ liệu <b>chưa thể tải</b> vì tiến trình Worker trên máy công ty đang dừng. Bấm <b>▶️ Bật Python ngay</b> để hệ thống bắt đầu kéo dữ liệu (phản hồi sau ~8 giây).";
      actEl.innerHTML = `<button type="button" class="btn btn-green btn-sm" onclick="sendPythonControlCmd('START')">▶️ Bật Python ngay</button> <button type="button" class="btn btn-glass btn-sm" onclick="showPythonNotRunningGuide(false)">Xem chi tiết</button>`;
    } else {
      titleEl.textContent = "🔴 Máy công ty đang Offline — Không thể nhận lệnh tải dữ liệu!";
      bodyEl.innerHTML = "Watchdog trên máy công ty chưa chạy hoặc máy đang tắt/mất mạng. Hãy bật lại file <code>Khoi_Dong_Lai_Sach_Python.bat</code> trên máy công ty để hệ thống tự động thực thi hàng đợi.";
      actEl.innerHTML = `<button type="button" class="btn btn-danger btn-sm" onclick="showPythonNotRunningGuide(true)">📖 Hướng dẫn bật trên PC</button>`;
    }
    return;
  }

  if (isSystemPaused && hasQueuedWork) {
    banner.style.display = "block";
    banner.style.background = "#fffbeb";
    banner.style.borderColor = "#fcd34d";
    titleEl.style.color = "#92400e";
    bodyEl.style.color = "#78350f";
    titleEl.textContent = "⏸️ Hệ thống đang ở chế độ TẠM DỪNG";
    bodyEl.innerHTML = "Các tác vụ trong hàng đợi đang được giữ lại. Bấm <b>▶️ Chạy lại hệ thống</b> để tiếp tục tải dữ liệu hoặc <b>🧹 Reset sạch</b> để hủy bỏ.";
    actEl.innerHTML = `<button type="button" class="btn btn-green btn-sm" onclick="toggleSystemPause()">▶️ Chạy lại hệ thống</button> <button type="button" class="btn btn-amber btn-sm" onclick="resetAllErrorsAndQueue()">🧹 Reset sạch</button>`;
    return;
  }

  if (errorCount > 0) {
    const errRep = reports.find(r => r.status === "ERROR");
    banner.style.display = "block";
    banner.style.background = "#fff1f2";
    banner.style.borderColor = "#fda4af";
    titleEl.style.color = "#be123c";
    bodyEl.style.color = "#881337";
    titleEl.textContent = `❌ Phát hiện ${errorCount} báo cáo gặp sự cố đồng bộ (${errRep ? errRep.id + ".xlsx" : ""})`;
    bodyEl.innerHTML = getTroubleshootingAdvice(errRep ? errRep.progressText : "");
    actEl.innerHTML = `<button type="button" class="btn btn-amber btn-sm" onclick="resetAllErrorsAndQueue()">🧹 Reset sạch lỗi</button> <button type="button" class="btn btn-glass btn-sm" onclick="openOperatorHandbook()">📖 Cẩm nang xử lý</button>`;
    return;
  }

  banner.style.display = "none";
}

window.showCardGuide = function(type, repObj) {
  const modal = document.getElementById("infoModal");
  const title = document.getElementById("modalTitle");
  const body = document.getElementById("modalBody");
  const foot = document.getElementById("modalFoot");
  if (!modal || !title || !body) return;

  if (foot) {
    foot.innerHTML = `<button type="button" class="btn btn-blue btn-sm" onclick="closeInfoModal()">Đã hiểu</button>`;
  }

  if (repObj) {
    title.textContent = `📄 ${repObj.id}.xlsx`;
    const errGuideHtml = repObj.status === "ERROR"
      ? `<div style="margin-top:10px; padding:10px; border-radius:10px; background:#fff1f2; border:1px solid #fda4af; color:#881337; font-size:0.81rem;">${getTroubleshootingAdvice(repObj.progressText)}</div>`
      : "";
    body.innerHTML = `
      <p><b>Mô tả:</b> ${REPORT_DESCRIPTIONS[repObj.id] || ""}</p>
      <p style="margin-top:8px;"><b>Chế độ lấy ngày:</b> ${repObj.mode}</p>
      <p style="margin-top:8px;"><b>Trạng thái hiện tại:</b> ${repObj.status} ${repObj.workerPc ? `(PC: ${repObj.workerPc})` : ""}</p>
      <p style="margin-top:8px;"><b>Chi tiết:</b> ${repObj.progressText || "Sẵn sàng đồng bộ"}</p>
      ${errGuideHtml}
    `;
  } else if (CARD_GUIDES[type]) {
    title.textContent = CARD_GUIDES[type].title;
    body.innerHTML = CARD_GUIDES[type].html;
  }
  modal.classList.add("open");
};

window.closeInfoModal = function() {
  const modal = document.getElementById("infoModal");
  if (modal) modal.classList.remove("open");
};
// ==================== [HẾT JS 1C] ========================================================================

// ==================== [JS 2A: BIẾN TRẠNG THÁI, RETRY 2 LẦN & LỊCH HẸN 5 PHÚT] ====================
let prevStatusMap = {};
let wasBusyPreviously = false;
let isSystemPaused = false;
let batchStartTimeMs = null;
let lastBatchDurationText = "";

let autoRetryCounts = {};
let pendingRetryTimers = {};
let fallbackRetryTimer = null;
let fallbackRetryTargetTime = "";

function formatDurationMs(ms) {
  const totalSec = Math.max(0.1, ms / 1000);
  if (totalSec < 60) return `${totalSec.toFixed(1)}s`;
  const mins = Math.floor(totalSec / 60);
  const secs = Math.round(totalSec % 60);
  return `${mins}p ${secs}s (${totalSec.toFixed(1)}s)`;
}

function clearAllAutoRetryTimers() {
  Object.keys(pendingRetryTimers).forEach(k => {
    clearTimeout(pendingRetryTimers[k]);
    delete pendingRetryTimers[k];
  });
  autoRetryCounts = {};
  if (fallbackRetryTimer) {
    clearTimeout(fallbackRetryTimer);
    fallbackRetryTimer = null;
  }
  fallbackRetryTargetTime = "";
}

function scheduleFiveMinuteRecovery(failedReportId) {
  if (fallbackRetryTimer) return;

  const targetDate = new Date(Date.now() + 5 * 60 * 1000);
  const hh = String(targetDate.getHours()).padStart(2, "0");
  const mm = String(targetDate.getMinutes()).padStart(2, "0");
  const timeStr = `${hh}:${mm}`;
  fallbackRetryTargetTime = timeStr;

  if (!scheduleConfig.times.includes(timeStr)) {
    scheduleConfig.times.push(timeStr);
    scheduleConfig.times.sort();
    scheduleConfig.enabled = true;
    syncStateToServer(
      `⏰ File <b>${failedReportId}.xlsx</b> lỗi quá 2 lần. Đã tự tạo lịch dự phòng lúc <b>${timeStr}</b> (5 phút sau) để tải lại & chạy <b>GET_WIP + GET_DATA</b>!`,
      "Lịch +5 phút"
    );
  } else {
    appendLog(
      `⏰ File <b>${failedReportId}.xlsx</b> lỗi quá 2 lần. Sẽ tự động tải lại & chạy <b>GET_WIP + GET_DATA</b> lúc <b>${timeStr}</b>!`,
      "Lịch +5 phút"
    );
  }

  showCompletionToast(`⏰ Đã hẹn lịch sau 5 phút (${timeStr}) tự tải lại & chạy GET_WIP, GET_DATA!`);

  fallbackRetryTimer = setTimeout(() => {
    fallbackRetryTimer = null;
    const savedTime = fallbackRetryTargetTime;
    fallbackRetryTargetTime = "";

    if (savedTime) {
      const idx = scheduleConfig.times.indexOf(savedTime);
      if (idx !== -1) {
        scheduleConfig.times.splice(idx, 1);
      }
    }

    if (isSystemPaused) {
      appendLog("⏸️ Bỏ qua lịch dự phòng +5 phút vì hệ thống đang tạm dừng.", "Tạm dừng");
      return;
    }

    autoRetryCounts = {};
    reports.forEach(r => {
      if (r.mode !== "WEEKLY" && r.mode !== "DAILY") r.customDates = [];
      r.status = "PENDING";
      r.lastSync = "Chạy lại (+5p)...";
    });
    renderDashboard();
    updateMacroBannerUI("BOTH", "⏳ Đang tải lại dữ liệu (+5p) rồi tự chạy GET_WIP & GET_DATA...");
    syncStateToServer(
      `🚀 Đến giờ hẹn <b>${savedTime}</b>: Tự động tải lại dữ liệu + chạy <b>GET_WIP → GET_DATA</b>!`,
      "Tự phục hồi",
      "BOTH"
    );
  }, 5 * 60 * 1000);
}

function handleReportErrorAutoRetry(rep, idx) {
  if (isSystemPaused) return;
  const currentTry = autoRetryCounts[rep.id] || 0;

  if (currentTry < 2) {
    const nextTry = currentTry + 1;
    autoRetryCounts[rep.id] = nextTry;

    if (pendingRetryTimers[rep.id]) clearTimeout(pendingRetryTimers[rep.id]);
    appendLog(
      `🔄 Phát hiện lỗi ở <b>${rep.id}.xlsx</b>. Tự động kích hoạt tải lại <b>lần ${nextTry}/2</b> sau 4 giây...`,
      `Retry ${nextTry}/2`
    );

    pendingRetryTimers[rep.id] = setTimeout(() => {
      delete pendingRetryTimers[rep.id];
      if (isSystemPaused) return;
      if (reports[idx] && reports[idx].status === "ERROR") {
        if (reports[idx].mode !== "WEEKLY" && reports[idx].mode !== "DAILY") {
          reports[idx].customDates = [];
        }
        reports[idx].status = "PENDING";
        reports[idx].lastSync = `Thử lại (${nextTry}/2)...`;
        renderDashboard();
        syncStateToServer(`⚡ Đang gửi lệnh tải lại <b>${rep.id}.xlsx</b> (Lần ${nextTry}/2)...`, `Retry ${nextTry}/2`);
      }
    }, 4000);
  } else {
    appendLog(
      `🛑 Đã thử tải lại <b>${rep.id}.xlsx</b> đủ <b>2/2 lần</b> nhưng vẫn lỗi. Ngưng thử ngay!`,
      "Ngưng Retry"
    );
    scheduleFiveMinuteRecovery(rep.id);
  }
}

function updatePauseButtonUI() {
  const btn = document.getElementById("pauseToggleBtn");
  if (!btn) return;
  if (isSystemPaused) {
    btn.style.background = "linear-gradient(135deg, #059669, #10b981)";
    btn.innerHTML = "▶️ Chạy lại hệ thống";
  } else {
    btn.style.background = "linear-gradient(135deg, #be123c, #e11d48)";
    btn.innerHTML = "🛑 Tạm dừng";
  }
}

function extractPctFromText(txt) {
  if (!txt) return 15;
  const m = String(txt).match(/\[(\d{1,3})%\]/);
  if (m) return Math.min(100, Math.max(0, parseInt(m[1], 10)));
  return 20;
}

function renderStreamsHtml(rawProgressText) {
  const pct = extractPctFromText(rawProgressText);
  const withoutPct = (rawProgressText || "Đang kết nối cổng BI xuất Excel...").replace(/^\[\d{1,3}%\]\s*/, "");
  const parts = withoutPct.split("###STREAMS###");
  const mainTitle = parts[0].trim();
  const streamsRaw = parts[1] ? parts[1].trim() : "";

  let html = `
    <div class="progress-detail" style="display:flex; flex-direction:column; gap:6px;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <span style="font-weight:700;">${mainTitle}</span>
        <span style="font-weight:800; color:#1d4ed8;">${pct}%</span>
      </div>
      <div style="width:100%; height:7px; background:#dbeafe; border-radius:99px; overflow:hidden;">
        <div style="width:${pct}%; height:100%; background:linear-gradient(90deg, #2563eb, #0ea5e9); border-radius:99px; transition:width 0.35s ease;"></div>
      </div>`;

  if (streamsRaw) {
    const streamItems = streamsRaw.split(";;").filter(Boolean);
    html += `<div style="display:flex; flex-direction:column; gap:5px; margin-top:4px; padding-top:6px; border-top:1px dashed #93c5fd;">`;
    streamItems.forEach(itemStr => {
      const [label, st, sPctStr, secStr] = itemStr.split("|");
      const sPct = parseInt(sPctStr || "15", 10);
      let barColor = "#94a3b8";
      let bgTrack = "#e2e8f0";
      let badgeTxt = "⏳ Chờ";
      if (st === "RUN") {
        barColor = "#0284c7";
        bgTrack = "#bae6fd";
        badgeTxt = `🔄 ${secStr || "0s"}`;
      } else if (st === "OK") {
        barColor = "#10b981";
        bgTrack = "#bbf7d0";
        badgeTxt = `✅ ${secStr || ""}`;
      } else if (st === "ERR") {
        barColor = "#e11d48";
        bgTrack = "#fecdd3";
        badgeTxt = `❌ ${secStr || ""}`;
      }
      html += `
        <div style="display:flex; flex-direction:column; gap:2px; font-size:0.73rem;">
          <div style="display:flex; justify-content:space-between; color:#1e3a8a;">
            <span>${label}</span>
            <span style="font-weight:700;">${badgeTxt}</span>
          </div>
          <div style="width:100%; height:5px; background:${bgTrack}; border-radius:99px; overflow:hidden;">
            <div style="width:${sPct}%; height:100%; background:${barColor}; border-radius:99px; transition:width 0.3s ease;"></div>
          </div>
        </div>`;
    });
    html += `</div>`;
  }

  html += `</div>`;
  return html;
}
// ==================== [HẾT JS 2A] ================================================================
// ==================== [JS 2B-1: LIVE CONSOLE PYTHON CHỐNG GIẬT & XÓA LOG] ====================
let pythonConsoleLines = [];
let renderedLogSignature = "";
let lastCardsSignature = "";

function escapeConsoleHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatConsoleLineHtml(rawLine) {
  const m = String(rawLine || "").match(/^(\[\d{2}:\d{2}:\d{2}\])\s*(.*)$/);
  const ts = m ? m[1] : "";
  const body = m ? m[2] : String(rawLine || "");
  const lower = body.toLowerCase();

  let cls = "console-info";
  if (lower.includes("lỗi") || lower.includes("error") || lower.includes("timeout") || body.includes("❌") || body.includes("⚠️")) {
    cls = "console-err";
  } else if (lower.includes("hoàn tất") || lower.includes("thành công") || lower.includes("done") || body.includes("✅") || body.includes("🚀") || body.includes("🏁")) {
    cls = "console-ok";
  } else if (lower.includes("đang") || lower.includes("chờ") || lower.includes("bận") || body.includes("⚡") || body.includes("🔄") || body.includes("⏳") || body.includes("⚙️")) {
    cls = "console-warn";
  }

  return `<div class="console-line">${ts ? `<span class="console-ts">${escapeConsoleHtml(ts)}</span> ` : ""}<span class="${cls}">${escapeConsoleHtml(body)}</span></div>`;
}

function renderLiveConsoleBox(forceFull = false) {
  const box = document.getElementById("logBox");
  if (!box) return;

  if (!pythonConsoleLines || pythonConsoleLines.length === 0) {
    if (renderedLogSignature !== "EMPTY" || forceFull) {
      box.innerHTML = `<div class="console-line"><span class="console-ts">[--:--:--]</span> <span class="console-info">⏳ Đang chờ tín hiệu Live Console từ Python trên máy công ty...</span></div>`;
      renderedLogSignature = "EMPTY";
    }
    return;
  }

  const newSig = `${pythonConsoleLines.length}|${pythonConsoleLines[0]}|${pythonConsoleLines[pythonConsoleLines.length - 1]}`;
  if (!forceFull && newSig === renderedLogSignature) {
    return; // Không có dòng mới -> Giữ nguyên DOM, tuyệt đối không gây giật
  }

  // Nếu chỉ thêm 1-10 dòng mới nối tiếp vào danh sách đang hiển thị -> Chèn trực tiếp lên đầu (0 reflow)
  if (!forceFull && renderedLogSignature && renderedLogSignature !== "EMPTY") {
    const prevParts = renderedLogSignature.split("|");
    const prevLast = prevParts.slice(2).join("|");
    const prevIdx = pythonConsoleLines.lastIndexOf(prevLast);
    if (prevIdx !== -1 && prevIdx < pythonConsoleLines.length - 1) {
      const newlyAdded = pythonConsoleLines.slice(prevIdx + 1);
      if (newlyAdded.length <= 10) {
        const frag = document.createDocumentFragment();
        for (let i = newlyAdded.length - 1; i >= 0; i--) {
          const temp = document.createElement("div");
          temp.innerHTML = formatConsoleLineHtml(newlyAdded[i]);
          if (temp.firstChild) frag.appendChild(temp.firstChild);
        }
        box.insertBefore(frag, box.firstChild);
        while (box.children.length > 100) {
          box.removeChild(box.lastChild);
        }
        renderedLogSignature = newSig;
        return;
      }
    }
  }

  const reversed = [...pythonConsoleLines].reverse();
  box.innerHTML = reversed.map(formatConsoleLineHtml).join("");
  renderedLogSignature = newSig;
}

function appendLog(msg, badge = "Web") {
  const timeStr = new Date().toLocaleTimeString("vi-VN");
  const cleanMsg = String(msg || "").replace(/<[^>]+>/g, "");
  pythonConsoleLines.push(`[${timeStr}] [${badge}] ${cleanMsg}`);
  if (pythonConsoleLines.length > 100) pythonConsoleLines.shift();
  renderLiveConsoleBox(false);
}

window.clearLogs = async function() {
  pythonConsoleLines = [];
  renderedLogSignature = "";
  renderLiveConsoleBox(true);
  try {
    await fetch(`${GAS_WEBAPP_URL}?action=clearPyLogs`, { redirect: "follow" });
  } catch (err) {}
};
// ==================== [HẾT JS 2B-1] ==========================================================
// ==================== [JS 2B-2: VẼ 7 THẺ BÁO CÁO & CẬP NHẬT DOM THÔNG MINH] ====================
function ensureDashboardShell() {
  const listEl = document.getElementById("reportList");
  if (!listEl) return null;
  let cardsSlot = document.getElementById("reportCardsSlot");
  if (!cardsSlot) {
    listEl.innerHTML = "";
    cardsSlot = document.createElement("div");
    cardsSlot.id = "reportCardsSlot";
    cardsSlot.style.display = "contents";
    listEl.appendChild(cardsSlot);

    const logCard = document.createElement("div");
    logCard.className = "inline-log-card";
    logCard.id = "sec-logs";
    logCard.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
        <h3 style="font-size:0.95rem; font-weight:800; color:#1e3a5f; display:flex; align-items:center; gap:6px;">
          🖥️ Nhật ký Python trực tiếp (Live Console)
        </h3>
        <div style="display:flex; align-items:center; gap:8px;">
          <span class="live-console-pill">● Live 2.5s</span>
          <button type="button" class="btn btn-glass btn-xs" onclick="clearLogs()">Xóa</button>
        </div>
      </div>
      <div class="live-console-box" id="logBox"></div>
    `;
    listEl.appendChild(logCard);
    renderLiveConsoleBox(true);
  }
  return cardsSlot;
}

function renderDashboard(forceCards = false) {
  updatePauseButtonUI();
  const cardsSlot = ensureDashboardShell();
  if (!cardsSlot) return;

  let pendingCount = 0;
  let runningCount = 0;
  let pausedCount = 0;
  let errorCount = 0;
  let customDateCount = 0;
  let activeWorkers = new Set();

  reports.forEach((rep, idx) => {
    const prevSt = prevStatusMap[rep.id];
    if (prevSt && prevSt !== rep.status) {
      if (rep.status === "ERROR") {
        handleReportErrorAutoRetry(rep, idx);
      } else if (rep.status === "OK") {
        delete autoRetryCounts[rep.id];
        if (pendingRetryTimers[rep.id]) {
          clearTimeout(pendingRetryTimers[rep.id]);
          delete pendingRetryTimers[rep.id];
        }
      }
    }
    prevStatusMap[rep.id] = rep.status;

    if (rep.status === "PENDING") pendingCount++;
    if (rep.status === "PAUSED") pausedCount++;
    if (rep.status === "ERROR") errorCount++;
    if (rep.status === "RUNNING") {
      runningCount++;
      if (rep.workerPc) activeWorkers.add(rep.workerPc);
    }
    customDateCount += (rep.customDates || []).length;
  });

  const currentCardsSig = JSON.stringify(reports.map(r => [
    r.id, r.status, r.lastSync, r.progressText, r.workerPc,
    (r.customDates || []).length, autoRetryCounts[r.id] || 0, fallbackRetryTargetTime
  ])) + `|${isSystemPaused}`;

  if (forceCards || currentCardsSig !== lastCardsSignature) {
    lastCardsSignature = currentCardsSig;
    const frag = document.createDocumentFragment();

    reports.forEach((rep, idx) => {
      const dCount = (rep.customDates || []).length;
      const retryAttempt = autoRetryCounts[rep.id] || 0;
      const retryBadge = retryAttempt > 0 ? `<span class="pc-pill" style="background:#fef3c7; color:#92400e;">Thử lại ${retryAttempt}/2</span>` : "";

      const pastelCls = `pastel-${idx % 7}`;
      let statusBadge = `<span class="tag-ok">● Đã đồng bộ</span>`;
      let cardClass = `rep-card ${pastelCls}`;

      if (rep.status === "PENDING") {
        statusBadge = `<span class="tag-wait">Đang chờ PC</span>`;
      } else if (rep.status === "PAUSED") {
        statusBadge = `<span class="tag-wait" style="color:#64748b;">Tạm dừng</span>`;
      } else if (rep.status === "RUNNING") {
        statusBadge = `<span class="tag-running">Đang tải...</span>`;
        cardClass = `rep-card ${pastelCls} is-running`;
      } else if (rep.status === "ERROR") {
        statusBadge = `<span class="tag-err">Sự cố</span>`;
        cardClass = `rep-card ${pastelCls} is-error`;
      }

      const pcBadge = rep.workerPc ? `<span class="pc-pill">${rep.workerPc}</span>` : "";

      let detailBanner = "";
      if (rep.status === "RUNNING") {
        detailBanner = renderStreamsHtml(rep.progressText);
      } else if (rep.status === "PENDING") {
        detailBanner = `
          <div class="progress-detail" style="color:#92400e;">
            <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
              <span>Đang xếp hàng chờ PC nhận...</span>
              <span style="font-weight:800;">0%</span>
            </div>
            <div style="width:100%; height:5px; background:rgba(245,158,11,0.2); border-radius:99px; overflow:hidden;">
              <div style="width:6%; height:100%; background:#f59e0b; border-radius:99px;"></div>
            </div>
          </div>`;
      } else if (rep.status === "PAUSED") {
        detailBanner = `<div class="progress-detail" style="color:#475569;">Đã tạm dừng. Bấm <b>Chạy lại hệ thống</b> ở trên để tiếp tục.</div>`;
      } else if (rep.status === "ERROR") {
        const retryNote = retryAttempt >= 2 && fallbackRetryTargetTime
          ? `<div style="margin-top:4px; font-size:0.71rem; color:#92400e;">⏰ Đã hẹn tự động tải lại & chạy Macro lúc <b>${fallbackRetryTargetTime}</b></div>`
          : "";
        detailBanner = `<div class="error-detail">${rep.progressText || "Lỗi tải dữ liệu!"} (Bấm vào thẻ để xem hướng dẫn)${retryNote}</div>`;
      } else if (rep.status === "OK" && rep.progressText && rep.progressText.includes("s")) {
        detailBanner = `<div class="time-pill-ok"><span>${rep.progressText}</span></div>`;
      }

      const dateHint = dCount > 0 ? `<span style="color:#0284c7; font-weight:700;">${dCount} khoảng ngày</span>` : `<span class="mode-badge">${rep.mode}</span>`;
      const isBusy = rep.status === "RUNNING" || rep.status === "PENDING";

      const actionBtnHtml = isBusy
        ? `<button type="button" class="btn-pill-dark" style="background:linear-gradient(135deg,#be123c,#e11d48);" onclick="event.stopPropagation(); stopSingleReport('${rep.id}')">Mở khóa</button>`
        : `<button type="button" class="btn-pill-dark" onclick="event.stopPropagation(); triggerSingleSync(${idx})">Sync ngay</button>`;

      const card = document.createElement("div");
      card.className = cardClass;
      card.onclick = () => showCardGuide(null, rep);
      card.innerHTML = `
        <div>
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
            <div class="rep-title" style="margin-top:0;">${rep.id}.xlsx</div>
            <span class="corner-ring-dot" title="Xem chi tiết"></span>
          </div>
          <div class="rep-desc">${REPORT_DESCRIPTIONS[rep.id] || "Báo cáo BI OneDrive"}</div>

          <div class="rep-stats" style="margin-top:12px;">
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              ${statusBadge}
              ${pcBadge}
              ${retryBadge}
            </div>
            <span>Lúc: <b>${formatSyncTime(rep.lastSync)}</b></span>
          </div>
          ${detailBanner ? `<div style="margin-top:8px;">${detailBanner}</div>` : ""}
        </div>

        <div class="rep-footer-bar">
          ${dateHint}
          ${actionBtnHtml}
        </div>
      `;
      frag.appendChild(card);
    });

    cardsSlot.innerHTML = "";
    cardsSlot.appendChild(frag);
  }

  renderLiveConsoleBox(false);
  updateDashboardKpis(pendingCount, runningCount, pausedCount, errorCount, customDateCount, activeWorkers);
}
// ==================== [HẾT JS 2B-2] ==========================================================


// ==================== [JS 2C: CẬP NHẬT KPI TỔNG, CẢNH BÁO HƯỚNG DẪN & LỊCH TỰ ĐỘNG] ====================
function updateDashboardKpis(pendingCount, runningCount, pausedCount, errorCount, customDateCount, activeWorkers) {
  const busyCount = pendingCount + runningCount + pausedCount;
  const readyCount = reports.length - busyCount - errorCount;
  const pct = reports.length > 0 ? Math.round((readyCount / reports.length) * 100) : 100;

  if (!wasBusyPreviously && busyCount > 0 && !isSystemPaused) {
    batchStartTimeMs = Date.now();
  }

  if (wasBusyPreviously && busyCount === 0 && !isSystemPaused) {
    const elapsedTotalTxt = batchStartTimeMs ? formatDurationMs(Date.now() - batchStartTimeMs) : "";
    lastBatchDurationText = elapsedTotalTxt;
    batchStartTimeMs = null;

    if (errorCount === 0) {
      const doneMsg = elapsedTotalTxt
        ? `Hoàn tất 100% toàn bộ đợt đồng bộ trong ${elapsedTotalTxt}!`
        : "Hoàn tất! Toàn bộ dữ liệu đã sẵn sàng trên OneDrive.";
      showCompletionToast(doneMsg);
      appendLog(`<b>HOÀN TẤT ĐỢT ĐỒNG BỘ:</b> Toàn bộ file đã cập nhật xong${elapsedTotalTxt ? ` • Tổng thời gian: <b>${elapsedTotalTxt}</b>` : ""}!`, "Hoàn tất 100%");
    } else {
      showCompletionToast(`Đợt chạy kết thúc (${elapsedTotalTxt}) nhưng có ${errorCount} file báo lỗi.`);
    }
  }
  wasBusyPreviously = busyCount > 0;

  const readyEl = document.getElementById("kpiReadyText");
  const barEl = document.getElementById("progressBar");
  const ringEl = document.getElementById("radialRing");
  const pctEl = document.getElementById("radialPct");
  if (readyEl) readyEl.textContent = `${readyCount} / ${reports.length}`;
  if (barEl) barEl.style.width = `${pct}%`;
  if (ringEl) ringEl.style.setProperty("--pct", pct);
  if (pctEl) pctEl.textContent = `${pct}%`;

  const pillEl = document.getElementById("progressStatusPill");
  if (pillEl) {
    if (isSystemPaused) {
      pillEl.textContent = "Hệ thống đang tạm dừng";
    } else if (busyCount > 0) {
      const liveBatchSec = batchStartTimeMs ? ` (${Math.round((Date.now() - batchStartTimeMs) / 1000)}s)` : "";
      pillEl.textContent = `Đang đồng bộ${liveBatchSec}...`;
    } else if (errorCount > 0) {
      pillEl.textContent = `Có ${errorCount} file lỗi`;
    } else {
      pillEl.textContent = lastBatchDurationText ? `Xong tất cả • ${lastBatchDurationText}` : "OneDrive đã hoàn tất";
    }
  }

  const custEl = document.getElementById("kpiCustomDates");
  const pendEl = document.getElementById("kpiPending");
  if (custEl) custEl.innerHTML = `${customDateCount} <small>lệnh</small>`;
  if (pendEl) pendEl.innerHTML = `${busyCount} <small>tác vụ</small>`;

  const sysEl = document.getElementById("kpiSystemState");
  if (sysEl) {
    if (isSystemPaused) {
      sysEl.textContent = "Đang tạm dừng";
    } else if (errorCount > 0) {
      sysEl.textContent = `Có ${errorCount} file lỗi`;
    } else if (runningCount > 0) {
      sysEl.textContent = `Đang tải (${[...activeWorkers].join(", ") || "PC"})`;
    } else if (pendingCount > 0) {
      sysEl.textContent = isPythonWorkerRunning ? "Đang gọi PC (2s)..." : "Chờ bật Python!";
    } else {
      sysEl.textContent = "Sẵn sàng nhận lệnh";
    }
  }

  updateSmartAlertBanner(pendingCount, runningCount, errorCount);
  renderMultiFilter();
  renderDateTags();
  renderScheduleUI();
}

function renderDateTags() {
  const tagsEl = document.getElementById("dateTags");
  if (!tagsEl) return;
  tagsEl.innerHTML = "";
  let total = 0;

  reports.forEach((rep, rIdx) => {
    if (!selectedIndices.has(rIdx)) return;
    (rep.customDates || []).forEach((dRange, dIdx) => {
      total++;
      const tag = document.createElement("div");
      tag.className = "tag";
      tag.innerHTML = `<span><b>${rep.id.split("_")[0]}:</b> ${dRange}</span> <button onclick="removeCustomDate(${rIdx}, ${dIdx})">×</button>`;
      tagsEl.appendChild(tag);
    });
  });

  if (total === 0) {
    tagsEl.innerHTML = `<span style="font-size:0.78rem; color:#64748b;">Chưa có khoảng ngày kéo bù cho nhóm báo cáo đang chọn.</span>`;
  }
}

function renderScheduleUI() {
  const chk = document.getElementById("scheduleEnabled");
  const txt = document.getElementById("scheduleToggleText");
  const tagsEl = document.getElementById("scheduleTags");
  if (!chk || !txt || !tagsEl) return;

  chk.checked = scheduleConfig.enabled;
  txt.textContent = scheduleConfig.enabled ? "Đang BẬT" : "Đang TẮT";

  tagsEl.innerHTML = "";
  const times = (scheduleConfig.times || []).sort();
  if (times.length === 0) {
    tagsEl.innerHTML = `<span style="font-size:0.78rem; color:#64748b;">Chưa cài đặt mốc giờ tự động nào.</span>`;
  } else {
    times.forEach((t, idx) => {
      const tag = document.createElement("div");
      tag.className = "tag";
      tag.innerHTML = `<span>${t}</span> <button onclick="removeScheduleTime(${idx})">×</button>`;
      tagsEl.appendChild(tag);
    });
  }

  const schState = document.getElementById("kpiScheduleState");
  const nextRun = document.getElementById("kpiNextRun");
  if (schState) schState.textContent = scheduleConfig.enabled ? `Bật (${times.length})` : "Đang tắt";
  if (nextRun) nextRun.textContent = times.length > 0 ? times.join(", ") : "Chưa đặt giờ";
}
// ==================== [HẾT JS 2C] ====================================================================
// ==================== [JS 3A: TRẠNG THÁI KẾT NỐI, BẢNG OUTPUT AT FG & MACRO BANNER] ====================
let prevMacroTask = "";

function setConnBadge(isOk, text) {
  const dot = document.getElementById("liveDot");
  const lbl = document.getElementById("connStatus");
  if (dot) dot.className = isOk ? "dot-live" : "dot-err";
  if (lbl) lbl.textContent = text;
}

function parseTableNum(str) {
  if (!str || str === "-" || str === "") return null;
  const cleaned = String(str).replace(/,/g, "").trim();
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

function getActualCellClass(planStr, actualStr) {
  const aNum = parseTableNum(actualStr);
  if (aNum === null) return "col-plan";
  const pNum = parseTableNum(planStr) || 0;
  if (pNum > 0 && aNum < pNum) return "act-low";
  return "act-ok";
}

function isEmptyRowData(r) {
  if (r.isTotal) return false;
  const hasAnyDayVal = (r.days || []).some(pair => {
    const p = parseTableNum(pair.plan);
    const a = parseTableNum(pair.actual);
    return (p !== null && p !== 0) || (a !== null && a !== 0);
  });
  if (hasAnyDayVal) return false;

  const extraCols = [r.planFixed, r.planUrgent, r.totalPlan, r.totalActual];
  const hasAnyTotalVal = extraCols.some(val => {
    const n = parseTableNum(val);
    return n !== null && n !== 0;
  });
  return !hasAnyTotalVal;
}

function renderOutputAtFgTable(fgData) {
  const box = document.getElementById("outputFgContainer");
  const badge = document.getElementById("outputFgTimeBadge");
  if (!box || !fgData || !Array.isArray(fgData.rows) || fgData.rows.length === 0) return;

  const activeRows = fgData.rows.filter(r => !isEmptyRowData(r));
  const hiddenCount = fgData.rows.length - activeRows.length;

  if (badge) {
    const hiddenNote = hiddenCount > 0 ? ` • Đã ẩn ${hiddenCount} dòng trống` : "";
    badge.textContent = `Cập nhật lúc: ${fgData.updatedAt || "Vừa xong"}${hiddenNote}`;
  }

  const daysHeader = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const dates = fgData.dates || [];

  let thead1 = `<tr><th rowspan="2" style="text-align:left; padding-left:12px;">Project</th>`;
  let thead2 = `<tr>`;
  daysHeader.forEach((dName, i) => {
    thead1 += `<th colspan="2">${dName}<br><small style="font-weight:400;opacity:0.85;">${dates[i] || ""}</small></th>`;
    thead2 += `<th class="sub-th">Plan</th><th class="sub-th">Actual</th>`;
  });
  thead1 += `<th colspan="4">TOTAL</th></tr>`;
  thead2 += `<th class="sub-th">Plan 90%</th><th class="sub-th">Plan 10%</th><th class="sub-th">Total Plan</th><th class="sub-th">Actual</th></tr>`;

  let tbody = "";
  activeRows.forEach(r => {
    const trClass = r.isTotal ? `class="row-total"` : "";
    let tds = `<td class="col-proj" style="padding-left:12px;">${r.project || ""}</td>`;
    (r.days || []).forEach(pair => {
      if (r.isTotal) {
        const aNum = parseTableNum(pair.actual);
        const pNum = parseTableNum(pair.plan) || 0;
        const totActCls = aNum === null ? "tot-plan-cell" : (pNum > 0 && aNum < pNum ? "tot-act-low" : "tot-act-ok");
        tds += `<td class="tot-plan-cell">${pair.plan || "-"}</td><td class="${totActCls}">${pair.actual || "-"}</td>`;
      } else {
        const actCls = getActualCellClass(pair.plan, pair.actual);
        tds += `<td class="col-plan">${pair.plan || "-"}</td><td class="${actCls}">${pair.actual || "-"}</td>`;
      }
    });

    if (r.isTotal) {
      const aTot = parseTableNum(r.totalActual);
      const pTot = parseTableNum(r.totalPlan) || 0;
      const grandActCls = aTot === null ? "tot-plan-cell" : (pTot > 0 && aTot < pTot ? "tot-act-low" : "tot-act-ok");
      tds += `<td class="tot-plan-cell">${r.planFixed || "-"}</td><td class="tot-plan-cell">${r.planUrgent || "-"}</td><td class="tot-plan-cell">${r.totalPlan || "-"}</td><td class="${grandActCls}">${r.totalActual || "-"}</td>`;
    } else {
      const totActCls = getActualCellClass(r.totalPlan, r.totalActual);
      tds += `<td class="col-plan">${r.planFixed || "-"}</td><td class="col-plan">${r.planUrgent || "-"}</td><td class="col-tot">${r.totalPlan || "-"}</td><td class="${totActCls}">${r.totalActual || "-"}</td>`;
    }
    tbody += `<tr ${trClass}>${tds}</tr>`;
  });

  box.innerHTML = `<table class="fg-table"><thead>${thead1}${thead2}</thead><tbody>${tbody}</tbody></table>`;
}

function updateMacroBannerUI(macroTask, macroStatus) {
  const banner = document.getElementById("macroLiveBanner");
  if (!banner) return;

  if (prevMacroTask && !macroTask) {
    const finalMsg = macroStatus || "Đã chạy xong Macro Excel!";
    if (finalMsg.includes("Lỗi") || finalMsg.includes("⚠️")) {
      showCompletionToast(finalMsg);
      appendLog(finalMsg, "Lỗi Macro");
    } else {
      showCompletionToast(`🎉 ${finalMsg}`);
      appendLog(`<b>${finalMsg}</b>`, "Macro OK");
    }
  }
  prevMacroTask = macroTask || "";

  if (!macroStatus) {
    banner.style.background = "#f1f5f9";
    banner.style.color = "#334155";
    banner.textContent = "⚪ Trạng thái Macro: Sẵn sàng";
    return;
  }

  if (macroStatus.includes("Lỗi") || macroStatus.includes("⚠️")) {
    banner.style.background = "#ffe4e6";
    banner.style.color = "#be123c";
    banner.textContent = macroStatus;
  } else if (macroTask) {
    banner.style.background = "#dbeafe";
    banner.style.color = "#1e40af";
    banner.textContent = macroStatus === "WAITING_SYNC" ? "⏳ Đang đợi tải xong 7 file rồi mới chạy Macro..." : macroStatus;
  } else {
    banner.style.background = "#d1fae5";
    banner.style.color = "#065f46";
    banner.textContent = macroStatus;
  }
}
// ==================== [HẾT JS 3A] ====================================================================
// ==================== [JS 3B-1: TRẠNG THÁI PYTHON WORKER & MENU TIỆN ÍCH] ====================
let isPythonWorkerRunning = false;
let isFetchingServer = false;
window.currentPythonHealth = "OFFLINE";

window.toggleHeaderToolsMenu = function(e) {
  if (e) e.stopPropagation();
  const menu = document.getElementById("headerToolsMenu");
  if (menu) menu.classList.toggle("open");
};

window.closeHeaderToolsMenu = function() {
  const menu = document.getElementById("headerToolsMenu");
  if (menu) menu.classList.remove("open");
};

document.addEventListener("click", (e) => {
  const menu = document.getElementById("headerToolsMenu");
  if (menu && menu.classList.contains("open") && !e.target.closest(".header-dropdown-wrap")) {
    menu.classList.remove("open");
  }
});

function updatePythonHealthUI(pyHealth) {
  const dot = document.getElementById("pyHealthDot");
  const txt = document.getElementById("pyHealthText");
  const chip = document.getElementById("pyHealthChip");
  const toggleBtn = document.getElementById("pyToggleBtn");
  if (!dot || !txt || !pyHealth) return;

  window.currentPythonHealth = pyHealth.health || "OFFLINE";
  const pc = pyHealth.pcName ? ` (${pyHealth.pcName})` : "";

  if (pyHealth.health === "ONLINE") {
    isPythonWorkerRunning = true;
    dot.className = "dot-live";
    dot.style.background = "#ffffff";
    txt.textContent = `RUN • Python${pc} (${pyHealth.ageSec}s)`;
    if (chip) {
      chip.style.background = "linear-gradient(135deg, #059669, #10b981)";
      chip.style.borderColor = "#34d399";
      chip.style.color = "#ffffff";
    }
    if (toggleBtn) {
      toggleBtn.style.color = "#e11d48";
      toggleBtn.innerHTML = "⏹ Stop Python (Tắt Worker)";
    }
  } else if (pyHealth.health === "STOPPED") {
    isPythonWorkerRunning = false;
    dot.className = "dot-err";
    dot.style.background = "#ffffff";
    txt.textContent = `STOP • Đã tắt Worker${pc}`;
    if (chip) {
      chip.style.background = "linear-gradient(135deg, #be123c, #e11d48)";
      chip.style.borderColor = "#fda4af";
      chip.style.color = "#ffffff";
    }
    if (toggleBtn) {
      toggleBtn.style.color = "#059669";
      toggleBtn.innerHTML = "▶️ Start Python";
    }
  } else if (pyHealth.health === "WARNING") {
    isPythonWorkerRunning = false;
    dot.className = "dot-err";
    dot.style.background = "#ffffff";
    txt.textContent = `CHỜ • Mất nhịp${pc} (${pyHealth.ageSec}s)`;
    if (chip) {
      chip.style.background = "linear-gradient(135deg, #d97706, #f59e0b)";
      chip.style.borderColor = "#fbbf24";
      chip.style.color = "#ffffff";
    }
    if (toggleBtn) {
      toggleBtn.style.color = "#059669";
      toggleBtn.innerHTML = "▶️ Start Python";
    }
  } else {
    isPythonWorkerRunning = false;
    dot.className = "dot-err";
    dot.style.background = "#ffffff";
    txt.textContent = `STOP • Python Offline${pc}`;
    if (chip) {
      chip.style.background = "linear-gradient(135deg, #be123c, #e11d48)";
      chip.style.borderColor = "#fda4af";
      chip.style.color = "#ffffff";
    }
    if (toggleBtn) {
      toggleBtn.style.color = "#059669";
      toggleBtn.innerHTML = "▶️ Start Python";
    }
  }
}

window.togglePythonWorker = function() {
  const nextCmd = isPythonWorkerRunning ? "STOP" : "START";
  sendPythonControlCmd(nextCmd);
};

window.sendPythonControlCmd = async function(cmdType) {
  try {
    const res = await fetch(GAS_WEBAPP_URL, {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "sendPythonCmd", cmd: cmdType })
    });
    const data = await res.json();
    if (data.status === "success") {
      showCompletionToast(`📡 Đã gửi lệnh ${cmdType} Python tới máy công ty!`);
      appendLog(`📡 Đã gửi lệnh điều khiển từ xa: ${cmdType} Python (Watchdog phản hồi trong ~8s).`, "Điều khiển PC");
      setTimeout(() => loadFromServer(true), 1500);
    }
  } catch (err) {
    appendLog("Lỗi gửi lệnh điều khiển Python: " + err.message, "Lỗi");
  }
};
// ==================== [HẾT JS 3B-1] ==========================================================
// ==================== [JS 3B-2: ĐỒNG BỘ APPS SCRIPT & ĐIỀU KHIỂN HÀNG ĐỢI] ====================
async function loadFromServer(silent = false) {
  updateClock();
  if (isFetchingServer && silent) return;
  isFetchingServer = true;
  try {
    const res = await fetch(`${GAS_WEBAPP_URL}?action=getQueue`, { redirect: "follow" });
    const data = await res.json();
    if (data.status === "success") {
      requestAnimationFrame(() => {
        isSystemPaused = Boolean(data.paused);
        reports = data.reports;
        if (data.schedule) scheduleConfig = data.schedule;
        if (data.outputAtFg) renderOutputAtFgTable(data.outputAtFg);
        if (data.pythonHealth) updatePythonHealthUI(data.pythonHealth);
        if (Array.isArray(data.pyLogs)) {
          pythonConsoleLines = data.pyLogs;
        }
        updateMacroBannerUI(data.macroTask, data.macroStatus);
        setConnBadge(true, "Đã kết nối GAS");
        renderDashboard(false);
      });
    }
  } catch (err) {
    setConnBadge(false, "Lỗi kết nối GAS");
    if (!silent) {
      renderDashboard(false);
      appendLog("Không kết nối được GAS: " + err.message, "Lỗi");
    }
  } finally {
    isFetchingServer = false;
  }
}

async function syncStateToServer(logMsg, badgeLabel = "Đã gửi lệnh", chainMacroName = "") {
  setConnBadge(true, "Đang gửi lệnh...");
  try {
    const payload = { action: "saveFromWeb", reports: reports, schedule: scheduleConfig };
    if (chainMacroName) payload.chainMacro = chainMacroName;

    const res = await fetch(GAS_WEBAPP_URL, {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.status === "success") {
      isSystemPaused = false;
      reports = data.reports;
      if (data.schedule) scheduleConfig = data.schedule;
      setConnBadge(true, "Đã kết nối GAS");
      renderDashboard(true);
      if (logMsg) appendLog(logMsg, badgeLabel);

      const hasPending = reports.some(r => r.status === "PENDING");
      if (hasPending && !isPythonWorkerRunning) {
        showPythonNotRunningGuide(window.currentPythonHealth === "OFFLINE");
      }
    }
  } catch (err) {
    setConnBadge(false, "Lỗi gửi lệnh");
    appendLog("Lỗi gửi lệnh lên GAS: " + err.message, "Lỗi");
  }
}

window.toggleSystemPause = async function() {
  clearAllAutoRetryTimers();
  const nextPausedState = !isSystemPaused;
  setConnBadge(true, nextPausedState ? "Đang tạm dừng..." : "Đang kích hoạt chạy lại...");
  try {
    const res = await fetch(GAS_WEBAPP_URL, {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "togglePause", paused: nextPausedState })
    });
    const data = await res.json();
    if (data.status === "success") {
      isSystemPaused = Boolean(data.paused);
      reports = data.reports;
      renderDashboard(true);
      if (isSystemPaused) {
        appendLog("Đã TẠM DỪNG hệ thống. Bấm nút Chạy lại hệ thống bất cứ lúc nào để tiếp tục.", "Tạm dừng");
      } else {
        appendLog("Đã TIẾP TỤC CHẠY LẠI các tác vụ đang chờ!", "Chạy lại");
        if (!isPythonWorkerRunning) {
          showPythonNotRunningGuide(window.currentPythonHealth === "OFFLINE");
        }
      }
    }
  } catch (err) {
    appendLog("Lỗi chuyển trạng thái Tạm dừng/Chạy lại: " + err.message, "Lỗi");
  }
};

window.resetAllErrorsAndQueue = async function() {
  clearAllAutoRetryTimers();
  setConnBadge(true, "Đang làm mới trạng thái lệnh...");
  try {
    const res = await fetch(GAS_WEBAPP_URL, {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "resetAll" })
    });
    const data = await res.json();
    if (data.status === "success") {
      isSystemPaused = false;
      reports = data.reports;
      if (data.schedule) scheduleConfig = data.schedule;
      prevMacroTask = "";
      batchStartTimeMs = null;
      lastBatchDurationText = "";
      updateMacroBannerUI("", "");
      setConnBadge(true, "Đã kết nối GAS");
      renderDashboard(true);
      showCompletionToast("🧹 Đã xóa sạch trạng thái lệnh đang chạy & giữ nguyên lịch cài đặt!");
      appendLog("Đã RESET SẠCH toàn bộ trạng thái lệnh đang chạy, hủy hàng đợi ngày kéo bù (giữ nguyên lịch tự động).", "Reset sạch");
    }
  } catch (err) {
    setConnBadge(false, "Lỗi Reset");
    appendLog("Lỗi khi Reset hệ thống: " + err.message, "Lỗi");
  }
};

window.stopSingleReport = async function(reportId) {
  try {
    const res = await fetch(GAS_WEBAPP_URL, {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "cancelAll", targetId: reportId })
    });
    const data = await res.json();
    if (data.status === "success") {
      reports = data.reports;
      renderDashboard(true);
      appendLog(`Đã mở khóa thẻ ${reportId}.xlsx.`, "Mở khóa");
    }
  } catch (err) {
    appendLog("Lỗi mở khóa thẻ: " + err.message, "Lỗi");
  }
};
// ==================== [HẾT JS 3B-2] ==========================================================


// ==================== [JS 4A: QUẢN LÝ KHOẢNG NGÀY KÉO BÙ & LỊCH HẸN GIỜ] ====================
window.addCustomDate = function() {
  if (selectedIndices.size === 0) { alert("Vui lòng tích chọn ít nhất 1 báo cáo!"); return; }
  const dFrom = formatVNDate(document.getElementById("dateFrom").value);
  const dTo = formatVNDate(document.getElementById("dateTo").value) || dFrom;
  if (!dFrom) { alert("Vui lòng chọn ít nhất ô 'Từ ngày'!"); return; }

  const rangeStr = dFrom === dTo ? dFrom : `${dFrom} -> ${dTo}`;
  const targetNames = [];

  selectedIndices.forEach(idx => {
    const rep = reports[idx];
    if (rep.mode === "WEEKLY" || rep.mode === "DAILY") rep.customDates.push(rangeStr);
    else rep.customDates = [];
    rep.status = "PENDING";
    rep.lastSync = "Chờ PC xử lý";
    targetNames.push(rep.id.split("_")[0]);
  });

  renderDashboard();
  syncStateToServer(`Gửi lệnh chạy cho ${selectedIndices.size} báo cáo (${targetNames.join(", ")}).`);
};

window.removeCustomDate = function(repIdx, dateIdx) {
  const removed = reports[repIdx].customDates.splice(dateIdx, 1);
  renderDashboard();
  syncStateToServer(`Đã xóa khoảng ngày [${removed[0]}] khỏi hàng đợi.`, "Xóa ngày");
};

window.clearAllCustomDates = function() {
  reports.forEach(r => { r.customDates = []; });
  renderDashboard();
  syncStateToServer("Đã xóa toàn bộ khoảng ngày kéo bù.", "Dọn dẹp");
};

window.addScheduleTime = function() {
  const t = document.getElementById("newScheduleTime").value;
  if (!t) return;
  if (!scheduleConfig.times.includes(t)) {
    scheduleConfig.times.push(t);
    scheduleConfig.times.sort();
    renderScheduleUI();
    syncStateToServer(`Đã thêm khung giờ tự động <b>${t}</b>.`, "Lịch tự động");
  }
};

window.removeScheduleTime = function(idx) {
  const removed = scheduleConfig.times.splice(idx, 1);
  renderScheduleUI();
  syncStateToServer(`Đã xóa khung giờ <b>${removed[0]}</b>.`, "Lịch tự động");
};

window.saveScheduleToServer = function() {
  scheduleConfig.enabled = document.getElementById("scheduleEnabled").checked;
  renderScheduleUI();
  syncStateToServer(`Đã ${scheduleConfig.enabled ? "BẬT" : "TẮT"} lịch đồng bộ tự động.`, "Lịch tự động");
};
// ==================== [HẾT JS 4A] ====================================================================

// ==================== [JS 4B: KÍCH HOẠT SYNC, MACRO EXCEL & VÒNG LẶP KHỞI CHẠY] ====================
window.triggerSingleSync = function(idx) {
  if (reports[idx].mode !== "WEEKLY" && reports[idx].mode !== "DAILY") reports[idx].customDates = [];
  reports[idx].status = "PENDING";
  reports[idx].lastSync = "Đang chờ PC...";
  renderDashboard(true);
  syncStateToServer(`Kích hoạt Sync ngay cho ${reports[idx].id}.xlsx.`);
};

window.triggerSyncAll = function() {
  reports.forEach(r => {
    if (r.mode !== "WEEKLY" && r.mode !== "DAILY") r.customDates = [];
    r.status = "PENDING";
    r.lastSync = "Đang chờ PC...";
  });
  renderDashboard(true);
  syncStateToServer("Kích hoạt Full Sync toàn bộ 7 file Excel!");
};

window.quickSetToday = function() {
  const todayISO = new Date().toISOString().split("T")[0];
  document.getElementById("dateFrom").value = todayISO;
  document.getElementById("dateTo").value = todayISO;
  selectedIndices = new Set([0]);
  addCustomDate();
};

window.quickSetThisWeek = function() {
  const now = new Date();
  const day = now.getDay() || 7;
  const mon = new Date(now);
  mon.setDate(now.getDate() - day + 1);
  const nextMon = new Date(mon);
  nextMon.setDate(mon.getDate() + 7);

  const fmtLocalISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  document.getElementById("dateFrom").value = fmtLocalISO(mon);
  document.getElementById("dateTo").value = fmtLocalISO(nextMon);
  selectedIndices = new Set([0, 3]);
  addCustomDate();
};

window.quickSyncSnapshots = function() {
  reports.forEach(r => {
    if (r.mode === "SNAPSHOT") { r.customDates = []; r.status = "PENDING"; r.lastSync = "Đang chờ PC..."; }
  });
  renderDashboard(true);
  syncStateToServer("Đặt lệnh làm mới nhóm báo cáo tức thời (OpenWorkOrders, WiP, StockOnHand).");
};

window.triggerExcelMacro = async function(macroKey) {
  updateMacroBannerUI(macroKey, `🔄 Đã đặt lệnh ${macroKey}, chờ PC thực thi...`);
  try {
    const res = await fetch(GAS_WEBAPP_URL, {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "triggerMacro", macroName: macroKey })
    });
    const data = await res.json();
    if (data.status === "success") {
      appendLog(`Đã gửi lệnh chạy Macro ${macroKey} trên file Daily_Report_ver 8.51.xlsm!`, "Macro Excel");
      if (!isPythonWorkerRunning) {
        showPythonNotRunningGuide(window.currentPythonHealth === "OFFLINE");
      }
    }
  } catch (err) {
    appendLog("Lỗi gửi lệnh Macro: " + err.message, "Lỗi");
  }
};

window.triggerFullSyncAndMacros = async function() {
  reports.forEach(r => {
    if (r.mode !== "WEEKLY" && r.mode !== "DAILY") r.customDates = [];
    r.status = "PENDING";
    r.lastSync = "Đang chờ PC...";
  });
  renderDashboard(true);
  updateMacroBannerUI("BOTH", "⏳ Đang đợi tải xong 7 file rồi mới chạy Macro...");
  syncStateToServer("Đã kích hoạt chu trình khép kín: Tải 7 file -> GET_WIP -> GET_DATA!", "Tự động hóa", "BOTH");
};

const todayISO = new Date().toISOString().split("T")[0];
const dFromEl = document.getElementById("dateFrom");
const dToEl = document.getElementById("dateTo");
if (dFromEl) dFromEl.value = todayISO;
if (dToEl) dToEl.value = todayISO;

renderDashboard(true);
loadFromServer();

// Tạm dừng gọi ngầm khi ẩn tab trên điện thoại để tiết kiệm pin & dữ liệu, tự tải lại ngay khi mở lại tab
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) loadFromServer(true);
});

setInterval(() => {
  if (!document.hidden) loadFromServer(true);
}, 2500);
// ==================== [HẾT JS 4B] ====================================================================
