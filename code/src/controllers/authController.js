/* ==========================================================================
   src/controllers/authController.js
   ========================================================================== */
const User = require("../models/User");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

// Helper: Generate JWT Token
const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "2h" },
  );
};

// LOGIN
exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res
      .status(400)
      .json({ success: false, message: "Please provide email and password" });
  }

  try {
    // 1. Find User
    const user = await User.findByEmail(email);
    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    }

    // 2. Compare Passwords (Secure Check)
    // This compares the plain text password with the encrypted hash in DB
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    }

    // 3. Login Successful -> Issue Token
    const token = generateToken(user);

    // Remove password from response for security
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      success: true,
      token: token,
      user: userWithoutPassword,
    });
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// REGISTER
exports.register = async (req, res) => {
  const { name, email, role, phone, password } = req.body;

  // Validation
  if (!name || !email || !password || !phone) {
    return res
      .status(400)
      .json({ success: false, message: "All fields are required" });
  }

  try {
    // 1. Check if user exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res
        .status(400)
        .json({ success: false, message: "Email already exists" });
    }

    // 2. ENCRYPT PASSWORD (The fix)
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 3. Create User with Hashed Password
    const newUser = await User.create({
      name,
      email,
      role,
      phone,
      password: hashedPassword, // We save the hash, NOT the plain text
    });

    // 4. Auto-login (Issue token)
    const token = generateToken(newUser);

    res.status(201).json({ success: true, token, user: newUser });
  } catch (error) {
    console.error("Register Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
