import express from "express";
import {
  createRepair,
  getAllRepairs,
  getRepairById,
  updateRepair,
  deleteRepair,
  searchRepairs,
  getNextJobSheetNumber,
} from "../../controllers/admin/repairController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

// All routes protected for admin
router.get("/next-number", getNextJobSheetNumber);
router.get("/search", searchRepairs);
router.post("/", createRepair);
router.get("/", getAllRepairs);
router.get("/:id", getRepairById);
router.put("/:id", updateRepair);
router.delete("/:id", deleteRepair);

export default router;
