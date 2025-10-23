import express from "express";
import {
  createInvoice,
  getInvoices,
  getInvoice,
  updateInvoice,
  deleteInvoice,
} from "../../controllers/admin/invoiceController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router({ mergeParams: true });

router.use(protect);

// List invoices for a supplier OR all invoices for admin
router.get("/", getInvoices);
router.post("/", createInvoice);

router.route("/:id").get(getInvoice).put(updateInvoice).delete(deleteInvoice);

export default router;
