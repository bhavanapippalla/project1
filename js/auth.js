/**
 * AI Smart Elevator System - Authentication & Email/Password Verification
 * Supports Firebase Auth (Login, Signup, Email Verification & Password Reset)
 * and seamless fallback for offline demo testing.
 */

window.ElevatorAuth = {
  currentUser: null,
  role: "user", // "user" or "admin"

  init() {
    this.checkSession();
    this.bindEvents();
  },

  checkSession() {
    if (window.ElevatorDB && window.ElevatorDB.currentUser) {
      const u = window.ElevatorDB.currentUser;
      this.currentUser = {
        uid: u.uid,
        email: u.email,
        displayName: u.displayName || u.email.split("@")[0],
        role: u.role || (u.email?.includes("admin") ? "admin" : "user"),
        emailVerified: u.emailVerified ?? true,
        photoURL: u.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${u.email}`
      };
      this.role = this.currentUser.role;
    } else {
      const savedUser = localStorage.getItem("elevator_mock_user");
      if (savedUser) {
        try {
          this.currentUser = JSON.parse(savedUser);
          this.role = this.currentUser.role || "user";
        } catch (e) {
          this.currentUser = null;
        }
      }
    }
    this.updateUserInterface();
  },

  onAuthStateUpdated(user) {
    if (user) {
      this.currentUser = {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName || user.email.split("@")[0],
        role: user.email.includes("admin") ? "admin" : "user",
        emailVerified: Boolean(user.emailVerified),
        photoURL: user.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.email}`
      };
      this.role = this.currentUser.role;
    } else {
      this.currentUser = null;
      this.role = "user";
    }
    this.updateUserInterface();
  },

  // -------------------------------------------------------------
  // Sign In (Email & Password)
  // -------------------------------------------------------------
  async login(email, password) {
    if (!email || !password) {
      window.UI.showToast("Please enter both email and password.", "warning");
      return { success: false, error: "Missing fields" };
    }

    if (window.ElevatorDB && window.ElevatorDB.isLive) {
      try {
        const res = await window.ElevatorDB.auth.signInWithEmailAndPassword(email, password);
        const user = res.user;
        this.onAuthStateUpdated(user);

        if (!user.emailVerified) {
          window.UI.showToast(`Signed in! Note: Email is not verified yet. Check your inbox or click 'Resend Verification'.`, "warning");
        } else {
          window.UI.showToast(`Welcome back, ${user.displayName || user.email}!`, "success");
        }
        return { success: true, user: user };
      } catch (err) {
        window.UI.showToast(`Login failed: ${err.message}`, "error");
        return { success: false, error: err.message };
      }
    }

    // Demo Offline Mode Fallback
    const role = email.toLowerCase().includes("admin") ? "admin" : "user";
    const demoUser = {
      uid: "usr_" + Date.now(),
      email: email,
      displayName: email.split("@")[0],
      role: role,
      emailVerified: true,
      photoURL: `https://api.dicebear.com/7.x/bottts/svg?seed=${email}`
    };

    this.currentUser = demoUser;
    this.role = role;
    localStorage.setItem("elevator_mock_user", JSON.stringify(demoUser));
    this.updateUserInterface();
    window.UI.showToast(`Signed in as ${demoUser.displayName} (${role.toUpperCase()} Mode)`, "success");
    return { success: true, user: demoUser };
  },

  // -------------------------------------------------------------
  // Registration (Sign Up with Email Verification)
  // -------------------------------------------------------------
  async signup(name, email, password, confirmPassword, role = "user") {
    if (!name || !email || !password) {
      window.UI.showToast("Please fill in all required fields.", "warning");
      return { success: false, error: "Missing fields" };
    }

    if (password.length < 6) {
      window.UI.showToast("Password must be at least 6 characters long.", "warning");
      return { success: false, error: "Password too short" };
    }

    if (confirmPassword && password !== confirmPassword) {
      window.UI.showToast("Passwords do not match. Please check and try again.", "warning");
      return { success: false, error: "Password mismatch" };
    }

    if (window.ElevatorDB && window.ElevatorDB.isLive) {
      try {
        const res = await window.ElevatorDB.auth.createUserWithEmailAndPassword(email, password);
        const user = res.user;

        // Update User Profile Display Name
        await user.updateProfile({ displayName: name });

        // Send Email Verification Link via Firebase
        try {
          await user.sendEmailVerification();
          window.UI.showToast(`Account created! A verification link has been sent to ${email}.`, "success");
        } catch (verr) {
          console.warn("Failed to send verification email:", verr);
          window.UI.showToast("Account created! (Verification email could not be dispatched)", "info");
        }

        this.onAuthStateUpdated(user);
        return { success: true, user: user };
      } catch (err) {
        window.UI.showToast(`Registration failed: ${err.message}`, "error");
        return { success: false, error: err.message };
      }
    }

    // Demo Offline Signup
    const newUser = {
      uid: "usr_" + Date.now(),
      email: email,
      displayName: name,
      role: role,
      emailVerified: false,
      photoURL: `https://api.dicebear.com/7.x/bottts/svg?seed=${email}`
    };

    this.currentUser = newUser;
    this.role = role;
    localStorage.setItem("elevator_mock_user", JSON.stringify(newUser));
    this.updateUserInterface();
    window.UI.showToast(`[Demo Mode] Registration complete for ${name}! Verification link simulated.`, "success");
    return { success: true, user: newUser };
  },

  // -------------------------------------------------------------
  // Resend Email Verification Link
  // -------------------------------------------------------------
  async sendVerificationEmail() {
    if (window.ElevatorDB && window.ElevatorDB.isLive && window.ElevatorDB.auth.currentUser) {
      try {
        await window.ElevatorDB.auth.currentUser.sendEmailVerification();
        window.UI.showToast(`Verification link re-sent to ${window.ElevatorDB.auth.currentUser.email}`, "success");
        return { success: true };
      } catch (err) {
        window.UI.showToast(`Error sending verification email: ${err.message}`, "error");
        return { success: false, error: err.message };
      }
    }

    window.UI.showToast(`[Demo Mode] Verification email simulated for ${this.currentUser?.email || "user"}`, "info");
    if (this.currentUser) {
      this.currentUser.emailVerified = true;
      localStorage.setItem("elevator_mock_user", JSON.stringify(this.currentUser));
      this.updateUserInterface();
    }
    return { success: true };
  },

  // -------------------------------------------------------------
  // Reset Password via Email
  // -------------------------------------------------------------
  async resetPassword(email) {
    if (!email) {
      window.UI.showToast("Please enter your registered email address.", "warning");
      return { success: false };
    }

    if (window.ElevatorDB && window.ElevatorDB.isLive) {
      try {
        await window.ElevatorDB.auth.sendPasswordResetEmail(email);
        window.UI.showToast(`Password reset link dispatched to ${email}`, "success");
        return { success: true };
      } catch (err) {
        window.UI.showToast(`Password reset error: ${err.message}`, "error");
        return { success: false, error: err.message };
      }
    }

    window.UI.showToast(`[Demo Mode] Password reset email simulated for ${email}`, "info");
    return { success: true };
  },

  // -------------------------------------------------------------
  // Sign Out
  // -------------------------------------------------------------
  logout() {
    if (window.ElevatorDB && window.ElevatorDB.isLive && window.ElevatorDB.auth) {
      window.ElevatorDB.auth.signOut();
    }
    this.currentUser = null;
    this.role = "user";
    localStorage.removeItem("elevator_mock_user");
    this.updateUserInterface();
    window.UI.showToast("Signed out successfully", "info");
  },

  // -------------------------------------------------------------
  // UI & Badge Syncing
  // -------------------------------------------------------------
  updateUserInterface() {
    const userBadge = document.getElementById("nav-user-badge");
    const openAuthBtn = document.getElementById("btn-open-auth");
    const userNameEl = document.getElementById("user-name-display");
    const userRoleEl = document.getElementById("user-role-display");
    const userVerifiedEl = document.getElementById("user-verified-badge");
    const unverifiedBanner = document.getElementById("email-unverified-banner");
    const adminTabBtns = document.querySelectorAll(".admin-only");

    if (this.currentUser) {
      if (userNameEl) userNameEl.textContent = this.currentUser.displayName || this.currentUser.email;
      if (userRoleEl) {
        userRoleEl.textContent = this.role.toUpperCase();
        userRoleEl.className = `px-2 py-0.5 text-[10px] font-bold rounded-full ${this.role === "admin" ? "bg-rose-500/20 text-rose-400 border border-rose-500/40" : "bg-cyan-500/20 text-cyan-400 border border-cyan-500/40"}`;
      }

      if (userVerifiedEl) {
        if (this.currentUser.emailVerified) {
          userVerifiedEl.innerHTML = `<i class="fas fa-check-circle mr-1"></i> Verified`;
          userVerifiedEl.className = "px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40";
        } else {
          userVerifiedEl.innerHTML = `<i class="fas fa-exclamation-triangle mr-1"></i> Unverified`;
          userVerifiedEl.className = "px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/40 cursor-pointer";
          userVerifiedEl.title = "Click to resend verification email";
          userVerifiedEl.onclick = () => this.sendVerificationEmail();
        }
      }

      if (unverifiedBanner) {
        if (!this.currentUser.emailVerified) {
          unverifiedBanner.classList.remove("hidden");
        } else {
          unverifiedBanner.classList.add("hidden");
        }
      }

      if (userBadge) userBadge.classList.remove("hidden");
      if (openAuthBtn) openAuthBtn.classList.add("hidden");
    } else {
      if (userBadge) userBadge.classList.add("hidden");
      if (openAuthBtn) openAuthBtn.classList.remove("hidden");
      if (unverifiedBanner) unverifiedBanner.classList.add("hidden");
    }

    // Toggle Admin Only Elements
    adminTabBtns.forEach(el => {
      if (this.role === "admin") {
        el.classList.remove("hidden");
      } else {
        el.classList.add("hidden");
      }
    });
  },

  // -------------------------------------------------------------
  // Helpers: Password Toggle & Strength Meter
  // -------------------------------------------------------------
  togglePasswordVisibility(inputId, iconId) {
    const input = document.getElementById(inputId);
    const icon = document.getElementById(iconId);
    if (!input || !icon) return;

    if (input.type === "password") {
      input.type = "text";
      icon.className = "fas fa-eye-slash text-cyan-400";
    } else {
      input.type = "password";
      icon.className = "fas fa-eye text-slate-400 hover:text-cyan-400";
    }
  },

  updatePasswordStrength(password) {
    const bar = document.getElementById("signup-pwd-strength-bar");
    const text = document.getElementById("signup-pwd-strength-text");
    if (!bar || !text) return;

    let score = 0;
    if (password.length >= 6) score += 25;
    if (password.length >= 10) score += 25;
    if (/[A-Z]/.test(password)) score += 20;
    if (/[0-9]/.test(password)) score += 15;
    if (/[^A-Za-z0-9]/.test(password)) score += 15;

    bar.style.width = score + "%";
    if (score < 40) {
      bar.className = "h-full transition-all duration-300 rounded-full bg-rose-500";
      text.textContent = "Weak Password";
      text.className = "text-[10px] text-rose-400 font-mono";
    } else if (score < 75) {
      bar.className = "h-full transition-all duration-300 rounded-full bg-amber-500";
      text.textContent = "Medium Strength";
      text.className = "text-[10px] text-amber-400 font-mono";
    } else {
      bar.className = "h-full transition-all duration-300 rounded-full bg-emerald-500";
      text.textContent = "Strong Password";
      text.className = "text-[10px] text-emerald-400 font-mono";
    }
  },

  bindEvents() {
    // Forms
    const loginForm = document.getElementById("login-form");
    const signupForm = document.getElementById("signup-form");
    const forgotForm = document.getElementById("forgot-form");

    if (loginForm) {
      loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = document.getElementById("login-email").value.trim();
        const pass = document.getElementById("login-password").value;
        const res = await this.login(email, pass);
        if (res.success) window.UI.closeModal("auth-modal");
      });
    }

    if (signupForm) {
      signupForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const name = document.getElementById("signup-name").value.trim();
        const email = document.getElementById("signup-email").value.trim();
        const pass = document.getElementById("signup-password").value;
        const confirmPass = document.getElementById("signup-confirm-password")?.value;
        const role = document.getElementById("signup-role").value;
        const res = await this.signup(name, email, pass, confirmPass, role);
        if (res.success) window.UI.closeModal("auth-modal");
      });

      const signupPwd = document.getElementById("signup-password");
      if (signupPwd) {
        signupPwd.addEventListener("input", (e) => this.updatePasswordStrength(e.target.value));
      }
    }

    if (forgotForm) {
      forgotForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = document.getElementById("forgot-email").value.trim();
        const res = await this.resetPassword(email);
        if (res.success) window.UI.closeModal("auth-modal");
      });
    }
  }
};
