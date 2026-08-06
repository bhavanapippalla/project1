/**
 * AI Smart Elevator System - State Machine & Simulation Engine
 * Manages cabin physics, door animations, movement queue, audio cues, and hardware telemetry.
 */

window.ElevatorEngine = {
  currentFloor: 0, // Default Ground Floor (0)
  targetQueue: [],
  state: "IDLE", // "IDLE", "MOVING_UP", "MOVING_DOWN", "STOPPED", "EMERGENCY"
  doorState: "CLOSED", // "CLOSED", "OPENING", "OPEN", "CLOSING"
  passengerCount: 2,
  passengerWeightKg: 145,
  motorSpeedMs: 0,
  isEmergency: false,
  autoDoorTimer: null,
  audioCtx: null,

  init() {
    this.updateCabinVisual();
    this.updateTelemetryUI();
    this.initAudioContext();
  },

  initAudioContext() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.audioCtx = new AudioCtx();
      }
    } catch (e) {
      console.warn("AudioContext not supported", e);
    }
  },

  // Synthesize custom audio effects (Ding, Motor Hum, Door Chime, Siren)
  playSound(type) {
    if (!window.SMART_ELEVATOR_CONFIG.voice.audioFeedbackEnabled) return;
    if (!this.audioCtx) this.initAudioContext();
    if (!this.audioCtx) return;

    if (this.audioCtx.state === "suspended") {
      this.audioCtx.resume();
    }

    const now = this.audioCtx.currentTime;

    if (type === "ding") {
      // High-pitched arrival chime
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now); // A5
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.8);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.8);
    } else if (type === "door") {
      // Soft mechanical hum for sliding doors
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(150, now);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.6);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.6);
    } else if (type === "siren") {
      // Emergency siren
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(400, now);
      osc.frequency.linearRampToValueAtTime(900, now + 0.4);
      osc.frequency.linearRampToValueAtTime(400, now + 0.8);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.8);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.8);
    }
  },

  // Command to move elevator to specific floor
  async goToFloor(targetFloor, inputType = "Touch", rawCommandStr = null) {
    if (this.isEmergency) {
      window.UI.showToast("Cannot move! Emergency mode is active. Clear emergency first.", "error");
      return;
    }

    const validFloors = [-1, 0, 1, 2, 3, 4, 5];
    if (!validFloors.includes(targetFloor)) return;

    // Log to DB
    const floorObj = window.SMART_ELEVATOR_CONFIG.floors.find(f => f.level === targetFloor);
    const floorLabel = floorObj ? floorObj.label : `Floor ${targetFloor}`;
    const cmdText = rawCommandStr || `Go to ${floorLabel}`;
    
    await window.ElevatorDB.logCommand({
      command: cmdText,
      targetFloor: targetFloor,
      inputType: inputType,
      status: "Processing"
    });

    if (this.currentFloor === targetFloor && this.state === "IDLE") {
      // Already at floor, just open doors
      this.openDoor();
      return;
    }

    if (!this.targetQueue.includes(targetFloor)) {
      this.targetQueue.push(targetFloor);
      // Sort queue intelligently based on direction
      this.sortQueue();
    }

    this.processQueue();
  },

  sortQueue() {
    if (this.state === "MOVING_UP") {
      this.targetQueue.sort((a, b) => a - b);
    } else if (this.state === "MOVING_DOWN") {
      this.targetQueue.sort((a, b) => b - a);
    }
  },

  async processQueue() {
    if (this.targetQueue.length === 0 || this.isEmergency) {
      this.state = "IDLE";
      this.motorSpeedMs = 0;
      this.updateTelemetryUI();
      return;
    }

    if (this.doorState !== "CLOSED") {
      await this.closeDoor();
    }

    const nextTarget = this.targetQueue[0];

    if (nextTarget > this.currentFloor) {
      this.state = "MOVING_UP";
      this.motorSpeedMs = 2.5;
    } else if (nextTarget < this.currentFloor) {
      this.state = "MOVING_DOWN";
      this.motorSpeedMs = 2.5;
    } else {
      // Arrived at floor
      this.targetQueue.shift();
      this.state = "IDLE";
      this.motorSpeedMs = 0;
      this.playSound("ding");
      this.updateTelemetryUI();
      this.updateCabinVisual();
      await this.openDoor();
      return;
    }

    this.updateTelemetryUI();
    this.updateCabinVisual();

    // Calculate step movement
    const travelTime = window.SMART_ELEVATOR_CONFIG.timing.floorTravelTimeMs;

    setTimeout(() => {
      if (this.isEmergency) return;
      if (this.state === "MOVING_UP") this.currentFloor += 1;
      if (this.state === "MOVING_DOWN") this.currentFloor -= 1;

      this.updateCabinVisual();
      this.updateTelemetryUI();

      if (this.currentFloor === nextTarget) {
        this.targetQueue.shift();
        this.state = "IDLE";
        this.motorSpeedMs = 0;
        this.playSound("ding");
        this.updateTelemetryUI();
        this.openDoor();
      } else {
        // Continue to next floor in trajectory
        this.processQueue();
      }
    }, travelTime);
  },

  async openDoor(source = "Manual", commandStr = null) {
    if (this.state !== "IDLE" && this.state !== "STOPPED") return;
    if (this.doorState === "OPEN") return;

    this.doorState = "OPENING";
    this.playSound("door");
    this.updateTelemetryUI();
    this.updateCabinVisual();

    if (commandStr) {
      window.ElevatorDB.logCommand({ command: "Open Door", targetFloor: this.currentFloor, inputType: source });
    }

    return new Promise(resolve => {
      setTimeout(() => {
        this.doorState = "OPEN";
        this.updateTelemetryUI();
        this.updateCabinVisual();

        // Auto close timer
        clearTimeout(this.autoDoorTimer);
        const autoCloseDelay = window.SMART_ELEVATOR_CONFIG.timing.autoDoorCloseDelayMs;
        this.autoDoorTimer = setTimeout(() => {
          if (this.doorState === "OPEN" && this.targetQueue.length === 0 && !this.isEmergency) {
            this.closeDoor();
          }
        }, autoCloseDelay);

        resolve();
      }, window.SMART_ELEVATOR_CONFIG.timing.doorOperationTimeMs);
    });
  },

  async closeDoor(source = "Manual", commandStr = null) {
    if (this.doorState === "CLOSED") return;
    clearTimeout(this.autoDoorTimer);

    this.doorState = "CLOSING";
    this.playSound("door");
    this.updateTelemetryUI();
    this.updateCabinVisual();

    if (commandStr) {
      window.ElevatorDB.logCommand({ command: "Close Door", targetFloor: this.currentFloor, inputType: source });
    }

    return new Promise(resolve => {
      setTimeout(() => {
        this.doorState = "CLOSED";
        this.updateTelemetryUI();
        this.updateCabinVisual();
        resolve();
      }, window.SMART_ELEVATOR_CONFIG.timing.doorOperationTimeMs);
    });
  },

  stop(source = "Voice", commandStr = "Stop Elevator") {
    this.targetQueue = [];
    this.state = "STOPPED";
    this.motorSpeedMs = 0;
    this.updateTelemetryUI();
    window.ElevatorDB.logCommand({ command: commandStr, targetFloor: this.currentFloor, inputType: source });
    window.UI.showToast("Elevator stopped immediately", "warning");
  },

  triggerEmergency(source = "System", commandStr = "Emergency Triggered") {
    this.isEmergency = true;
    this.targetQueue = [];
    this.state = "EMERGENCY";
    this.motorSpeedMs = 0;
    this.playSound("siren");
    this.updateTelemetryUI();
    this.updateCabinVisual();

    window.ElevatorDB.logCommand({ command: commandStr, targetFloor: this.currentFloor, inputType: source, status: "Emergency Alert" });
    window.UI.showToast("🚨 EMERGENCY SIREN ACTIVATED!", "error");

    // Open emergency alert view / overlay
    window.UI.showEmergencyModal();
  },

  clearEmergency() {
    this.isEmergency = false;
    this.state = "IDLE";
    this.updateTelemetryUI();
    this.updateCabinVisual();
    window.UI.showToast("Emergency state reset. Nominal operation restored.", "success");
  },

  // Calculate percentage bottom offset for 7 floors (-1, 0, 1, 2, 3, 4, 5)
  updateCabinVisual() {
    const cabin = document.getElementById("elevator-cabin-element");
    if (!cabin) return;

    // Floor index: B1=-1 (index 0), G=0 (index 1), 1 (index 2), 2 (index 3), 3 (index 4), 4 (index 5), 5 (index 6)
    const floorIndex = this.currentFloor + 1; // 0 to 6
    const totalFloors = 7;
    const percentageStep = 100 / totalFloors;
    const bottomPercentage = floorIndex * percentageStep;

    cabin.style.bottom = `${bottomPercentage}%`;

    // Door State CSS classes
    cabin.classList.remove("door-open", "emergency-active");
    if (this.doorState === "OPEN" || this.doorState === "OPENING") {
      cabin.classList.add("door-open");
    }
    if (this.isEmergency) {
      cabin.classList.add("emergency-active");
    }

    // Active floor call button highlights in shaft
    document.querySelectorAll(".shaft-floor-level").forEach(el => {
      const level = parseInt(el.dataset.level, 10);
      if (level === this.currentFloor) {
        el.classList.add("bg-cyan-500/10");
      } else {
        el.classList.remove("bg-cyan-500/10");
      }
    });

    // Control Panel floor button highlights
    document.querySelectorAll(".elevator-panel-btn[data-floor]").forEach(btn => {
      const f = parseInt(btn.dataset.floor, 10);
      if (f === this.currentFloor) {
        btn.classList.add("active");
      } else {
        btn.classList.remove("active");
      }
    });
  },

  updateTelemetryUI() {
    const floorLabelEl = document.getElementById("telemetry-floor-label");
    const dirArrowEl = document.getElementById("telemetry-direction-arrow");
    const stateBadgeEl = document.getElementById("telemetry-state-badge");
    const doorStateEl = document.getElementById("telemetry-door-state");
    const speedEl = document.getElementById("telemetry-speed");
    const weightEl = document.getElementById("telemetry-weight");
    const cabinDisplayNum = document.getElementById("cabin-display-floor");

    const floorObj = window.SMART_ELEVATOR_CONFIG.floors.find(f => f.level === this.currentFloor);
    const labelStr = floorObj ? (this.currentFloor === 0 ? "G" : (this.currentFloor === -1 ? "B1" : `${this.currentFloor}`)) : `${this.currentFloor}`;

    if (floorLabelEl) floorLabelEl.textContent = floorObj ? floorObj.label : `Floor ${this.currentFloor}`;
    if (cabinDisplayNum) cabinDisplayNum.textContent = labelStr;

    if (dirArrowEl) {
      if (this.state === "MOVING_UP") dirArrowEl.textContent = "⬆️";
      else if (this.state === "MOVING_DOWN") dirArrowEl.textContent = "⬇️";
      else dirArrowEl.textContent = "⏸️";
    }

    if (stateBadgeEl) {
      stateBadgeEl.textContent = this.state;
      stateBadgeEl.className = `px-3 py-1 text-xs font-bold rounded-full font-mono ${
        this.isEmergency ? "bg-rose-500/20 text-rose-400 border border-rose-500/40 glow-rose" :
        this.state.startsWith("MOVING") ? "bg-amber-500/20 text-amber-400 border border-amber-500/40 glow-amber" :
        "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 glow-emerald"
      }`;
    }

    if (doorStateEl) {
      doorStateEl.textContent = this.doorState;
    }

    if (speedEl) speedEl.textContent = `${this.motorSpeedMs.toFixed(1)} m/s`;
    if (weightEl) weightEl.textContent = `${this.passengerWeightKg} kg (${this.passengerCount} Persons)`;

    // Broadcast IoT Payload simulator log
    this.broadcastIoTPayload();
  },

  broadcastIoTPayload() {
    const iotJsonEl = document.getElementById("iot-payload-display");
    if (!iotJsonEl) return;

    const payload = {
      timestamp: Math.floor(Date.now() / 1000),
      current_floor: this.currentFloor,
      target_queue: this.targetQueue,
      state: this.state,
      door_state: this.doorState,
      motor_speed_ms: this.motorSpeedMs,
      load_kg: this.passengerWeightKg,
      emergency_active: this.isEmergency,
      hardware_status: "ESP32_ONLINE"
    };

    iotJsonEl.textContent = JSON.stringify(payload, null, 2);
  }
};
