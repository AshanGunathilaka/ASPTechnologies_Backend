import express from "express";
import { protect } from "../../middleware/authMiddleware.js";
import {
  addExpense,
  getAllExpenses,
  getExpenseById,
  updateExpenseDay,
  deleteExpenseDay,
  deleteExpenseEntry,
} from "../../controllers/admin/expenseController.js";

const router = express.Router({ mergeParams: true });

router.use(protect);

// /api/expenses
router.route("/").get(getAllExpenses).post(addExpense);

// /api/expenses/:id
router
  .route("/:id")
  .get(getExpenseById)
  .put(updateExpenseDay)
  .delete(deleteExpenseDay);

// /api/expenses/:id/entries/:entryId
router.route("/:id/entries/:entryId").delete(deleteExpenseEntry);

export default router;
