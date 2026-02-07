/* ==========================================================================
   SIGNUP PAGE CONTROLLER
   Handles Registration, Validation, and UI Feedback.
   ========================================================================== */

class SignupController {
  constructor() {
    // 1. Cache DOM Elements
    this.form = document.getElementById("signupForm");
    this.closeBtn = document.querySelector(".close-btn");

    // Inputs
    this.inputs = {
      fullname: document.getElementById("fullname"),
      email: document.getElementById("email"),
      role: document.getElementById("role"),
      phone: document.getElementById("phone"),
      password: document.getElementById("password"),
      confirmPassword: document.getElementById("confirm-password"),
    };

    // Submit Button (for loading state)
    this.submitBtn = this.form
      ? this.form.querySelector("button[type='submit']")
      : null;

    // 2. Initialize
    this.init();
  }

  init() {
    // If user is already logged in, they shouldn't be here
    if (User.getCurrentUser()) {
      window.location.replace("dashboard.html");
      return;
    }

    this.setupEventListeners();
  }

  /* =================================================================       
     LOGIC: FORM SUBMISSION & VALIDATION
     ================================================================= */

  async handleSignup(e) {
    e.preventDefault();

    // 1. Gather Data
    const data = {
      name: this.inputs.fullname.value.trim(),
      email: this.inputs.email.value.trim(),
      role: this.inputs.role.value,
      phone: this.inputs.phone.value.trim(),
      password: this.inputs.password.value,
      confirm: this.inputs.confirmPassword.value,
    };

    // 2. Run Validations
    const error = this.validate(data);
    if (error) {
      alert(error);
      return;
    }

    // 3. Set Loading State (UX)
    const originalBtnText = this.submitBtn.innerText;
    this.setLoading(true, "Creating Account...");

    try {
      // 4. API Request
      // We remove 'confirm' because the API likely doesn't need it
      const apiPayload = {
        name: data.name,
        email: data.email,
        role: data.role,
        phone: data.phone,
        password: data.password,
      };

      await User.register(apiPayload);

      // 5. Success Handler
      // Redirect to login page with a query param to show a success banner
      window.location.href = "index.html?status=success";
    } catch (err) {
      // 6. Error Handler
      console.error("Registration Error:", err);
      // Display the specific error from the server (e.g., "Email already in use")
      alert(err.message || "Registration failed. Please try again.");
      this.setLoading(false, originalBtnText);
    }
  }

  /**
   * Validates form data. Returns an error string or null if valid.
   */
  validate(data) {
    // Empty Fields
    if (
      !data.name ||
      !data.email ||
      !data.role ||
      !data.phone ||
      !data.password
    ) {
      return "Please fill in all required fields.";
    }

    // Phone Format (Strictly 10 digits)
    const phoneRegex = /^[0-9]{10}$/;
    if (!phoneRegex.test(data.phone)) {
      return "Phone number must be exactly 10 numeric digits.";
    }

    // Password Length
    if (data.password.length < 6) {
      return "Password should be at least 6 characters long.";
    }

    // Password Matching
    if (data.password !== data.confirm) {
      return "Passwords do not match.";
    }

    return null; // No errors
  }

  setLoading(isLoading, text) {
    if (this.submitBtn) {
      this.submitBtn.disabled = isLoading;
      this.submitBtn.innerText = text;
    }
  }

  /* =================================================================       
     LOGIC: UI INTERACTION
     ================================================================= */

  /**
   * Generic password toggle function.
   * Finds the input associated with the clicked icon.
   */
  togglePasswordVisibility(iconBtn) {
    // Assumes the icon is inside a wrapper (like .password-group)
    // and the input is a sibling within that wrapper.
    const wrapper = iconBtn.parentElement;
    const input = wrapper.querySelector("input");

    if (input) {
      const type =
        input.getAttribute("type") === "password" ? "text" : "password";
      input.setAttribute("type", type);

      // Visual feedback (dim icon when visible)
      iconBtn.style.opacity = type === "text" ? "1" : "0.5";
    }
  }

  setupEventListeners() {
    // Form Submit
    if (this.form) {
      this.form.addEventListener("submit", (e) => this.handleSignup(e));
    }

    // Password Toggles (Handles multiple eye icons if present)
    document.querySelectorAll(".toggle-password").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        // Prevent form submission if button is inside form
        e.preventDefault();
        this.togglePasswordVisibility(btn);
      });
    });

    // Close Button
    if (this.closeBtn) {
      this.closeBtn.addEventListener("click", () => {
        if (confirm("Are you sure you want to close the signup window?")) {
          // If this is a modal:
          const card = document.querySelector(".card");
          if (card) card.style.display = "none";
          // If this is a page, you might want: window.location.href = 'index.html';
        }
      });
    }
  }
}

// Initialize when DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  new SignupController();
});
