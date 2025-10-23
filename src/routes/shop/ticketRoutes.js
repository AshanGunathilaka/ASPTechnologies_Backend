import express from "express";
import { protect } from "../../middleware/authMiddleware.js";
import {
  createTicket,
  listTickets,
  getTicket,
  updateTicket,
  deleteTicket,
} from "../../controllers/shop/ticketController.js";

const router = express.Router();

router.use(protect);

router.route("/").get(listTickets).post(createTicket);
router.route("/:id").get(getTicket).put(updateTicket).delete(deleteTicket);

export default router;
