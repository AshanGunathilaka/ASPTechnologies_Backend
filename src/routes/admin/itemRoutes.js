import express from "express";
import {
  createItem,
  getItems,
  getItem,
  updateItem,
  deleteItem,
} from "../../controllers/admin/itemController.js";
import { protect } from "../../middleware/authMiddleware.js";
import upload from "../../middleware/uploadMiddleware.js";

const router = express.Router({ mergeParams: true });

router.use(protect);

router.route("/").get(getItems).post(upload.single("image"), createItem);

router
  .route("/:id")
  .get(getItem)
  .put(upload.single("image"), updateItem)
  .delete(deleteItem);

export default router;
