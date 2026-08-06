/**
 * AI Smart Elevator System - Chart.js Analytics Engine
 * Generates floor traffic distribution, hourly trends, voice vs manual breakdown, and energy usage metrics.
 */

window.ElevatorCharts = {
  floorChart: null,
  hourlyChart: null,
  sourceChart: null,
  energyChart: null,

  init() {
    if (typeof Chart === "undefined") {
      console.warn("Chart.js library not loaded yet.");
      return;
    }

    this.renderFloorPopularityChart();
    this.renderHourlyTrafficChart();
    this.renderCommandSourceChart();
    this.renderEnergyConsumptionChart();
  },

  renderFloorPopularityChart() {
    const ctx = document.getElementById("chart-floor-popularity");
    if (!ctx) return;

    if (this.floorChart) this.floorChart.destroy();

    const isDark = document.documentElement.getAttribute("data-theme") !== "light";
    const textColor = isDark ? "#94a3b8" : "#475569";
    const gridColor = isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)";

    this.floorChart = new Chart(ctx, {
      type: "bar",
      data: {
        labels: ["B1 (Basement)", "G (Lobby)", "Floor 1", "Floor 2", "Floor 3", "Floor 4", "Floor 5"],
        datasets: [{
          label: "Total Trips Registered",
          data: [142, 530, 310, 240, 480, 195, 360],
          backgroundColor: [
            "rgba(139, 92, 246, 0.7)",
            "rgba(6, 182, 212, 0.7)",
            "rgba(59, 130, 246, 0.7)",
            "rgba(16, 185, 129, 0.7)",
            "rgba(245, 158, 11, 0.7)",
            "rgba(236, 72, 153, 0.7)",
            "rgba(99, 102, 241, 0.7)"
          ],
          borderColor: "rgba(6, 182, 212, 1)",
          borderWidth: 1.5,
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: { ticks: { color: textColor }, grid: { color: gridColor } },
          y: { ticks: { color: textColor }, grid: { color: gridColor }, beginAtZero: true }
        }
      }
    });
  },

  renderHourlyTrafficChart() {
    const ctx = document.getElementById("chart-hourly-traffic");
    if (!ctx) return;

    if (this.hourlyChart) this.hourlyChart.destroy();

    const isDark = document.documentElement.getAttribute("data-theme") !== "light";
    const textColor = isDark ? "#94a3b8" : "#475569";
    const gridColor = isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)";

    this.hourlyChart = new Chart(ctx, {
      type: "line",
      data: {
        labels: ["06:00", "08:00", "10:00", "12:00", "14:00", "16:00", "18:00", "20:00", "22:00"],
        datasets: [{
          label: "Peak Hour Calls",
          data: [25, 180, 140, 220, 160, 210, 190, 85, 40],
          borderColor: "#06b6d4",
          backgroundColor: "rgba(6, 182, 212, 0.15)",
          fill: true,
          tension: 0.4,
          pointBackgroundColor: "#06b6d4",
          pointRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: textColor } }
        },
        scales: {
          x: { ticks: { color: textColor }, grid: { color: gridColor } },
          y: { ticks: { color: textColor }, grid: { color: gridColor }, beginAtZero: true }
        }
      }
    });
  },

  renderCommandSourceChart() {
    const ctx = document.getElementById("chart-command-source");
    if (!ctx) return;

    if (this.sourceChart) this.sourceChart.destroy();

    const isDark = document.documentElement.getAttribute("data-theme") !== "light";
    const textColor = isDark ? "#94a3b8" : "#475569";

    this.sourceChart = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels: ["Voice Commands", "Physical / Touch Buttons", "Manual Text Input"],
        datasets: [{
          data: [68, 24, 8],
          backgroundColor: [
            "rgba(6, 182, 212, 0.8)",
            "rgba(139, 92, 246, 0.8)",
            "rgba(245, 158, 11, 0.8)"
          ],
          borderColor: isDark ? "#0f172a" : "#ffffff",
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: "bottom", labels: { color: textColor } }
        }
      }
    });
  },

  renderEnergyConsumptionChart() {
    const ctx = document.getElementById("chart-energy-consumption");
    if (!ctx) return;

    if (this.energyChart) this.energyChart.destroy();

    const isDark = document.documentElement.getAttribute("data-theme") !== "light";
    const textColor = isDark ? "#94a3b8" : "#475569";
    const gridColor = isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)";

    this.energyChart = new Chart(ctx, {
      type: "bar",
      data: {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        datasets: [
          {
            label: "Motor Energy (kWh)",
            data: [42, 48, 51, 47, 53, 30, 22],
            backgroundColor: "rgba(16, 185, 129, 0.7)",
            borderRadius: 4
          },
          {
            label: "Regenerative Power Saved (kWh)",
            data: [12, 14, 15, 13, 16, 8, 6],
            backgroundColor: "rgba(59, 130, 246, 0.7)",
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: textColor } }
        },
        scales: {
          x: { ticks: { color: textColor }, grid: { color: gridColor } },
          y: { ticks: { color: textColor }, grid: { color: gridColor }, beginAtZero: true }
        }
      }
    });
  },

  refreshAll() {
    this.renderFloorPopularityChart();
    this.renderHourlyTrafficChart();
    this.renderCommandSourceChart();
    this.renderEnergyConsumptionChart();
  }
};
