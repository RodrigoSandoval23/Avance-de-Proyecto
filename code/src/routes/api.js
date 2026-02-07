/* --- src/routes/api.js --- */

/**
 * API Routes Configuration
 * Centralizes all API endpoints for the application.
 * Maps HTTP requests to specific controller functions and applies necessary middleware.
 */

const express = require("express");
const router = express.Router();

// Import Controllers
const authController = require("../controllers/authController");
const vehicleController = require("../controllers/vehicleController");

// Import Middleware
const { verifyToken, requireRole } = require("../middleware/authMiddleware");

// ==========================================
// Authentication Routes
// Public endpoints for user session management
// ==========================================

/**
 * Authenticate user and return a JWT token.
 * POST /api/login
 */
router.post("/login", authController.login);

/**
 * Register a new user account.
 * POST /api/register
 */
router.post("/register", authController.register);

// ==========================================
// Vehicle Management Routes
// Protected endpoints - Require valid JWT token
// ==========================================

/**
 * Fetch all vehicles.
 * GET /api/vehicles
 */
router.get("/vehicles", verifyToken, vehicleController.getAll);

/**
 * Add a new vehicle to the system.
 * POST /api/vehicles/add
 */
router.post("/vehicles/add", verifyToken, vehicleController.addVehicle);

/**
 * Advance a vehicle to the next workflow stage (Reception -> In-Progress -> Ready).
 * POST /api/vehicles/next-stage/:id
 */
router.post(
  "/vehicles/next-stage/:id",
  verifyToken,
  vehicleController.advanceStage,
);

// --- NEW ROUTE: Get Ticket Details ---
/**
 * Retrieve comprehensive service ticket data (Vehicle + Quote info).
 * Used for generating the PDF receipt.
 * GET /api/vehicles/ticket/:id
 */
router.get("/vehicles/ticket/:id", verifyToken, vehicleController.getTicket);

/**
 * Direct status update (Legacy/Admin override).
 * POST /api/vehicles/status
 */
router.post("/vehicles/status", verifyToken, vehicleController.updateStatus);

/**
 * Edit general vehicle details.
 * PUT /api/vehicles/:id
 */
router.put("/vehicles/:id", verifyToken, vehicleController.editVehicle);

/**
 * Delete a vehicle.
 * Protected: Requires 'admin' role.
 * DELETE /api/vehicles/:id
 */
router.delete(
  "/vehicles/:id",
  verifyToken,
  requireRole("admin"), // Enforce Role-Based Access Control (RBAC)
  vehicleController.deleteVehicle,
);

module.exports = router;
