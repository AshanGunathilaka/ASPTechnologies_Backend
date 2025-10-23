import mongoose from "mongoose";

const noteSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },
    title: { type: String, trim: true },
    content: { type: String, required: true, trim: true },
    date: { type: Date, default: Date.now, required: true },
    shop: { type: mongoose.Schema.Types.ObjectId, ref: "Shop" },
    bill: { type: mongoose.Schema.Types.ObjectId, ref: "Bill" },
    tags: [{ type: String, trim: true }],
    priority: { type: String, enum: ["Low", "Medium", "High"], default: "Low" },
  },
  { timestamps: true }
);

export default mongoose.model("Note", noteSchema);
