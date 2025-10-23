import mongoose from "mongoose";

const warningSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true, index: true },
    shop: { type: mongoose.Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    bills: [{ type: mongoose.Schema.Types.ObjectId, ref: "Bill", required: true }],
    title: { type: String, required: true, maxlength: 200 },
    message: { type: String, maxlength: 2000 },
    status: { type: String, enum: ["open", "sent", "acknowledged", "resolved"], default: "open" },
  },
  { timestamps: true }
);

export default mongoose.model("Warning", warningSchema);
