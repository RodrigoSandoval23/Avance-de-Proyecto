/* ==========================================================================
   DATABASE CONFIGURATION
   Manages the MySQL connection pool using the 'mysql2' library.
   ========================================================================== */

const mysql = require("mysql2");
require("dotenv").config(); // Loads environment variables from a .env file

/* CONFIGURATION
   We use process.env to keep secrets out of the codebase.
   The '||' operator provides a fallback for local development.
*/
const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "", // Never hardcode production passwords!
  database: process.env.DB_NAME || "sm_mechanics",

  // Connection Pool Settings
  waitForConnections: true,
  connectionLimit: 10, // Max concurrent connections allowed
  queueLimit: 0,

  // Socket Path: Useful for MAMP/XAMPP on Mac/Linux.
  // On Windows, you typically don't need this, or you might need to remove it.
  socketPath: process.env.DB_SOCKET || "/tmp/mysql.sock",
};

// Create the connection pool
const pool = mysql.createPool(dbConfig);

/* CONNECTION TEST
   We attempt to get a connection immediately to fail fast if config is wrong.
*/
pool.getConnection((err, connection) => {
  if (err) {
    console.error("❌ [Database] Connection Failed!");
    console.error(`   Code: ${err.code}`);
    console.error(`   Message: ${err.message}`);

    // Provide a helpful hint for common socket errors
    if (err.code === "ENOENT" && dbConfig.socketPath) {
      console.warn(
        "   HINT: Your 'socketPath' might be incorrect for this OS. Try removing it in db.js.",
      );
    }
  } else {
    console.log("✅ [Database] Connected successfully to MySQL!");
    console.log(`   Target: ${dbConfig.database} @ ${dbConfig.host}`);

    // Always release the connection back to the pool immediately
    connection.release();
  }
});

// Export the "Promise" wrapper.
// This allows us to use 'await pool.query()' instead of callbacks in our models.
module.exports = pool.promise();
