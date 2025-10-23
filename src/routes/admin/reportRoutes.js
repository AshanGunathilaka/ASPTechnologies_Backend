import express from "express";
import { protect } from "../../middleware/authMiddleware.js";
import {
  getSummaryReport,
  getCashflowReport,
  getTopItemsReport,
  getProfitReport,
  getProfitByItemReport,
} from "../../controllers/admin/reportController.js";

const router = express.Router({ mergeParams: true });

router.use(protect);

router.get("/summary", getSummaryReport);
router.get("/cashflow", getCashflowReport);
router.get("/top-items", getTopItemsReport);
router.get("/profit", getProfitReport);
router.get("/profit-items", getProfitByItemReport);

export default router;
