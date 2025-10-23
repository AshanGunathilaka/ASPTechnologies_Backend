import express from "express";
import {
  createCriticalCase,
  getAllCriticalCases,
  getCriticalCaseById,
  updateCriticalCase,
  deleteCriticalCase,
} from "../../controllers/admin/criticalCaseController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router({ mergeParams: true });

// ✅ Protect all routes
router.use(protect);

// ✅ /api/criticalcases
router.route("/").get(getAllCriticalCases).post(createCriticalCase);

// ✅ /api/criticalcases/:id
router
  .route("/:id")
  .get(getCriticalCaseById)
  .put(updateCriticalCase)
  .delete(deleteCriticalCase);

export default router;
