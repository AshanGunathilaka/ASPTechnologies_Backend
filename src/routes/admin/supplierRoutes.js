import express from "express";
import {
  createSupplier,
  getSuppliers,
  getSupplier,
  updateSupplier,
  deleteSupplier,
} from "../../controllers/admin/supplierController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect); // all supplier routes require auth

router.route("/").get(getSuppliers).post(createSupplier);

router
  .route("/:id")
  .get(getSupplier)
  .put(updateSupplier)
  .delete(deleteSupplier);

export default router;
