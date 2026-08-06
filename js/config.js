/**
 * AI Smart Elevator System - Configuration File
 * Contains Firebase SDK credentials, elevator hardware specifications, and system defaults.
 */

window.SMART_ELEVATOR_CONFIG = {
  // Application Details
  appName: "AI Voice Smart Elevator System",
  version: "2.5.0",
  
  // Floor Definitions (-1 = Basement, 0 = Ground, 1..5 = Upper Floors)
  floors: [
    { level: 5, label: "Floor 5", alias: ["five", "5th floor", "top floor"] },
    { level: 4, label: "Floor 4", alias: ["four", "4th floor"] },
    { level: 3, label: "Floor 3", alias: ["three", "3rd floor"] },
    { level: 2, label: "Floor 2", alias: ["two", "2nd floor"] },
    { level: 1, label: "Floor 1", alias: ["one", "1st floor"] },
    { level: 0, label: "Ground Floor (G)", alias: ["ground", "zero", "lobby", "reception", "0"] },
    { level: -1, label: "Basement (B1)", alias: ["basement", "parking", "b1", "minus one", "-1"] }
  ],

  // Elevator Physical Timings (seconds)
  timing: {
    floorTravelTimeMs: 2500, // Speed to travel between adjacent floors
    doorOperationTimeMs: 1200, // Speed for sliding doors to open/close
    autoDoorCloseDelayMs: 4000 // Idle stay open delay before auto closing
  },

  // Voice AI Defaults
  voice: {
    wakeWord: "ELEVATOR", // Trigger word (optional)
    language: "en-US",
    pitch: 1.0,
    rate: 1.0,
    volume: 1.0,
    audioFeedbackEnabled: true
  },

  // Firebase Config credentials
  firebase: JSON.parse(localStorage.getItem("elevator_firebase_config")) && !JSON.parse(localStorage.getItem("elevator_firebase_config"))?.apiKey?.includes("YOUR_FIREBASE") ? JSON.parse(localStorage.getItem("elevator_firebase_config")) : {
    apiKey: "AIzaSyBqw4gLRrpuDTrUcq26kxqWQeAl7gjuu_0",
    authDomain: "voice-recognizing-elevator.firebaseapp.com",
    projectId: "voice-recognizing-elevator",
    storageBucket: "voice-recognizing-elevator.firebasestorage.app",
    messagingSenderId: "177320165546",
    appId: "1:177320165546:web:25eb1be5d48726bf0350d3",
    measurementId: "G-499GWRZFWM"
  },

  // Mode detection
  isFirebaseConfigured: function() {
    return Boolean(this.firebase.apiKey && !this.firebase.apiKey.includes("YOUR_FIREBASE_API_KEY"));
  }
};
