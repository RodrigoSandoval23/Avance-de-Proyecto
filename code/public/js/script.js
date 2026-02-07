/* ==========================================================================
   AUTHENTICATION PAGE CONTROLLER
   Handles Login, UI Feedback, and Post-Registration Redirects.
   ========================================================================== */

class AuthController {
  constructor() {
    // 1. DOM Elements
    this.loginForm = document.getElementById("loginForm");
    this.emailInput = document.getElementById("email");
    this.passwordInput = document.getElementById("password");
    this.closeBtn = document.querySelector(".close-btn");

    // UI Feedback Elements
    this.successBanner = document.getElementById("successMessage");
    this.togglePasswordBtn = document.querySelector(".toggle-password");
    this.submitBtn = this.loginForm
      ? this.loginForm.querySelector("button[type='submit']")
      : null;

    // 2. Initialize
    this.init();
  }

  init() {
    // If user is already logged in, redirect to dashboard immediately
    if (User.getCurrentUser()) {
      window.location.replace("dashboard.html");
      return;
    }

    this.checkRedirectStatus();
    this.setupEventListeners();
  }

  /* =================================================================       
     LOGIC: URL & STATUS CHECKS
     ================================================================= */

  /**
   * Checks if the user arrived here after a successful registration.
   * e.g., index.html?status=success
   */
  checkRedirectStatus() {
    const urlParams = new URLSearchParams(window.location.search);

    if (urlParams.get("status") === "success") {
      if (this.successBanner) {
        this.successBanner.style.display = "flex"; // Show banner (flex handles icon alignment)

        // CLEANUP: Remove the query param from the URL so the message
        // doesn't persist if the user refreshes the page.
        window.history.replaceState(
          {},
          document.title,
          window.location.pathname,
        );
      }
    }
  }

  /* =================================================================       
     LOGIC: FORM SUBMISSION
     ================================================================= */

  async handleLogin(e) {
    e.preventDefault();

    const email = this.emailInput.value.trim();
    const password = this.passwordInput.value.trim();

    // 1. Client-Side Validation
    if (!email || !password) {
      alert("Please enter both email and password.");
      return;
    }

    // 2. UI Loading State (UX Best Practice)
    const originalText = this.submitBtn.innerText;
    this.submitBtn.disabled = true;
    this.submitBtn.innerText = "Authenticating...";

    try {
      // 3. API Call (Using User class from classes.js)
      const isAuthenticated = await User.login(email, password);

      if (isAuthenticated) {
        console.log("Login successful. Redirecting...");
        window.location.href = "dashboard.html";
      } else {
        alert("Invalid email or password. Please try again.");
        this.resetButton(originalText);
      }
    } catch (error) {
      console.error("System Error:", error);
      alert(
        "Unable to connect to the server. Please check your internet connection.",
      );
      this.resetButton(originalText);
    }
  }

  resetButton(originalText) {
    if (this.submitBtn) {
      this.submitBtn.disabled = false;
      this.submitBtn.innerText = originalText;
    }
  }

  /* =================================================================       
     LOGIC: UI INTERACTION
     ================================================================= */

  togglePasswordVisibility() {
    // Toggles between 'password' (dots) and 'text' (visible)
    const type =
      this.passwordInput.getAttribute("type") === "password"
        ? "text"
        : "password";
    this.passwordInput.setAttribute("type", type);

    // Visual feedback: dim the icon when password is shown
    this.togglePasswordBtn.style.opacity = type === "text" ? "1" : "0.5";
  }

  setupEventListeners() {
    // Login Submit
    if (this.loginForm) {
      this.loginForm.addEventListener("submit", (e) => this.handleLogin(e));
    }

    // Password Eye Icon
    if (this.togglePasswordBtn) {
      this.togglePasswordBtn.addEventListener("click", () =>
        this.togglePasswordVisibility(),
      );
    }

    // Close Button (Placeholder behavior)
    if (this.closeBtn) {
      this.closeBtn.addEventListener("click", () => {
        if (confirm("Are you sure you want to close the login window?")) {
          const card =
            document.querySelector(".login-card") ||
            document.querySelector(".card");
          if (card) card.style.display = "none";
        }
      });
    }
  }
}

// Initialize when DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  new AuthController();
});
