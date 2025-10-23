import express from "express";
import {
  registerAdmin,
  loginAdmin,
  getAdminProfile,
  updateAdminProfile,
  verifyAdminForReset,
  resetAdminPassword,
} from "../../controllers/admin/authController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", registerAdmin);
router.post("/login", loginAdmin);

// Forgot/Reset password
router.post("/forgot-verify", verifyAdminForReset);
router.post("/reset-password", resetAdminPassword);

// Profile routes
router.get("/me", protect, getAdminProfile);
router.put("/me", protect, updateAdminProfile);

export default router;
