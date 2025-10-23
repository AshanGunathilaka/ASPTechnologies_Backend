import express from "express";
import {
  createShop,
  getShops,
  getShop,
  updateShop,
  deleteShop,
} from "../../controllers/shop/shopController.js";
import { protect } from "../../middleware/authMiddleware.js";
import upload from "../../middleware/uploadMiddleware.js";

const router = express.Router();

router.use(protect); // all shop routes require authentication

router.route("/").get(getShops).post(upload.single("logo"), createShop);

router
  .route("/:id")
  .get(getShop)
  .put(upload.single("logo"), updateShop)
  .delete(deleteShop);

export default router;
