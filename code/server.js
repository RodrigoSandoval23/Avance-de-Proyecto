/* ==========================================================================
   SERVER ENTRY POINT
   Main application file. Configures Express, Middleware, and Routes.
   ========================================================================== */

const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config(); // Load environment variables from .env file

// Import Route Handlers
const apiRoutes = require("./src/routes/api");

// Initialize Express App
const app = express();
const PORT = process.env.PORT || 3000; // Use system port or default to 3000

/* ==========================================================================
   MIDDLEWARE CONFIGURATION
   ========================================================================== */

// 1. Cross-Origin Resource Sharing (CORS)
// Allows your frontend to communicate with this backend securely.
app.use(cors());

// 2. Request Parsing
// NOTE: 'body-parser' is deprecated in newer Express versions.
// We use the built-in express parsers instead.
app.use(express.json()); // Parses application/json payload
app.use(express.urlencoded({ extended: true })); // Parses form data

// 3. Serve Static Files (The Frontend)
// Directs requests for images, css, or js to the 'public' folder.
app.use(express.static(path.join(__dirname, "public")));

/* ==========================================================================
   ROUTE DEFINITIONS
   ========================================================================== */

// Mount API routes (e.g., http://localhost:3000/api/login)
app.use("/api", apiRoutes);

// Optional: SPA Fallback
// If a user refreshes a page on a Single Page App, this sends them back to index.html
// app.get("*", (req, res) => {
//   res.sendFile(path.join(__dirname, "public", "index.html"));
// });

/* ==========================================================================
   ERROR HANDLING
   ========================================================================== */

// 404 Handler for undefined API routes
app.use((req, res, next) => {
  res.status(404).json({ success: false, message: "API Route not found" });
});

// Global Error Handler (Prevents server crashes)
app.use((err, req, res, next) => {
  console.error("🔥 [Server Error]:", err.stack);
  res.status(500).json({ success: false, message: "Internal Server Error" });
});

/* ==========================================================================
   START SERVER
   ========================================================================== */
app.listen(PORT, () => {
  console.log(`\n🚀 SERVER RUNNING`);
  console.log(`   URL: http://localhost:${PORT}`);
  console.log(`   Mode: ${process.env.NODE_ENV || "Development"}\n`);
});
