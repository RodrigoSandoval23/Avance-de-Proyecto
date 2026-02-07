/* --- src/controllers/vehicleController.js --- */

/**
 * Vehicle Controller
 * Handles all incoming HTTP requests related to vehicle management.
 * Acts as the bridge between the API routes and the Data Models (Vehicle/Quote).
 */

const Vehicle = require("../models/Vehicle");
const Quote = require("../models/Quote"); // Import the new model for handling service tickets

/**
 * Retrieves a list of all vehicles in the system.
 * @route GET /api/vehicles
 */
exports.getAll = async (req, res) => {
  try {
    const vehicles = await Vehicle.findAll();
    res.status(200).json(vehicles);
  } catch (error) {
    // Log error internally in a real app
    res
      .status(500)
      .json({ success: false, message: "Error fetching vehicles" });
  }
};

// --- NEW: Get Service Ticket Data ---

/**
 * Fetches comprehensive data for a specific service ticket (Vehicle + Quote).
 * Used for generating the PDF receipt or viewing details.
 * * @route GET /api/vehicles/ticket/:id
 * @param {string} req.params.id - The vehicle ID.
 */
exports.getTicket = async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Get Vehicle Info
    // We need basic vehicle details (Make, Model, Client)
    const vehicle = await Vehicle.findById(id);
    if (!vehicle)
      return res
        .status(404)
        .json({ success: false, message: "Vehicle not found" });

    // 2. Get Quote/Service Info
    // We need the financial breakdown (Items, Cost, Total) associated with this vehicle
    const quote = await Quote.findByVehicleId(id);
    if (!quote)
      return res
        .status(404)
        .json({ success: false, message: "Service ticket not found" });

    res.json({ success: true, vehicle, quote });
  } catch (error) {
    console.error("Controller Error (getTicket):", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// --- NEW LOGIC FOR ADVANCING STAGES ---

/**
 * Manages the state machine for vehicle workflow.
 * Handles transitions: Reception -> In-Progress -> Ready.
 * * @route POST /api/vehicles/next-stage/:id
 * @param {string} req.params.id - The vehicle ID.
 * @param {Array} req.body.quoteItems - Required payload when moving from Reception to In-Progress.
 */
exports.advanceStage = async (req, res) => {
  try {
    const { id } = req.params;
    const { quoteItems } = req.body;

    // Verify vehicle existence before processing
    const vehicle = await Vehicle.findById(id);
    if (!vehicle)
      return res
        .status(404)
        .json({ success: false, message: "Vehicle not found" });

    let nextStatus = "";

    // Determine next state based on current state
    switch (vehicle.status) {
      case "reception":
        // LOGIC: Transition to 'In-Progress'
        // CONSTRAINT: A quote must be created at this specific moment.
        if (
          !quoteItems ||
          !Array.isArray(quoteItems) ||
          quoteItems.length === 0
        ) {
          return res.status(400).json({
            success: false,
            message: "A quote is required to move to 'In Progress'.",
          });
        }

        // Save the quote data before updating status
        await Quote.create(id, quoteItems);
        nextStatus = "in-progress";
        break;

      case "in-progress":
        // LOGIC: Transition to 'Ready'
        // No extra data required, just a status flag update.
        nextStatus = "ready";
        break;

      case "ready":
        // Edge case: Vehicle is already at terminal state
        return res
          .status(400)
          .json({ success: false, message: "Vehicle is already ready." });

      default:
        // Fallback for unknown states
        nextStatus = "reception";
    }

    // Perform the status update in the database
    const success = await Vehicle.updateStatus(id, nextStatus);
    if (success) {
      res.json({
        success: true,
        newStatus: nextStatus,
        message: `Moved to ${nextStatus}`,
      });
    } else {
      res
        .status(500)
        .json({ success: false, message: "Failed to update status" });
    }
  } catch (error) {
    console.error("Controller Error (advanceStage):", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Creates a new vehicle entry.
 * @route POST /api/vehicles/add
 */
exports.addVehicle = async (req, res) => {
  try {
    const { make, model, plate, client, phone } = req.body;

    // Strict validation to ensure data integrity
    if (!make || !model || !plate || !client || !phone)
      return res
        .status(400)
        .json({ success: false, message: "All fields are required" });

    const newVehicle = await Vehicle.create({
      make,
      model,
      plate,
      client,
      phone,
    });
    res.status(201).json({ success: true, vehicle: newVehicle });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Updates a vehicle status directly.
 * NOTE: This is a legacy/administrative endpoint.
 * Use 'advanceStage' for standard workflow transitions.
 * @route PUT /api/vehicles/status
 */
exports.updateStatus = async (req, res) => {
  const { id, status } = req.body;
  await Vehicle.updateStatus(id, status);
  res.json({ success: true });
};

/**
 * Updates general vehicle details (e.g., correcting a typo in the Model).
 * @route PUT /api/vehicles/:id
 */
exports.editVehicle = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await Vehicle.update(id, req.body);

    if (result) res.status(200).json({ success: true, vehicle: result });
    else res.status(404).json({ success: false, message: "Vehicle not found" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error updating vehicle" });
  }
};

/**
 * Soft or Hard deletes a vehicle from the system.
 * @route DELETE /api/vehicles/:id
 */
exports.deleteVehicle = async (req, res) => {
  try {
    const { id } = req.params;
    const success = await Vehicle.delete(id);

    if (success)
      res.status(200).json({ success: true, message: "Vehicle deleted" });
    else res.status(404).json({ success: false, message: "Vehicle not found" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error deleting vehicle" });
  }
};
