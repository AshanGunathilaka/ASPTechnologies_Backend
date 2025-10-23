import express from "express";
import {
  getPayments,
  getPayment,
  createPayment,
  deletePayment,
} from "../../controllers/admin/paymentController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router({ mergeParams: true });

router.use(protect);

// /api/suppliers/:supplierId/invoices/:invoiceId/payments
router.route("/").get(getPayments).post(createPayment);

// /api/suppliers/:supplierId/invoices/:invoiceId/payments/:paymentId
router.route("/:paymentId").get(getPayment).delete(deletePayment);

export default router;
