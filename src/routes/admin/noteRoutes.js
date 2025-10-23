import express from "express";
import { protect } from "../../middleware/authMiddleware.js";
import {
  createNote,
  getNotes,
  getNote,
  updateNote,
  deleteNote,
} from "../../controllers/admin/noteController.js";

const router = express.Router({ mergeParams: true });

router.use(protect);

router.route("/").get(getNotes).post(createNote);
router.route("/:id").get(getNote).put(updateNote).delete(deleteNote);

export default router;
