/* --- public/js/index.js --- */

class LoginController {
  constructor() {
    // 1. DOM Elements
    this.loginForm = document.getElementById("loginForm");
    this.emailInput = document.getElementById("email");
    this.passwordInput = document.getElementById("password");

    // The "Eye" icon for showing password
    this.togglePasswordBtn = document.querySelector(".toggle-password");

    // Close button (X)
    this.closeBtn = document.querySelector(".close-btn");

    // Container for error/success messages (You should add a <div id="messageBox"></div> in your HTML)
    this.messageBox = document.getElementById("messageBox");

    // 2. Initialize
    this.init();
  }

  init() {
    // Check if we are already logged in
    if (User.getCurrentUser()) {
      window.location.href = "dashboard.html";
      return;
    }

    this.setupEventListeners();
  }

  setupEventListeners() {
    // Form Submission
    if (this.loginForm) {
      this.loginForm.addEventListener("submit", (e) => this.handleLogin(e));
    }

    // Password Visibility Toggle
    if (this.togglePasswordBtn) {
      this.togglePasswordBtn.addEventListener("click", () =>
        this.togglePassword(),
      );
    }

    // Close Button Action
    if (this.closeBtn) {
      this.closeBtn.addEventListener("click", (e) => {
        e.preventDefault(); // Prevent jump if it's an <a> tag
        this.handleClose();
      });
    }
  }

  /**
   * Handles the actual API login process
   */
  async handleLogin(e) {
    e.preventDefault();
    this.clearMessage();

    const email = this.emailInput.value.trim();
    const password = this.passwordInput.value.trim();

    // Basic Validation
    if (!email || !password) {
      this.showMessage("Please fill in all fields.", "error");
      return;
    }

    // UI Loading State (Disable button to prevent double-clicks)
    const submitBtn = this.loginForm.querySelector("button[type='submit']");
    const originalText = submitBtn.innerText;
    submitBtn.disabled = true;
    submitBtn.innerText = "Signing in...";

    try {
      // Call the User class from classes.js
      const success = await User.login(email, password);

      if (success) {
        this.showMessage("Login successful! Redirecting...", "success");
        // Short delay to let user read the success message
        setTimeout(() => {
          window.location.href = "dashboard.html";
        }, 1000);
      } else {
        this.showMessage("Invalid email or password.", "error");
        submitBtn.disabled = false;
        submitBtn.innerText = originalText;
      }
    } catch (error) {
      console.error("Login Error:", error);
      this.showMessage("Server error. Please try again later.", "error");
      submitBtn.disabled = false;
      submitBtn.innerText = originalText;
    }
  }

  /**
   * Toggles input type between 'password' and 'text'
   */
  togglePassword() {
    const type =
      this.passwordInput.getAttribute("type") === "password"
        ? "text"
        : "password";
    this.passwordInput.setAttribute("type", type);

    // Optional: Toggle the icon opacity or change the icon class here for visual feedback
    this.togglePasswordBtn.style.opacity = type === "text" ? "1" : "0.5";
  }

  handleClose() {
    // If this is a modal on a landing page, hiding it is fine.
    // If this is a standalone page, you might want to redirect to a 'Home' page.
    if (confirm("Are you sure you want to close the login window?")) {
      const card =
        document.querySelector(".card") ||
        document.querySelector(".login-card");
      if (card) {
        card.style.display = "none";
        // Optional: Redirect to homepage if the card is closed
        // window.location.href = "/home";
      }
    }
  }

  // --- UI Helpers ---

  showMessage(text, type) {
    if (!this.messageBox) {
      // Fallback if no message container exists in HTML
      alert(text);
      return;
    }

    this.messageBox.innerText = text;
    this.messageBox.style.display = "block";

    // Simple styling based on type
    if (type === "error") {
      this.messageBox.style.color = "#721c24";
      this.messageBox.style.backgroundColor = "#f8d7da";
      this.messageBox.style.border = "1px solid #f5c6cb";
    } else {
      this.messageBox.style.color = "#155724";
      this.messageBox.style.backgroundColor = "#d4edda";
      this.messageBox.style.border = "1px solid #c3e6cb";
    }

    this.messageBox.style.padding = "10px";
    this.messageBox.style.marginBottom = "15px";
    this.messageBox.style.borderRadius = "4px";
  }

  clearMessage() {
    if (this.messageBox) {
      this.messageBox.style.display = "none";
      this.messageBox.innerText = "";
    }
  }
}

// Initialize when DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  new LoginController();
});
