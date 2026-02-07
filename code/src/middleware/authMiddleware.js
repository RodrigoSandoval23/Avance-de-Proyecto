/* ==========================================================================
   AUTH MIDDLEWARE
   Protects routes by verifying JSON Web Tokens (JWT).
   ========================================================================== */
const jwt = require("jsonwebtoken");

/**
 * Middleware to verify if the user is logged in
 */
exports.verifyToken = (req, res, next) => {
  // 1. Get token from header (Format: "Bearer <token>")
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res
      .status(403)
      .json({ success: false, message: "Access Denied: No Token Provided" });
  }

  try {
    // 2. Verify Token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // Attach user info (id, role) to the request object
    next(); // Pass control to the next handler
  } catch (error) {
    return res
      .status(401)
      .json({ success: false, message: "Invalid or Expired Token" });
  }
};

/**
 * Middleware to check if user has specific permission (Role)
 * usage: router.delete(..., requireRole('admin'), ...)
 */
exports.requireRole = (role) => {
  return (req, res, next) => {
    if (req.user && req.user.role === role) {
      next();
    } else {
      res
        .status(403)
        .json({
          success: false,
          message: "Access Denied: Insufficient Permissions",
        });
    }
  };
};
