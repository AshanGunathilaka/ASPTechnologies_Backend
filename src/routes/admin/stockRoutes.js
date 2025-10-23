import express from "express";
import { protect } from "../../middleware/authMiddleware.js";
import {
  getStockSummary,
  getDailyStock,
  getMonthlyStock,
} from "../../controllers/admin/stockController.js";

const router = express.Router({ mergeParams: true });

router.use(protect);

router.get("/summary", getStockSummary);
router.get("/daily", getDailyStock);
router.get("/monthly", getMonthlyStock);

export default router;
