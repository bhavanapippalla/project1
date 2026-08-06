/**
 * AI Smart Elevator System - Voice Recognition & Speech Synthesis Engine
 * Uses browser Web Speech API for voice command parsing and real-time voice feedback.
 */

window.ElevatorSpeech = {
  recognition: null,
  synthesis: window.speechSynthesis,
  isListening: false,
  isSupported: false,

  init() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (SpeechRecognition) {
      this.isSupported = true;
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.lang = window.SMART_ELEVATOR_CONFIG.voice.language || "en-US";

      this.recognition.onstart = () => {
        this.isListening = true;
        this.updateOrbUI(true);
        window.UI.showToast("Voice AI Listening...", "info");
      };

      this.recognition.onresult = (event) => {
        let interimTranscript = "";
        let finalTranscript = "";

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        const activeText = finalTranscript || interimTranscript;
        this.updateTranscriptUI(activeText);

        if (finalTranscript) {
          this.processCommand(finalTranscript);
        }
      };

      this.recognition.onerror = (event) => {
        console.warn("Speech recognition error:", event.error);
        this.updateOrbUI(false);
        this.isListening = false;
        if (event.error === "not-allowed") {
          window.UI.showToast("Microphone permission denied. Please allow microphone access.", "error");
        }
      };

      this.recognition.onend = () => {
        this.isListening = false;
        this.updateOrbUI(false);
      };
    } else {
      console.warn("Web Speech API is not supported in this browser.");
      this.isSupported = false;
      const statusText = document.getElementById("voice-status-text");
      if (statusText) statusText.textContent = "Voice API Unsupported";
    }
  },

  toggleListening() {
    if (!this.isSupported) {
      window.UI.showToast("Web Speech API not supported on this browser. Use manual input box below.", "warning");
      return;
    }

    if (this.isListening) {
      this.stopListening();
    } else {
      this.startListening();
    }
  },

  startListening() {
    if (this.recognition && !this.isListening) {
      try {
        this.recognition.start();
      } catch (e) {
        console.warn("Error starting speech recognition", e);
      }
    }
  },

  stopListening() {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {
        console.warn("Error stopping speech recognition", e);
      }
    }
  },

  updateOrbUI(listening) {
    const orb = document.getElementById("voice-mic-orb");
    const statusText = document.getElementById("voice-status-text");
    const pulseBadge = document.getElementById("voice-pulse-badge");

    if (orb) {
      if (listening) {
        orb.classList.add("listening");
        if (statusText) statusText.textContent = "Listening...";
        if (pulseBadge) pulseBadge.classList.replace("bg-gray-500", "bg-rose-500");
      } else {
        orb.classList.remove("listening");
        if (statusText) statusText.textContent = "Click Mic to Speak";
        if (pulseBadge) pulseBadge.classList.replace("bg-rose-500", "bg-gray-500");
      }
    }
  },

  updateTranscriptUI(text) {
    const transcriptEl = document.getElementById("live-voice-transcript");
    if (transcriptEl) {
      transcriptEl.textContent = text ? `"${text}"` : 'Listening for command... e.g. "Go to Floor 3"';
    }
  },

  // NLP Command Parser & Intent Extraction
  processCommand(rawText, source = "Voice") {
    const text = rawText.toLowerCase().trim();
    console.log(`🎙️ Processing ${source} Command: "${text}"`);
    
    // Play voice feedback echo
    const config = window.SMART_ELEVATOR_CONFIG;

    // 1. Floor Navigation Intent Matching
    const floorMatch = this.extractFloorIntent(text);
    if (floorMatch !== null) {
      const targetConfig = config.floors.find(f => f.level === floorMatch);
      const floorLabel = targetConfig ? targetConfig.label : `Floor ${floorMatch}`;

      this.speak(`Command accepted. Moving to ${floorLabel}.`);
      window.ElevatorEngine.goToFloor(floorMatch, source, text);
      return;
    }

    // 2. Door Control Intents
    if (text.includes("open door") || text.includes("open the door") || text.includes("door open")) {
      this.speak("Opening doors.");
      window.ElevatorEngine.openDoor(source, text);
      return;
    }

    if (text.includes("close door") || text.includes("close the door") || text.includes("door close")) {
      this.speak("Closing doors.");
      window.ElevatorEngine.closeDoor(source, text);
      return;
    }

    // 3. Emergency & Stop Intents
    if (text.includes("emergency") || text.includes("help") || text.includes("sos") || text.includes("danger") || text.includes("alarm")) {
      this.speak("Emergency alert initiated. Elevator stopping immediately at nearest safety lock.");
      window.ElevatorEngine.triggerEmergency(source, text);
      return;
    }

    if (text.includes("stop") || text.includes("halt") || text.includes("pause")) {
      this.speak("Elevator motion stopped.");
      window.ElevatorEngine.stop(source, text);
      return;
    }

    // 4. Status Query
    if (text.includes("status") || text.includes("where are you") || text.includes("current floor")) {
      const current = window.ElevatorEngine.currentFloor;
      const targetObj = config.floors.find(f => f.level === current);
      const label = targetObj ? targetObj.label : `Floor ${current}`;
      this.speak(`Elevator is currently at ${label}. Status is nominal.`);
      window.UI.showToast(`Elevator at ${label}`, "info");
      return;
    }

    // Unrecognized Command
    this.speak("Command not recognized. Please specify floor number or door action.");
    window.UI.showToast(`Unrecognized command: "${rawText}"`, "warning");
  },

  // Helper to resolve spoken text to floor level (-1 to 5)
  extractFloorIntent(text) {
    const config = window.SMART_ELEVATOR_CONFIG;

    for (const floor of config.floors) {
      if (text.includes(`floor ${floor.level}`) || text.includes(`level ${floor.level}`)) {
        return floor.level;
      }
      for (const alias of floor.alias) {
        if (text.includes(alias)) {
          return floor.level;
        }
      }
    }

    // Regex check for numeric digits
    const match = text.match(/(?:floor|level|to|number|go to)\s*(-?\d+)/i);
    if (match && match[1]) {
      const val = parseInt(match[1], 10);
      if (val >= -1 && val <= 5) return val;
    }

    return null;
  },

  // Voice Feedback (SpeechSynthesis)
  speak(text) {
    if (!window.SMART_ELEVATOR_CONFIG.voice.audioFeedbackEnabled) return;
    if (!this.synthesis) return;

    // Cancel current speaking
    this.synthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.pitch = window.SMART_ELEVATOR_CONFIG.voice.pitch || 1.0;
    utterance.rate = window.SMART_ELEVATOR_CONFIG.voice.rate || 1.0;
    utterance.volume = window.SMART_ELEVATOR_CONFIG.voice.volume || 1.0;

    // Pick preferred voice (Google UK English Female / Natural AI voice if available)
    const voices = this.synthesis.getVoices();
    const preferredVoice = voices.find(v => v.name.includes("Google") || v.name.includes("Natural") || v.lang.startsWith("en"));
    if (preferredVoice) utterance.voice = preferredVoice;

    this.synthesis.speak(utterance);
  }
};
