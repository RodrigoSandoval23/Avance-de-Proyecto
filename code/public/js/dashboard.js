/* --- public/js/dashboard.js --- */

/**
 * DashboardApp Class
 * Main controller for the application dashboard.
 * Handles DOM manipulation, event listeners, modal management,
 * and orchestrates the data flow between the User/Vehicle classes and the UI.
 */
class DashboardApp {
  /**
   * Initializes the application instance.
   * Checks authentication status and selects necessary DOM elements.
   */
  constructor() {
    // 1. Authentication Check
    const currentUser = User.getCurrentUser();
    if (!currentUser) {
      window.location.href = "index.html";
      return;
    }

    // 2. State Initialization
    this.vehicles = [];
    this.activeVehicleId = null; // Track which vehicle is currently being processed (e.g., quoting)

    // 3. DOM Element Selection
    this.vehicleGrid = document.getElementById("vehicleGrid");

    // -- Detail/Edit Modal Elements --
    this.detailModal = document.getElementById("vehicleModal");
    this.detailModalContent = document.getElementById("modalBody");
    this.detailModalTitle = document.getElementById("modalTitle");
    this.closeDetailBtn = document.getElementById("closeDetailModal");

    // -- Add Vehicle Modal Elements --
    this.addModal = document.getElementById("addVehicleModal");
    this.addForm = document.getElementById("addVehicleForm");
    this.closeAddBtn = document.getElementById("closeAddModal");
    this.openAddBtn = document.querySelector(".add-vehicle-btn");

    // -- Quote/Workflow Modal Elements --
    this.quoteModal = document.getElementById("quoteModal");
    this.quoteItemsContainer = document.getElementById("quoteItemsContainer");
    this.quoteTotalDisplay = document.getElementById("quoteTotalDisplay");

    // -- System Controls --
    this.logoutBtn = document.getElementById("logoutBtn");
    this.langBtn = document.getElementById("langToggleBtn");

    // NOTE: Redundant authentication check and variable initialization found in source.
    // Kept to maintain code integrity as requested.
    if (!currentUser) {
      window.location.href = "index.html";
      return;
    }

    this.vehicles = [];
    this.activeVehicleId = null;
    this.vehicleGrid = document.getElementById("vehicleGrid");

    // Start the app lifecycle
    this.init();
  }

  /**
   * Async bootstrap function.
   * Loads initial data and binds events.
   */
  async init() {
    await this.loadData();
    this.setupEventListeners();
    this.renderGrid("all");
  }

  /**
   * Fetches the list of vehicles from the API via the Vehicle class.
   */
  async loadData() {
    try {
      this.vehicles = await Vehicle.fetchAll();
    } catch (error) {
      console.error("Failed to load vehicles:", error);
    }
  }

  /**
   * Reloads data from the server and re-renders the grid
   * based on the currently active status tab.
   */
  async refreshGrid() {
    await this.loadData();
    const activeTab = document.querySelector(".tab-btn.active");
    const status = activeTab ? activeTab.dataset.status : "all";
    this.renderGrid(status);
  }

  /**
   * Renders vehicle cards into the grid container.
   * @param {string} filterStatus - The status to filter by ('all', 'reception', 'in-progress', 'ready').
   */
  renderGrid(filterStatus = "all") {
    this.vehicleGrid.innerHTML = "";

    // Filter vehicles based on the selected tab
    const filtered =
      filterStatus === "all"
        ? this.vehicles
        : this.vehicles.filter((v) => v.status === filterStatus);

    // Handle Empty State
    if (filtered.length === 0) {
      this.vehicleGrid.innerHTML = `<div class="empty-state"><p>No vehicles found.</p></div>`;
      return;
    }

    // Render cards using the Vehicle class method
    filtered.forEach((vehicle) =>
      this.vehicleGrid.appendChild(vehicle.renderCard()),
    );

    // Re-trigger translation if the I18n library is active
    if (typeof translator !== "undefined")
      translator.updateNewElements(this.vehicleGrid);
  }

  // --- NEW: ADVANCE STAGE LOGIC ---

  /**
   * Handles the logic when a user clicks "Next Stage".
   * - If Reception: Opens Quote Modal.
   * - If In-Progress: Prompts to mark as Ready.
   * @param {number} id - The Vehicle ID.
   */
  initAdvanceStage(id) {
    const vehicle = this.vehicles.find((v) => v.id == id);
    if (!vehicle) return;

    if (vehicle.status === "reception") {
      this.activeVehicleId = id;
      this.openQuoteModal();
    } else {
      if (confirm("Mark this vehicle as READY?")) {
        this.processAdvance(vehicle, []);
      }
    }
  }

  /**
   * Prepares and displays the Quoting Modal.
   */
  openQuoteModal() {
    this.quoteItemsContainer.innerHTML = "";
    this.addQuoteRow(); // Add one empty row by default
    this.updateQuoteTotal();
    this.quoteModal.style.display = "flex";
  }

  /**
   * Dynamically adds a new input row (Service + Cost) to the DOM.
   */
  addQuoteRow() {
    const row = document.createElement("div");
    row.className = "quote-row";
    row.style.cssText = "display: flex; gap: 10px; margin-bottom: 10px;";

    // Inject inputs and a remove button
    row.innerHTML = `
      <input type="text" placeholder="Service" class="quote-concept" style="flex:2; padding:10px;">
      <input type="number" placeholder="Cost" class="quote-cost" oninput="app.updateQuoteTotal()" style="flex:1; padding:10px;">
      <button type="button" onclick="this.parentElement.remove(); app.updateQuoteTotal()" style="background:#e53e3e; color:white; border:none; padding:5px 12px; cursor:pointer;">&times;</button>
    `;
    this.quoteItemsContainer.appendChild(row);
  }

  /**
   * Calculates the sum of all visible cost inputs in real-time.
   */
  updateQuoteTotal() {
    const costs = document.querySelectorAll(".quote-cost");
    let total = 0;
    costs.forEach((input) => (total += parseFloat(input.value) || 0));
    if (this.quoteTotalDisplay)
      this.quoteTotalDisplay.innerText = `$${total.toFixed(2)}`;
  }

  /**
   * Validates quote inputs and triggers the status update.
   */
  async submitQuote() {
    const rows = document.querySelectorAll(".quote-row");
    const items = [];

    // Extract values from DOM
    rows.forEach((row) => {
      const concept = row.querySelector(".quote-concept").value.trim();
      const cost = parseFloat(row.querySelector(".quote-cost").value);
      if (concept && cost > 0) items.push({ concept, cost });
    });

    if (items.length === 0) {
      alert("Please add at least one item.");
      return;
    }

    const vehicle = this.vehicles.find((v) => v.id == this.activeVehicleId);
    await this.processAdvance(vehicle, items);
    this.quoteModal.style.display = "none";
  }

  /**
   * Calls the API to update the vehicle status and saves the quote.
   * @param {Vehicle} vehicle
   * @param {Array} quoteItems
   */
  async processAdvance(vehicle, quoteItems) {
    try {
      await vehicle.advanceStage(quoteItems);
      alert("Status updated successfully!");
      await this.refreshGrid();
    } catch (error) {
      alert("Error: " + error.message);
    }
  }

  // --- EXISTING MODAL LOGIC (Edit/Delete) ---

  /**
   * Opens the generic modal populated with the specific vehicle's edit form.
   * @param {number} id
   */
  openDetailModal(id) {
    const vehicle = this.vehicles.find((v) => v.id == id);
    if (!vehicle) return;

    this.detailModalTitle.innerText = `Manage Vehicle #${vehicle.id}`;

    // Inject Edit Form HTML
    this.detailModalContent.innerHTML = `
        <form id="editVehicleForm">
            <div class="detail-grid">
                <div class="detail-item"><span class="detail-label">Make</span><input type="text" id="editMake" value="${vehicle.make}" class="edit-input" required></div>
                <div class="detail-item"><span class="detail-label">Model</span><input type="text" id="editModel" value="${vehicle.model}" class="edit-input" required></div>
                <div class="detail-item"><span class="detail-label">Plate</span><input type="text" id="editPlate" value="${vehicle.plate}" class="edit-input" maxlength="7" required></div>
                <div class="detail-item"><span class="detail-label">Client</span><input type="text" id="editClient" value="${vehicle.client}" class="edit-input" required></div>
                <div class="detail-item"><span class="detail-label">Phone</span><input type="text" id="editPhone" value="${vehicle.phone}" class="edit-input" maxlength="10" required></div>
            </div>
            <div class="modal-actions">
                <button type="button" class="delete-btn" id="btnDeleteVehicle">Delete</button>
                <button type="submit" class="save-status-btn">Save</button>
            </div>
        </form>`;
    this.detailModal.style.display = "flex";

    // Bind dynamic events for the newly created form
    document
      .getElementById("editVehicleForm")
      .addEventListener("submit", async (e) => {
        e.preventDefault();
        await this.handleEditSubmit(vehicle);
      });
    document
      .getElementById("btnDeleteVehicle")
      .addEventListener("click", () => this.handleDelete(vehicle.id));
  }

  /**
   * Handles the submission of the vehicle update form.
   * Validates input before sending to API.
   */
  async handleEditSubmit(vehicle) {
    const updates = {
      make: document.getElementById("editMake").value.trim(),
      model: document.getElementById("editModel").value.trim(),
      plate: document.getElementById("editPlate").value.trim().toUpperCase(),
      client: document.getElementById("editClient").value.trim(),
      phone: document.getElementById("editPhone").value.trim(),
      status: vehicle.status, // Keep existing status
    };

    // Basic validation
    if (updates.plate.length !== 7 || !/^[0-9]{10}$/.test(updates.phone))
      return alert("Invalid data.");

    const success = await vehicle.saveUpdates(updates);
    if (success) {
      alert("Updated!");
      this.detailModal.style.display = "none";
      await this.refreshGrid();
    }
  }

  /**
   * Handles deletion of a vehicle.
   */
  async handleDelete(id) {
    if (confirm("Delete this vehicle?")) {
      const vehicle = this.vehicles.find((v) => v.id == id);
      if (vehicle && (await vehicle.delete())) {
        alert("Deleted.");
        this.detailModal.style.display = "none";
        await this.refreshGrid();
      }
    }
  }

  /**
   * Handles creation of a new vehicle.
   */
  async handleAddSubmit(e) {
    e.preventDefault();
    const rawData = {
      make: document.getElementById("newMake").value.trim(),
      model: document.getElementById("newModel").value.trim(),
      plate: document.getElementById("newPlate").value.trim().toUpperCase(),
      client: document.getElementById("newClient").value.trim(),
      phone: document.getElementById("newPhone").value.trim(),
    };
    try {
      await Vehicle.create(rawData);
      alert("Added!");
      this.addForm.reset();
      this.addModal.style.display = "none";
      await this.refreshGrid();
    } catch (error) {
      alert("Error: " + error.message);
    }
  }

  /**
   * Sets up all global event listeners (Tabs, Modals, Logout).
   */
  setupEventListeners() {
    // Tab switching logic (All / Reception / In-Progress / Ready)
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        document
          .querySelectorAll(".tab-btn")
          .forEach((b) => b.classList.remove("active"));
        e.target.classList.add("active");
        this.renderGrid(e.target.dataset.status);
      });
    });

    // Add Vehicle Modal Toggles
    this.openAddBtn.addEventListener(
      "click",
      () => (this.addModal.style.display = "flex"),
    );
    this.closeAddBtn.addEventListener(
      "click",
      () => (this.addModal.style.display = "none"),
    );

    // Edit Modal Close
    this.closeDetailBtn.addEventListener(
      "click",
      () => (this.detailModal.style.display = "none"),
    );

    // Global click listener to close modals when clicking outside content
    window.onclick = (event) => {
      if (event.target === this.detailModal)
        this.detailModal.style.display = "none";
      if (event.target === this.addModal) this.addModal.style.display = "none";
      if (event.target === this.quoteModal)
        this.quoteModal.style.display = "none";
    };

    this.addForm.addEventListener("submit", (e) => this.handleAddSubmit(e));

    if (this.logoutBtn)
      this.logoutBtn.addEventListener("click", () => {
        if (confirm("Logout?")) User.logout();
      });

    // Language Toggle Listener
    if (this.langBtn) {
      this.langBtn.addEventListener("click", async () => {
        this.langBtn.disabled = true; // Prevent double clicks
        await translator.toggleLanguage();
        this.langBtn.disabled = false;
        this.refreshGrid(); // Re-render to apply translations
      });
    }
  }

  // --- NEW: PDF DOWNLOAD LOGIC ---

  /**
   * Generates and downloads a PDF Service Ticket using jsPDF.
   * @param {number} id - Vehicle ID.
   */
  async downloadTicket(id) {
    const vehicle = this.vehicles.find((v) => v.id == id);
    if (!vehicle) return;

    try {
      // 1. Fetch Data
      // We assume you added fetchTicketData() to Vehicle class in classes.js
      const data = await vehicle.fetchTicketData();
      const { quote } = data;

      // 2. Initialize jsPDF
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF();

      // 3. Header
      doc.setFontSize(20);
      doc.setTextColor(194, 77, 50); // Your brand Rust color
      doc.text("SERVICE TICKET", 105, 20, null, null, "center");

      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text("SM Soluciones Mecanicas", 105, 25, null, null, "center");

      // 4. Vehicle & Client Info
      doc.setDrawColor(200);
      doc.line(14, 32, 196, 32); // Horizontal line

      doc.setFontSize(12);
      doc.setTextColor(0);
      doc.text("Vehicle Information", 14, 40);

      doc.setFontSize(10);
      doc.setTextColor(80);
      const today = new Date().toLocaleDateString();

      // Left Column
      doc.text(`Ticket ID: #${quote.id}`, 14, 48);
      doc.text(`Date: ${today}`, 14, 54);
      doc.text(`Client: ${vehicle.client}`, 14, 60);

      // Right Column
      doc.text(`Vehicle: ${vehicle.make} ${vehicle.model}`, 120, 48);
      doc.text(`Plate: ${vehicle.plate}`, 120, 54);
      doc.text(`Phone: ${vehicle.phone}`, 120, 60);

      // 5. Service Table (using AutoTable plugin)
      const tableBody = quote.items.map((item) => [
        item.concept,
        `$${parseFloat(item.cost).toFixed(2)}`,
      ]);

      doc.autoTable({
        startY: 70,
        head: [["Service Concept", "Cost"]],
        body: tableBody,
        theme: "striped",
        headStyles: { fillColor: [246, 194, 62], textColor: [50, 50, 50] }, // Brand Yellow
        styles: { fontSize: 10 },
      });

      // 6. Grand Total
      const finalY = doc.lastAutoTable.finalY + 10;
      doc.setFontSize(14);
      doc.setTextColor(0);
      doc.setFont(undefined, "bold");
      doc.text(
        `Grand Total: $${parseFloat(quote.grandTotal).toFixed(2)}`,
        196,
        finalY,
        null,
        null,
        "right",
      );

      // 7. Save File
      doc.save(`Ticket_${vehicle.plate}_${today}.pdf`);
    } catch (error) {
      console.error(error);
      alert("Could not generate ticket. " + (error.message || ""));
    }
  }
}

// Instantiate the app to kickstart the logic
const app = new DashboardApp();
