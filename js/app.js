/**
 * AI Smart Elevator System - Main Application Orchestrator
 * Bootstraps all subsystems (Auth, Speech, Elevator Engine, Charts, UI) and binds interactive UI events.
 */

document.addEventListener("DOMContentLoaded", async () => {
  console.log("🚀 Initializing AI Voice Smart Elevator System v2.5...");

  // 1. Initialize UI Manager
  window.UI.init();

  // 2. Initialize Database & Auth
  await window.ElevatorDB.init();
  window.ElevatorAuth.init();

  // 3. Initialize Elevator Physical Engine
  window.ElevatorEngine.init();

  // 4. Initialize Web Speech Engine
  window.ElevatorSpeech.init();

  // 5. Initialize Maintenance & Charts
  await window.ElevatorMaintenance.init();
  window.ElevatorCharts.init();

  // 6. Bind Global Interactive Controls
  bindControlEvents();

  console.log("✅ All Elevator Subsystems Online & Operational!");
});

function bindControlEvents() {
  // Voice Microphone Orb Toggle
  const micOrb = document.getElementById("voice-mic-orb");
  if (micOrb) {
    micOrb.addEventListener("click", () => {
      window.ElevatorSpeech.toggleListening();
    });
  }

  // Manual Text Command Input Form
  const textCmdForm = document.getElementById("manual-command-form");
  if (textCmdForm) {
    textCmdForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("manual-command-input");
      if (input && input.value.trim()) {
        const commandText = input.value.trim();
        window.ElevatorSpeech.processCommand(commandText, "Manual Text");
        input.value = "";
      }
    });
  }

  // Quick Action Buttons (Dashboard floor buttons & shaft call buttons)
  document.querySelectorAll("[data-action='call-floor']").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const floor = parseInt(e.currentTarget.dataset.floor, 10);
      window.ElevatorEngine.goToFloor(floor, "Touch Panel");
    });
  });

  // Shaft Floor Call Buttons (Up/Down)
  document.querySelectorAll(".floor-call-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const floor = parseInt(e.currentTarget.dataset.floor, 10);
      e.currentTarget.classList.add("active");
      window.ElevatorEngine.goToFloor(floor, "Shaft Button");
    });
  });

  // Door Control Buttons
  const openDoorBtn = document.getElementById("btn-open-door");
  const closeDoorBtn = document.getElementById("btn-close-door");
  const stopElevatorBtn = document.getElementById("btn-stop-elevator");
  const emergencyBtn = document.getElementById("btn-emergency-stop");
  const resetEmergencyBtn = document.getElementById("btn-reset-emergency");

  if (openDoorBtn) openDoorBtn.addEventListener("click", () => window.ElevatorEngine.openDoor("Touch Panel", "Open Door"));
  if (closeDoorBtn) closeDoorBtn.addEventListener("click", () => window.ElevatorEngine.closeDoor("Touch Panel", "Close Door"));
  if (stopElevatorBtn) stopElevatorBtn.addEventListener("click", () => window.ElevatorEngine.stop("Touch Panel"));
  if (emergencyBtn) emergencyBtn.addEventListener("click", () => window.ElevatorEngine.triggerEmergency("Touch Panel"));
  if (resetEmergencyBtn) resetEmergencyBtn.addEventListener("click", () => {
    window.ElevatorEngine.clearEmergency();
    window.UI.closeModal("emergency-alert-modal");
  });

  // Auth Button triggers
  const openAuthBtn = document.getElementById("btn-open-auth");
  const logoutBtn = document.getElementById("btn-logout");

  if (openAuthBtn) openAuthBtn.addEventListener("click", () => window.UI.openModal("auth-modal"));
  if (logoutBtn) logoutBtn.addEventListener("click", () => window.ElevatorAuth.logout());

  // Settings Save Listener
  const settingsForm = document.getElementById("system-settings-form");
  if (settingsForm) {
    settingsForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const apiKey = document.getElementById("cfg-firebase-key")?.value;
      const pitch = parseFloat(document.getElementById("cfg-voice-pitch")?.value || 1.0);
      const rate = parseFloat(document.getElementById("cfg-voice-rate")?.value || 1.0);

      window.SMART_ELEVATOR_CONFIG.voice.pitch = pitch;
      window.SMART_ELEVATOR_CONFIG.voice.rate = rate;

      if (apiKey && apiKey.trim() !== "") {
        const currentCfg = window.SMART_ELEVATOR_CONFIG.firebase;
        currentCfg.apiKey = apiKey.trim();
        localStorage.setItem("elevator_firebase_config", JSON.stringify(currentCfg));
        window.UI.showToast("Firebase API key saved. Re-initializing...", "success");
        setTimeout(() => location.reload(), 1500);
      } else {
        window.UI.showToast("Settings updated successfully!", "success");
      }
    });
  }
}
