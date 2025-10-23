import mongoose from "mongoose";

const supplierSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    }, // owner admin
    name: { type: String, required: true },
    address: { type: String },
    mobile: { type: String },
    email: { type: String },
    notes: { type: String },
  },
  { timestamps: true }
);

export default mongoose.model("Supplier", supplierSchema);
