import express from "express";
import { protect } from "../../middleware/authMiddleware.js";
import {
  addIncome,
  getAllIncomes,
  getIncomeById,
  updateIncomeDay,
  deleteIncomeDay,
  deleteIncomeEntry,
} from "../../controllers/admin/incomeController.js";

const router = express.Router({ mergeParams: true });

router.use(protect);

router.route("/").get(getAllIncomes).post(addIncome);
router
  .route("/:id")
  .get(getIncomeById)
  .put(updateIncomeDay)
  .delete(deleteIncomeDay);
router.route("/:id/entries/:entryId").delete(deleteIncomeEntry);

export default router;
