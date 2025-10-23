import express from "express";
import {
  createOffer,
  getOffers,
  getOffer,
  updateOffer,
  deleteOffer,
} from "../../controllers/admin/offerController.js";
import { protect } from "../../middleware/authMiddleware.js";
import upload from "../../middleware/uploadMiddleware.js";

const router = express.Router();

router.use(protect);

// Multiple image uploads (max 10)
router.route("/").get(getOffers).post(upload.array("images", 10), createOffer);

router
  .route("/:id")
  .get(getOffer)
  .put(upload.array("images", 10), updateOffer)
  .delete(deleteOffer);

export default router;
