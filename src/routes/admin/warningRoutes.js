import express from "express";
import { protect } from "../../middleware/authMiddleware.js";
import {
  createWarning,
  listWarnings,
  getWarning,
  updateWarning,
  deleteWarning,
} from "../../controllers/admin/warningController.js";

const router = express.Router();

router.use(protect);

router.route("/").get(listWarnings).post(createWarning);
router.route("/:id").get(getWarning).put(updateWarning).delete(deleteWarning);

export default router;
