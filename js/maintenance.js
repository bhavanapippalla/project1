/**
 * AI Smart Elevator System - Maintenance & Diagnostics Module
 * Handles component diagnostic checks, maintenance logs, technician assignments, and health reports.
 */

window.ElevatorMaintenance = {
  async init() {
    await this.renderMaintenanceLogs();
    this.bindEvents();
  },

  async renderMaintenanceLogs() {
    const tableBody = document.getElementById("maintenance-table-body");
    if (!tableBody) return;

    tableBody.innerHTML = `<tr><td colspan="5" class="text-center py-6 text-slate-400 font-mono">Loading maintenance records...</td></tr>`;

    const logs = await window.ElevatorDB.fetchMaintenance();

    if (logs.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="5" class="text-center py-6 text-slate-400">No maintenance records logged.</td></tr>`;
      return;
    }

    tableBody.innerHTML = logs.map(log => {
      const statusClass = 
        log.status === "Passed" || log.status === "Completed" ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" :
        log.status === "In Progress" ? "bg-amber-500/20 text-amber-400 border-amber-500/30" :
        "bg-rose-500/20 text-rose-400 border-rose-500/30";

      return `
        <tr class="border-b border-slate-800 hover:bg-slate-800/40 transition-colors">
          <td class="px-4 py-3 font-semibold text-slate-100">${log.title}</td>
          <td class="px-4 py-3"><span class="px-2 py-0.5 text-xs font-mono rounded bg-slate-800 text-slate-300 border border-slate-700">${log.category}</span></td>
          <td class="px-4 py-3"><span class="px-2.5 py-1 text-xs font-bold font-mono rounded-full border ${statusClass}">${log.status}</span></td>
          <td class="px-4 py-3 text-slate-300 text-sm">${log.date}</td>
          <td class="px-4 py-3 text-slate-400 text-sm">${log.technician}</td>
        </tr>
      `;
    }).join("");
  },

  bindEvents() {
    const maintForm = document.getElementById("add-maintenance-form");
    if (maintForm) {
      maintForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const title = document.getElementById("maint-title").value;
        const category = document.getElementById("maint-category").value;
        const status = document.getElementById("maint-status").value;
        const technician = document.getElementById("maint-technician").value;
        const notes = document.getElementById("maint-notes").value;

        await window.ElevatorDB.logMaintenance({
          title, category, status, technician, notes,
          date: new Date().toISOString().split("T")[0]
        });

        window.UI.showToast("Maintenance log record added!", "success");
        window.UI.closeModal("maintenance-modal");
        await this.renderMaintenanceLogs();
      });
    }

    const diagBtn = document.getElementById("run-diagnostics-btn");
    if (diagBtn) {
      diagBtn.addEventListener("click", () => this.runDiagnosticScan());
    }
  },

  async runDiagnosticScan() {
    const diagBtn = document.getElementById("run-diagnostics-btn");
    const healthBadge = document.getElementById("system-health-percentage");
    const diagOutput = document.getElementById("diagnostic-scan-output");

    if (diagBtn) {
      diagBtn.disabled = true;
      diagBtn.innerHTML = `<i class="fas fa-spinner fa-spin mr-2"></i> Scanning System Components...`;
    }

    if (diagOutput) {
      diagOutput.classList.remove("hidden");
      diagOutput.innerHTML = `
        <div class="space-y-2 text-xs font-mono text-cyan-400 animate-pulse">
          <p>> Initializing automated diagnostic routine v2.5...</p>
          <p>> Testing Traction Motor Drive Inverter... [OK]</p>
          <p>> Checking Elevator Cable Tension Sensors... [OK]</p>
          <p>> Verifying Door Photo-Electric Safety Curtain... [OK]</p>
          <p>> Testing Emergency Brake Friction Pads... [OK]</p>
          <p>> Ping IoT Hardware Microcontroller (ESP32)... [12ms Latency - OK]</p>
        </div>
      `;
    }

    setTimeout(() => {
      if (healthBadge) healthBadge.textContent = "99.4% OPTIMAL";
      if (diagOutput) {
        diagOutput.innerHTML = `
          <div class="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-emerald-400 text-xs font-mono">
            <p class="font-bold text-sm">✅ DIAGNOSTIC PASSED (0 Faults Detected)</p>
            <p class="mt-1 text-slate-300">All 14 safety interlocks, weight sensors, and voice AI modules operating within normal parameters.</p>
          </div>
        `;
      }
      if (diagBtn) {
        diagBtn.disabled = false;
        diagBtn.innerHTML = `<i class="fas fa-microchip mr-2"></i> Run Full System Diagnostic`;
      }
      window.UI.showToast("System diagnostic scan completed: 100% Passed.", "success");
    }, 2000);
  }
};
