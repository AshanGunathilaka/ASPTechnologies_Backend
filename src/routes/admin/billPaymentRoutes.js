import express from "express";
import {
  getBillPayments,
  createBillPayment,
  deleteBillPayment,
} from "../../controllers/admin/billPaymentController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router({ mergeParams: true });

router.use(protect);

// /api/shops/:shopId/bills/:billId/payments
router.route("/").get(getBillPayments).post(createBillPayment);

// /api/shops/:shopId/bills/:billId/payments/:paymentId
router.route("/:paymentId").delete(deleteBillPayment);

export default router;
