// ==================== [JS 1: URL GAS, GIẢI THÍCH THẺ, TOAST & BỘ LỌC] ====================
const DEFAULT_GAS_URL ="https://script.google.com/macros/s/AKfycbwce46l9Emt28yfwzew7kj29goh5jkTwml-pZYPZbnlYvRoJGSk8sGFs-m7CMsQvS8/exec";
let GAS_WEBAPP_URL = localStorage.getItem("saved_gas_webapp_url") || DEFAULT_GAS_URL;

const REPORT_DESCRIPTIONS = {
  "DailyReport_ProductionNumbers_RT": "Sản lượng & phế phẩm theo tuần (Thứ 2 -> Thứ 2)",
  "TC_01_ProductionReporting_Live": "Nhập kho thành phẩm Live (Đầu năm -> Hôm nay)",
  "TC_01_ProductionReporting": "Lịch sử nhập kho chuẩn FG / Menge (Đầu năm -> Hôm nay)",
  "8-000_Customer_Deliveries": "Giao hàng khách hàng (Thứ 2 -> Thứ 2)",
  "OpenWorkOrders_8000": "Lệnh sản xuất đang mở (WO-8000)",
  "WiP_Workcycles": "Bán thành phẩm trên chuyền (WIP)",
  "StockOnHand_8000": "Tồn kho thực tế tại kho 8000"
};


// Nội dung giải thích chi tiết khi click vào 5 thẻ KPI hoặc 7 thẻ báo cáo
const CARD_GUIDES = {
  total: {
    title: "📊 Tổng báo cáo quản lý (7 files)",
    html: `<p>Hệ thống tự động kéo và ghi đè nguyên bản <b>7 file Excel</b> vào thư mục OneDrive: <code>...\\Morning report\\load data</code>.</p>
           <ul>
             <li><b>WEEKLY (2 file):</b> Lấy dữ liệu tuần hiện tại (Thứ 2 → Chủ Nhật) hoặc khoảng ngày bạn chỉ định.</li>
             <li><b>YEARLY (2 file):</b> Luôn lấy trọn dữ liệu cả năm hiện tại (01/01 → 31/12).</li>
             <li><b>SNAPSHOT (3 file):</b> Chụp dữ liệu tồn kho/lệnh mở tức thời tại thời điểm chạy.</li>
           </ul>`
  },
  dates: {
    title: "📅 Khoảng ngày đang chờ (Kéo bù dữ liệu)",
    html: `<p>Hiển thị số lượng khoảng ngày tùy chỉnh bạn vừa thêm cho nhóm báo cáo <b>WEEKLY</b>.</p>
           <p>Ngay sau khi máy tính công ty tải thành công file đó, khoảng ngày này sẽ <b>tự động được xóa khỏi hàng đợi</b> để lần chạy tiếp theo quay về mặc định tuần hiện tại.</p>`
  },
  queue: {
    title: "⏳ Hàng đợi chờ Python thực thi",
    html: `<p>Cho biết số lượng báo cáo đang ở trạng thái <b>Chờ PC nhận (PENDING)</b> hoặc <b>Đang tải (RUNNING)</b>.</p>
           <p>Script Python chạy ngầm trên máy công ty sẽ kiểm tra hàng đợi mỗi <b>3 giây</b> và tự động khóa quyền xử lý để tránh 2 máy chạy trùng nhau.</p>`
  },
  schedule: {
    title: "⏰ Lịch chạy tự động theo giờ cài đặt",
    html: `<p>Khi công tắc ở trạng thái <b>BẬT</b>, máy tính công ty sẽ tự động chạy <b>Full Sync toàn bộ 7 file</b> đúng vào các khung giờ bạn đã thêm (ví dụ: 07:30 sáng trước giờ họp Morning Report).</p>
           <p>Mỗi khung giờ chỉ kích hoạt đúng 1 lần trong ngày.</p>`
  },
  progress: {
    title: "🎯 Tiến độ đồng bộ OneDrive",
    html: `<p>Thể hiện tỷ lệ phần trăm số lượng file đã hoàn tất đồng bộ thành công lên OneDrive.</p>
           <p>Khi đạt <b>100% (7/7)</b>, toàn bộ dữ liệu nguồn cho file báo cáo sáng đã sẵn sàng để bạn bấm <i>Refresh All</i> trong Excel.</p>`
  }
};

const FALLBACK_REPORTS = [
  { id: "DailyReport_ProductionNumbers_RT", mode: "WEEKLY", lastSync: "Chưa kết nối", status: "OK", customDates: [], workerPc: "", progressText: "" },
  { id: "TC_01_ProductionReporting_Live", mode: "YEARLY", lastSync: "Chưa kết nối", status: "OK", customDates: [], workerPc: "", progressText: "" },
  { id: "TC_01_ProductionReporting", mode: "YEARLY", lastSync: "Chưa kết nối", status: "OK", customDates: [], workerPc: "", progressText: "" },
  { id: "8-000_Customer_Deliveries", mode: "WEEKLY", lastSync: "Chưa kết nối", status: "OK", customDates: [], workerPc: "", progressText: "" },
  { id: "OpenWorkOrders_8000", mode: "SNAPSHOT", lastSync: "Chưa kết nối", status: "OK", customDates: [], workerPc: "", progressText: "" },
  { id: "WiP_Workcycles", mode: "SNAPSHOT", lastSync: "Chưa kết nối", status: "OK", customDates: [], workerPc: "", progressText: "" },
  { id: "StockOnHand_8000", mode: "SNAPSHOT", lastSync: "Chưa kết nối", status: "OK", customDates: [], workerPc: "", progressText: "" }
];

let reports = [...FALLBACK_REPORTS];
let selectedIndices = new Set([0, 1, 2, 3, 4, 5, 6]);
let scheduleConfig = { enabled: true, times: ["07:30", "13:30"] };

// Mở cửa sổ giải thích khi click vào thẻ KPI hoặc thẻ báo cáo
function showCardGuide(key, reportObj = null) {
  const modal = document.getElementById("infoModal");
  const titleEl = document.getElementById("modalTitle");
  const bodyEl = document.getElementById("modalBody");

  if (reportObj) {
    titleEl.textContent = `📄 ${reportObj.id}.xlsx`;
    bodyEl.innerHTML = `
      <p><b>Mô tả dữ liệu:</b> ${REPORT_DESCRIPTIONS[reportObj.id] || "Báo cáo BI"}</p>
      <p><b>Chế độ lấy ngày:</b> <span class="badge-blue">${reportObj.mode}</span></p>
      <p><b>Máy thực hiện gần nhất:</b> ${reportObj.workerPc || "Chưa ghi nhận"}</p>
      <p><b>Trạng thái chi tiết:</b> ${reportObj.progressText || "Đã đồng bộ nguyên bản vào thư mục OneDrive."}</p>
      <p style="font-size:0.8rem; color:#64748b; margin-top:10px;">💡 <i>Mẹo: Nếu báo lỗi khóa file, hãy đóng file Excel này trên máy tính rồi bấm <b>Sync ngay</b> lại.</i></p>
    `;
  } else if (CARD_GUIDES[key]) {
    titleEl.textContent = CARD_GUIDES[key].title;
    bodyEl.innerHTML = CARD_GUIDES[key].html;
  }
  modal.classList.add("open");
}

function closeInfoModal() {
  document.getElementById("infoModal").classList.remove("open");
}

// Hiển thị thông báo nổi Toast khi đồng bộ xong
function showCompletionToast(message) {
  const container = document.getElementById("toastContainer");
  const toast = document.createElement("div");
  toast.className = "toast-item";
  toast.innerHTML = `<span>${message}</span><button style="background:none;border:none;color:#fff;font-size:1.1rem;cursor:pointer;" onclick="this.parentElement.remove()">×</button>`;
  container.appendChild(toast);
  setTimeout(() => { if (toast.parentElement) toast.remove(); }, 6000);
}

// Định dạng giờ đồng bộ gọn đẹp dd/MM HH:mm
function formatSyncTime(val) {
  if (!val || val === "Chưa chạy" || val === "Chưa kết nối") return val || "Chưa chạy";
  const d = new Date(val);
  if (!isNaN(d.getTime()) && String(val).includes("T")) {
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const hour = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    return `${day}/${month} ${hour}:${min}`;
  }
  return val;
}

function promptGasUrl() {
  const current = GAS_WEBAPP_URL.includes("DÁN_MÃ") ? "" : GAS_WEBAPP_URL;
  const input = prompt("Dán đường link Web App Google Apps Script (kết thúc bằng /exec):", current);
  if (input && input.trim().startsWith("https://google.com")) {
    GAS_WEBAPP_URL = input.trim();
    localStorage.setItem("saved_gas_webapp_url", GAS_WEBAPP_URL);
    appendLog("Đã lưu URL Google Apps Script mới. Đang kết nối...", "Cấu hình");
    loadFromServer(false);
  } else if (input !== null) {
    alert("Link không hợp lệ! Link phải bắt đầu bằng https://google.com... và kết thúc bằng /exec");
  }
}

function formatVNDate(isoStr) {
  if (!isoStr) return "";
  const [y, m, d] = isoStr.split("-");
  return `${d}/${m}/${y}`;
}

function updateClock() {
  document.getElementById("lastClock").textContent = new Date().toLocaleTimeString("vi-VN");
}

function appendLog(msg, badgeText = "Hệ thống") {
  const box = document.getElementById("logBox");
  const now = new Date().toLocaleTimeString("vi-VN");
  const row = document.createElement("div");
  row.className = "log-row";
  row.innerHTML = `
    <div class="log-left">
      <div class="log-icon">⚡</div>
      <div>
        <div style="color:#0f172a; font-weight:500;">${msg}</div>
        <div class="log-time">Ghi nhận lúc ${now}</div>
      </div>
    </div>
    <span class="badge-blue">${badgeText}</span>
  `;
  box.prepend(row);
}

function toggleMultiDropdown() {
  document.getElementById("multiDropdown").classList.toggle("open");
}

document.addEventListener("click", (e) => {
  const box = document.getElementById("multiSelectBox");
  if (box && !box.contains(e.target)) {
    document.getElementById("multiDropdown").classList.remove("open");
  }
});

function toggleReportSelection(idx) {
  if (selectedIndices.has(idx)) selectedIndices.delete(idx);
  else selectedIndices.add(idx);
  renderMultiFilter();
  renderDateTags();
}

function selectAllReports(isAll) {
  selectedIndices.clear();
  if (isAll) reports.forEach((_, idx) => selectedIndices.add(idx));
  renderMultiFilter();
  renderDateTags();
}

function renderMultiFilter() {
  const dropdown = document.getElementById("multiDropdown");
  const triggerText = document.getElementById("multiTriggerText");
  const countBadge = document.getElementById("selectedCountBadge");

  dropdown.innerHTML = "";
  reports.forEach((rep, idx) => {
    const checked = selectedIndices.has(idx) ? "checked" : "";
    const row = document.createElement("label");
    row.className = "multi-option";
    row.innerHTML = `
      <input type="checkbox" ${checked} onchange="toggleReportSelection(${idx})" />
      <span>${rep.id}.xlsx <small style="color:#2563eb; font-weight:700;">(${rep.mode})</small></span>
    `;
    dropdown.appendChild(row);
  });

  const total = reports.length;
  const count = selectedIndices.size;
  countBadge.textContent = `Đã chọn: ${count}/${total}`;

  if (count === 0) triggerText.textContent = "⚠️ Chưa chọn báo cáo nào...";
  else if (count === total) triggerText.textContent = `⚡ Tất cả ${total} báo cáo (Full Sync)`;
  else if (count === 1) {
    const onlyIdx = [...selectedIndices][0];
    triggerText.textContent = `📄 ${reports[onlyIdx].id}.xlsx`;
  } else {
    triggerText.textContent = `📑 Đã chọn ${count} báo cáo tùy chỉnh`;
  }
}
// ==================== [HẾT JS 1] ==========================================================


// ==================== [JS 2: THEO DÕI TIẾN ĐỘ, TRẠNG THÁI PAUSED & THÔNG BÁO] ====================
let prevStatusMap = {};
let wasBusyPreviously = false;
let isSystemPaused = false;

function updatePauseButtonUI() {
  const btn = document.getElementById("pauseToggleBtn");
  if (!btn) return;
  if (isSystemPaused) {
    btn.style.background = "#059669";
    btn.innerHTML = "▶️ Chạy lại hệ thống";
  } else {
    btn.style.background = "#e11d48";
    btn.innerHTML = "🛑 Tạm dừng";
  }
}

function renderDashboard() {
  updatePauseButtonUI();
  const listEl = document.getElementById("reportList");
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
        appendLog(`🔄 Máy <b>${rep.workerPc || "PC"}</b> đang tải <b>${rep.id}.xlsx</b>...`, "Đang chạy");
      } else if (rep.status === "OK") {
        appendLog(`✅ Đã hoàn tất / sẵn sàng <b>${rep.id}.xlsx</b>!`, "Hoàn tất");
      } else if (rep.status === "ERROR") {
        appendLog(`❌ Sự cố ở file <b>${rep.id}.xlsx</b>: ${rep.progressText || "Lỗi tải hoặc file đang mở"}`, "Sự cố");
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

    let statusBadge = `<span class="tag-ok">● Đã đồng bộ</span>`;
    let cardClass = "rep-card";
    if (rep.status === "PENDING") {
      statusBadge = `<span class="tag-wait">⏳ Đang chờ PC nhận</span>`;
    } else if (rep.status === "PAUSED") {
      statusBadge = `<span class="tag-wait" style="color:#64748b;">⏸️ Đang tạm dừng</span>`;
    } else if (rep.status === "RUNNING") {
      statusBadge = `<span class="tag-running">🔄 Đang tải dữ liệu...</span>`;
      cardClass = "rep-card is-running";
    } else if (rep.status === "ERROR") {
      statusBadge = `<span class="tag-err">⚠️ Gặp sự cố</span>`;
      cardClass = "rep-card is-error";
    }

    const pcBadge = rep.workerPc ? `<span class="pc-pill">💻 ${rep.workerPc}</span>` : "";

    let detailBanner = "";
    if (rep.status === "RUNNING") {
      detailBanner = `<div class="progress-detail"><span>${rep.progressText || "Đang kết nối cổng BI xuất Excel..."}</span><span>⏳ Live</span></div>`;
    } else if (rep.status === "PENDING") {
      detailBanner = `<div class="progress-detail" style="background:#fef3c7; color:#92400e; border-left-color:#f59e0b;"><span>Đang đợi script Python trên máy công ty nhận lệnh (3s)...</span></div>`;
    } else if (rep.status === "PAUSED") {
      detailBanner = `<div class="progress-detail" style="background:#f1f5f9; color:#475569; border-left-color:#64748b;"><span>⏸️ Đã tạm dừng. Bấm <b>▶️ Chạy lại hệ thống</b> ở trên để tiếp tục.</span></div>`;
    } else if (rep.status === "ERROR") {
      detailBanner = `<div class="error-detail">⚠️ ${rep.progressText || "Lỗi tải dữ liệu hoặc file Excel đang mở trên máy!"}</div>`;
    }

    const dateHint = dCount > 0 ? `<span style="color:#2563eb; font-weight:600;">📅 ${dCount} khoảng ngày</span>` : `<span>Chế độ: <b>${rep.mode}</b></span>`;
    const isBusy = rep.status === "RUNNING" || rep.status === "PENDING";

    const actionBtnHtml = isBusy
      ? `<button type="button" class="btn btn-xs" style="background:#ffe4e6; color:#be123c; border:1px solid #fda4af; font-weight:700;" onclick="event.stopPropagation(); stopSingleReport('${rep.id}')">✕ Mở khóa</button>`
      : `<button type="button" class="btn btn-blue btn-xs" onclick="event.stopPropagation(); triggerSingleSync(${idx})">⚡ Sync ngay</button>`;

    const card = document.createElement("div");
    card.className = cardClass;
    card.onclick = () => showCardGuide(null, rep);
    card.innerHTML = `
      <div class="rep-top">
        <div>
          <div class="rep-title">${rep.id}.xlsx</div>
          <div class="rep-desc">${REPORT_DESCRIPTIONS[rep.id] || "Báo cáo BI OneDrive"}</div>
        </div>
        <span class="mode-badge mode-${rep.mode}">${rep.mode}</span>
      </div>
      <div class="rep-stats">
        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
          ${statusBadge}
          ${pcBadge}
        </div>
        <span>Lúc: <b>${formatSyncTime(rep.lastSync)}</b></span>
      </div>
      ${detailBanner}
      <div class="rep-stats" style="background:transparent; border:none; padding:0;">
        ${dateHint}
        ${actionBtnHtml}
      </div>
    `;
    listEl.appendChild(card);
  });

  const busyCount = pendingCount + runningCount + pausedCount;
  const readyCount = reports.length - busyCount - errorCount;
  const pct = reports.length > 0 ? Math.round((readyCount / reports.length) * 100) : 100;

  if (wasBusyPreviously && busyCount === 0 && !isSystemPaused) {
    if (errorCount === 0) {
      showCompletionToast("🎉 Hoàn tất! Toàn bộ dữ liệu đã sẵn sàng trên OneDrive.");
      appendLog("🎉 <b>HOÀN TẤT ĐỢT ĐỒNG BỘ:</b> Toàn bộ file đã được cập nhật xong!", "Hoàn tất 100%");
    } else {
      showCompletionToast(`⚠️ Đợt chạy kết thúc nhưng có ${errorCount} file báo lỗi.`);
    }
  }
  wasBusyPreviously = busyCount > 0;

  document.getElementById("kpiReadyText").textContent = `${readyCount} / ${reports.length}`;
  document.getElementById("progressBar").style.width = `${pct}%`;
  document.getElementById("radialRing").style.setProperty("--pct", pct);
  document.getElementById("radialPct").textContent = `${pct}%`;
  document.getElementById("progressStatusPill").textContent = isSystemPaused ? "⏸️ Hệ thống đang tạm dừng" : (busyCount > 0 ? "⏳ Đang đồng bộ..." : (errorCount > 0 ? `⚠️ Có ${errorCount} file lỗi` : "✅ OneDrive đã hoàn tất"));

  document.getElementById("kpiCustomDates").innerHTML = `${customDateCount} <small>lệnh</small>`;
  document.getElementById("kpiPending").innerHTML = `${busyCount} <small>tác vụ</small>`;

  const sysEl = document.getElementById("kpiSystemState");
  if (isSystemPaused) {
    sysEl.textContent = "Đang tạm dừng";
  } else if (errorCount > 0) {
    sysEl.textContent = `Có ${errorCount} file lỗi`;
  } else if (runningCount > 0) {
    sysEl.textContent = `Đang tải (${[...activeWorkers].join(", ") || "PC"})`;
  } else if (pendingCount > 0) {
    sysEl.textContent = "Đang gọi PC (3s)...";
  } else {
    sysEl.textContent = "Sẵn sàng nhận lệnh";
  }

  renderMultiFilter();
  renderDateTags();
  renderScheduleUI();
}

function renderDateTags() {
  const tagsEl = document.getElementById("dateTags");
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
      tag.innerHTML = `<span>⏰ ${t}</span> <button onclick="removeScheduleTime(${idx})">×</button>`;
      tagsEl.appendChild(tag);
    });
  }

  document.getElementById("kpiScheduleState").textContent = scheduleConfig.enabled ? `Bật (${times.length})` : "Đang tắt";
  document.getElementById("kpiNextRun").textContent = times.length > 0 ? times.join(", ") : "Chưa đặt giờ";
}
// ==================== [HẾT JS 2] ===================================================================


// ==================== [JS 3: KẾT NỐI APPS SCRIPT, BẢNG OUTPUT AT FG & PAUSE/RESUME] ====================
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

function renderOutputAtFgTable(fgData) {
  const box = document.getElementById("outputFgContainer");
  const badge = document.getElementById("outputFgTimeBadge");
  if (!box || !fgData || !Array.isArray(fgData.rows) || fgData.rows.length === 0) return;

  if (badge) badge.textContent = `Cập nhật lúc: ${fgData.updatedAt || "Vừa xong"}`;
  const daysHeader = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const dates = fgData.dates || [];

  // Đã bỏ cột Product, bắt đầu trực tiếp từ cột Project
  let thead1 = `<tr><th rowspan="2" style="text-align:left; padding-left:12px;">Project</th>`;
  let thead2 = `<tr>`;
  daysHeader.forEach((dName, i) => {
    thead1 += `<th colspan="2">${dName}<br><small style="font-weight:400;opacity:0.85;">${dates[i] || ""}</small></th>`;
    thead2 += `<th class="sub-th">Plan</th><th class="sub-th">Actual</th>`;
  });
  thead1 += `<th colspan="4" style="background:#0f172a;">TOTAL</th></tr>`;
  thead2 += `<th class="sub-th">Plan 90%</th><th class="sub-th">Plan 10%</th><th class="sub-th">Total Plan</th><th class="sub-th">Actual</th></tr>`;

  let tbody = "";
  fgData.rows.forEach(r => {
    const trClass = r.isTotal ? `class="row-total"` : "";
    let tds = `<td class="col-proj" style="padding-left:12px;">${r.project || ""}</td>`;
    (r.days || []).forEach(pair => {
      const actCls = getActualCellClass(pair.plan, pair.actual);
      tds += `<td class="col-plan">${pair.plan || "-"}</td><td class="${actCls}">${pair.actual || "-"}</td>`;
    });
    const totActCls = getActualCellClass(r.totalPlan, r.totalActual);
    tds += `<td class="col-plan">${r.planFixed || "-"}</td><td class="col-plan">${r.planUrgent || "-"}</td><td class="col-tot">${r.totalPlan || "-"}</td><td class="${totActCls}">${r.totalActual || "-"}</td>`;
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
      appendLog(`✅ <b>${finalMsg}</b>`, "Macro OK");
    }
  }
  prevMacroTask = macroTask || "";

  if (!macroStatus) {
    banner.style.background = "#f1f5f9";
    banner.style.borderColor = "#cbd5e1";
    banner.style.color = "#334155";
    banner.textContent = "⚪ Trạng thái Macro: Sẵn sàng";
    return;
  }

  if (macroStatus.includes("Lỗi") || macroStatus.includes("⚠️")) {
    banner.style.background = "#ffe4e6";
    banner.style.borderColor = "#f43f5e";
    banner.style.color = "#be123c";
    banner.textContent = macroStatus;
  } else if (macroTask) {
    banner.style.background = "#dbeafe";
    banner.style.borderColor = "#2563eb";
    banner.style.color = "#1e40af";
    banner.textContent = macroStatus === "WAITING_SYNC" ? "⏳ Đang đợi tải xong 7 file rồi mới chạy Macro..." : macroStatus;
  } else {
    banner.style.background = "#d1fae5";
    banner.style.borderColor = "#10b981";
    banner.style.color = "#065f46";
    banner.textContent = macroStatus;
  }
}

async function loadFromServer(silent = false) {
  updateClock();
  if (!GAS_WEBAPP_URL || GAS_WEBAPP_URL.includes("DÁN_MÃ")) {
    setConnBadge(false, "Bấm ⚙️ để dán link GAS");
    renderDashboard();
    if (!silent) appendLog("Chưa có link Google Apps Script. Hãy bấm nút ⚙️ ở góc trên để dán link /exec.", "Cấu hình");
    return;
  }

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
    setConnBadge(false, "Lỗi kết nối (Bấm ⚙️)");
    renderDashboard();
    if (!silent) appendLog("Không kết nối được GAS. Kiểm tra lại quyền 'Anyone' khi Deploy Apps Script.", "Lỗi");
  }
}

async function syncStateToServer(logMsg, badgeLabel = "Đã gửi lệnh", chainMacroName = "") {
  if (!GAS_WEBAPP_URL || GAS_WEBAPP_URL.includes("DÁN_MÃ")) {
    promptGasUrl();
    return;
  }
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
  if (!GAS_WEBAPP_URL || GAS_WEBAPP_URL.includes("DÁN_MÃ")) { promptGasUrl(); return; }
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
        appendLog("⏸️ Đã <b>TẠM DỪNG</b> hệ thống. Bấm nút <b>▶️ Chạy lại hệ thống</b> bất cứ lúc nào để tiếp tục.", "Tạm dừng");
      } else {
        appendLog("▶️ Đã <b>TIẾP TỤC CHẠY LẠI</b> các tác vụ đang chờ!", "Chạy lại");
      }
    }
  } catch (err) {
    appendLog("Lỗi chuyển trạng thái Tạm dừng/Chạy lại: " + err.message, "Lỗi");
  }
};

window.stopSingleReport = async function(reportId) {
  if (!GAS_WEBAPP_URL || GAS_WEBAPP_URL.includes("DÁN_MÃ")) { promptGasUrl(); return; }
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
      appendLog(`🛑 Đã mở khóa thẻ <b>${reportId}.xlsx</b>.`, "Mở khóa");
    }
  } catch (err) {
    appendLog("Lỗi mở khóa thẻ: " + err.message, "Lỗi");
  }
};
// ==================== [HẾT JS 3] =========================================================================


// ==================== [JS 4: SỰ KIỆN NÚT BẤM, LỊCH HẸN GIỜ & KHỞI CHẠY] ====================
window.addCustomDate = function() {
  if (selectedIndices.size === 0) { alert("Vui lòng tích chọn ít nhất 1 báo cáo!"); return; }
  const dFrom = formatVNDate(document.getElementById("dateFrom").value);
  const dTo = formatVNDate(document.getElementById("dateTo").value) || dFrom;
  if (!dFrom) { alert("Vui lòng chọn ít nhất ô 'Từ ngày'!"); return; }

  const rangeStr = dFrom === dTo ? dFrom : `${dFrom} -> ${dTo}`;
  const targetNames = [];

  selectedIndices.forEach(idx => {
    const rep = reports[idx];
    if (rep.mode === "WEEKLY") rep.customDates.push(rangeStr);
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

window.triggerSingleSync = function(idx) {
  if (reports[idx].mode !== "WEEKLY") reports[idx].customDates = [];
  reports[idx].status = "PENDING";
  reports[idx].lastSync = "Đang chờ PC...";
  renderDashboard();
  syncStateToServer(`Kích hoạt Sync ngay cho <b>${reports[idx].id}.xlsx</b>.`);
};

window.triggerSyncAll = function() {
  reports.forEach(r => {
    if (r.mode !== "WEEKLY") r.customDates = [];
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

// Sync Tuần này: Bắt đầu từ Thứ 2 tuần này đến Thứ 2 tuần sau (+7 ngày)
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
  if (!GAS_WEBAPP_URL || GAS_WEBAPP_URL.includes("DÁN_MÃ")) { promptGasUrl(); return; }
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
      appendLog(`⚙️ Đã gửi lệnh chạy Macro <b>${macroKey}</b> trên file Daily_Report_ver 8.51.xlsm!`, "Macro Excel");
    }
  } catch (err) {
    appendLog("Lỗi gửi lệnh Macro: " + err.message, "Lỗi");
  }
};

window.triggerFullSyncAndMacros = async function() {
  if (!GAS_WEBAPP_URL || GAS_WEBAPP_URL.includes("DÁN_MÃ")) { promptGasUrl(); return; }
  reports.forEach(r => {
    if (r.mode !== "WEEKLY") r.customDates = [];
    r.status = "PENDING";
    r.lastSync = "Đang chờ PC...";
  });
  renderDashboard();
  updateMacroBannerUI("BOTH", "⏳ Đang đợi tải xong 7 file rồi mới chạy Macro...");
  syncStateToServer("🚀 Đã kích hoạt chu trình khép kín: <b>Tải 7 file → GET_WIP → GET_DATA</b>!", "Tự động hóa", "BOTH");
};

// Khởi chạy ban đầu
const todayISO = new Date().toISOString().split("T")[0];
document.getElementById("dateFrom").value = todayISO;
document.getElementById("dateTo").value = todayISO;
renderDashboard();
loadFromServer();
setInterval(() => loadFromServer(true), 3000);
// ==================== [HẾT JS 4] ===========================================================
