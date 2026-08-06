/**
 * AI Smart Elevator System - UI Router & Interaction Manager
 * Handles SPA tab view routing, dark/light theme switching, toast notifications, modals, and CSV export.
 */

window.UI = {
  currentTab: "dashboard",

  init() {
    this.bindNavigation();
    this.bindThemeToggle();
    this.bindSearchAndFilters();
    this.loadSavedTheme();
  },

  // Switch between SPA Tabs
  switchTab(tabId) {
    this.currentTab = tabId;

    // Update nav tab link active styles
    document.querySelectorAll(".nav-tab-link").forEach(btn => {
      if (btn.dataset.tab === tabId) {
        btn.classList.add("bg-cyan-500/20", "text-cyan-400", "border-cyan-500/40");
        btn.classList.remove("text-slate-400", "hover:bg-slate-800");
      } else {
        btn.classList.remove("bg-cyan-500/20", "text-cyan-400", "border-cyan-500/40");
        btn.classList.add("text-slate-400", "hover:bg-slate-800");
      }
    });

    // Hide all view sections, show active view section
    document.querySelectorAll(".app-view-section").forEach(sec => {
      sec.classList.add("hidden");
    });

    const activeSec = document.getElementById(`view-${tabId}`);
    if (activeSec) {
      activeSec.classList.remove("hidden");
    }

    // Tab specific refresh hooks
    if (tabId === "history") {
      this.renderHistoryTable();
    } else if (tabId === "analytics") {
      window.ElevatorCharts.refreshAll();
    } else if (tabId === "maintenance") {
      window.ElevatorMaintenance.renderMaintenanceLogs();
    }

    // Scroll to top
    window.scrollTo({ top: 0, behavior: "smooth" });
  },

  bindNavigation() {
    document.querySelectorAll(".nav-tab-link").forEach(btn => {
      btn.addEventListener("click", (e) => {
        const tab = e.currentTarget.dataset.tab;
        this.switchTab(tab);
      });
    });
  },

  // Dark / Light Theme Toggle
  bindThemeToggle() {
    const toggleBtn = document.getElementById("theme-toggle-btn");
    if (!toggleBtn) return;

    toggleBtn.addEventListener("click", () => {
      const currentTheme = document.documentElement.getAttribute("data-theme") || "dark";
      const nextTheme = currentTheme === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", nextTheme);
      localStorage.setItem("elevator_theme", nextTheme);
      this.updateThemeIcon(nextTheme);

      // Refresh charts if on analytics tab
      if (this.currentTab === "analytics") {
        window.ElevatorCharts.refreshAll();
      }
    });
  },

  loadSavedTheme() {
    const savedTheme = localStorage.getItem("elevator_theme") || "dark";
    document.documentElement.setAttribute("data-theme", savedTheme);
    this.updateThemeIcon(savedTheme);
  },

  updateThemeIcon(theme) {
    const icon = document.getElementById("theme-toggle-icon");
    if (icon) {
      if (theme === "light") {
        icon.className = "fas fa-moon text-amber-500";
      } else {
        icon.className = "fas fa-sun text-amber-400";
      }
    }
  },

  // Modal Dialog Controllers
  openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add("active");
    }
  },

  closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.remove("active");
    }
  },

  switchAuthTab(tabName) {
    const tabs = ["login", "signup", "forgot"];
    tabs.forEach(t => {
      const btn = document.getElementById(`auth-tab-btn-${t}`);
      const form = document.getElementById(`${t}-form`);
      if (btn) {
        if (t === tabName) {
          btn.classList.add("bg-cyan-500/20", "text-cyan-400", "border-cyan-500/40");
          btn.classList.remove("text-slate-400", "border-transparent", "hover:text-slate-200");
        } else {
          btn.classList.remove("bg-cyan-500/20", "text-cyan-400", "border-cyan-500/40");
          btn.classList.add("text-slate-400", "border-transparent", "hover:text-slate-200");
        }
      }
      if (form) {
        if (t === tabName) {
          form.classList.remove("hidden");
        } else {
          form.classList.add("hidden");
        }
      }
    });
  },

  showEmergencyModal() {
    this.openModal("emergency-alert-modal");
  },

  // Toast Notifications
  showToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast ${
      type === "success" ? "border-emerald-500/40 bg-emerald-950/80 text-emerald-200" :
      type === "error" ? "border-rose-500/40 bg-rose-950/80 text-rose-200 glow-rose" :
      type === "warning" ? "border-amber-500/40 bg-amber-950/80 text-amber-200" :
      "border-cyan-500/40 bg-slate-900/90 text-cyan-200 shadow-lg"
    }`;

    const iconClass = 
      type === "success" ? "fas fa-check-circle text-emerald-400" :
      type === "error" ? "fas fa-exclamation-triangle text-rose-400" :
      type === "warning" ? "fas fa-exclamation-circle text-amber-400" :
      "fas fa-info-circle text-cyan-400";

    toast.innerHTML = `
      <i class="${iconClass} text-lg"></i>
      <span class="text-sm font-medium flex-1">${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(100%)";
      toast.style.transition = "all 0.3s ease";
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  },

  // Render Command History Table with Search & Filter
  async renderHistoryTable() {
    const tableBody = document.getElementById("history-table-body");
    if (!tableBody) return;

    tableBody.innerHTML = `<tr><td colspan="6" class="text-center py-6 text-slate-400 font-mono">Loading history records...</td></tr>`;

    const searchInput = document.getElementById("history-search-input")?.value.toLowerCase() || "";
    const floorFilter = document.getElementById("history-floor-filter")?.value || "ALL";

    let logs = await window.ElevatorDB.fetchHistory();

    // Filtering logic
    logs = logs.filter(log => {
      const matchSearch = 
        log.command.toLowerCase().includes(searchInput) ||
        log.userEmail.toLowerCase().includes(searchInput) ||
        log.inputType.toLowerCase().includes(searchInput);

      const matchFloor = floorFilter === "ALL" || String(log.targetFloor) === floorFilter;

      return matchSearch && matchFloor;
    });

    if (logs.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="6" class="text-center py-6 text-slate-400">No matching command history found.</td></tr>`;
      return;
    }

    tableBody.innerHTML = logs.map(log => {
      const formattedTime = new Date(log.timestamp).toLocaleString();
      const inputBadge = log.inputType === "Voice" ? 
        `bg-cyan-500/20 text-cyan-400 border-cyan-500/30` : 
        `bg-purple-500/20 text-purple-400 border-purple-500/30`;

      return `
        <tr class="border-b border-slate-800 hover:bg-slate-800/40 transition-colors">
          <td class="px-4 py-3 font-mono text-xs text-slate-400">${formattedTime}</td>
          <td class="px-4 py-3 font-semibold text-slate-100">${log.command}</td>
          <td class="px-4 py-3 text-cyan-400 font-mono font-bold">${log.targetFloor !== undefined ? log.targetFloor : "N/A"}</td>
          <td class="px-4 py-3"><span class="px-2 py-0.5 text-xs font-mono rounded border ${inputBadge}">${log.inputType}</span></td>
          <td class="px-4 py-3 text-slate-300 text-sm">${log.userEmail}</td>
          <td class="px-4 py-3 text-emerald-400 text-xs font-mono">${log.status}</td>
        </tr>
      `;
    }).join("");
  },

  bindSearchAndFilters() {
    const searchInput = document.getElementById("history-search-input");
    const floorFilter = document.getElementById("history-floor-filter");
    const exportBtn = document.getElementById("export-csv-btn");

    if (searchInput) searchInput.addEventListener("input", () => this.renderHistoryTable());
    if (floorFilter) floorFilter.addEventListener("change", () => this.renderHistoryTable());

    if (exportBtn) {
      exportBtn.addEventListener("click", () => this.exportHistoryCSV());
    }
  },

  async exportHistoryCSV() {
    const logs = await window.ElevatorDB.fetchHistory();
    if (logs.length === 0) {
      this.showToast("No command history available to export.", "warning");
      return;
    }

    let csvContent = "data:text/csv;charset=utf-8,Timestamp,Command,Target Floor,Input Type,User Email,Status\n";
    logs.forEach(l => {
      csvContent += `"${l.timestamp}","${l.command}","${l.targetFloor}","${l.inputType}","${l.userEmail}","${l.status}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `elevator_command_history_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    this.showToast("CSV history log downloaded successfully!", "success");
  }
};
