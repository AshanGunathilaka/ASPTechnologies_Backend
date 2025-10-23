import express from "express";
import {
  createDailyStock,
  getAllDailyStocks,
  getDailyStockById,
  updateDailyStock,
  deleteDailyStock,
} from "../../controllers/admin/dailyStockController.js";
import { protect } from "../../middleware/authMiddleware.js"; // same as your item routes

const router = express.Router({ mergeParams: true });

// ✅ Protect all routes
router.use(protect);

// ✅ /api/daily-stocks
router.route("/").get(getAllDailyStocks).post(createDailyStock);

// ✅ /api/daily-stocks/:id
router
  .route("/:id")
  .get(getDailyStockById)
  .put(updateDailyStock)
  .delete(deleteDailyStock);

export default router;
