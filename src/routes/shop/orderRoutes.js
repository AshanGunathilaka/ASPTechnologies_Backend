import express from "express";
import { protect } from "../../middleware/authMiddleware.js";
import {
  createOrder,
  listOrders,
  getOrder,
  updateOrder,
  deleteOrder,
} from "../../controllers/shop/orderController.js";

const router = express.Router();

router.use(protect);

router.route("/").get(listOrders).post(createOrder);
router.route("/:id").get(getOrder).put(updateOrder).delete(deleteOrder);

export default router;
