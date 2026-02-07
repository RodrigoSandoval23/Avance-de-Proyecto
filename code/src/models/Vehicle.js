/* --- src/models/Vehicle.js --- */
const db = require("../config/db");

/**
 * Vehicle Model
 * Represents the 'vehicles' table in the database.
 * Encapsulates all CRUD operations and status management for vehicles.
 */
class Vehicle {
  // --- ADDED THIS MISSING METHOD ---
  /**
   * Retrieves a single vehicle record by its ID.
   * Useful for validating existence before updates or fetching details for views.
   * * @param {number|string} id - The unique identifier of the vehicle.
   * @returns {Promise<Object|undefined>} The vehicle object or undefined if not found.
   */
  static async findById(id) {
    try {
      const sql = "SELECT * FROM vehicles WHERE id = ?";
      // Execute returns an array [rows, fields], we destruct rows.
      const [rows] = await db.execute(sql, [id]);
      return rows[0];
    } catch (error) {
      console.error("❌ [Model] Vehicle.findById failed:", error.message);
      throw error;
    }
  }

  /**
   * Retrieves all vehicles, ordered by most recently added.
   * @returns {Promise<Array>} List of all vehicle records.
   */
  static async findAll() {
    try {
      const sql = "SELECT * FROM vehicles ORDER BY id DESC";
      const [rows] = await db.execute(sql);
      return rows;
    } catch (error) {
      console.error("❌ [Model] Vehicle.findAll failed:", error.message);
      throw error;
    }
  }

  /**
   * Creates a new vehicle record in the database.
   * Sets the initial status to 'reception' and normalizes the license plate.
   * * @param {Object} vehicleData - The data payload (make, model, plate, etc.).
   * @returns {Promise<Object>} The created vehicle object including the new DB ID.
   */
  static async create(vehicleData) {
    const { make, model, plate, client, phone } = vehicleData;
    const defaultStatus = "reception";

    try {
      // Prepare SQL with placeholders to prevent SQL Injection
      const sql = `INSERT INTO vehicles (make, model, plate, client, phone, status) VALUES (?, ?, ?, ?, ?, ?)`;

      const [result] = await db.execute(sql, [
        make,
        model,
        plate.toUpperCase(), // Normalize plate to uppercase
        client,
        phone,
        defaultStatus,
      ]);

      // Return the constructed object immediately to save a read query
      return {
        id: result.insertId,
        ...vehicleData,
        plate: plate.toUpperCase(),
        status: defaultStatus,
      };
    } catch (error) {
      console.error("❌ [Model] Vehicle.create failed:", error.message);
      throw error;
    }
  }

  /**
   * Updates only the status field of a vehicle.
   * Used during workflow transitions (e.g., Reception -> In-Progress).
   * * @param {number|string} id - The vehicle ID.
   * @param {string} status - The new status string.
   * @returns {Promise<boolean>} True if a row was updated, false otherwise.
   */
  static async updateStatus(id, status) {
    try {
      const sql = "UPDATE vehicles SET status = ? WHERE id = ?";
      const [result] = await db.execute(sql, [status, id]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error("❌ [Model] Vehicle.updateStatus failed:", error.message);
      throw error;
    }
  }

  /**
   * Full update of vehicle details.
   * Handles changes to basic info (e.g., correcting a typo in 'Client Name').
   * * @param {number|string} id - The vehicle ID to update.
   * @param {Object} data - The complete data object to overwrite with.
   * @returns {Promise<Object|null>} The updated data object or null if ID not found.
   */
  static async update(id, data) {
    const { make, model, plate, client, phone, status } = data;
    try {
      const sql = `UPDATE vehicles SET make=?, model=?, plate=?, client=?, phone=?, status=? WHERE id=?`;
      const [result] = await db.execute(sql, [
        make,
        model,
        plate.toUpperCase(),
        client,
        phone,
        status,
        id,
      ]);

      if (result.affectedRows > 0)
        return { id, ...data, plate: plate.toUpperCase() };
      return null;
    } catch (error) {
      console.error("❌ [Model] Vehicle.update failed:", error.message);
      throw error;
    }
  }

  /**
   * Permanently deletes a vehicle from the database.
   * Note: In production systems, consider a 'soft delete' (deleted_at) instead.
   * * @param {number|string} id - The vehicle ID.
   * @returns {Promise<boolean>} True if deletion was successful.
   */
  static async delete(id) {
    try {
      const sql = "DELETE FROM vehicles WHERE id = ?";
      const [result] = await db.execute(sql, [id]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error("❌ [Model] Vehicle.delete failed:", error.message);
      throw error;
    }
  }
}

module.exports = Vehicle;
