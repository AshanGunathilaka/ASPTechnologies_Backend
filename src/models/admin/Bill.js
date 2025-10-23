import mongoose from "mongoose";

// Bill item sub-schema (similar to invoice items)
const billItemSchema = new mongoose.Schema(
  {
    description: { type: String },
    quantity: { type: Number, default: 1 },
    unitPrice: { type: Number, default: 0 },
    amount: { type: Number, default: 0 }, // quantity * unitPrice or computed
    creditItem: { type: Boolean, default: false },
  },
  { _id: false }
);

// Main bill schema
const billSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    }, // owner admin
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
    },
    number: { type: String, required: true }, // bill number
    date: { type: Date, default: Date.now },
    salesMan: { type: String },
    items: [billItemSchema],
    subTotal: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    grandTotal: { type: Number, default: 0 },
    remaining: { type: Number, default: 0 },
    paymentType: {
      type: String,
      enum: ["cash", "credit"],
      default: "cash",
    },
    creditOption: {
      type: String,
      enum: ["cash", "cheque"],
      default: "cash",
    },
    creditPeriodDays: { type: Number },
    status: {
      type: String,
      enum: ["unpaid", "partially paid", "paid"],
      default: "unpaid",
    },
    notes: { type: String },
  },
  { timestamps: true }
);

// Ensure uniqueness of bill number per admin and shop
billSchema.index({ admin: 1, shop: 1, number: 1 }, { unique: true });

// Virtual relation with BillPayment model
billSchema.virtual("payments", {
  ref: "BillPayment",
  localField: "_id",
  foreignField: "billId",
});

// Enable virtuals in JSON and object outputs
billSchema.set("toObject", { virtuals: true });
billSchema.set("toJSON", { virtuals: true });

export default mongoose.model("Bill", billSchema);
