import express from "express";
import {
  createBill,
  getBills,
  getBill,
  updateBill,
  deleteBill,
} from "../../controllers/admin/billController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router({ mergeParams: true });

router.use(protect);

// /api/shops/:shopId/bills
router.route("/").get(getBills).post(createBill);

// /api/shops/:shopId/bills/:billId
router.route("/:id").get(getBill).put(updateBill).delete(deleteBill);

export default router;
