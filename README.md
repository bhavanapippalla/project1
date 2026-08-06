# AI-Based Voice Recognizing Smart Elevator System

A modern, production-ready, futuristic web application for an **AI-Based Voice Recognizing Smart Elevator System**. Built with HTML5, CSS3, JavaScript ES6+, Tailwind CSS, Web Speech API, Firebase Authentication, Firebase Firestore, and Chart.js.

---

## 🌟 Key Features

- 🎙️ **Voice AI Command Engine (Web Speech API):**
  - Continuous voice recognition & natural language processing (NLP).
  - Recognizes multi-floor commands (*"Go to Floor 3"*, *"Take me to Ground Floor"*, *"Basement 1"*).
  - Recognizes door actions (*"Open Door"*, *"Close Door"*), emergency triggers (*"Emergency"*, *"Help"*), and status requests (*"Current floor"*).
  - Voice Feedback Synthesis with customizable rate, pitch, and voice profiles.
  - Interactive pulsing microphone orb with live speech transcription display.

- 🛗 **Interactive Shaft & Animated Cabin Simulator:**
  - Multi-floor elevator shaft (B1, Ground, Floor 1 to Floor 5).
  - Moving cabin physics using smooth CSS transitions & state management.
  - Dual sliding doors (Open, Opening, Closing, Closed states).
  - Real-time floor call buttons on every level.
  - In-cabin physical control panel with active floor indicators.
  - Web Audio API Sound Generator (Arrival chime, door motor hum, emergency siren).

- 🔒 **Firebase Authentication & Role-Based Access Control (RBAC):**
  - User Login, Signup, Password Reset, and Logout.
  - Role-based views: **User** (standard floor commands) & **Admin** (system override, maintenance logging, diagnostic tests).
  - **Zero-Setup Demo Mode:** Operates out-of-the-box using LocalStorage mock data until Firebase keys are configured.

- 📊 **Chart.js Telemetry & Analytics Dashboard:**
  - Floor traffic distribution (Bar chart).
  - Peak hour traffic density (Line chart).
  - Command trigger source breakdown: Voice vs Touch vs Manual Text (Doughnut chart).
  - Weekly energy consumption & regenerative power savings (Bar chart).

- 🛠️ **Maintenance & Automated System Diagnostics:**
  - Self-diagnostic scan simulator for traction motor, cable tension, photo-curtain, and emergency brakes.
  - Comprehensive maintenance log management with technician assignment.

- 🚨 **Emergency Override & Auto-Evacuation:**
  - One-touch emergency siren and visual hazard animation.
  - Auto-evacuation dispatch bringing cabin to Ground Floor and unlocking doors.

- 📡 **IoT Hardware Integration Readiness (ESP32 / Raspberry Pi):**
  - Live JSON telemetry payload stream viewable directly in the dashboard.
  - Easy integration with ESP32 microcontrollers over Firebase Realtime DB, Firestore, or WebSockets.

---

## 📁 Project Directory Structure

```
voice-recognizing-elevator/
├── index.html              # Main Single Page Application (SPA)
├── css/
│   └── styles.css          # Futuristic design system, glassmorphism, animations & themes
├── js/
│   ├── config.js           # App specifications, floor maps, timing, & Firebase config
│   ├── firebase.js         # Firestore & Firebase Auth wrapper with local mock fallback
│   ├── auth.js             # User login, registration, password reset & RBAC logic
│   ├── speech.js           # Web Speech API recognition & speech synthesis engine
│   ├── elevator.js         # Cabin state machine, movement physics, queue & audio synth
│   ├── charts.js           # Chart.js analytics engine for floor & traffic metrics
│   ├── maintenance.js      # Maintenance service logs & automated system diagnostics
│   ├── ui.js               # SPA router, dark/light theme, toast alerts & CSV export
│   └── app.js              # Central application bootstrapper & event listeners
└── README.md               # Complete setup, Firebase config, & IoT integration guide
```

---

## 🚀 Quick Start Guide (Local Setup)

1. **Clone or Download the repository:**
   ```bash
   git clone https://github.com/your-username/voice-recognizing-elevator.git
   cd voice-recognizing-elevator
   ```

2. **Open in Browser:**
   - Simply double click `index.html` or open it with any modern web browser (Google Chrome or Microsoft Edge recommended for native Web Speech API support).
   - Alternatively, serve via a local server (VS Code Live Server or python http.server):
     ```bash
     python -m http.server 8000
     ```
     Navigate to `http://localhost:8000`.

---

## 🔥 Firebase Setup Guide

To connect the application to your own live Firebase project:

1. Go to [Firebase Console](https://console.firebase.google.com/) and create a new project.
2. Register a **Web App** in your project dashboard.
3. Enable **Authentication** -> Sign-in method -> Enable **Email/Password**.
4. Enable **Cloud Firestore Database**:
   - Create collections: `command_history` and `maintenance_logs`.
5. Copy your Firebase Configuration object and paste your `apiKey` in `js/config.js` or via the **Settings** page in the web app UI:
   ```javascript
   window.SMART_ELEVATOR_CONFIG = {
     firebase: {
       apiKey: "YOUR_FIREBASE_API_KEY",
       authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
       projectId: "YOUR_PROJECT_ID",
       storageBucket: "YOUR_PROJECT_ID.appspot.com",
       messagingSenderId: "SENDER_ID",
       appId: "APP_ID"
     }
   };
   ```

---

## 🤖 ESP32 / Raspberry Pi IoT Integration Guide

The web app emits a real-time JSON payload stream that can be consumed by an **ESP32 microcontroller** driving stepper motors or relay switches for physical prototype elevators.

### Sample ESP32 Arduino C++ Code Snippet:
```cpp
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

void setup() {
  Serial.begin(115200);
  WiFi.begin(ssid, password);
  
  pinMode(2, OUTPUT); // Relay/Motor Pin
}

void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin("https://YOUR_FIREBASE_PROJECT.firebaseio.com/elevator_status.json");
    int httpCode = http.GET();
    
    if (httpCode > 0) {
      String payload = http.getString();
      StaticJsonDocument<512> doc;
      deserializeJson(doc, payload);
      
      int currentFloor = doc["current_floor"];
      bool emergency = doc["emergency_active"];
      
      if (emergency) {
        digitalWrite(2, HIGH); // Emergency stop relay
      }
    }
    http.end();
  }
  delay(1000);
}
```

---

## 🌐 Deploying to GitHub Pages

1. Push your repository to GitHub.
2. In your GitHub repository, go to **Settings** -> **Pages**.
3. Under **Build and deployment**, select `Deploy from a branch`.
4. Choose the `main` branch and `/root` folder.
5. Click **Save**. Your site will be live at `https://your-username.github.io/voice-recognizing-elevator/` in a few minutes!

---

## 📄 License
This project is open source and available under the [MIT License](LICENSE).
