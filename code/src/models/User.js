/* ==========================================================================
   USER MODEL
   Interacts directly with the 'users' table in the MySQL database.
   ========================================================================== */

const db = require("../config/db");

class User {
  /**
   * Finds a user by their email address.
   * Useful for login and duplicate checks.
   * @param {string} email
   * @returns {Promise<object|undefined>} User object or undefined if not found
   */
  static async findByEmail(email) {
    try {
      const sql = "SELECT * FROM users WHERE email = ?";
      const [rows] = await db.execute(sql, [email]);

      return rows[0];
    } catch (error) {
      console.error("❌ [Model] User.findByEmail failed:", error.message);
      throw error; // Propagate error to controller
    }
  }

  /**
   * Finds a user by their unique ID.
   * @param {number} id
   * @returns {Promise<object|undefined>}
   */
  static async findById(id) {
    try {
      const sql = "SELECT * FROM users WHERE id = ?";
      const [rows] = await db.execute(sql, [id]);

      return rows[0];
    } catch (error) {
      console.error("❌ [Model] User.findById failed:", error.message);
      throw error;
    }
  }

  /**
   * Creates a new user in the database.
   * @param {object} userData - { name, email, role, phone, password }
   * @returns {Promise<object>} The created user object (including new ID)
   */
  static async create(userData) {
    const { name, email, role, phone, password } = userData;

    try {
      // SECURITY WARNING: Ensure 'password' is hashed BEFORE calling this method,
      // or implement hashing logic inside a Controller/Service layer.
      const sql = `
        INSERT INTO users (name, email, role, phone, password) 
        VALUES (?, ?, ?, ?, ?)
      `;

      const [result] = await db.execute(sql, [
        name,
        email,
        role,
        phone,
        password,
      ]);

      // Return the complete user object so the frontend can use it immediately
      return {
        id: result.insertId,
        name,
        email,
        role,
        phone,
        // We intentionally exclude 'password' from the return for security
      };
    } catch (error) {
      console.error("❌ [Model] User.create failed:", error.message);
      throw error;
    }
  }
}

module.exports = User;
