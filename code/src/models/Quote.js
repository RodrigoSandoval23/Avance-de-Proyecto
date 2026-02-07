/* --- src/models/Quote.js --- */
const db = require("../config/db");

/**
 * Quote Model
 * Manages database interactions for Service Quotes.
 * Handles the creation of quote headers and their associated line items
 * within transactional scopes to ensure data consistency.
 */
class Quote {
  /**
   * Creates a new quote and its items atomically.
   * Uses a database transaction to ensure that if inserting items fails,
   * the quote header is rolled back to prevent orphaned records.
   *
   * @param {number|string} vehicleId - The ID of the vehicle being serviced.
   * @param {Array<{concept: string, cost: number}>} items - List of service items.
   * @returns {Promise<Object>} The created quote object including the generated ID.
   * @throws {Error} If the database operation fails.
   */
  static async create(vehicleId, items) {
    // Get a specific connection from the pool to handle the transaction
    const connection = await db.getConnection();

    try {
      // 1. Start Transaction (ACID compliance)
      await connection.beginTransaction();

      // 2. Calculate Header Data
      // Sums up the cost of all items to store a cached total in the parent table
      const grandTotal = items.reduce(
        (sum, item) => sum + parseFloat(item.cost),
        0,
      );

      // 3. Insert Quote Header (Parent)
      // We need the insertId (quoteId) to link the children items
      const [quoteResult] = await connection.execute(
        "INSERT INTO quotes (vehicle_id, grand_total) VALUES (?, ?)",
        [vehicleId, grandTotal],
      );
      const quoteId = quoteResult.insertId;

      // 4. Insert Quote Items (Children)
      // Iterates through the item list and links them to the parent quoteId
      for (const item of items) {
        await connection.execute(
          "INSERT INTO quote_items (quote_id, concept, cost) VALUES (?, ?, ?)",
          [quoteId, item.concept, item.cost],
        );
      }

      // 5. Commit Transaction
      // If code reaches here, all SQL operations were successful
      await connection.commit();

      // Return the complete object for the frontend
      return { id: quoteId, vehicleId, grandTotal, items };
    } catch (error) {
      // 6. Rollback on Error
      // Reverts any changes made during this transaction block
      await connection.rollback();
      throw error;
    } finally {
      // 7. Release Connection
      // Always release the connection back to the pool, success or fail
      connection.release();
    }
  }

  // --- NEW: Retrieve Quote by Vehicle ID ---

  /**
   * Fetches the active quote for a specific vehicle.
   * Performs a JOIN operation to get the header and items in a single query.
   *
   * @param {number|string} vehicleId
   * @returns {Promise<Object|null>} Structured quote object or null if not found.
   */
  static async findByVehicleId(vehicleId) {
    // We join the main 'quotes' table with the 'quote_items' table.
    // This returns multiple rows (one per item), but with repeated header info.
    const sql = `
      SELECT q.id as quote_id, q.grand_total, q.created_at, 
             qi.concept, qi.cost
      FROM quotes q
      JOIN quote_items qi ON q.id = qi.quote_id
      WHERE q.vehicle_id = ?
    `;

    const [rows] = await db.execute(sql, [vehicleId]);

    if (rows.length === 0) return null;

    // Transform flat SQL rows into a structured object (Hydration).
    // We take the header info from the first row and map the rest to an items array.
    return {
      id: rows[0].quote_id,
      grandTotal: rows[0].grand_total,
      date: rows[0].created_at,
      items: rows.map((row) => ({ concept: row.concept, cost: row.cost })),
    };
  }
}

module.exports = Quote;
