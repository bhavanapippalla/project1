/**
 * AI Smart Elevator System - Firebase Integration & Offline Data Layer
 * Provides live Firestore & Auth functionality with fallback to LocalStorage mock database.
 */

window.ElevatorDB = {
  db: null,
  auth: null,
  storage: null,
  isLive: false,
  currentUser: null,

  // Initialize Firebase SDK or fallback to Mock Offline DB
  async init() {
    const config = window.SMART_ELEVATOR_CONFIG;
    
    // Check if user set custom keys in localStorage
    const savedConfig = localStorage.getItem("elevator_firebase_config");
    if (savedConfig) {
      try {
        const parsed = JSON.parse(savedConfig);
        if (parsed && parsed.apiKey && !parsed.apiKey.includes("YOUR_FIREBASE")) {
          config.firebase = parsed;
        }
      } catch (e) {
        console.warn("Invalid saved firebase config format", e);
      }
    }

    if (config.isFirebaseConfigured() && window.firebase) {
      try {
        if (!firebase.apps.length) {
          firebase.initializeApp(config.firebase);
        }
        this.auth = firebase.auth();
        this.db = firebase.firestore();
        this.storage = firebase.storage();
        if (config.firebase.measurementId && firebase.analytics) {
          try {
            this.analytics = firebase.analytics();
          } catch (ae) {
            console.log("Analytics initialization note:", ae.message);
          }
        }
        this.isLive = true;
        console.log("🔥 Firebase initialized successfully in LIVE mode (Project: voice-recognizing-elevator).");
        
        // Listen to Auth changes
        this.auth.onAuthStateChanged(user => {
          this.currentUser = user;
          if (window.ElevatorAuth) {
            window.ElevatorAuth.onAuthStateUpdated(user);
          }
        });
      } catch (err) {
        console.warn("Firebase initialization failed, falling back to local demo mode:", err);
        this.setupMock();
      }
    } else {
      console.log("⚡ Operating in DEMO OFFLINE mode.");
      this.setupMock();
    }

    // Seed mock storage if empty
    this.seedMockDataIfNeeded();
  },

  setupMock() {
    this.isLive = false;
    // Load mock user session if any
    const mockUser = JSON.parse(localStorage.getItem("elevator_mock_user") || "null");
    this.currentUser = mockUser || {
      uid: "usr_admin_123",
      email: "admin@elevator.ai",
      displayName: "System Controller",
      role: "admin",
      photoURL: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150"
    };
  },

  seedMockDataIfNeeded() {
    if (!localStorage.getItem("elevator_history_logs")) {
      const initialLogs = [
        { id: "cmd_1", command: "Go to Floor 3", targetFloor: 3, inputType: "Voice", timestamp: new Date(Date.now() - 3600000).toISOString(), userEmail: "operator@elevator.ai", status: "Completed" },
        { id: "cmd_2", command: "Open Door", targetFloor: 3, inputType: "Touch", timestamp: new Date(Date.now() - 3000000).toISOString(), userEmail: "guest@elevator.ai", status: "Completed" },
        { id: "cmd_3", command: "Go to Ground Floor", targetFloor: 0, inputType: "Voice", timestamp: new Date(Date.now() - 1800000).toISOString(), userEmail: "admin@elevator.ai", status: "Completed" },
        { id: "cmd_4", command: "Go to Floor 5", targetFloor: 5, inputType: "Voice", timestamp: new Date(Date.now() - 900000).toISOString(), userEmail: "operator@elevator.ai", status: "Completed" },
        { id: "cmd_5", command: "Emergency Stop", targetFloor: 5, inputType: "Voice", timestamp: new Date(Date.now() - 300000).toISOString(), userEmail: "safety@elevator.ai", status: "Handled" }
      ];
      localStorage.setItem("elevator_history_logs", JSON.stringify(initialLogs));
    }

    if (!localStorage.getItem("elevator_maintenance_logs")) {
      const initialMaint = [
        { id: "mnt_1", title: "Monthly Cable & Pulley Inspection", category: "Routine", status: "Passed", date: "2026-08-01", technician: "Eng. Robert Vance", notes: "Cable tension optimal. Synthetic lube re-applied." },
        { id: "mnt_2", title: "Door Laser Obstacle Sensor Calibration", category: "Hardware", status: "Passed", date: "2026-07-15", technician: "Eng. Sarah Connor", notes: "Recalibrated photo-sensors on Floor 2 and 4." },
        { id: "mnt_3", title: "Voice AI Neural Parser Update", category: "Software", status: "Completed", date: "2026-07-28", technician: "AI Ops Team", notes: "Updated fuzzy match intent confidence threshold to 92%." }
      ];
      localStorage.setItem("elevator_maintenance_logs", JSON.stringify(initialMaint));
    }
  },

  // Save Command to Firestore or Mock
  async logCommand(commandData) {
    const entry = {
      command: commandData.command,
      targetFloor: commandData.targetFloor ?? "N/A",
      inputType: commandData.inputType || "Voice",
      userEmail: this.currentUser ? this.currentUser.email : "anonymous@elevator.ai",
      timestamp: new Date().toISOString(),
      status: commandData.status || "Completed"
    };

    if (this.isLive && this.db) {
      try {
        const docRef = await this.db.collection("command_history").add(entry);
        console.log("Logged command to Firestore ID:", docRef.id);
        return { id: docRef.id, ...entry };
      } catch (err) {
        console.error("Firestore command log error:", err);
      }
    }

    // Fallback Local Storage
    const logs = JSON.parse(localStorage.getItem("elevator_history_logs") || "[]");
    const localEntry = { id: "cmd_" + Date.now(), ...entry };
    logs.unshift(localEntry);
    localStorage.setItem("elevator_history_logs", JSON.stringify(logs.slice(0, 100)));
    return localEntry;
  },

  // Fetch Command History
  async fetchHistory() {
    if (this.isLive && this.db) {
      try {
        const snapshot = await this.db.collection("command_history")
          .orderBy("timestamp", "desc")
          .limit(50)
          .get();
        const results = [];
        snapshot.forEach(doc => results.push({ id: doc.id, ...doc.data() }));
        return results;
      } catch (err) {
        console.error("Error fetching Firestore history:", err);
      }
    }
    return JSON.parse(localStorage.getItem("elevator_history_logs") || "[]");
  },

  // Maintenance Log CRUD
  async logMaintenance(maintData) {
    const entry = {
      title: maintData.title,
      category: maintData.category || "Routine",
      status: maintData.status || "Pending",
      date: maintData.date || new Date().toISOString().split("T")[0],
      technician: maintData.technician || "Staff Technician",
      notes: maintData.notes || "",
      timestamp: new Date().toISOString()
    };

    if (this.isLive && this.db) {
      try {
        const docRef = await this.db.collection("maintenance_logs").add(entry);
        return { id: docRef.id, ...entry };
      } catch (err) {
        console.error("Firestore maintenance log error:", err);
      }
    }

    const logs = JSON.parse(localStorage.getItem("elevator_maintenance_logs") || "[]");
    const localEntry = { id: "mnt_" + Date.now(), ...entry };
    logs.unshift(localEntry);
    localStorage.setItem("elevator_maintenance_logs", JSON.stringify(logs));
    return localEntry;
  },

  async fetchMaintenance() {
    if (this.isLive && this.db) {
      try {
        const snapshot = await this.db.collection("maintenance_logs")
          .orderBy("timestamp", "desc")
          .get();
        const results = [];
        snapshot.forEach(doc => results.push({ id: doc.id, ...doc.data() }));
        return results;
      } catch (err) {
        console.error("Error fetching Firestore maintenance:", err);
      }
    }
    return JSON.parse(localStorage.getItem("elevator_maintenance_logs") || "[]");
  }
};
