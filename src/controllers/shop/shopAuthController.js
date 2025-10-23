import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import Shop from "../../models/shop/Shop.js";

const generateShopToken = (shopId) =>
  jwt.sign({ shopId, type: "shop" }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

export const shopLogin = async (req, res) => {
  try {
    const { username, email, login, password } = req.body; // support username OR email via 'login'
    const identifier = (login || email || username || "").trim();
    if (!identifier || !password) {
      return res
        .status(400)
        .json({ message: "Email/Username and password are required" });
    }
    const shop = await Shop.findOne({
      $or: [{ username: identifier }, { email: identifier }],
    });
    if (!shop) return res.status(401).json({ message: "Invalid credentials" });
    const match = await shop.matchPassword(password);
    if (!match) return res.status(401).json({ message: "Invalid credentials" });

    const token = generateShopToken(shop._id.toString());
    res.json({
      token,
      shop: {
        id: shop._id,
        name: shop.name,
        username: shop.username,
        admin: shop.admin,
        // include logo fields for frontend header usage
        logoUrl: shop.logoUrl || (shop.logo && shop.logo.url) || "",
        logo: shop.logo
          ? { url: shop.logo.url || "", publicId: shop.logo.publicId || "" }
          : undefined,
      },
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const shopMe = async (req, res) => {
  const s = req.shop;
  res.json({
    id: s._id,
    name: s.name,
    username: s.username,
    admin: s.admin,
    email: s.email || "",
    phone: s.phone || "",
    additionalPhone: s.additionalPhone || "",
    ownerName: s.ownerName || "",
    // include logo fields for frontend header usage
    logoUrl: s.logoUrl || (s.logo && s.logo.url) || "",
    logo: s.logo
      ? { url: s.logo.url || "", publicId: s.logo.publicId || "" }
      : undefined,
  });
};

// Update current shop profile (self-service)
export const updateShopProfile = async (req, res) => {
  try {
    const shopId = req.shop._id;
    const { name, ownerName, email, phone, additionalPhone, password } =
      req.body || {};

    const shop = await Shop.findById(shopId);
    if (!shop) return res.status(404).json({ message: "Shop not found" });

    if (typeof name === "string" && name.trim()) shop.name = name.trim();
    if (typeof ownerName === "string" && ownerName.trim())
      shop.ownerName = ownerName.trim();
    if (typeof email === "string") shop.email = email.trim().toLowerCase();
    if (typeof phone === "string") shop.phone = phone.trim();
    if (typeof additionalPhone === "string")
      shop.additionalPhone = additionalPhone.trim();

    // Let schema pre-save hook hash the password; avoid double hashing
    if (password && password.length >= 6) {
      shop.password = password;
    }

    await shop.save();

    return res.json({
      id: shop._id,
      name: shop.name,
      username: shop.username,
      email: shop.email || "",
      phone: shop.phone || "",
      additionalPhone: shop.additionalPhone || "",
      message: "Profile updated successfully",
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

// Issue a short-lived reset token after verifying username/email pair
export const verifyShopForReset = async (req, res) => {
  try {
    const { username, email } = req.body || {};
    if (!username || !email) {
      return res
        .status(400)
        .json({ message: "Username and email are required" });
    }

    const shop = await Shop.findOne({ username: String(username).trim() });
    if (!shop) return res.status(404).json({ message: "Shop not found" });

    const normalizedEmail = String(email).trim().toLowerCase();
    if ((shop.email || "").toLowerCase() !== normalizedEmail) {
      return res
        .status(400)
        .json({ message: "Username and email do not match" });
    }

    // short-lived reset token (15 minutes)
    const resetToken = jwt.sign(
      { id: shop._id, type: "shop-password-reset" },
      process.env.JWT_SECRET,
      { expiresIn: "15m" }
    );

    return res.json({ resetToken, message: "Verification successful" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

// Reset password using reset token
export const resetShopPassword = async (req, res) => {
  try {
    const { resetToken, password, confirmPassword } = req.body || {};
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
    if (decoded.type !== "shop-password-reset") {
      return res.status(400).json({ message: "Invalid reset token" });
    }

    const shop = await Shop.findById(decoded.id);
    if (!shop) return res.status(404).json({ message: "Shop not found" });

    // Let schema pre-save hook hash the password; avoid double hashing
    shop.password = password;
    await shop.save();

    return res.json({
      message: "Password reset successful. You can now log in.",
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};
