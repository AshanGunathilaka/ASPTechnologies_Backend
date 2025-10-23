import Admin from "../../models/admin/admin.js";
import bcrypt from "bcryptjs";
import generateToken from "../../utils/generateToken.js";
import jwt from "jsonwebtoken";

// Register new admin
export const registerAdmin = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    // check if admin exists
    const adminExists = await Admin.findOne({ email });
    if (adminExists) {
      return res.status(400).json({ message: "Admin already exists" });
    }

    // hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // create admin
    const admin = await Admin.create({
      name,
      email,
      phone: phone || "",
      password: hashedPassword,
    });

    if (admin) {
      res.status(201).json({
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        phone: admin.phone || "",
        token: generateToken(admin._id),
      });
    } else {
      res.status(400).json({ message: "Invalid admin data" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Admin login
export const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    const admin = await Admin.findOne({ email });

    if (admin && (await bcrypt.compare(password, admin.password))) {
      res.json({
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        phone: admin.phone || "",
        token: generateToken(admin._id),
      });
    } else {
      res.status(401).json({ message: "Invalid email or password" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get current admin profile
export const getAdminProfile = async (req, res) => {
  try {
    // req.admin is attached by protect middleware (without password)
    const admin = req.admin;
    res.json({
      _id: admin._id,
      name: admin.name,
      email: admin.email,
      phone: admin.phone || "",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update current admin profile
export const updateAdminProfile = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { name, email, phone, password } = req.body;

    const admin = await Admin.findById(adminId);
    if (!admin) return res.status(404).json({ message: "Admin not found" });

    // If updating email, ensure it's not used by someone else
    if (email && email !== admin.email) {
      const exists = await Admin.findOne({ email });
      if (exists && String(exists._id) !== String(adminId)) {
        return res.status(400).json({ message: "Email already in use" });
      }
      admin.email = email.toLowerCase();
    }

    if (typeof name === "string" && name.trim().length) admin.name = name;
    if (typeof phone === "string") admin.phone = phone.trim();

    if (password && password.length >= 6) {
      const salt = await bcrypt.genSalt(10);
      admin.password = await bcrypt.hash(password, salt);
    }

    await admin.save();

    res.json({
      _id: admin._id,
      name: admin.name,
      email: admin.email,
      phone: admin.phone || "",
      message: "Profile updated successfully",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Verify admin by name + email and issue a short-lived reset token
export const verifyAdminForReset = async (req, res) => {
  try {
    const { email, name } = req.body;
    if (!email || !name) {
      return res.status(400).json({ message: "Name and email are required" });
    }

    const admin = await Admin.findOne({ email: String(email).toLowerCase() });
    if (!admin) {
      return res
        .status(404)
        .json({ message: "No admin found with that email" });
    }

    const normalizedName = String(name).trim().toLowerCase();
    if (admin.name.trim().toLowerCase() !== normalizedName) {
      return res.status(400).json({ message: "Name and email do not match" });
    }

    // short-lived reset token (15 minutes)
    const resetToken = jwt.sign(
      { id: admin._id, type: "password-reset" },
      process.env.JWT_SECRET,
      { expiresIn: "15m" }
    );

    res.json({ resetToken, message: "Verification successful" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Reset password using the reset token
export const resetAdminPassword = async (req, res) => {
  try {
    const { resetToken, password, confirmPassword } = req.body;

    if (!resetToken)
      return res.status(400).json({ message: "Reset token is required" });
    if (!password || !confirmPassword)
      return res
        .status(400)
        .json({ message: "Password and confirm password are required" });
    if (password !== confirmPassword)
      return res.status(400).json({ message: "Passwords do not match" });
    if (password.length < 6)
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });

    let decoded;
    try {
      decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
    } catch (e) {
      return res
        .status(400)
        .json({ message: "Invalid or expired reset token" });
    }

    if (decoded.type !== "password-reset") {
      return res.status(400).json({ message: "Invalid reset token" });
    }

    const admin = await Admin.findById(decoded.id);
    if (!admin) return res.status(404).json({ message: "Admin not found" });

    const salt = await bcrypt.genSalt(10);
    admin.password = await bcrypt.hash(password, salt);
    await admin.save();

    return res.json({
      message:
        "Password reset successful. You can now log in with your new password.",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
