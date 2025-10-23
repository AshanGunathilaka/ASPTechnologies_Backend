import mongoose from "mongoose";
import Counter from "../Counter.js";

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
      index: true,
    },
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    type: { type: String, enum: ["item", "offer"], required: true },
    item: { type: mongoose.Schema.Types.ObjectId, ref: "Item" },
    offer: { type: mongoose.Schema.Types.ObjectId, ref: "Offer" },
    quantity: { type: Number, default: 1, min: 1 },
    note: { type: String, maxlength: 1000 },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "fulfilled", "cancelled"],
      default: "pending",
    },
    price: { type: Number },
  },
  { timestamps: true }
);

// Ensure either item or offer is set based on type
orderSchema.pre("validate", function (next) {
  if (this.type === "item" && !this.item)
    return next(new Error("item is required for item order"));
  if (this.type === "offer" && !this.offer)
    return next(new Error("offer is required for offer order"));
  next();
});

// Auto-generate orderNumber for new orders
orderSchema.pre("save", async function (next) {
  try {
    if (this.isNew && !this.orderNumber) {
      const ctr = await Counter.findOneAndUpdate(
        { key: "order" },
        { $inc: { seq: 1 } },
        { new: true, upsert: true }
      );
      const seq = String(ctr.seq).padStart(6, "0");
      this.orderNumber = `ORD-${seq}`;
    }
    next();
  } catch (err) {
    next(err);
  }
});

export default mongoose.model("Order", orderSchema);
