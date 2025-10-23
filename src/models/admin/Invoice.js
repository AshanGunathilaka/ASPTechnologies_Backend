import mongoose from "mongoose";

const invoiceItemSchema = new mongoose.Schema(
  {
    description: { type: String },
    quantity: { type: Number, default: 1 },
    unitPrice: { type: Number, default: 0 },
    amount: { type: Number, default: 0 }, // quantity * unitPrice or computed
    creditItem: { type: Boolean, default: false },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    }, // owner admin
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
      required: true,
    },
    number: { type: String, required: true }, // invoice number
    date: { type: Date, default: Date.now },
    salesRep: { type: String },
    items: [invoiceItemSchema],
    subTotal: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    grandTotal: { type: Number, default: 0 },
    notes: { type: String },
    // Credit period in days from the invoice date
    creditDays: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Ensure an invoice number cannot be duplicated for the same admin + supplier
invoiceSchema.index({ admin: 1, supplier: 1, number: 1 }, { unique: true });

invoiceSchema.virtual("payments", {
  ref: "Payment",
  localField: "_id",
  foreignField: "invoiceId",
});

invoiceSchema.set("toObject", { virtuals: true });
invoiceSchema.set("toJSON", { virtuals: true });

export default mongoose.model("Invoice", invoiceSchema);
