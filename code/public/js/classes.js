/* --- public/js/classes.js --- */

/**
 * API Class
 * Static utility class to handle all HTTP communication with the backend.
 * Centralizes configuration, authentication headers, and error handling.
 */
class API {
  // Base endpoint for all API requests
  static BASE_URL = "/api";

  /**
   * Constructs the HTTP headers for requests.
   * Automatically injects the JWT 'Authorization' header if a token exists in LocalStorage.
   * @returns {Object} Headers object.
   */
  static getHeaders() {
    const headers = { "Content-Type": "application/json" };
    const token = localStorage.getItem("authToken");
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return headers;
  }

  /**
   * Internal helper to execute the fetch request.
   * Handles JSON parsing and global error scenarios (e.g., 401 Unauthorized).
   *
   * @param {string} endpoint - The API endpoint (e.g., '/login').
   * @param {string} method - HTTP method (GET, POST, etc.).
   * @param {Object|null} data - The payload for the request body.
   * @returns {Promise<Object>} The JSON response or an error object.
   */
  static async _request(endpoint, method, data = null) {
    const url = `${this.BASE_URL}${endpoint}`;
    const options = { method: method, headers: this.getHeaders() };

    // Serialize data if present
    if (data) options.body = JSON.stringify(data);

    try {
      const response = await fetch(url, options);

      // Global Interceptor: Handle Unauthorized/Forbidden access
      if (response.status === 401 || response.status === 403) {
        // Prevent infinite loops if the error occurs during login itself
        if (!endpoint.includes("login")) User.logout();
      }
      return await response.json();
    } catch (error) {
      console.error("API Error:", error);
      // Return a unified error structure for the UI to handle gracefully
      return { success: false, message: "Network Error" };
    }
  }

  // --- Convenience Wrappers ---

  static async get(endpoint) {
    return this._request(endpoint, "GET");
  }
  static async post(endpoint, data) {
    return this._request(endpoint, "POST", data);
  }
  static async put(endpoint, data) {
    return this._request(endpoint, "PUT", data);
  }
  static async delete(endpoint) {
    return this._request(endpoint, "DELETE");
  }
}

/**
 * User Class
 * Manages authentication state, session persistence, and user actions.
 */
class User {
  static async login(email, password) {
    const result = await API.post("/login", { email, password });
    if (result.success) {
      localStorage.setItem("authToken", result.token);
      localStorage.setItem("currentUser", JSON.stringify(result.user));
      return true;
    }
    return false;
  }

  // THIS IS THE MISSING FUNCTION CAUSING YOUR ERROR
  static async register(userData) {
    const result = await API.post("/register", userData);
    if (result.success) {
      // Save Token so user is immediately logged in after signup
      localStorage.setItem("authToken", result.token);
      localStorage.setItem("currentUser", JSON.stringify(result.user));
      return true;
    }
    // If API returns an error message, throw it so signup.js can catch it
    throw new Error(result.message || "Registration failed");
  }

  static logout() {
    localStorage.removeItem("authToken");
    localStorage.removeItem("currentUser");
    window.location.href = "index.html";
  }

  static getCurrentUser() {
    return JSON.parse(localStorage.getItem("currentUser"));
  }
}

/**
 * Vehicle Class
 * Represents a vehicle entity. Handles data fetching, updates,
 * state transitions, and DOM rendering for the UI card.
 */
class Vehicle {
  /**
   * @param {Object} data - Raw vehicle data object from the API.
   */
  constructor(data) {
    // Copy all properties from data to this instance
    Object.assign(this, data);
  }

  /**
   * Converts internal status codes to human-readable (Spanish) labels.
   * @returns {string} The display label.
   */
  getStatusLabel() {
    const labels = {
      reception: "Recepción",
      "in-progress": "En trabajo",
      ready: "Listo",
    };
    return labels[this.status] || this.status;
  }

  // --- NEW METHOD FOR ADVANCING STAGE ---
  /**
   * Moves the vehicle to the next workflow stage.
   * @param {Array} quoteItems - Optional items to add to the quote during transition.
   * @returns {Promise<boolean>}
   */
  async advanceStage(quoteItems = []) {
    const result = await API.post(`/vehicles/next-stage/${this.id}`, {
      quoteItems,
    });
    if (result.success) {
      // Update local instance status to reflect backend change
      this.status = result.newStatus;
      return true;
    }
    throw new Error(result.message);
  }

  /**
   * Static: Fetches all vehicles from the backend.
   * @returns {Promise<Vehicle[]>} Array of Vehicle instances.
   */
  static async fetchAll() {
    const data = await API.get("/vehicles");
    return Array.isArray(data) ? data.map((v) => new Vehicle(v)) : [];
  }

  /**
   * Static: Creates a new vehicle.
   * @param {Object} data - Vehicle form data.
   * @returns {Promise<Vehicle>} The newly created instance.
   */
  static async create(data) {
    const res = await API.post("/vehicles/add", data);
    if (res.success) return new Vehicle(res.vehicle);
    throw new Error(res.message);
  }

  /**
   * Updates the current vehicle instance.
   * @param {Object} data - Fields to update.
   * @returns {Promise<boolean>}
   */
  async saveUpdates(data) {
    const res = await API.put(`/vehicles/${this.id}`, data);
    if (res.success) {
      Object.assign(this, res.vehicle);
      return true;
    }
    return false;
  }

  /**
   * Soft deletes the vehicle.
   * @returns {Promise<boolean>}
   */
  async delete() {
    const res = await API.delete(`/vehicles/${this.id}`);
    return res.success;
  }

  // Helper for UI Text
  /**
   * Determines the label for the "Next Step" button based on current status.
   */
  getNextStageLabel() {
    if (this.status === "reception") return "Create Quote & Start";
    if (this.status === "in-progress") return "Mark as Ready";
    return "Completed";
  }

  /**
   * Generates the HTML card element for the dashboard.
   * @returns {HTMLElement} The constructed div element.
   */
  renderCard() {
    const div = document.createElement("div");
    div.className = "vehicle-card";
    div.setAttribute("data-status", this.status);

    // --- BUTTON LOGIC ---
    let actionButton = "";
    if (this.status !== "ready") {
      actionButton = `
        <button class="advance-btn" onclick="app.initAdvanceStage(${this.id})">
           ${this.getNextStageLabel()} &rarr;
        </button>`;
    }

    // Construct the card HTML structure
    div.innerHTML = `
      <div class="card-header">
        <span class="plate-number">${this.plate}</span>
        <div class="status-badge ${this.status} translate">${this.getStatusLabel()}</div>
      </div>
      <div class="card-body">
        <h3 class="vehicle-model">${this.make} ${this.model}</h3>
        <p class="client-name"><span class="translate">Owner</span>: ${this.client}</p>
      </div>
      <div class="card-footer" style="display:flex; justify-content:space-between; gap:10px;">
        <button class="view-btn" onclick="app.openDetailModal(${this.id})">
           <span class="translate">Ver Detalles</span>
        </button>
        ${actionButton}
      </div>`;
    return div;
  }

  /**
   * REDEFINITION: getStatusLabel
   * Note: This method appears to be duplicated in the source.
   * It provides the same functionality as the method above.
   */
  getStatusLabel() {
    const labels = {
      reception: "Recepción",
      "in-progress": "En trabajo",
      ready: "Listo",
    };
    return labels[this.status] || this.status;
  }

  /**
   * REDEFINITION: advanceStage
   * Note: This method appears to be duplicated in the source.
   */
  async advanceStage(quoteItems = []) {
    const result = await API.post(`/vehicles/next-stage/${this.id}`, {
      quoteItems,
    });
    if (result.success) {
      this.status = result.newStatus;
      return true;
    }
    throw new Error(result.message);
  }

  // New helper to fetch ticket data
  /**
   * Retrieves specific ticket details for printing/viewing.
   * @returns {Promise<Object>} Ticket data.
   */
  async fetchTicketData() {
    const result = await API.get(`/vehicles/ticket/${this.id}`);
    if (result.success) return result;
    throw new Error(result.message);
  }

  // Helper for UI Text
  /**
   * REDEFINITION: getNextStageLabel
   * Duplicate method definition.
   */
  getNextStageLabel() {
    if (this.status === "reception") return "Create Quote & Start";
    if (this.status === "in-progress") return "Mark as Ready";
    return "Completed"; // Should not be seen
  }

  /**
   * REDEFINITION: renderCard
   * Note: This version overrides the previous renderCard method.
   * It includes logic for the "Download Ticket" button when status is 'ready'.
   */
  renderCard() {
    const div = document.createElement("div");
    div.className = "vehicle-card";
    div.setAttribute("data-status", this.status);

    // --- BUTTON LOGIC ---
    let actionButton = "";

    if (this.status === "ready") {
      // NEW: Improved Download Button
      // Uses a flex layout for centering, a modern SVG icon, and a hover effect
      actionButton = `
        <button class="advance-btn download-btn" onclick="app.downloadTicket(${this.id})">
           <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 6px;">
             <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
             <polyline points="7 10 12 15 17 10"></polyline>
             <line x1="12" y1="15" x2="12" y2="3"></line>
           </svg>
           Download Ticket
        </button>`;
    } else {
      // Standard Advance Stage Button for non-ready states
      actionButton = `
        <button class="advance-btn" onclick="app.initAdvanceStage(${this.id})">
           ${this.getNextStageLabel()} &rarr;
        </button>`;
    }

    // Construct the card HTML structure (with updated footer buttons)
    div.innerHTML = `
      <div class="card-header">
        <span class="plate-number">${this.plate}</span>
        <div class="status-badge ${this.status} translate">${this.getStatusLabel()}</div>
      </div>
      <div class="card-body">
        <h3 class="vehicle-model">${this.make} ${this.model}</h3>
        <p class="client-name"><span class="translate">Owner</span>: ${this.client}</p>
      </div>
      <div class="card-footer" style="display:flex; justify-content:space-between; gap:10px;">
        <button class="view-btn" onclick="app.openDetailModal(${this.id})">
           <span class="translate">Details</span>
        </button>
        ${actionButton}
      </div>`;
    return div;
  }
}
