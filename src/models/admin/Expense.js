import mongoose from "mongoose";

const expenseEntrySchema = new mongoose.Schema(
  {
    purpose: { type: String, required: true, trim: true },
    outTo: { type: String, trim: true }, // who/where the money went
    amount: { type: Number, required: true, min: 0 },
    category: { type: String, trim: true },
    note: { type: String, trim: true },
  },
  { timestamps: true }
);

const expenseSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },
    date: { type: Date, required: true, default: Date.now },
    entries: [expenseEntrySchema],
    noteDay: { type: String, trim: true },
  },
  { timestamps: true }
);

// Virtual total amount for the day
expenseSchema.virtual("totalAmount").get(function () {
  return (this.entries || []).reduce((sum, e) => sum + Number(e.amount || 0), 0);
});

expenseSchema.set("toObject", { virtuals: true });
expenseSchema.set("toJSON", { virtuals: true });

export default mongoose.model("Expense", expenseSchema);
