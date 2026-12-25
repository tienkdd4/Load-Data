// ==================== [JS 1: CẤU HÌNH, DỮ LIỆU MẶC ĐỊNH, DROPDOWN & MODAL] ====================
const GAS_WEBAPP_URL = "https://script.google.com/macros/s/AKfycbzhXdaMDq9c6gRk9UMrRD1rGOritmcxMrKQs77kWhODmP3OjLnCvJkI1ipIywYUBScg/exec";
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
           <ul style="margin-top:8px; padding-left:18px;">
             <li><b>WEEKLY (2 file):</b> Lấy dữ liệu tuần hiện tại (Thứ 2 → Thứ 2) hoặc khoảng ngày bạn chỉ định.</li>
             <li><b>YEARLY (2 file):</b> Luôn lấy trọn dữ liệu cả năm hiện tại (01/01 → 31/12).</li>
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
           <p style="margin-top:8px;">Script Python chạy ngầm trên máy công ty sẽ kiểm tra hàng đợi mỗi <b>2 giây</b>.</p>`
  },
  schedule: {
    title: "⏰ Lịch chạy tự động theo giờ cài đặt",
    html: `<p>Khi công tắc ở trạng thái <b>BẬT</b>, máy tính công ty sẽ tự động chạy <b>Full Sync toàn bộ 7 file</b> đúng vào các khung giờ bạn đã thêm.</p>`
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

window.showCardGuide = function(type, repObj) {
  const modal = document.getElementById("infoModal");
  const title = document.getElementById("modalTitle");
  const body = document.getElementById("modalBody");
  if (!modal || !title || !body) return;

  if (repObj) {
    title.textContent = `📄 ${repObj.id}.xlsx`;
    body.innerHTML = `
      <p><b>Mô tả:</b> ${REPORT_DESCRIPTIONS[repObj.id] || ""}</p>
      <p style="margin-top:8px;"><b>Chế độ lấy ngày:</b> ${repObj.mode}</p>
      <p style="margin-top:8px;"><b>Trạng thái hiện tại:</b> ${repObj.status} ${repObj.workerPc ? `(PC: ${repObj.workerPc})` : ""}</p>
      <p style="margin-top:8px;"><b>Chi tiết:</b> ${repObj.progressText || "Sẵn sàng đồng bộ"}</p>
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
// ==================== [HẾT JS 1] =========================================================================

// ==================== [JS 2A: BIẾN TRẠNG THÁI, ĐỒNG HỒ TỔNG & THANH TIẾN TRÌNH LUỒNG] ====================
let prevStatusMap = {};
let wasBusyPreviously = false;
let isSystemPaused = false;
let batchStartTimeMs = null;
let lastBatchDurationText = "";

function formatDurationMs(ms) {
  const totalSec = Math.max(0.1, ms / 1000);
  if (totalSec < 60) return `${totalSec.toFixed(1)}s`;
  const mins = Math.floor(totalSec / 60);
  const secs = Math.round(totalSec % 60);
  return `${mins}p ${secs}s (${totalSec.toFixed(1)}s)`;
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
// ==================== [JS 2B: NHẬT KÝ THỰC THI & VẼ 7 THẺ BÁO CÁO] ====================
let logEntriesHistory = [];

function appendLog(msg, badge = "Hệ thống") {
  const timeStr = new Date().toLocaleTimeString("vi-VN");
  logEntriesHistory.unshift({ timeStr, msg, badge });
  if (logEntriesHistory.length > 50) logEntriesHistory.pop();
  const box = document.getElementById("logBox");
  if (box) {
    const item = document.createElement("div");
    item.className = "log-item";
    item.innerHTML = `<span><b>[${timeStr}]</b> ${msg}</span> <span class="log-badge">${badge}</span>`;
    box.prepend(item);
  }
}

window.clearLogs = function() {
  logEntriesHistory = [];
  const box = document.getElementById("logBox");
  if (box) box.innerHTML = "";
  appendLog("Đã dọn sạch nhật ký hiển thị.", "Dọn dẹp");
};

function renderDashboard() {
  updatePauseButtonUI();
  const listEl = document.getElementById("reportList");
  if (!listEl) return;
  listEl.innerHTML = "";

  let pendingCount = 0;
  let runningCount = 0;
  let pausedCount = 0;
  let errorCount = 0;
  let customDateCount = 0;
  let activeWorkers = new Set();

  reports.forEach((rep, idx) => {
    const prevSt = prevStatusMap[rep.id];
    if (prevSt && prevSt !== rep.status) {
      if (rep.status === "RUNNING") {
        appendLog(`Máy <b>${rep.workerPc || "PC"}</b> đang tải <b>${rep.id}.xlsx</b>...`, "Đang chạy");
      } else if (rep.status === "OK") {
        appendLog(`Hoàn tất <b>${rep.id}.xlsx</b> (${rep.progressText || "Xong"})!`, "Hoàn tất");
      } else if (rep.status === "ERROR") {
        appendLog(`Sự cố ở file <b>${rep.id}.xlsx</b>: ${rep.progressText || "Lỗi tải dữ liệu"}`, "Sự cố");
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
    const dCount = (rep.customDates || []).length;
    customDateCount += dCount;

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
      detailBanner = `<div class="error-detail">${rep.progressText || "Lỗi tải dữ liệu!"}</div>`;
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
    listEl.appendChild(card);
  });

  const logCard = document.createElement("div");
  logCard.className = "inline-log-card";
  logCard.id = "sec-logs";
  logCard.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
      <h3 style="font-size:0.95rem; font-weight:800; color:#1e3a5f;">Nhật ký thực thi &amp; Xác nhận từ Excel</h3>
      <button type="button" class="btn btn-glass btn-xs" onclick="clearLogs()">Xóa nhật ký</button>
    </div>
    <div class="log-box" id="logBox"></div>
  `;
  listEl.appendChild(logCard);

  const boxEl = document.getElementById("logBox");
  if (boxEl) {
    logEntriesHistory.forEach(entry => {
      const item = document.createElement("div");
      item.className = "log-item";
      item.innerHTML = `<span><b>[${entry.timeStr}]</b> ${entry.msg}</span> <span class="log-badge">${entry.badge}</span>`;
      boxEl.appendChild(item);
    });
  }

  updateDashboardKpis(pendingCount, runningCount, pausedCount, errorCount, customDateCount, activeWorkers);
}
// ==================== [HẾT JS 2B] ====================================================================
// ==================== [JS 2C: CẬP NHẬT KPI TỔNG, THẺ NGÀY & LỊCH TỰ ĐỘNG] ====================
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
      sysEl.textContent = "Đang gọi PC (2s)...";
    } else {
      sysEl.textContent = "Sẵn sàng nhận lệnh";
    }
  }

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
// ==================== [JS 3B: GIAO TIẾP API GOOGLE APPS SCRIPT & ĐIỀU KHIỂN TRẠNG THÁI] ====================
async function loadFromServer(silent = false) {
  updateClock();
  try {
    const res = await fetch(`${GAS_WEBAPP_URL}?action=getQueue`, { redirect: "follow" });
    const data = await res.json();
    if (data.status === "success") {
      isSystemPaused = Boolean(data.paused);
      reports = data.reports;
      if (data.schedule) scheduleConfig = data.schedule;
      if (data.outputAtFg) renderOutputAtFgTable(data.outputAtFg);
      updateMacroBannerUI(data.macroTask, data.macroStatus);
      setConnBadge(true, "Đã kết nối GAS");
      renderDashboard();
      if (!silent) appendLog("Đã tải trạng thái mới nhất từ Google Apps Script.", "Đồng bộ");
    }
  } catch (err) {
    setConnBadge(false, "Lỗi kết nối GAS");
    renderDashboard();
    if (!silent) appendLog("Không kết nối được GAS: " + err.message, "Lỗi");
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
      renderDashboard();
      if (logMsg) appendLog(logMsg, badgeLabel);
    }
  } catch (err) {
    setConnBadge(false, "Lỗi gửi lệnh");
    appendLog("Lỗi gửi lệnh lên GAS: " + err.message, "Lỗi");
  }
}

window.toggleSystemPause = async function() {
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
      renderDashboard();
      if (isSystemPaused) {
        appendLog("Đã <b>TẠM DỪNG</b> hệ thống. Bấm nút <b>Chạy lại hệ thống</b> bất cứ lúc nào để tiếp tục.", "Tạm dừng");
      } else {
        appendLog("Đã <b>TIẾP TỤC CHẠY LẠI</b> các tác vụ đang chờ!", "Chạy lại");
      }
    }
  } catch (err) {
    appendLog("Lỗi chuyển trạng thái Tạm dừng/Chạy lại: " + err.message, "Lỗi");
  }
};

window.resetAllErrorsAndQueue = async function() {
  setConnBadge(true, "Đang dọn sạch lỗi & reset...");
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
      prevMacroTask = "";
      batchStartTimeMs = null;
      lastBatchDurationText = "";
      updateMacroBannerUI("", "");
      setConnBadge(true, "Đã kết nối GAS");
      renderDashboard();
      showCompletionToast("Đã xóa sạch lỗi & đưa toàn bộ hệ thống về trạng thái sẵn sàng!");
      appendLog("Đã <b>RESET SẠCH</b> toàn bộ lỗi, hủy các lệnh đang treo và xóa hàng đợi ngày kéo bù.", "Reset sạch");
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
      renderDashboard();
      appendLog(`Đã mở khóa thẻ <b>${reportId}.xlsx</b>.`, "Mở khóa");
    }
  } catch (err) {
    appendLog("Lỗi mở khóa thẻ: " + err.message, "Lỗi");
  }
};
// ==================== [HẾT JS 3B] ====================================================================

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
  renderDashboard();
  syncStateToServer(`Kích hoạt Sync ngay cho <b>${reports[idx].id}.xlsx</b>.`);
};

window.triggerSyncAll = function() {
  reports.forEach(r => {
    if (r.mode !== "WEEKLY" && r.mode !== "DAILY") r.customDates = [];
    r.status = "PENDING";
    r.lastSync = "Đang chờ PC...";
  });
  renderDashboard();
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
  renderDashboard();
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
      appendLog(`Đã gửi lệnh chạy Macro <b>${macroKey}</b> trên file Daily_Report_ver 8.51.xlsm!`, "Macro Excel");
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
  renderDashboard();
  updateMacroBannerUI("BOTH", "⏳ Đang đợi tải xong 7 file rồi mới chạy Macro...");
  syncStateToServer("Đã kích hoạt chu trình khép kín: <b>Tải 7 file → GET_WIP → GET_DATA</b>!", "Tự động hóa", "BOTH");
};

const todayISO = new Date().toISOString().split("T")[0];
const dFromEl = document.getElementById("dateFrom");
const dToEl = document.getElementById("dateTo");
if (dFromEl) dFromEl.value = todayISO;
if (dToEl) dToEl.value = todayISO;

renderDashboard();
loadFromServer();
setInterval(() => loadFromServer(true), 3000);
// ==================== [HẾT JS 4B] ====================================================================
